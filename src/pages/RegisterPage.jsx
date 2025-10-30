import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './PageStyles.css';

const GOOGLE_AUTH_URL = 'http://localhost:8080/oauth2/authorization/google';
const KAKAO_AUTH_URL = 'http://localhost:8080/oauth2/authorization/kakao';

const RegisterPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(username, password);
      alert('Registration successful! Please log in.');
      navigate('/login'); // 회원가입 성공 시 로그인 페이지로 이동
    } catch (err) {
      setError('Failed to register. The username might already be taken.');
      console.error(err);
    }
  };

  return (
    <div className="page-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Create an Account</h2>
        {error && <p className="error-message">{error}</p>}
        <div className="input-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="page-button primary">Register</button>

        <div className="social-login-divider">
          <span>OR</span>
        </div>

        <a href={GOOGLE_AUTH_URL} className="page-button social google">
          Sign up with Google
        </a>
        <a href={KAKAO_AUTH_URL} className="page-button social kakao">
          Sign up with Kakao
        </a>

        <p className="form-footer">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default RegisterPage;