import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crosshair, Play, Target, Sliders, Trophy, Zap, Shield, BarChart3 } from 'lucide-react';
import { Navbar } from '../../components/Navbar/Navbar.jsx';
import { TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';

export function LandingPage() {
  const navigate = useNavigate();
  const { user, isGuest } = useApp();

  const handleLaunch = (modeId = 'static') => {
    AudioManager.init();
    AudioManager.playMenuClick();
    navigate(`/arena?mode=${modeId}`);
  };

  return (
    <div className="min-h-screen bg-[#090b0f] text-zinc-100 tactical-grid">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,70,85,0.16),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.1),transparent_45%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 relative">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-red-400">
              <Zap className="h-3.5 w-3.5" />
              Browser-Native Three.js 3D FPS Range
            </div>
            <h1 className="font-display mt-5 text-5xl sm:text-7xl font-bold uppercase tracking-tight text-white leading-[0.95]">
              Precision Aim. <br />
              <span className="text-red-500">Zero Downloads.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
              AIM RANGE is a dedicated 3D first-person tactical aim training platform engineered with Three.js raycasting,
              Pointer Lock raw mouse input, Valorant-calibrated eDPI &amp; cm/360 sensitivity math, custom crosshairs,
              and 13 specialized drills.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => handleLaunch('static')}
                className="inline-flex items-center gap-2.5 rounded-lg bg-red-600 hover:bg-red-500 px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-xl shadow-red-600/25 transition-all cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                Launch 3D Training Range
              </button>
              <Link
                to="/training"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-3.5 text-sm sm:text-base font-medium text-zinc-200 transition-colors"
              >
                <Target className="h-5 w-5 text-red-400" />
                Explore {TRAINING_MODE_LIST.length} Modes
              </Link>
              {isGuest ? (
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-3.5 text-sm font-medium text-zinc-300 hover:text-white hover:border-zinc-500"
                >
                  <Shield className="h-4 w-4 text-zinc-400" />
                  Sign In / Save Progress
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-3.5 text-sm font-medium text-zinc-300 hover:text-white"
                >
                  Go to {user.username}&apos;s Dashboard
                </Link>
              )}
            </div>
          </div>

          {/* Core Pillars */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Crosshair,
                title: 'Real 3D Raycasting',
                desc: 'Authentic Pointer Lock camera control, head/body hitboxes, recoil recovery, and bullet spread.',
              },
              {
                icon: Sliders,
                title: 'eDPI & cm/360 Engine',
                desc: 'Match your exact Valorant sensitivity with FOV scaling, raw input preference, and instant range testing.',
              },
              {
                icon: BarChart3,
                title: 'Live Telemetry & Stats',
                desc: 'Real-time accuracy, headshot %, reaction ms, score/min, and historical progress graphs.',
              },
              {
                icon: Trophy,
                title: 'Validated Leaderboard',
                desc: 'Compete across Daily, Weekly, Monthly, and All-Time boards with server-side score verification.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="esports-panel rounded-xl p-5 esports-accent-border">
                  <Icon className="h-6 w-6 text-red-500 mb-3" />
                  <h3 className="font-display text-lg font-bold text-white uppercase">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weapons & Modes Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-12">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase">
                Tactical Arsenal
              </h2>
              <p className="text-sm text-zinc-400">Four distinct weapon profiles with unique recoil, spread, and fire modes.</p>
            </div>
            <Link to="/weapons" className="text-sm font-medium text-red-400 hover:text-red-300">
              Compare Weapons →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WEAPON_LIST.map((w) => (
              <div key={w.id} className="esports-panel rounded-xl p-4 border border-white/10">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-white uppercase">{w.name}</span>
                  <span className="text-[11px] font-mono text-zinc-400">{w.firingModeLabel}</span>
                </div>
                <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{w.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs font-mono text-zinc-300 border-t border-white/10 pt-2.5">
                  <span>HS: {w.headDamage} DMG</span>
                  <span>MAG: {w.magazineSize}</span>
                  <span>{w.fireRate}/s</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase">
                {TRAINING_MODE_LIST.length} Aim Training Drills
              </h2>
              <p className="text-sm text-zinc-400">Click any mode to jump directly into the 3D shooting range.</p>
            </div>
            <Link to="/training" className="text-sm font-medium text-red-400 hover:text-red-300">
              Configure Difficulty →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {TRAINING_MODE_LIST.map((m) => (
              <button
                key={m.id}
                onClick={() => handleLaunch(m.id)}
                className="esports-panel rounded-xl p-4 text-left hover:border-red-500/50 transition-all group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-red-400">
                    {m.category}
                  </span>
                  <span className="font-mono-num text-xs text-zinc-500">#{m.number}</span>
                </div>
                <h3 className="font-display mt-1.5 text-lg font-bold text-white group-hover:text-red-400 transition-colors">
                  {m.shortName}
                </h3>
                <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{m.description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
