import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Crosshair, Play, Shield, User, LogIn, LogOut, Menu } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';

export function Navbar({ onToggleMobileNav }) {
  const { user, isGuest, handleLogout, gameplay } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const handleQuickLaunch = () => {
    AudioManager.playMenuClick();
    navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#090b0f]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {onToggleMobileNav && (
            <button
              onClick={onToggleMobileNav}
              className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:bg-white/5 lg:hidden"
              aria-label="Toggle navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link
            to="/"
            onClick={() => AudioManager.playMenuClick()}
            className="flex items-center gap-2.5 group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-red-600/20 border border-red-500/50 text-red-500 group-hover:bg-red-600 group-hover:text-white transition-colors">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-wider text-white">
                AIM <span className="text-red-500">RANGE</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-zinc-500 -mt-1">
                Tactical 3D Trainer
              </span>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {[
            { to: '/dashboard', label: 'Dashboard' },
            { to: '/training', label: 'Modes' },
            { to: '/weapons', label: 'Weapons' },
            { to: '/crosshair', label: 'Crosshair' },
            { to: '/sensitivity', label: 'Sensitivity' },
            { to: '/leaderboard', label: 'Leaderboard' },
          ].map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => AudioManager.playMenuClick()}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleQuickLaunch}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Enter 3D Range</span>
          </button>

          {isGuest ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900/90 px-2.5 py-1 text-xs text-zinc-400">
                <Shield className="h-3.5 w-3.5 text-zinc-500" />
                Guest Mode
              </span>
              <Link
                to="/auth"
                onClick={() => AudioManager.playMenuClick()}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-sm text-zinc-200 transition-colors"
              >
                <User className="h-4 w-4 text-red-400" />
                <span className="font-medium">{user.username}</span>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="rounded-md border border-white/10 p-2 text-zinc-400 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
