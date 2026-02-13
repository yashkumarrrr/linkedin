import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, MapPin, Calendar, Briefcase, Filter } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    role_type: '',
    employment_type: '',
    location: ''
  });

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filters, jobs]);

  const fetchJobs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/jobs?limit=100&days_ago=30`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setJobs(response.data.jobs);
      setFilteredJobs(response.data.jobs);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...jobs];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.location?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Role type filter
    if (filters.role_type) {
      filtered = filtered.filter(job => job.role_type === filters.role_type);
    }

    // Employment type filter
    if (filters.employment_type) {
      filtered = filtered.filter(job => job.employment_type === filters.employment_type);
    }

    // Location filter
    if (filters.location) {
      filtered = filtered.filter(job =>
        job.location?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    setFilteredJobs(filtered);
  };

  const getDaysAgo = (date) => {
    const days = Math.floor((Date.now() - new Date(date)) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Job Openings</h1>
            <p>Browse {filteredJobs.length} fresh opportunities</p>
          </div>
        </div>

        <div className="filters-section">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search jobs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filters">
            <div className="filter-group">
              <Filter size={18} />
              <select
                value={filters.role_type}
                onChange={(e) => setFilters({ ...filters, role_type: e.target.value })}
              >
                <option value="">All Roles</option>
                <option value="DevOps">DevOps</option>
                <option value="Fullstack">Fullstack</option>
                <option value="Backend">Backend</option>
                <option value="Cloud">Cloud</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="filter-group">
              <select
                value={filters.employment_type}
                onChange={(e) => setFilters({ ...filters, employment_type: e.target.value })}
              >
                <option value="">All Types</option>
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div className="filter-group">
              <select
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              >
                <option value="">All Locations</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Pune">Pune</option>
              </select>
            </div>
          </div>
        </div>

        <div className="jobs-grid">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <div key={job.id} className="job-card-large">
                <div className="job-card-header">
                  <div>
                    <h3>{job.title}</h3>
                    <p className="company-name">{job.company_name}</p>
                  </div>
                  <span className={`employment-badge ${job.employment_type.toLowerCase().replace('-', '')}`}>
                    {job.employment_type}
                  </span>
                </div>

                {job.description && (
                  <p className="job-description">{job.description.substring(0, 200)}...</p>
                )}

                <div className="job-card-meta">
                  <span className="meta-item">
                    <MapPin size={16} />
                    {job.location}
                  </span>
                  <span className="meta-item">
                    <Calendar size={16} />
                    {getDaysAgo(job.posted_date)}
                  </span>
                  <span className="meta-item">
                    <Briefcase size={16} />
                    {job.experience_level}
                  </span>
                </div>

                <div className="job-card-footer">
                  <div className="job-tags">
                    <span className="role-tag">{job.role_type}</span>
                    <span className="source-tag">{job.source}</span>
                  </div>
                  <a 
                    href={job.source_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    Apply Now →
                  </a>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <p>No jobs found matching your filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Jobs;
