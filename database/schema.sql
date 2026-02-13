-- Early Hiring Signal AI SaaS Database Schema
-- PostgreSQL 14+

-- Drop existing tables (for clean setup)
DROP TABLE IF EXISTS user_activities CASCADE;
DROP TABLE IF EXISTS user_alerts CASCADE;
DROP TABLE IF EXISTS hr_contacts CASCADE;
DROP TABLE IF EXISTS ai_hiring_scores CASCADE;
DROP TABLE IF EXISTS career_page_changes CASCADE;
DROP TABLE IF EXISTS job_postings CASCADE;
DROP TABLE IF EXISTS funding_events CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS api_rate_limits CASCADE;

-- Companies Table
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    domain VARCHAR(255) UNIQUE,
    size VARCHAR(50), -- startup, small, medium, large
    industry VARCHAR(100),
    location VARCHAR(255),
    founded_year INT,
    career_page_url VARCHAR(500),
    linkedin_url VARCHAR(500),
    career_page_hash VARCHAR(64), -- SHA256 for change detection
    last_checked_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Funding Events Table
CREATE TABLE funding_events (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    funding_stage VARCHAR(50), -- Seed, Series A, Series B, etc.
    amount_usd BIGINT,
    amount_inr BIGINT,
    announced_date DATE,
    source_url VARCHAR(500),
    source_name VARCHAR(100), -- Crunchbase, YourStory, TechCrunch
    extracted_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(company_id, announced_date, funding_stage)
);

-- Job Postings Table
CREATE TABLE job_postings (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    role_type VARCHAR(50), -- DevOps, Fullstack, Backend, Cloud, Other
    employment_type VARCHAR(50), -- Internship, Full-time, Contract
    location VARCHAR(255),
    experience_level VARCHAR(50), -- Entry, Mid, Senior
    posted_date DATE,
    source VARCHAR(100), -- Indeed, Adzuna, Wellfound, CareerPage
    source_url VARCHAR(500),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    first_seen_at TIMESTAMP DEFAULT NOW(),
    last_seen_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(company_id, title, posted_date, source)
);

-- Career Page Changes Table
CREATE TABLE career_page_changes (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    change_type VARCHAR(50), -- new_listing, content_update, removal
    previous_hash VARCHAR(64),
    current_hash VARCHAR(64),
    diff_summary TEXT,
    detected_keywords TEXT[], -- Array of detected hiring keywords
    detected_at TIMESTAMP DEFAULT NOW()
);

-- AI Hiring Scores Table
CREATE TABLE ai_hiring_scores (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    score INT CHECK (score >= 1 AND score <= 10),
    confidence DECIMAL(3,2), -- 0.00 to 1.00
    predicted_role_type VARCHAR(50),
    predicted_timeline VARCHAR(50), -- 0-7 days, 8-30 days, 30+ days
    reasoning TEXT,
    signals_used JSONB, -- {"funding": true, "career_page": true, "job_posts": 3}
    scored_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP, -- Scores valid for 14 days
    CONSTRAINT valid_confidence CHECK (confidence >= 0 AND confidence <= 1)
);

-- HR Contacts Table
CREATE TABLE hr_contacts (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    email VARCHAR(255),
    name VARCHAR(255),
    title VARCHAR(255),
    source VARCHAR(50), -- Hunter, Clearbit, LinkedIn
    verified BOOLEAN DEFAULT FALSE,
    last_verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(company_id, email)
);

-- Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    name VARCHAR(255),
    subscription_tier VARCHAR(50) DEFAULT 'free', -- free, pro, enterprise
    role_preferences TEXT[], -- DevOps, Fullstack, Backend, Cloud
    location_preferences TEXT[],
    early_bird_score INT DEFAULT 0, -- Gamification metric
    created_at TIMESTAMP DEFAULT NOW(),
    last_login_at TIMESTAMP
);

-- User Alerts Table
CREATE TABLE user_alerts (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    alert_type VARCHAR(50), -- high_score, new_funding, new_job
    filters JSONB, -- {"role_types": ["DevOps"], "min_score": 7}
    delivery_method VARCHAR(50), -- email, in_app, both
    frequency VARCHAR(50), -- instant, daily, weekly
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Activity Tracking
CREATE TABLE user_activities (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    company_id INT REFERENCES companies(id) ON DELETE SET NULL,
    job_posting_id INT REFERENCES job_postings(id) ON DELETE SET NULL,
    activity_type VARCHAR(50), -- viewed, applied, saved, dismissed
    activity_at TIMESTAMP DEFAULT NOW()
);

-- API Rate Limiting Table
CREATE TABLE api_rate_limits (
    id SERIAL PRIMARY KEY,
    service_name VARCHAR(100), -- SerpAPI, Hunter, Indeed
    request_count INT DEFAULT 0,
    reset_at TIMESTAMP,
    daily_limit INT,
    current_status VARCHAR(50) DEFAULT 'ok' -- ok, warning, throttled
);

-- Indexes for Performance
CREATE INDEX idx_companies_domain ON companies(domain);
CREATE INDEX idx_companies_active ON companies(is_active, updated_at DESC);
CREATE INDEX idx_funding_events_date ON funding_events(announced_date DESC);
CREATE INDEX idx_funding_events_company ON funding_events(company_id);
CREATE INDEX idx_job_postings_active ON job_postings(is_active, posted_date DESC);
CREATE INDEX idx_job_postings_company ON job_postings(company_id);
CREATE INDEX idx_job_postings_role ON job_postings(role_type, location);
CREATE INDEX idx_ai_scores_company ON ai_hiring_scores(company_id, score DESC);
CREATE INDEX idx_ai_scores_active ON ai_hiring_scores(expires_at, score DESC);
CREATE INDEX idx_user_activities_user ON user_activities(user_id, activity_at DESC);
CREATE INDEX idx_user_alerts_user ON user_alerts(user_id, is_active);
CREATE INDEX idx_career_changes_company ON career_page_changes(company_id, detected_at DESC);

-- Insert sample data for demo
INSERT INTO companies (name, domain, size, industry, location, career_page_url, founded_year, is_active) VALUES
('Razorpay', 'razorpay.com', 'medium', 'Fintech', 'Bangalore, India', 'https://razorpay.com/careers', 2014, true),
('CRED', 'cred.club', 'medium', 'Fintech', 'Bangalore, India', 'https://cred.club/careers', 2018, true),
('Zerodha', 'zerodha.com', 'medium', 'Fintech', 'Bangalore, India', 'https://zerodha.com/careers', 2010, true),
('Swiggy', 'swiggy.com', 'large', 'Food Delivery', 'Bangalore, India', 'https://swiggy.com/careers', 2014, true),
('Ola', 'ola.com', 'large', 'Transportation', 'Bangalore, India', 'https://ola.com/careers', 2010, true);

-- Insert sample funding events
INSERT INTO funding_events (company_id, funding_stage, amount_usd, amount_inr, announced_date, source_url, source_name) VALUES
(1, 'Series F', 375000000, 31000000000, '2024-12-15', 'https://yourstory.com/razorpay-funding', 'YourStory'),
(2, 'Series D', 140000000, 11600000000, '2024-11-20', 'https://techcrunch.com/cred-funding', 'TechCrunch');

-- Insert sample job postings
INSERT INTO job_postings (company_id, title, role_type, employment_type, location, experience_level, posted_date, source, source_url, is_active) VALUES
(1, 'DevOps Engineer', 'DevOps', 'Full-time', 'Bangalore, India', 'Entry', '2025-02-10', 'CareerPage', 'https://razorpay.com/careers/devops', true),
(1, 'Backend Engineer - Intern', 'Backend', 'Internship', 'Bangalore, India', 'Entry', '2025-02-12', 'CareerPage', 'https://razorpay.com/careers/backend-intern', true),
(2, 'Fullstack Engineer', 'Fullstack', 'Full-time', 'Bangalore, India', 'Mid', '2025-02-11', 'CareerPage', 'https://cred.club/careers/fullstack', true),
(3, 'Cloud Infrastructure Engineer', 'Cloud', 'Full-time', 'Bangalore, India', 'Entry', '2025-02-09', 'Indeed', 'https://indeed.com/job/123', true),
(4, 'Backend Developer', 'Backend', 'Full-time', 'Bangalore, India', 'Entry', '2025-02-08', 'Wellfound', 'https://wellfound.com/job/456', true);

-- Insert sample AI scores
INSERT INTO ai_hiring_scores (company_id, score, confidence, predicted_role_type, predicted_timeline, reasoning, signals_used, scored_at, expires_at) VALUES
(1, 9, 0.92, 'DevOps', '0-7 days', 'Recent $375M Series F funding + 2 active DevOps/Backend postings + career page activity indicates strong hiring momentum for engineering roles.', '{"funding": true, "career_page": true, "job_posts": 2}', NOW(), NOW() + INTERVAL '14 days'),
(2, 8, 0.85, 'Fullstack', '8-30 days', 'Series D funding of $140M announced recently. Active fullstack position posted. High growth phase suggests imminent expansion.', '{"funding": true, "job_posts": 1}', NOW(), NOW() + INTERVAL '14 days'),
(3, 7, 0.78, 'Cloud', '0-7 days', 'Fresh Cloud Infrastructure role posted. Company known for technical excellence. Good hiring signal.', '{"job_posts": 1, "career_page": true}', NOW(), NOW() + INTERVAL '14 days');

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for companies table
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_app_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_app_user;
