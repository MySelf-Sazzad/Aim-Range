import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, LogIn, Shield, UserPlus } from 'lucide-react';
import { Navbar } from '../../components/Navbar/Navbar.jsx';
import { loginUser, registerUser } from '../../services/auth.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, LogoMark } from '../../components/ui/index.jsx';

const MODES = [
  { id: 'login', label: 'Sign in', icon: LogIn },
  { id: 'register', label: 'Create account', icon: UserPlus },
];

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
    <div className="flex min-h-screen flex-col bg-void">
      <Navbar />
      <div className="relative flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="range-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

        <div className="panel relative grid w-full max-w-4xl overflow-hidden lg:grid-cols-12">
          <div className="relative hidden flex-col justify-between border-r border-line bg-black/25 p-8 lg:col-span-5 lg:flex">
            <div className="scan-line" />
            <div className="relative">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface text-accent">
                  <LogoMark className="h-[18px] w-[18px]" />
                </span>
                <span className="font-display text-[16px] font-semibold tracking-[-0.025em] text-ink">AIMRANGE</span>
              </div>

              <div className="mt-14">
                <div className="eyebrow">Account / sync</div>
                <h1 className="mt-3 font-display text-[34px] font-medium leading-[0.98] tracking-[-0.04em] text-ink">
                  Your aim,
                  <br />
                  <span className="font-serif font-normal italic tracking-[-0.01em] text-accent">on record.</span>
                </h1>
                <p className="mt-4 text-[12px] leading-relaxed text-muted">
                  A profile keeps your sensitivity, crosshair library, training log, and verified leaderboard entries
                  tied together across devices.
                </p>
              </div>
            </div>

            <div className="relative space-y-2.5 border-t border-line pt-5">
              {[
                'Sensitivity & crosshair sync',
                'Session history and analytics',
                'Server-validated leaderboard runs',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  <span className="text-[11px] text-muted">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex rounded-lg border border-line bg-black/20 p-0.5">
              {MODES.map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id);
                      setError('');
                    }}
                    aria-pressed={active}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-[6px] py-2 text-[11.5px] font-medium transition-colors ${
                      active ? 'bg-white/[0.08] text-ink' : 'text-faint hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <h2 className="font-display text-[26px] font-medium leading-tight tracking-[-0.03em] text-ink">
                {mode === 'login' ? 'Welcome back.' : 'Create your range ID.'}
              </h2>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                {mode === 'login'
                  ? 'Sign in to sync sensitivity, crosshairs, training history, and leaderboard ranks.'
                  : 'Create a free profile to track long-term progress and compete on the global leaderboard.'}
              </p>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-danger/25 bg-danger/[0.06] px-3 py-2.5 text-[11px] text-danger">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' ? (
                <>
                  <label className="block">
                    <span className="eyebrow mb-1.5 block">Username</span>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. ClearAngle"
                      className="field"
                    />
                  </label>
                  <label className="block">
                    <span className="eyebrow mb-1.5 block">Email</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="field"
                    />
                  </label>
                </>
              ) : (
                <label className="block">
                  <span className="eyebrow mb-1.5 block">Username or email</span>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Username or email"
                    className="field"
                  />
                </label>
              )}

              <label className="block">
                <span className="eyebrow mb-1.5 block">Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="field"
                />
              </label>

              <Button variant="accent" size="lg" type="submit" disabled={loading} className="w-full">
                {loading ? 'Authenticating…' : mode === 'login' ? 'Sign in' : 'Create account'}
                {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.8} />}
              </Button>
            </form>

            <div className="mt-6 border-t border-line pt-5">
              <button
                type="button"
                onClick={() => navigate('/training')}
                className="group flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-black/15 px-4 py-3 text-left transition-colors hover:border-line-strong"
              >
                <span className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-faint" strokeWidth={1.6} />
                  <span>
                    <span className="block text-[11.5px] font-medium text-muted group-hover:text-ink">
                      Continue as guest
                    </span>
                    <span className="mt-0.5 block text-[10px] text-faint">Local settings and history only</span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-line px-4 py-4 sm:px-6">
        <div className="mono mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[8.5px] uppercase tracking-[0.12em] text-faint">
          <span>© 2026 AIMRANGE</span>
          <span>Fan-made · not affiliated with Riot Games</span>
        </div>
      </footer>
    </div>
  );
}
