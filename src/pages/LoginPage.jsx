import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './PageStyles.css';

const GOOGLE_AUTH_URL = 'http://localhost:8080/oauth2/authorization/google';
const KAKAO_AUTH_URL = 'http://localhost:8080/oauth2/authorization/kakao';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const success = await login(username, password);
      if (success) {
        navigate('/channels');
      }
    } catch (err) {
      setError('Failed to log in. Please check your username and password.');
      console.error(err);
    }
  };

  return (
    <div className="page-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Welcome Back!</h2>
        {error && <p className="error-message">{error}</p>}
        <div className="input-group">
          <label htmlFor="username">Username</label>
          <input type="text" id="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" className="page-button primary">Login</button>

        <div className="social-login-divider">
          <span>OR</span>
        </div>

        <a href={GOOGLE_AUTH_URL} className="page-button social google">
          Login with Google
        </a>
        <a href={KAKAO_AUTH_URL} className="page-button social kakao">
          Login with Kakao
        </a>

        <p className="form-footer">
          Need an account? <Link to="/register">Register</Link>
        </p>
      </form>
    </div>
  );
};

export default LoginPage;