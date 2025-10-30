import React from 'react';
import { Link } from 'react-router-dom';
import './PageStyles.css';

const HomePage = () => {
  return (
    <div className="page-container">
      <div className="auth-form">
        <h1>Welcome to Prizm AI</h1>
        <p>Your intelligent, AI-powered communication platform.</p>
        <div className="page-links">
          <Link to="/login" className="page-button primary">Login</Link>
          <Link to="/register" className="page-button secondary">Register</Link>
        </div>
      </div>
    </div>
  );
};

export default HomePage;