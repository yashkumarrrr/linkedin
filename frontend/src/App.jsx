import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Companies from './pages/Companies';
import CompanyDetails from './pages/CompanyDetails';
import Jobs from './pages/Jobs';
import './styles/App.css';
import { TrendingUp, LogOut, Sparkles } from 'lucide-react';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored token
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        {user && (
          <nav className="navbar">
            <div className="nav-container">
              <Link to="/dashboard" className="nav-brand">
                <Sparkles className="brand-icon" />
                <span className="brand-text">Early<span className="brand-highlight">Hire</span></span>
              </Link>
              
              <div className="nav-links">
                <Link to="/dashboard" className="nav-link">Dashboard</Link>
                <Link to="/companies" className="nav-link">Companies</Link>
                <Link to="/jobs" className="nav-link">Jobs</Link>
              </div>

              <div className="nav-user">
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  <span className="user-tier">{user.subscription_tier}</span>
                </div>
                <button onClick={handleLogout} className="btn-logout">
                  <LogOut size={18} />
                </button>
              </div>
            </div>
          </nav>
        )}

        <Routes>
          <Route 
            path="/login" 
            element={user ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />} 
          />
          <Route 
            path="/register" 
            element={user ? <Navigate to="/dashboard" /> : <Register onRegister={handleLogin} />} 
          />
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/companies" 
            element={user ? <Companies /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/companies/:id" 
            element={user ? <CompanyDetails /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/jobs" 
            element={user ? <Jobs /> : <Navigate to="/login" />} 
          />
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
