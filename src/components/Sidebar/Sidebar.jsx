import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  Crosshair,
  SlidersHorizontal,
  BarChart3,
  History,
  Trophy,
  Settings,
  User,
  Swords,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { LogoMark, cx } from '../ui/index.jsx';

const NAV_GROUPS = [
  {
    label: 'Train',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/training', label: 'Drill catalog', icon: Target },
      { to: '/weapons', label: 'Arsenal', icon: Swords },
    ],
  },
  {
    label: 'Calibrate',
    items: [
      { to: '/sensitivity', label: 'Mouse & sens', icon: SlidersHorizontal },
      { to: '/crosshair', label: 'Crosshair studio', icon: Crosshair },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    label: 'Review',
    items: [
      { to: '/statistics', label: 'Statistics', icon: BarChart3 },
      { to: '/history', label: 'Training log', icon: History },
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/profile', label: 'Profile', icon: User }],
  },
];

function SidebarContent({ onCloseMobile, mobileOpen }) {
  const location = useLocation();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-6 lg:hidden">
        <Link to="/" className="flex items-center gap-2.5" onClick={onCloseMobile}>
          <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface text-accent">
            <LogoMark className="h-[18px] w-[18px]" />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-[-0.02em]">AIMRANGE</span>
        </Link>
        {mobileOpen && (
          <button
            onClick={onCloseMobile}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white/[0.04] hover:text-ink"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6 pt-4">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.label} className={groupIndex > 0 ? 'mt-6' : undefined}>
            <div className="eyebrow px-3 pb-2">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      AudioManager.playMenuClick();
                      onCloseMobile?.();
                    }}
                    className={cx(
                      'group relative flex items-center gap-2.5 rounded-lg py-2 pl-3 pr-2 text-[12.5px] font-medium transition-colors',
                      active
                        ? 'bg-white/[0.045] text-ink'
                        : 'text-muted hover:bg-white/[0.025] hover:text-ink'
                    )}
                  >
                    <span
                      className={cx(
                        'absolute left-0 top-1/2 h-3.5 w-[2px] -translate-y-1/2 rounded-full transition-colors',
                        active ? 'bg-accent' : 'bg-transparent'
                      )}
                    />
                    <Icon
                      className={cx(
                        'h-4 w-4 shrink-0',
                        active ? 'text-accent' : 'text-faint group-hover:text-muted'
                      )}
                      strokeWidth={1.6}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-4 py-4">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Range inputs</span>
          <span className="mono inline-flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.12em] text-faint">
            <span className="h-1 w-1 rounded-full bg-accent" />
            Ready
          </span>
        </div>
        <dl className="mt-3 space-y-1.5">
          {[
            { keys: 'Click', action: 'Lock mouse' },
            { keys: '1–4', action: 'Switch weapon' },
            { keys: 'R', action: 'Reload' },
            { keys: 'H', action: 'Toggle HUD' },
            { keys: 'Esc', action: 'Pause' },
          ].map((row) => (
            <div key={row.keys} className="flex items-center justify-between gap-3">
              <dt className="text-[10.5px] text-faint">{row.action}</dt>
              <dd className="kbd">{row.keys}</dd>
            </div>
          ))}
        </dl>
        <Link
          to="/settings"
          className="link-arrow mt-4 text-[10.5px]"
          onClick={() => {
            AudioManager.playMenuClick();
            onCloseMobile?.();
          }}
        >
          All controls <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }) {
  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[236px] shrink-0 border-r border-line bg-void/50 lg:block">
        <SidebarContent onCloseMobile={onCloseMobile} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[272px] border-r border-line bg-void">
            <SidebarContent mobileOpen={mobileOpen} onCloseMobile={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
