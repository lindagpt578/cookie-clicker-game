import React, { useState, useEffect } from 'react';
import Auth from './Auth';
import Game from './Game';
import api from './api';

const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if token is valid on mount
    if (token) {
      api.get('/me')
        .then(() => setLoading(false))
        .catch(() => {
          localStorage.removeItem('token');
          setToken(null);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [token]);

  const handleLoginSuccess = (newToken: string) => {
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white text-xl">
        Loading...
      </div>
    );
  }

  return (
    <div className="App">
      {!token ? (
        <Auth onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Game onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
