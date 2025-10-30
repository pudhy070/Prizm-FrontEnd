import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const BASE_API_URL = 'http://localhost:8080/api'; // Spring Boot API URL

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('authToken'));
  const [user, setUser] = useState(null); 
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      axios.get(`${BASE_API_URL}/users/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(response => {
          setUser(response.data);
          setIsAuthenticated(true);
        })
        .catch(() => {
          localStorage.removeItem('authToken');
          setIsAuthenticated(false);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (username, password) => {
    try {
      const response = await axios.post(`${BASE_API_URL}/auth/login`, { username, password });
      // 백엔드에서 토큰, 사용자 ID, 사용자 이름 등을 반환한다고 가정
      const { token, userId, username: fetchedUsername } = response.data; 
      localStorage.setItem('authToken', token);
      setUser({ id: userId, username: fetchedUsername });
      setIsAuthenticated(true);
      return true;
    } catch (error) {
      console.error("Login failed:", error);
      setIsAuthenticated(false);
      setUser(null);
      throw error; // LoginPage에서 오류를 처리할 수 있도록 다시 던짐
    }
  }, []);

  const register = useCallback(async (username, password) => {
    try {
      await axios.post(`${BASE_API_URL}/auth/register`, { username, password });
      return true;
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    }
  }, []);

  const handleSocialLogin = useCallback((token) => {
    localStorage.setItem('authToken', token);
    setIsAuthenticated(true);
    // fetch user info after setting token
    axios.get(`${BASE_API_URL}/users/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(response => setUser(response.data))
      .catch(() => setUser(null));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('authToken');
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  const value = { isAuthenticated, user, login, register, logout, handleSocialLogin, isLoading };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);