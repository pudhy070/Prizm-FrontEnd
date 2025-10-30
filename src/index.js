import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { DiscordProvider } from './context/DiscordContext.jsx';
import './index.css';

const rootElement = document.getElementById('root');

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <AuthProvider> {/* DiscordProvider를 AuthProvider로 감싸줍니다. */}
          <DiscordProvider>
            <App />
          </DiscordProvider>
        </AuthProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
}