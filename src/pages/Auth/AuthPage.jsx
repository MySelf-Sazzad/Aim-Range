import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, LogIn, UserPlus, ArrowRight, AlertCircle } from 'lucide-react';
import { Navbar } from '../../components/Navbar/Navbar.jsx';
import { loginUser, registerUser } from '../../services/auth.js';
import { useApp } from '../../context/AppContext.jsx';

export function AuthPage() {
  const navigate = useNavigate();
  const { handleAuthSuccess } = useApp();
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'register'
          ? await registerUser({ username, email, password })
          : await loginUser({ identifier, password });
      await handleAuthSuccess(data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090b0f] tactical-grid flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md esports-panel rounded-2xl p-6 sm:p-8 border border-white/10">
          <div className="flex rounded-lg bg-black/40 p-1 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </button>
          </div>

          <h1 className="font-display text-3xl font-bold text-white uppercase">
            {mode === 'login' ? 'Welcome Back, Agent' : 'Register AIM RANGE ID'}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {mode === 'login'
              ? 'Sign in to sync sensitivity, crosshairs, training history, and global leaderboard ranks.'
              : 'Create a free profile to track long-term progress and compete on the global leaderboard.'}
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. AceVandal"
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@aimrange.gg"
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Username or Email</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Username or email"
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-60 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => navigate('/training')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-medium text-zinc-300 cursor-pointer"
            >
              <Shield className="h-4 w-4 text-zinc-400" />
              Continue as Guest (Local Settings Only)
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
