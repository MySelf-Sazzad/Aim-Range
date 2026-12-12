import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogIn, LogOut, Play, User, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { Button, LogoMark } from '../ui/index.jsx';

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/training', label: 'Drills' },
  { to: '/weapons', label: 'Arsenal' },
  { to: '/sensitivity', label: 'Sensitivity' },
  { to: '/crosshair', label: 'Crosshair' },
  { to: '/leaderboard', label: 'Leaderboard' },
];

export function Navbar({ onToggleMobileNav }) {
  const { user, isGuest, handleLogout, gameplay } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const handleQuickLaunch = () => {
    AudioManager.init();
    AudioManager.playMenuClick();
    navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 sm:px-6">
        {onToggleMobileNav && (
          <button
            onClick={onToggleMobileNav}
            className="-ml-1 grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-white/[0.04] hover:text-ink lg:hidden"
            aria-label="Toggle navigation"
          >
            <Menu className="h-4.5 w-4.5" strokeWidth={1.6} />
          </button>
        )}

        <Link
          to="/"
          onClick={() => AudioManager.playMenuClick()}
          className="group flex items-center gap-2.5"
          aria-label="AIM RANGE home"
        >
          <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface text-accent transition-colors group-hover:border-accent/40">
            <LogoMark className="h-[18px] w-[18px]" />
          </span>
          <span className="flex items-baseline gap-1">
            <span className="font-display text-[16px] font-semibold tracking-[-0.025em] text-ink">
              AIMRANGE
            </span>
            <span className="mb-[1px] h-1 w-1 rounded-full bg-accent" />
          </span>
        </Link>

        <div className="mx-2 hidden h-4 w-px bg-line md:block" />

        <nav className="hidden flex-1 items-center md:flex">
          {PRIMARY_NAV.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => AudioManager.playMenuClick()}
                className={`relative flex h-16 items-center px-3 text-[12px] font-medium transition-colors ${
                  active ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-px bg-accent" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isGuest ? (
            <>
              <span className="mr-1 hidden items-center gap-2 xl:inline-flex">
                <span className="h-1 w-1 rounded-full bg-faint" />
                <span className="mono text-[9.5px] uppercase tracking-[0.14em] text-faint">Guest mode</span>
              </span>
              <Link
                to="/auth"
                onClick={() => AudioManager.playMenuClick()}
                className="hidden h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium text-muted transition-colors hover:bg-white/[0.04] hover:text-ink sm:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" strokeWidth={1.7} />
                Sign in
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/profile"
                className="hidden h-9 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 text-[12px] font-medium text-ink transition-colors hover:border-line-strong sm:flex"
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-accent/15">
                    <User className="h-3 w-3 text-accent" strokeWidth={1.8} />
                  </span>
                )}
                {user?.username}
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="grid h-9 w-9 place-items-center rounded-lg text-faint transition-colors hover:bg-white/[0.04] hover:text-danger"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            </div>
          )}

          <Button variant="accent" size="md" onClick={handleQuickLaunch} className="px-3.5">
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="hidden xs:inline sm:inline">Enter range</span>
            <span className="sr-only sm:hidden">Enter range</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
