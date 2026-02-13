import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Search, MapPin, Briefcase, TrendingUp, Filter } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Companies() {
  const [companies, setCompanies] = useState([]);
  const [filteredCompanies, setFilteredCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    location: '',
    hasFunding: false
  });

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filters, companies]);

  const fetchCompanies = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/companies?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setCompanies(response.data.companies);
      setFilteredCompanies(response.data.companies);
    } catch (error) {
      console.error('Error fetching companies:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...companies];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(company =>
        company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        company.location?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Location filter
    if (filters.location) {
      filtered = filtered.filter(company =>
        company.location?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    // Funding filter
    if (filters.hasFunding) {
      filtered = filtered.filter(company => company.last_funding_date);
    }

    setFilteredCompanies(filtered);
  };

  const getScoreColor = (score) => {
    if (!score) return 'score-none';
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

  return (
    <div className="page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Companies</h1>
            <p>Browse {filteredCompanies.length} active companies with hiring signals</p>
          </div>
        </div>

        <div className="filters-section">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search companies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filters">
            <div className="filter-group">
              <Filter size={18} />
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

            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={filters.hasFunding}
                onChange={(e) => setFilters({ ...filters, hasFunding: e.target.checked })}
              />
              <span>Recently funded</span>
            </label>
          </div>
        </div>

        <div className="companies-grid">
          {filteredCompanies.length > 0 ? (
            filteredCompanies.map((company) => (
              <Link to={`/companies/${company.id}`} key={company.id} className="company-card">
                <div className="company-card-header">
                  <h3>{company.name}</h3>
                  {company.latest_score && (
                    <div className={`score-badge ${getScoreColor(company.latest_score)}`}>
                      {company.latest_score}/10
                    </div>
                  )}
                </div>

                <div className="company-card-meta">
                  {company.location && (
                    <span className="meta-tag">
                      <MapPin size={14} />
                      {company.location}
                    </span>
                  )}
                  {company.size && (
                    <span className="meta-tag">
                      {company.size}
                    </span>
                  )}
                </div>

                <div className="company-card-stats">
                  {company.active_jobs > 0 && (
                    <div className="stat-item">
                      <Briefcase size={16} />
                      <span>{company.active_jobs} open positions</span>
                    </div>
                  )}
                  {company.last_funding_date && (
                    <div className="stat-item">
                      <TrendingUp size={16} />
                      <span>Recent funding</span>
                    </div>
                  )}
                </div>

                {company.domain && (
                  <div className="company-card-footer">
                    <span className="company-domain">{company.domain}</span>
                  </div>
                )}
              </Link>
            ))
          ) : (
            <div className="empty-state">
              <p>No companies found matching your filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Companies;
