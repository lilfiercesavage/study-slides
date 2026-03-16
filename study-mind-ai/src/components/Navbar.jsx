import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar glass-panel">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">🎞️</span>
          <span className="logo-text text-gradient">Study Slides AI</span>
        </Link>
        
        <div className="navbar-links">
          <Link to="/" className={`nav-link ${isActive('/')}`}>Home</Link>
          <Link to="/slides" className={`nav-link ${isActive('/slides')}`}>Slides</Link>
          <Link to="/chat" className={`nav-link ${isActive('/chat')}`}>Study Chat</Link>
          <Link to="/paper" className={`nav-link ${isActive('/paper')}`}>Paper Writer</Link>
          <Link to="/assignment" className={`nav-link ${isActive('/assignment')}`}>Assignment</Link>
          <Link to="/converter" className={`nav-link ${isActive('/converter')}`}>Converter</Link>
        </div>
        
        <div className="navbar-actions">
          <Link to="/login" className="btn btn-ghost nav-login">Login</Link>
          <Link to="/signup" className="btn btn-primary nav-signup">Sign Up</Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
