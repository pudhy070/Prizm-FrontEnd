import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const OAuth2RedirectHandler = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { handleSocialLogin } = useAuth();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const token = searchParams.get('token');

    if (token) {
      handleSocialLogin(token);
      navigate('/channels');
    } else {
      // 토큰이 없는 경우 로그인 페이지로 리디렉션
      navigate('/login', { state: { error: "Social login failed. Please try again." } });
    }
  }, [location, navigate, handleSocialLogin]);

  return <div>Loading...</div>; // 리디렉션 중 표시될 내용
};

export default OAuth2RedirectHandler;