const axios = require('axios');
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'hiring_signals',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

class AIScorer {
  constructor() {
    this.anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    this.model = 'claude-sonnet-4-20250514';
  }

  async scoreAllCompanies() {
    try {
      console.log('🤖 Starting AI scoring for all active companies...');

      const companies = await pool.query(`
        SELECT c.*, 
               (SELECT COUNT(*) FROM job_postings WHERE company_id = c.id AND is_active = true) as active_jobs,
               (SELECT MAX(announced_date) FROM funding_events WHERE company_id = c.id) as last_funding
        FROM companies c
        WHERE c.is_active = true
      `);

      let scoredCount = 0;

      for (const company of companies.rows) {
        try {
          const score = await this.scoreCompany(company.id);
          if (score) {
            scoredCount++;
          }
        } catch (error) {
          console.error(`Error scoring ${company.name}:`, error.message);
        }
      }

      console.log(`✅ Scored ${scoredCount} companies`);
      return scoredCount;

    } catch (error) {
      console.error('AI scoring error:', error);
      throw error;
    }
  }

  async scoreCompany(companyId) {
    try {
      // Gather all signals for the company
      const signals = await this.gatherSignals(companyId);

      if (!signals.company) {
        console.warn(`Company ${companyId} not found`);
        return null;
      }

      // Generate AI score
      const aiScore = await this.generateScore(signals);

      // Save to database
      await pool.query(
        `INSERT INTO ai_hiring_scores 
         (company_id, score, confidence, predicted_role_type, predicted_timeline, reasoning, signals_used, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() + INTERVAL '14 days')
         ON CONFLICT (company_id, scored_at) 
         DO UPDATE SET score = $2, confidence = $3, predicted_role_type = $4, predicted_timeline = $5, reasoning = $6, signals_used = $7`,
        [
          companyId,
          aiScore.score,
          aiScore.confidence,
          aiScore.predicted_role_type,
          aiScore.predicted_timeline,
          aiScore.reasoning,
          JSON.stringify(aiScore.signals_used)
        ]
      );

      console.log(`✨ Scored ${signals.company.name}: ${aiScore.score}/10 (${(aiScore.confidence * 100).toFixed(0)}% confidence)`);
      return aiScore;

    } catch (error) {
      console.error(`Error scoring company ${companyId}:`, error.message);
      return null;
    }
  }

  async gatherSignals(companyId) {
    // Get company info
    const companyResult = await pool.query('SELECT * FROM companies WHERE id = $1', [companyId]);
    const company = companyResult.rows[0];

    // Get funding events
    const fundingResult = await pool.query(
      'SELECT * FROM funding_events WHERE company_id = $1 ORDER BY announced_date DESC LIMIT 1',
      [companyId]
    );

    // Get active job postings
    const jobsResult = await pool.query(
      'SELECT * FROM job_postings WHERE company_id = $1 AND is_active = true',
      [companyId]
    );

    // Get career page changes
    const changesResult = await pool.query(
      'SELECT * FROM career_page_changes WHERE company_id = $1 ORDER BY detected_at DESC LIMIT 5',
      [companyId]
    );

    return {
      company,
      funding: fundingResult.rows[0] || null,
      job_postings: jobsResult.rows,
      career_changes: changesResult.rows
    };
  }

  async generateScore(signals) {
    // If no API key, use rule-based scoring
    if (!this.anthropicApiKey) {
      return this.ruleBasedScore(signals);
    }

    try {
      const prompt = this.buildPrompt(signals);

      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: this.model,
          max_tokens: 500,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        },
        {
          headers: {
            'x-api-key': this.anthropicApiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json'
          },
          timeout: 30000
        }
      );

      const content = response.data.content[0].text;
      return this.parseAIResponse(content, signals);

    } catch (error) {
      console.warn('AI API error, falling back to rule-based scoring:', error.message);
      return this.ruleBasedScore(signals);
    }
  }

  buildPrompt(signals) {
    const { company, funding, job_postings, career_changes } = signals;

    return `You are an expert at predicting hiring signals for tech companies. Analyze the following data and predict hiring likelihood.

Company: ${company.name}
Location: ${company.location || 'Unknown'}
Industry: ${company.industry || 'Technology'}

Funding Signal:
${funding ? `- Raised ${funding.funding_stage} of $${(funding.amount_usd / 1000000).toFixed(1)}M on ${funding.announced_date}` : '- No recent funding data'}

Job Postings: ${job_postings.length} active positions
${job_postings.slice(0, 3).map(j => `- ${j.title} (${j.role_type}, posted ${j.posted_date})`).join('\n')}

Career Page Activity: ${career_changes.length} recent changes detected

Based on this data, provide:
1. Hiring Probability Score (1-10, where 10 is extremely likely to hire soon)
2. Confidence (0.0-1.0)
3. Predicted Role Type (DevOps, Fullstack, Backend, Cloud, or Mixed)
4. Timeline (0-7 days, 8-30 days, or 30+ days)
5. Brief Reasoning (2-3 sentences)

Respond in this exact JSON format:
{
  "score": 8,
  "confidence": 0.85,
  "predicted_role_type": "DevOps",
  "predicted_timeline": "0-7 days",
  "reasoning": "Recent Series A funding combined with 3 active engineering positions indicates strong hiring momentum. Focus on DevOps and Backend roles."
}`;
  }

  parseAIResponse(content, signals) {
    try {
      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        return {
          score: Math.min(10, Math.max(1, parsed.score)),
          confidence: Math.min(1, Math.max(0, parsed.confidence)),
          predicted_role_type: parsed.predicted_role_type || 'Mixed',
          predicted_timeline: parsed.predicted_timeline || '8-30 days',
          reasoning: parsed.reasoning || 'Based on available signals',
          signals_used: {
            funding: !!signals.funding,
            job_posts: signals.job_postings.length,
            career_page: signals.career_changes.length > 0
          }
        };
      }
    } catch (error) {
      console.warn('Error parsing AI response:', error.message);
    }

    // Fallback to rule-based
    return this.ruleBasedScore(signals);
  }

  ruleBasedScore(signals) {
    const { funding, job_postings, career_changes } = signals;
    
    let score = 5; // Base score
    let confidence = 0.5;
    
    // Funding signal (+2-3 points)
    if (funding) {
      const daysSinceFunding = (Date.now() - new Date(funding.announced_date)) / (1000 * 60 * 60 * 24);
      if (daysSinceFunding <= 90) {
        score += 3;
        confidence += 0.2;
      } else if (daysSinceFunding <= 180) {
        score += 2;
        confidence += 0.1;
      }
    }

    // Active job postings (+1 per posting, max +3)
    if (job_postings.length > 0) {
      score += Math.min(3, job_postings.length);
      confidence += 0.15;
    }

    // Career page activity (+1-2 points)
    if (career_changes.length > 0) {
      score += career_changes.length > 2 ? 2 : 1;
      confidence += 0.1;
    }

    // Determine predicted role type
    const roleCounts = {};
    job_postings.forEach(job => {
      roleCounts[job.role_type] = (roleCounts[job.role_type] || 0) + 1;
    });
    const predicted_role_type = Object.keys(roleCounts).length > 0 
      ? Object.entries(roleCounts).sort((a, b) => b[1] - a[1])[0][0]
      : 'Mixed';

    // Determine timeline
    const recentJobs = job_postings.filter(j => {
      const daysSince = (Date.now() - new Date(j.posted_date)) / (1000 * 60 * 60 * 24);
      return daysSince <= 7;
    });
    const predicted_timeline = recentJobs.length > 0 ? '0-7 days' : '8-30 days';

    // Generate reasoning
    const reasons = [];
    if (funding) reasons.push(`Recent ${funding.funding_stage} funding`);
    if (job_postings.length > 0) reasons.push(`${job_postings.length} active positions`);
    if (career_changes.length > 0) reasons.push('Career page updates');
    
    const reasoning = reasons.length > 0
      ? `${reasons.join(', ')} indicate ${score >= 7 ? 'strong' : 'moderate'} hiring momentum.`
      : 'Limited hiring signals detected.';

    return {
      score: Math.min(10, Math.max(1, Math.round(score))),
      confidence: Math.min(1, confidence),
      predicted_role_type,
      predicted_timeline,
      reasoning,
      signals_used: {
        funding: !!funding,
        job_posts: job_postings.length,
        career_page: career_changes.length > 0
      }
    };
  }
}

// Run as standalone script
if (require.main === module) {
  const scorer = new AIScorer();
  
  scorer.scoreAllCompanies()
    .then(count => {
      console.log(`\n✨ AI scoring complete. Scored ${count} companies.`);
      process.exit(0);
    })
    .catch(error => {
      console.error('Error:', error);
      process.exit(1);
    });
}

module.exports = AIScorer;
