import React, { useEffect, useState } from 'react';
import api from './api';
import type { UserStats, Upgrade } from './types';
import { Cookie, Zap, ShoppingCart } from 'lucide-react';

interface GameProps {
  onLogout: () => void;
}

const Game: React.FC<GameProps> = ({ onLogout }) => {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, upgradesRes] = await Promise.all([
          api.get<UserStats>('/me'),
          api.get<Upgrade[]>('/upgrades'),
        ]);
        setStats(statsRes.data);
        setUpgrades(upgradesRes.data);
      } catch (err: any) {
        if (err.response?.status === 401) {
          onLogout();
        } else {
          setError('Failed to load game data');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [onLogout]);

  const handleCookieClick = async () => {
    if (!stats) return;
    try {
      const res = await api.post<UserStats>('/click');
      setStats(res.data);
    } catch (err: any) {
      setError('Failed to click cookie');
    }
  };

  const handleUpgrade = async (upgradeId: string) => {
    if (!stats) return;
    try {
      const res = await api.post<UserStats>('/buy-upgrade', {
        upgrade_id: upgradeId,
      });
      setStats(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to buy upgrade');
      setTimeout(() => setError(''), 3000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white">
        <p className="text-xl animate-pulse">Loading your cookies...</p>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-extrabold text-yellow-500 flex items-center gap-2">
            <Cookie size={40} /> Cookie Clicker
          </h1>
          <button
            onClick={onLogout}
            className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded text-sm transition"
          >
            Logout
          </button>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-500 p-3 rounded mb-6 text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Clicker Section */}
          <div className="flex flex-col items-center justify-center bg-gray-800 p-12 rounded-3xl shadow-inner">
            <div className="relative group cursor-pointer" onClick={handleCookieClick}>
              <div className="absolute -inset-1 bg-yellow-500 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
              <div className="relative bg-yellow-600 p-16 rounded-full shadow-2xl transform active:scale-95 transition duration-75">
                <Cookie size={120} className="text-yellow-200" />
              </div>
            </div>
            
            <div className="mt-8 text-center">
              <p className="text-5xl font-black text-yellow-400 mb-2">
                {Math.floor(stats.cookies).toLocaleString()}
              </p>
              <p className="text-gray-400 text-lg flex items-center justify-center gap-2">
                <Zap size={20} className="text-yellow-500" />
                {stats.click_power} per click
              </p>
            </div>
          </div>

          {/* Upgrades Section */}
          <div className="bg-gray-800 p-6 rounded-3xl shadow-lg">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <ShoppingCart size={24} /> Upgrades
            </h2>
            <div className="space-y-4">
              {upgrades.map((upgrade) => {
                const canAfford = stats.cookies >= upgrade.base_cost;
                return (
                  <button
                    key={upgrade.id}
                    onClick={() => handleUpgrade(upgrade.id)}
                    disabled={!canAfford}
                    className={`w-full text-left p-4 rounded-xl border-2 transition duration-200 ${
                      canAfford
                        ? 'border-yellow-600 bg-gray-700 hover:bg-gray-600'
                        : 'border-gray-700 bg-gray-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-lg">{upgrade.name}</span>
                      <span className="text-yellow-500 font-mono">
                        🍪 {upgrade.base_cost.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm mt-1">
                      {upgrade.description || 'Increases click power'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Game;
