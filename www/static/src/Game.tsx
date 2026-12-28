import React, { useEffect, useState } from 'react';
import api from './api';
import type { UserStats, Upgrade } from './types';
import { Cookie, Zap, ShoppingCart, TrendingUp } from 'lucide-react';

interface GameProps {
  onLogout: () => void;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  value: number;
}

const UPGRADE_ICON_POSITIONS: Record<string, string> = {
  cursor: '0% 0%',
  grandma: '33.33% 0%',
  farm: '66.66% 0%',
  factory: '0% 33.33%',
  mine: '33.33% 33.33%',
  bank: '66.66% 33.33%',
  temple: '0% 66.66%',
  wizard: '33.33% 66.66%',
  galaxy: '66.66% 66.66%',
};

const Game: React.FC<GameProps> = ({ onLogout }) => {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [displayCookies, setDisplayCookies] = useState<number>(0);
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [particles, setParticles] = useState<FloatingText[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, upgradesRes] = await Promise.all([
          api.get<UserStats>('/me'),
          api.get<Upgrade[]>('/upgrades'),
        ]);
        setStats(statsRes.data);
        setDisplayCookies(statsRes.data.cookies);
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

  useEffect(() => {
    if (!stats) return;
    const interval = setInterval(() => {
      setDisplayCookies((prev) => prev + stats.cps / 10);
    }, 100);
    return () => clearInterval(interval);
  }, [stats]);

  const addParticle = (x: number, y: number, value: number) => {
    const id = Date.now();
    setParticles((prev) => [...prev, { id, x, y, value }]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1000);
  };

  const handleCookieClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stats) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    addParticle(x, y, stats.click_power);
    try {
      const res = await api.post<UserStats>('/click');
      setStats(res.data);
      setDisplayCookies(res.data.cookies);
    } catch (err: any) {
      setError('Failed to click cookie');
    }
  };

  const handleUpgrade = async (upgradeId: string) => {
    if (!stats) return;
    try {
      const res = await api.post<UserStats>('/buy-upgrade', { upgrade_id: upgradeId });
      setStats(res.data);
      setDisplayCookies(res.data.cookies);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to buy upgrade');
      setTimeout(() => setError(''), 3000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white">
        <p className="text-xl animate-pulse">Loading your cookies...</p>
      </div >
    );
  }

  if (!stats) return null;

  return (
    <div 
      className="min-h-screen text-white p-4 md:p-8 relative overflow-hidden bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url(/assets/background.png)' }}
    >
      {/* Overlay to ensure text readability */}
      <div className="absolute inset-0 bg-black/40 pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center gap-2">
            <Cookie size={40} /> Cookie Clicker
          </h1>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end text-sm">
               <span className="text-gray-400">Welcome back</span>
               <span className="font-bold text-yellow-500">Cookie Tycoon</span>
            </div>
            <button onClick={onLogout} className="bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 px-4 py-2 rounded-xl text-sm transition backdrop-blur-sm">
              Logout
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-500 p-3 rounded-xl mb-6 text-center backdrop-blur-md">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: The Clicker Area */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-white/5 border border-white/10 p-8 md:p-16 rounded-[3rem] shadow-2xl backdrop-blur-sm relative overflow-hidden">
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

            <div className="relative group cursor-pointer" onClick={handleCookieClick}>
              <div className="absolute -inset-4 bg-yellow-500/30 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition duration-700"></div>
              <div className="relative bg-gradient-to-br from-yellow-400 to-orange-600 p-1 rounded-full shadow-[0_0_50px_rgba(234,179,8,0.3)] transform active:scale-95 transition duration-75">
                                <div className="bg-slate-900/80 rounded-full p-8 md:p-16 overflow-hidden">
                  <img 
                    src="/assets/cookie.png" 
                    alt="Cookie" 
                    className="w-[140px] h-[140px] md:w-[240px] md:h-[240px] object-contain drop-shadow-[0_0_30px_rgba(250,204,21,0.5)] mix-blend-multiply"
                  />
                </div >
              </div>
            </div>
            
            <div className="mt-12 text-center">
              <p className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 mb-4 tracking-tight">
                {Math.floor(displayCookies).toLocaleString()}
              </p>
              <div className="flex flex-col gap-2 items-center">
                <div className="flex items-center gap-2 px-4 py-1.5 bg-white/5 rounded-full border border-white/10 text-yellow-400 font-medium">
                  <Zap size={18} />
                  <span>{stats.click_power.toLocaleString()} / click</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-1.5 bg-green-500/10 rounded-full border border-green-500/20 text-green-400 font-medium">
                  <TrendingUp size={18} />
                  <span>{stats.cps.toFixed(1)} /sec</span>
                </div>
              </div>
            </div>

            {particles.map((p) => (
              <span
                key={p.id}
                className="absolute pointer-events-none text-yellow-400 font-bold text-3xl animate-float-up z-50"
                style={{ left: p.x, top: p.y }}
              >
                +{p.value}
              </span>
            ))}
          </div>

          {/* Right Column: Upgrades Area */}
          <div className="lg:col-span-5 flex flex-col bg-white/5 border border-white/10 rounded-[3rem] shadow-2xl backdrop-blur-sm overflow-hidden">
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/5">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <ShoppingCart size={24} className="text-yellow-500" />
                Shop
              </h2>
              <span className="text-xs text-gray-400 uppercase tracking-widest font-semibold">
                {upgrades.length} Available
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[600px] custom-scrollbar">
              {upgrades.map((upgrade) => {
                const canAfford = stats.cookies >= upgrade.base_cost;
                const iconPosition = UPGRADE_ICON_POSITIONS[upgrade.id] || '0% 0%';
                
                return (
                  <button
                    key={upgrade.id}
                    onClick={() => handleUpgrade(upgrade.id)}
                    disabled={!canAfford}
                    className={`w-full text-left p-5 rounded-2xl border-2 transition-all duration-300 relative overflow-hidden group ${
                      canAfford 
                        ? 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-yellow-500/50 shadow-lg' 
                        : 'border-transparent bg-white/5 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-4 mb-2">
                      <div 
                        className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex-shrink-0 overflow-hidden mix-blend-multiply"
                        style={{ 
                          backgroundImage: 'url(/assets/upgrades_sprite.png)',
                          backgroundSize: '300% 300%',
                          backgroundPosition: iconPosition
                        }}
                      />
                      <div className="flex-1">
                        <span className="font-bold text-lg text-gray-100 group-hover:text-yellow-400 transition-colors">
                          {upgrade.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-yellow-500 font-mono font-bold">
                        <div className="w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center text-[10px] text-black">🍪</div>
                        {upgrade.base_cost.toLocaleString()}
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm leading-relaxed pl-16">
                      {upgrade.description || 'Increases click power'}
                    </p>
                    
                    {/* Progress bar-like effect for affordability (visual only) */}
                    {canAfford && (
                      <div className="absolute bottom-0 left-0 h-1 bg-yellow-500/30 transition-all duration-500 group-hover:bg-yellow-500/50" style={{ width: '100%' }} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float-up {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-150px) scale(1.5); opacity: 0; }
        }
        .animate-float-up {
          animation: float-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
};

export default Game;
