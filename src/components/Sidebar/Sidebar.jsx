import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  Crosshair,
  Sliders,
  BarChart3,
  History,
  Trophy,
  Settings,
  User,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AudioManager } from '../../game/systems/AudioManager.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Player Dashboard', icon: LayoutDashboard },
  { to: '/training', label: 'Training Modes', icon: Target },
  { to: '/weapons', label: 'Arsenal & Weapons', icon: ShieldAlert },
  { to: '/crosshair', label: 'Crosshair Studio', icon: Crosshair },
  { to: '/sensitivity', label: 'Mouse & DPI', icon: Sliders },
  { to: '/statistics', label: 'Player Statistics', icon: BarChart3 },
  { to: '/history', label: 'Training History', icon: History },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'All Settings', icon: Settings },
  { to: '/profile', label: 'Player Profile', icon: User },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const location = useLocation();

  const content = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-1">
        <div className="mb-3 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            Command Center
          </span>
          {mobileOpen && (
            <button onClick={onCloseMobile} className="text-zinc-400 hover:text-white lg:hidden">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => {
                AudioManager.playMenuClick();
                onCloseMobile?.();
              }}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-red-600/15 text-white border border-red-500/40 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-red-500' : 'text-zinc-500'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="rounded-lg border border-white/10 bg-zinc-900/60 p-3 text-xs text-zinc-400">
        <p className="font-semibold text-zinc-200 mb-1">Range Controls</p>
        <p>Click canvas: Lock Mouse</p>
        <p>1–4: Switch Weapon</p>
        <p>R: Reload • H: Minimal HUD</p>
        <p>ESC: Pause & Cursor</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#0b0d13]/85">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={onCloseMobile} />
          <aside className="relative z-10 w-68 bg-[#0b0d13] border-r border-white/10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
