require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;

// Database connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'hiring_signals',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// JWT Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ============= AUTH ROUTES =============

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, role_preferences, location_preferences } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // Check if user exists
    const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, role_preferences, location_preferences, subscription_tier)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, name, subscription_tier`,
      [email, hashedPassword, name, role_preferences || ['DevOps', 'Fullstack'], location_preferences || ['India'], 'free']
    );

    const token = jwt.sign(
      { userId: result.rows[0].id, email: result.rows[0].email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      user: result.rows[0],
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      'SELECT id, email, password_hash, name, subscription_tier, role_preferences, location_preferences FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        subscription_tier: user.subscription_tier,
        role_preferences: user.role_preferences,
        location_preferences: user.location_preferences
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ============= COMPANIES ROUTES =============

// Get all companies with optional filters
app.get('/api/companies', authenticateToken, async (req, res) => {
  try {
    const { location, min_score, role_type, has_funding, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM job_postings jp WHERE jp.company_id = c.id AND jp.is_active = true) as active_jobs,
        (SELECT MAX(score) FROM ai_hiring_scores ahs WHERE ahs.company_id = c.id AND ahs.expires_at > NOW()) as latest_score,
        (SELECT announced_date FROM funding_events fe WHERE fe.company_id = c.id ORDER BY announced_date DESC LIMIT 1) as last_funding_date
      FROM companies c
      WHERE c.is_active = true
    `;

    const params = [];
    let paramCount = 1;

    if (location) {
      query += ` AND c.location ILIKE $${paramCount}`;
      params.push(`%${location}%`);
      paramCount++;
    }

    if (has_funding === 'true') {
      query += ` AND EXISTS (SELECT 1 FROM funding_events fe WHERE fe.company_id = c.id)`;
    }

    query += ` ORDER BY c.updated_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);
    
    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) FROM companies WHERE is_active = true');

    res.json({
      companies: result.rows,
      total: parseInt(countResult.rows[0].count),
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// Get single company details
app.get('/api/companies/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const companyResult = await pool.query('SELECT * FROM companies WHERE id = $1', [id]);
    
    if (companyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }

    const fundingResult = await pool.query(
      'SELECT * FROM funding_events WHERE company_id = $1 ORDER BY announced_date DESC',
      [id]
    );

    const jobsResult = await pool.query(
      'SELECT * FROM job_postings WHERE company_id = $1 AND is_active = true ORDER BY posted_date DESC',
      [id]
    );

    const scoresResult = await pool.query(
      'SELECT * FROM ai_hiring_scores WHERE company_id = $1 ORDER BY scored_at DESC LIMIT 1',
      [id]
    );

    const hrResult = await pool.query(
      'SELECT * FROM hr_contacts WHERE company_id = $1',
      [id]
    );

    res.json({
      company: companyResult.rows[0],
      funding_events: fundingResult.rows,
      job_postings: jobsResult.rows,
      ai_score: scoresResult.rows[0] || null,
      hr_contacts: hrResult.rows
    });
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ error: 'Failed to fetch company details' });
  }
});

// ============= JOB POSTINGS ROUTES =============

// Get job postings with filters
app.get('/api/jobs', authenticateToken, async (req, res) => {
  try {
    const { role_type, location, employment_type, days_ago = 30, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT 
        jp.*,
        c.name as company_name,
        c.domain as company_domain,
        c.size as company_size
      FROM job_postings jp
      JOIN companies c ON jp.company_id = c.id
      WHERE jp.is_active = true
        AND jp.posted_date >= NOW() - INTERVAL '${parseInt(days_ago)} days'
    `;

    const params = [];
    let paramCount = 1;

    if (role_type) {
      query += ` AND jp.role_type = $${paramCount}`;
      params.push(role_type);
      paramCount++;
    }

    if (location) {
      query += ` AND jp.location ILIKE $${paramCount}`;
      params.push(`%${location}%`);
      paramCount++;
    }

    if (employment_type) {
      query += ` AND jp.employment_type = $${paramCount}`;
      params.push(employment_type);
      paramCount++;
    }

    query += ` ORDER BY jp.posted_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    res.json({
      jobs: result.rows,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch job postings' });
  }
});

// ============= AI SCORES ROUTES =============

// Get top scored companies
app.get('/api/scores/top', authenticateToken, async (req, res) => {
  try {
    const { role_type, min_score = 7, limit = 20 } = req.query;

    let query = `
      SELECT 
        ahs.*,
        c.name as company_name,
        c.domain as company_domain,
        c.location as company_location,
        c.size as company_size,
        (SELECT COUNT(*) FROM job_postings jp WHERE jp.company_id = c.id AND jp.is_active = true) as active_jobs
      FROM ai_hiring_scores ahs
      JOIN companies c ON ahs.company_id = c.id
      WHERE ahs.score >= $1
        AND ahs.expires_at > NOW()
    `;

    const params = [parseInt(min_score)];
    let paramCount = 2;

    if (role_type) {
      query += ` AND ahs.predicted_role_type = $${paramCount}`;
      params.push(role_type);
      paramCount++;
    }

    query += ` ORDER BY ahs.score DESC, ahs.confidence DESC LIMIT $${paramCount}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);

    res.json({
      scores: result.rows
    });
  } catch (error) {
    console.error('Get top scores error:', error);
    res.status(500).json({ error: 'Failed to fetch top scores' });
  }
});

// ============= USER ACTIVITY ROUTES =============

// Track user activity
app.post('/api/activity', authenticateToken, async (req, res) => {
  try {
    const { company_id, job_posting_id, activity_type } = req.body;

    await pool.query(
      'INSERT INTO user_activities (user_id, company_id, job_posting_id, activity_type) VALUES ($1, $2, $3, $4)',
      [req.user.userId, company_id, job_posting_id, activity_type]
    );

    // Update early bird score if applied within 48 hours
    if (activity_type === 'applied') {
      const jobResult = await pool.query(
        'SELECT posted_date FROM job_postings WHERE id = $1',
        [job_posting_id]
      );
      
      if (jobResult.rows.length > 0) {
        const hoursAgo = (Date.now() - new Date(jobResult.rows[0].posted_date)) / (1000 * 60 * 60);
        if (hoursAgo <= 48) {
          await pool.query(
            'UPDATE users SET early_bird_score = early_bird_score + 10 WHERE id = $1',
            [req.user.userId]
          );
        }
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Activity tracking error:', error);
    res.status(500).json({ error: 'Failed to track activity' });
  }
});

// ============= ALERTS ROUTES =============

// Create alert
app.post('/api/alerts', authenticateToken, async (req, res) => {
  try {
    const { alert_type, filters, delivery_method, frequency } = req.body;

    const result = await pool.query(
      `INSERT INTO user_alerts (user_id, alert_type, filters, delivery_method, frequency)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.userId, alert_type, JSON.stringify(filters), delivery_method, frequency]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create alert error:', error);
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

// Get user alerts
app.get('/api/alerts', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM user_alerts WHERE user_id = $1 AND is_active = true',
      [req.user.userId]
    );

    res.json({ alerts: result.rows });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Delete alert
app.delete('/api/alerts/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'UPDATE user_alerts SET is_active = false WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
});

// ============= DASHBOARD STATS =============

app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM companies WHERE is_active = true) as total_companies,
        (SELECT COUNT(*) FROM job_postings WHERE is_active = true AND posted_date >= NOW() - INTERVAL '7 days') as jobs_this_week,
        (SELECT COUNT(*) FROM funding_events WHERE announced_date >= NOW() - INTERVAL '30 days') as funding_this_month,
        (SELECT COUNT(*) FROM ai_hiring_scores WHERE score >= 8 AND expires_at > NOW()) as high_probability_companies
    `);

    const userResult = await pool.query(
      'SELECT early_bird_score FROM users WHERE id = $1',
      [req.user.userId]
    );

    res.json({
      ...stats.rows[0],
      early_bird_score: userResult.rows[0]?.early_bird_score || 0
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
