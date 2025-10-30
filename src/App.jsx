import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { DiscordProvider } from './context/DiscordContext';
import AppLayout from './AppLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OAuth2RedirectHandler from './pages/OAuth2RedirectHandler';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>; // 인증 상태 확인 중 로딩 화면 표시
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading application...</div>;
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to="/channels" /> : <LoginPage />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/channels" /> : <RegisterPage />} />
      <Route path="/oauth2/redirect" element={<OAuth2RedirectHandler />} />
      <Route path="/channels/*" element={
        <ProtectedRoute>
          <DiscordProvider><AppLayout /></DiscordProvider>
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default App;
