import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Sparkles, Mail, Lock, TrendingUp } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });

      onLogin(response.data.user, response.data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-background">
        <div className="auth-pattern"></div>
      </div>
      
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <Sparkles className="auth-icon" />
            <h1>Welcome Back</h1>
            <p>Sign in to discover early hiring opportunities</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="alert alert-error">
                {error}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">
                <Mail size={18} />
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">
                <Lock size={18} />
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-full"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              Don't have an account?{' '}
              <Link to="/register" className="auth-link">Sign up</Link>
            </p>
          </div>
        </div>

        <div className="auth-features">
          <h2>Find Your Next Opportunity Early</h2>
          <div className="feature-list">
            <div className="feature-item">
              <TrendingUp className="feature-icon" />
              <div>
                <h3>AI-Powered Signals</h3>
                <p>Predictive hiring probability scoring</p>
              </div>
            </div>
            <div className="feature-item">
              <Sparkles className="feature-icon" />
              <div>
                <h3>Early Access</h3>
                <p>Be first to know about new openings</p>
              </div>
            </div>
            <div className="feature-item">
              <TrendingUp className="feature-icon" />
              <div>
                <h3>Multi-Source Data</h3>
                <p>Funding + Jobs + Career page tracking</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
