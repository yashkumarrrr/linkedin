import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, Briefcase, DollarSign, Zap, Star, MapPin, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Dashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [topScores, setTopScores] = useState([]);
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [statsRes, scoresRes, jobsRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/stats`, { headers }),
        axios.get(`${API_URL}/scores/top?limit=10`, { headers }),
        axios.get(`${API_URL}/jobs?limit=10&days_ago=7`, { headers })
      ]);

      setStats(statsRes.data);
      setTopScores(scoresRes.data.scores);
      setRecentJobs(jobsRes.data.jobs);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return 'score-high';
    if (score >= 6) return 'score-medium';
    return 'score-low';
  };

  const getTimelineColor = (timeline) => {
    if (timeline === '0-7 days') return 'timeline-urgent';
    if (timeline === '8-30 days') return 'timeline-soon';
    return 'timeline-later';
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <h1>Welcome back, {user.name}! 👋</h1>
            <p>Here's what's happening in the hiring market</p>
          </div>
          <div className="early-bird-badge">
            <Star className="badge-icon" />
            <div>
              <span className="badge-label">Early Bird Score</span>
              <span className="badge-value">{stats?.early_bird_score || 0}</span>
            </div>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: '#4f46e5' }}>
              <Briefcase />
            </div>
            <div className="stat-content">
              <span className="stat-label">Active Companies</span>
              <span className="stat-value">{stats?.total_companies || 0}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: '#7c3aed' }}>
              <TrendingUp />
            </div>
            <div className="stat-content">
              <span className="stat-label">New Jobs This Week</span>
              <span className="stat-value">{stats?.jobs_this_week || 0}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: '#2563eb' }}>
              <DollarSign />
            </div>
            <div className="stat-content">
              <span className="stat-label">Funding This Month</span>
              <span className="stat-value">{stats?.funding_this_month || 0}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: '#0891b2' }}>
              <Zap />
            </div>
            <div className="stat-content">
              <span className="stat-label">High Probability</span>
              <span className="stat-value">{stats?.high_probability_companies || 0}</span>
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="content-section">
            <div className="section-header">
              <h2>🔥 Top Hiring Signals</h2>
              <Link to="/companies" className="section-link">View all</Link>
            </div>

            <div className="opportunities-list">
              {topScores.length > 0 ? (
                topScores.map((score) => (
                  <Link to={`/companies/${score.company_id}`} key={score.id} className="opportunity-card">
                    <div className="opportunity-header">
                      <div>
                        <h3>{score.company_name}</h3>
                        <div className="opportunity-meta">
                          <span className="meta-item">
                            <MapPin size={14} />
                            {score.company_location || 'India'}
                          </span>
                          <span className="meta-item">
                            {score.company_size || 'Startup'}
                          </span>
                          {score.active_jobs > 0 && (
                            <span className="meta-item">
                              <Briefcase size={14} />
                              {score.active_jobs} open positions
                            </span>
                          )}
                        </div>
                      </div>
                      <div className={`score-badge ${getScoreColor(score.score)}`}>
                        {score.score}/10
                      </div>
                    </div>

                    <p className="opportunity-reasoning">{score.reasoning}</p>

                    <div className="opportunity-footer">
                      <span className={`timeline-badge ${getTimelineColor(score.predicted_timeline)}`}>
                        <Calendar size={14} />
                        {score.predicted_timeline}
                      </span>
                      <span className="role-badge">
                        {score.predicted_role_type}
                      </span>
                      <span className="confidence-text">
                        {(score.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="empty-state">
                  <p>No opportunities found yet. Check back soon!</p>
                </div>
              )}
            </div>
          </div>

          <div className="content-section">
            <div className="section-header">
              <h2>💼 Latest Jobs</h2>
              <Link to="/jobs" className="section-link">View all</Link>
            </div>

            <div className="jobs-list">
              {recentJobs.length > 0 ? (
                recentJobs.slice(0, 5).map((job) => (
                  <div key={job.id} className="job-card">
                    <div className="job-header">
                      <h4>{job.title}</h4>
                      <span className="job-type">{job.employment_type}</span>
                    </div>
                    <div className="job-meta">
                      <span>{job.company_name}</span>
                      <span>•</span>
                      <span>{job.location}</span>
                      <span>•</span>
                      <span>{new Date(job.posted_date).toLocaleDateString()}</span>
                    </div>
                    <div className="job-footer">
                      <span className="role-tag">{job.role_type}</span>
                      <a 
                        href={job.source_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="apply-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Apply →
                      </a>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <p>No recent jobs found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
