const cron = require('node-cron');
const FundingDetector = require('./services/fundingDetector');
const JobAggregator = require('./services/jobAggregator');
const AIScorer = require('./services/aiScorer');

console.log('📅 Starting scheduler...');

// Initialize services
const fundingDetector = new FundingDetector();
const jobAggregator = new JobAggregator();
const aiScorer = new AIScorer();

// Job 1: Detect funding (daily at 6:00 AM)
cron.schedule('0 6 * * *', async () => {
  console.log('\n🕐 Running funding detection job...');
  try {
    await fundingDetector.detectFunding();
    console.log('✅ Funding detection completed');
  } catch (error) {
    console.error('❌ Funding detection failed:', error.message);
  }
});

// Job 2: Aggregate jobs (every 6 hours)
cron.schedule('0 */6 * * *', async () => {
  console.log('\n🕐 Running job aggregation...');
  try {
    await jobAggregator.aggregateJobs();
    console.log('✅ Job aggregation completed');
  } catch (error) {
    console.error('❌ Job aggregation failed:', error.message);
  }
});

// Job 3: Score companies with AI (every 12 hours)
cron.schedule('0 */12 * * *', async () => {
  console.log('\n🕐 Running AI scoring...');
  try {
    await aiScorer.scoreAllCompanies();
    console.log('✅ AI scoring completed');
  } catch (error) {
    console.error('❌ AI scoring failed:', error.message);
  }
});

// Job 4: Cleanup old data (daily at 2:00 AM)
cron.schedule('0 2 * * *', async () => {
  console.log('\n🕐 Running cleanup job...');
  try {
    const { Pool } = require('pg');
    const pool = new Pool({
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'hiring_signals',
      password: process.env.DB_PASSWORD || 'password',
      port: process.env.DB_PORT || 5432,
    });

    // Mark old jobs as inactive
    await pool.query(
      "UPDATE job_postings SET is_active = false WHERE last_seen_at < NOW() - INTERVAL '30 days'"
    );

    // Delete expired AI scores
    await pool.query(
      'DELETE FROM ai_hiring_scores WHERE expires_at < NOW()'
    );

    console.log('✅ Cleanup completed');
  } catch (error) {
    console.error('❌ Cleanup failed:', error.message);
  }
});

// Run initial jobs on startup (optional, comment out if not needed)
console.log('🚀 Running initial data collection...\n');

(async () => {
  try {
    console.log('1️⃣  Detecting funding...');
    await fundingDetector.detectFunding();
    
    console.log('\n2️⃣  Aggregating jobs...');
    await jobAggregator.aggregateJobs();
    
    console.log('\n3️⃣  Scoring companies...');
    await aiScorer.scoreAllCompanies();
    
    console.log('\n✨ Initial data collection complete!');
    console.log('\n📅 Scheduler is now running. Jobs will execute according to schedule:');
    console.log('   • Funding Detection: Daily at 6:00 AM');
    console.log('   • Job Aggregation: Every 6 hours');
    console.log('   • AI Scoring: Every 12 hours');
    console.log('   • Cleanup: Daily at 2:00 AM');
  } catch (error) {
    console.error('\n❌ Initial data collection failed:', error.message);
    console.log('⚠️  Scheduler will continue running for future jobs');
  }
})();

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down scheduler...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down scheduler...');
  process.exit(0);
});
