import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, DollarSign, Briefcase, ExternalLink, Mail } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function CompanyDetails() {
  const { id } = useParams();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompanyDetails();
  }, [id]);

  const fetchCompanyDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/companies/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setCompany(response.data);
    } catch (error) {
      console.error('Error fetching company details:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return 'score-high';
    if (score >= 6) return 'score-medium';
    return 'score-low';
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="page">
        <div className="page-container">
          <p>Company not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-container">
        <Link to="/companies" className="back-link">
          <ArrowLeft size={20} />
          Back to Companies
        </Link>

        <div className="company-details">
          <div className="company-details-header">
            <div>
              <h1>{company.company.name}</h1>
              <div className="company-meta-row">
                {company.company.location && (
                  <span className="meta-tag">
                    <MapPin size={16} />
                    {company.company.location}
                  </span>
                )}
                {company.company.size && (
                  <span className="meta-tag">{company.company.size}</span>
                )}
                {company.company.industry && (
                  <span className="meta-tag">{company.company.industry}</span>
                )}
              </div>
            </div>

            {company.ai_score && (
              <div className={`score-badge-large ${getScoreColor(company.ai_score.score)}`}>
                <span className="score-value">{company.ai_score.score}</span>
                <span className="score-label">/10</span>
              </div>
            )}
          </div>

          {company.ai_score && (
            <div className="ai-score-section">
              <h2>🤖 AI Hiring Signal</h2>
              <div className="score-details">
                <p className="score-reasoning">{company.ai_score.reasoning}</p>
                <div className="score-meta">
                  <span>Predicted Role: <strong>{company.ai_score.predicted_role_type}</strong></span>
                  <span>Timeline: <strong>{company.ai_score.predicted_timeline}</strong></span>
                  <span>Confidence: <strong>{(company.ai_score.confidence * 100).toFixed(0)}%</strong></span>
                </div>
              </div>
            </div>
          )}

          {company.funding_events && company.funding_events.length > 0 && (
            <div className="section">
              <h2>
                <DollarSign size={20} />
                Funding History
              </h2>
              <div className="funding-list">
                {company.funding_events.map((funding) => (
                  <div key={funding.id} className="funding-item">
                    <div className="funding-badge">{funding.funding_stage}</div>
                    <div className="funding-details">
                      <strong>${(funding.amount_usd / 1000000).toFixed(1)}M</strong>
                      <span>
                        {new Date(funding.announced_date).toLocaleDateString()} • {funding.source_name}
                      </span>
                    </div>
                    {funding.source_url && (
                      <a href={funding.source_url} target="_blank" rel="noopener noreferrer" className="funding-link">
                        <ExternalLink size={16} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.job_postings && company.job_postings.length > 0 && (
            <div className="section">
              <h2>
                <Briefcase size={20} />
                Active Job Openings ({company.job_postings.length})
              </h2>
              <div className="jobs-list">
                {company.job_postings.map((job) => (
                  <div key={job.id} className="job-card">
                    <div className="job-header">
                      <h4>{job.title}</h4>
                      <span className="job-type">{job.employment_type}</span>
                    </div>
                    <div className="job-meta">
                      <span>
                        <MapPin size={14} />
                        {job.location}
                      </span>
                      <span>
                        <Calendar size={14} />
                        Posted {new Date(job.posted_date).toLocaleDateString()}
                      </span>
                    </div>
                    {job.description && (
                      <p className="job-description">{job.description.substring(0, 150)}...</p>
                    )}
                    <div className="job-footer">
                      <span className="role-tag">{job.role_type}</span>
                      <a 
                        href={job.source_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="apply-link"
                      >
                        Apply Now →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.hr_contacts && company.hr_contacts.length > 0 && (
            <div className="section">
              <h2>
                <Mail size={20} />
                HR Contacts
              </h2>
              <div className="contacts-list">
                {company.hr_contacts.map((contact) => (
                  <div key={contact.id} className="contact-item">
                    <div>
                      <strong>{contact.name || 'HR Contact'}</strong>
                      {contact.title && <span> • {contact.title}</span>}
                    </div>
                    <a href={`mailto:${contact.email}`} className="contact-email">
                      {contact.email}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.company.career_page_url && (
            <div className="section">
              <a 
                href={company.company.career_page_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                View Career Page <ExternalLink size={18} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CompanyDetails;
