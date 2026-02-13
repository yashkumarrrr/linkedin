const axios = require('axios');
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'hiring_signals',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

class FundingDetector {
  constructor() {
    this.serpApiKey = process.env.SERP_API_KEY;
    this.requestCount = 0;
    this.dailyLimit = 100;
  }

  async detectFunding(query = 'India startup funding latest') {
    try {
      console.log(`🔍 Searching for funding news: ${query}`);

      if (!this.serpApiKey) {
        console.warn('⚠️  SERP_API_KEY not set, using mock data');
        return this.getMockFundingData();
      }

      // Check rate limit
      if (this.requestCount >= this.dailyLimit) {
        throw new Error('Daily API limit reached');
      }

      const response = await axios.get('https://serpapi.com/search', {
        params: {
          q: query,
          api_key: this.serpApiKey,
          tbm: 'nws', // News search
          num: 20,
          tbs: 'qdr:m', // Past month
          gl: 'in' // India
        },
        timeout: 15000
      });

      this.requestCount++;

      const fundingEvents = [];
      const newsResults = response.data.news_results || [];

      for (const article of newsResults) {
        const extracted = this.extractFundingData(article);
        if (extracted) {
          fundingEvents.push(extracted);
        }
      }

      // Deduplicate and save to database
      const saved = await this.saveFundingEvents(fundingEvents);
      
      console.log(`✅ Detected ${saved} new funding events`);
      return saved;

    } catch (error) {
      console.error('❌ Funding detection error:', error.message);
      
      // Fallback to mock data in development
      if (process.env.NODE_ENV === 'development') {
        return this.getMockFundingData();
      }
      throw error;
    }
  }

  extractFundingData(article) {
    const title = article.title || '';
    const snippet = article.snippet || '';
    const text = `${title} ${snippet}`.toLowerCase();

    // Patterns to detect funding
    const patterns = {
      amount: /(?:raises?|secures?|gets?|closes?)\s+(?:[\$₹])?(\d+(?:\.\d+)?)\s*(million|billion|m|b|cr|crore)/i,
      stage: /(seed|pre-seed|series [a-f]|bridge round|growth round)/i,
      company: /^([A-Z][a-zA-Z0-9\s&]+?)(?:\s+raises?|\s+secures?|\s+gets?|\s+closes?)/
    };

    // Extract company name from title
    const companyMatch = article.title.match(patterns.company);
    if (!companyMatch) return null;

    // Extract funding amount
    const amountMatch = text.match(patterns.amount);
    if (!amountMatch) return null;

    // Extract stage
    const stageMatch = text.match(patterns.stage);

    // Convert amount to USD
    let amountUSD = parseFloat(amountMatch[1]);
    const unit = amountMatch[2].toLowerCase();
    
    if (unit.includes('b')) {
      amountUSD *= 1000000000;
    } else if (unit.includes('m')) {
      amountUSD *= 1000000;
    } else if (unit.includes('cr')) {
      amountUSD *= 10000000; // 1 crore = 10M
    }

    return {
      company_name: companyMatch[1].trim(),
      funding_stage: stageMatch ? stageMatch[1] : 'Unknown',
      amount_usd: Math.floor(amountUSD),
      amount_inr: Math.floor(amountUSD * 83), // Rough conversion
      announced_date: new Date(),
      source_url: article.link,
      source_name: this.extractSourceName(article.source)
    };
  }

  extractSourceName(source) {
    const sourceMap = {
      'yourstory': 'YourStory',
      'techcrunch': 'TechCrunch',
      'crunchbase': 'Crunchbase',
      'inc42': 'Inc42',
      'economictimes': 'Economic Times'
    };

    const sourceLower = (source || '').toLowerCase();
    for (const [key, value] of Object.entries(sourceMap)) {
      if (sourceLower.includes(key)) {
        return value;
      }
    }
    return source || 'News';
  }

  async saveFundingEvents(events) {
    let savedCount = 0;

    for (const event of events) {
      try {
        // Find or create company
        let companyResult = await pool.query(
          'SELECT id FROM companies WHERE name = $1',
          [event.company_name]
        );

        let companyId;
        if (companyResult.rows.length === 0) {
          // Create new company
          const insertResult = await pool.query(
            `INSERT INTO companies (name, size, industry, location, is_active)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (name) DO UPDATE SET updated_at = NOW()
             RETURNING id`,
            [event.company_name, 'startup', 'Technology', 'India', true]
          );
          companyId = insertResult.rows[0].id;
        } else {
          companyId = companyResult.rows[0].id;
        }

        // Insert funding event (avoid duplicates)
        await pool.query(
          `INSERT INTO funding_events (company_id, funding_stage, amount_usd, amount_inr, announced_date, source_url, source_name)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (company_id, announced_date, funding_stage) DO NOTHING`,
          [
            companyId,
            event.funding_stage,
            event.amount_usd,
            event.amount_inr,
            event.announced_date,
            event.source_url,
            event.source_name
          ]
        );

        savedCount++;

      } catch (error) {
        console.error(`Error saving funding event for ${event.company_name}:`, error.message);
      }
    }

    return savedCount;
  }

  getMockFundingData() {
    // Mock data for development/testing
    const mockEvents = [
      {
        company_name: 'ZestMoney',
        funding_stage: 'Series C',
        amount_usd: 50000000,
        amount_inr: 4150000000,
        announced_date: new Date(),
        source_url: 'https://example.com/zestmoney-funding',
        source_name: 'YourStory'
      },
      {
        company_name: 'Licious',
        funding_stage: 'Series G',
        amount_usd: 150000000,
        amount_inr: 12450000000,
        announced_date: new Date(),
        source_url: 'https://example.com/licious-funding',
        source_name: 'TechCrunch'
      }
    ];

    console.log('📦 Using mock funding data (development mode)');
    return this.saveFundingEvents(mockEvents);
  }
}

// Run as standalone script
if (require.main === module) {
  const detector = new FundingDetector();
  
  detector.detectFunding()
    .then(count => {
      console.log(`\n✨ Funding detection complete. Saved ${count} events.`);
      process.exit(0);
    })
    .catch(error => {
      console.error('Error:', error);
      process.exit(1);
    });
}

module.exports = FundingDetector;
