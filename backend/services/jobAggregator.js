const axios = require('axios');
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'hiring_signals',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

class JobAggregator {
  constructor() {
    this.adzunaAppId = process.env.ADZUNA_APP_ID;
    this.adzunaApiKey = process.env.ADZUNA_API_KEY;
    this.targetRoles = ['DevOps', 'Fullstack', 'Backend', 'Cloud', 'SRE', 'Platform Engineer'];
    this.locations = ['India', 'Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune'];
  }

  async aggregateJobs() {
    try {
      console.log('🔍 Starting job aggregation...');

      let totalJobs = 0;

      for (const role of this.targetRoles) {
        for (const location of this.locations) {
          const jobs = await this.fetchAdzunaJobs(role, location);
          const saved = await this.saveJobs(jobs);
          totalJobs += saved;
          
          // Rate limit protection
          await this.sleep(1000);
        }
      }

      console.log(`✅ Aggregated ${totalJobs} new jobs`);
      return totalJobs;

    } catch (error) {
      console.error('Job aggregation error:', error.message);
      
      // Fallback to mock data in development
      if (process.env.NODE_ENV === 'development') {
        return this.getMockJobs();
      }
      throw error;
    }
  }

  async fetchAdzunaJobs(role, location) {
    if (!this.adzunaAppId || !this.adzunaApiKey) {
      console.warn('⚠️  Adzuna API keys not set, using mock data');
      return [];
    }

    try {
      const response = await axios.get(
        `https://api.adzuna.com/v1/api/jobs/in/search/1`,
        {
          params: {
            app_id: this.adzunaAppId,
            app_key: this.adzunaApiKey,
            what: `${role} Engineer`,
            where: location,
            results_per_page: 20,
            max_days_old: 7,
            sort_by: 'date'
          },
          timeout: 15000
        }
      );

      const jobs = (response.data.results || []).map(job => ({
        title: job.title,
        role_type: this.detectRoleType(job.title, job.description),
        employment_type: this.detectEmploymentType(job.title, job.description),
        location: job.location.display_name,
        company_name: job.company.display_name,
        description: job.description,
        posted_date: new Date(job.created),
        source: 'Adzuna',
        source_url: job.redirect_url,
        experience_level: this.detectExperienceLevel(job.title, job.description)
      }));

      return jobs;

    } catch (error) {
      console.error(`Adzuna fetch error for ${role} in ${location}:`, error.message);
      return [];
    }
  }

  detectRoleType(title, description) {
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.includes('devops') || text.includes('devsecops')) return 'DevOps';
    if (text.includes('fullstack') || text.includes('full stack') || text.includes('full-stack')) return 'Fullstack';
    if (text.includes('backend') || text.includes('back-end') || text.includes('back end')) return 'Backend';
    if (text.includes('cloud') || text.includes('aws') || text.includes('azure') || text.includes('gcp')) return 'Cloud';
    if (text.includes('sre') || text.includes('site reliability')) return 'DevOps';
    if (text.includes('platform engineer')) return 'Cloud';
    
    return 'Other';
  }

  detectEmploymentType(title, description) {
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.includes('intern') || text.includes('internship')) return 'Internship';
    if (text.includes('contract') || text.includes('freelance') || text.includes('consultant')) return 'Contract';
    
    return 'Full-time';
  }

  detectExperienceLevel(title, description) {
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.includes('senior') || text.includes('lead') || text.includes('principal') || text.includes('staff')) return 'Senior';
    if (text.includes('mid-level') || text.includes('intermediate')) return 'Mid';
    if (text.includes('junior') || text.includes('entry') || text.includes('fresher') || text.includes('graduate') || text.includes('intern')) return 'Entry';
    
    // Default based on title
    if (text.includes('engineer') && !text.includes('senior') && !text.includes('lead')) return 'Entry';
    
    return 'Mid';
  }

  async saveJobs(jobs) {
    let savedCount = 0;

    for (const job of jobs) {
      try {
        // Find or create company
        let companyResult = await pool.query(
          'SELECT id FROM companies WHERE name = $1',
          [job.company_name]
        );

        let companyId;
        if (companyResult.rows.length === 0) {
          // Create company
          const insertResult = await pool.query(
            `INSERT INTO companies (name, location, size, industry, is_active)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (name) DO UPDATE SET updated_at = NOW()
             RETURNING id`,
            [job.company_name, job.location, 'unknown', 'Technology', true]
          );
          companyId = insertResult.rows[0].id;
        } else {
          companyId = companyResult.rows[0].id;
        }

        // Insert job posting
        await pool.query(
          `INSERT INTO job_postings 
           (company_id, title, role_type, employment_type, location, experience_level, posted_date, source, source_url, description, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (company_id, title, posted_date, source) DO UPDATE
           SET last_seen_at = NOW(), is_active = true`,
          [
            companyId,
            job.title,
            job.role_type,
            job.employment_type,
            job.location,
            job.experience_level,
            job.posted_date,
            job.source,
            job.source_url,
            job.description,
            true
          ]
        );

        savedCount++;

      } catch (error) {
        console.error(`Error saving job "${job.title}" at ${job.company_name}:`, error.message);
      }
    }

    return savedCount;
  }

  async getMockJobs() {
    console.log('📦 Using mock job data (development mode)');
    
    const mockJobs = [
      {
        title: 'DevOps Engineer',
        role_type: 'DevOps',
        employment_type: 'Full-time',
        location: 'Bangalore, India',
        company_name: 'PhonePe',
        description: 'Looking for DevOps engineer with Kubernetes experience',
        posted_date: new Date(),
        source: 'Mock',
        source_url: 'https://example.com/job1',
        experience_level: 'Entry'
      },
      {
        title: 'Backend Developer - Python',
        role_type: 'Backend',
        employment_type: 'Full-time',
        location: 'Mumbai, India',
        company_name: 'Groww',
        description: 'Backend developer role focusing on Python and microservices',
        posted_date: new Date(),
        source: 'Mock',
        source_url: 'https://example.com/job2',
        experience_level: 'Entry'
      },
      {
        title: 'Fullstack Engineer Intern',
        role_type: 'Fullstack',
        employment_type: 'Internship',
        location: 'Hyderabad, India',
        company_name: 'Meesho',
        description: 'Summer internship for fullstack development',
        posted_date: new Date(),
        source: 'Mock',
        source_url: 'https://example.com/job3',
        experience_level: 'Entry'
      }
    ];

    return this.saveJobs(mockJobs);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run as standalone script
if (require.main === module) {
  const aggregator = new JobAggregator();
  
  aggregator.aggregateJobs()
    .then(count => {
      console.log(`\n✨ Job aggregation complete. Saved ${count} jobs.`);
      process.exit(0);
    })
    .catch(error => {
      console.error('Error:', error);
      process.exit(1);
    });
}

module.exports = JobAggregator;
