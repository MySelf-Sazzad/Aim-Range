import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Sliders, Crosshair } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { DIFFICULTY_PRESETS, TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { ENEMY_OUTLINE_COLORS } from '../../game/targets/BotController.js';
import { ARENA_THEMES } from '../../game/core/GameEngine.js';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';

export function TrainingSelectPage() {
  const { gameplay, updateGameplay } = useApp();
  const navigate = useNavigate();

  const [selectedModeId, setSelectedModeId] = useState(gameplay.defaultMode || 'static');
  const [difficulty, setDifficulty] = useState(gameplay.defaultDifficulty || 'normal');
  const [weaponId, setWeaponId] = useState(gameplay.defaultWeapon || 'vandal');

  const mode = TRAINING_MODES[selectedModeId] || TRAINING_MODES.static;
  const [customParams, setCustomParams] = useState({
    duration: mode.defaults.duration,
    targetSize: mode.defaults.targetSize,
    targetSpeed: mode.defaults.targetSpeed,
    spawnInterval: mode.defaults.spawnInterval,
    targetCount: mode.defaults.targetCount,
    botSpeed: mode.defaults.botSpeed,
  });

  const handleSelectMode = (m) => {
    AudioManager.playMenuClick();
    setSelectedModeId(m.id);
    setWeaponId(m.recommendedWeapon || weaponId);
    setCustomParams({
      duration: m.defaults.duration,
      targetSize: m.defaults.targetSize,
      targetSpeed: m.defaults.targetSpeed,
      spawnInterval: m.defaults.spawnInterval,
      targetCount: m.defaults.targetCount,
      botSpeed: m.defaults.botSpeed,
    });
  };

  const handleLaunch = () => {
    AudioManager.init();
    AudioManager.playMenuClick();
    const params = new URLSearchParams({
      mode: selectedModeId,
      difficulty,
      weapon: weaponId,
      duration: String(customParams.duration),
    });
    if (difficulty === 'custom') {
      params.set('size', String(customParams.targetSize));
      params.set('speed', String(customParams.targetSpeed));
      params.set('interval', String(customParams.spawnInterval));
      params.set('count', String(customParams.targetCount));
      params.set('botSpeed', String(customParams.botSpeed));
    }
    navigate(`/arena?${params.toString()}`);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase">Aim Training Modes</h1>
            <p className="text-sm text-zinc-400">
              Select from {TRAINING_MODE_LIST.length} specialized drills, tune difficulty or custom parameters, and enter the 3D range.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* 10 Modes Grid */}
          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TRAINING_MODE_LIST.map((m) => {
              const active = m.id === selectedModeId;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelectMode(m)}
                  className={`esports-panel rounded-xl p-5 text-left transition-all cursor-pointer ${
                    active ? 'border-red-500 ring-1 ring-red-500/40' : 'hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-400">
                      {m.category}
                    </span>
                    <span className="font-mono-num text-xs text-zinc-500">MODE {m.number}</span>
                  </div>
                  <h3 className="font-display mt-2.5 text-xl font-bold text-white uppercase">{m.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{m.description}</p>
                </button>
              );
            })}
          </div>

          {/* Right Configuration Panel */}
          <div className="xl:col-span-4">
            <div className="esports-panel rounded-xl p-6 sticky top-24 space-y-5">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-red-400">
                  Selected Drill
                </span>
                <h2 className="font-display text-2xl font-bold text-white uppercase">{mode.name}</h2>
              </div>

              {/* Weapon Quick-Pick */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Weapon Loadout
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {WEAPON_LIST.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWeaponId(w.id)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        weaponId === w.id
                          ? 'border-red-500 bg-red-500/15 text-white'
                          : 'border-white/10 bg-black/35 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div className="font-semibold">{w.name}</div>
                      <div className="text-[10px] text-zinc-500">{w.firingModeLabel}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Difficulty Tier
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {Object.values(DIFFICULTY_PRESETS).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`rounded-md border py-2 text-xs font-medium transition-colors cursor-pointer ${
                        difficulty === d.id
                          ? 'border-red-500 bg-red-600 text-white'
                          : 'border-white/10 bg-black/35 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Training Duration</span>
                  <span className="font-mono-num font-semibold text-white">{customParams.duration}s</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="180"
                  step="15"
                  value={customParams.duration}
                  onChange={(e) => setCustomParams((p) => ({ ...p, duration: Number(e.target.value) }))}
                  className="w-full accent-red-500"
                />
              </div>

              {/* Bot & Target Outline Color + Arena Theme */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Bot &amp; Target Outline Color
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {Object.values(ENEMY_OUTLINE_COLORS).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => updateGameplay({ enemyOutlineColor: c.id })}
                        className={`inline-flex items-center justify-center gap-1 rounded-md border py-1.5 text-[11px] cursor-pointer ${
                          (gameplay.enemyOutlineColor || 'red') === c.id
                            ? 'border-white bg-white/15 text-white font-semibold'
                            : 'border-white/10 bg-black/35 text-zinc-400'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Range Environment Theme
                  </label>
                  <select
                    value={gameplay.arenaTheme || 'aimlab-studio'}
                    onChange={(e) => updateGameplay({ arenaTheme: e.target.value })}
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                  >
                    {Object.values(ARENA_THEMES).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Target Distance & Reload Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-lg border border-white/10 bg-black/35 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 font-medium">Distance</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => updateGameplay({ targetDistanceMode: 'dynamic' })}
                          className={`rounded px-1.5 py-0.5 text-[10px] border cursor-pointer ${
                            (gameplay.targetDistanceMode || 'dynamic') === 'dynamic'
                              ? 'border-red-500 bg-red-500/20 text-white'
                              : 'border-white/10 text-zinc-400'
                          }`}
                        >
                          Mixed
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGameplay({ targetDistanceMode: 'fixed' })}
                          className={`rounded px-1.5 py-0.5 text-[10px] border cursor-pointer ${
                            gameplay.targetDistanceMode === 'fixed'
                              ? 'border-red-500 bg-red-500/20 text-white'
                              : 'border-white/10 text-zinc-400'
                          }`}
                        >
                          {gameplay.targetDistanceMeters || 18}m
                        </button>
                      </div>
                    </div>
                    {gameplay.targetDistanceMode === 'fixed' && (
                      <input
                        type="range"
                        min="5"
                        max="50"
                        step="1"
                        value={gameplay.targetDistanceMeters || 18}
                        onChange={(e) =>
                          updateGameplay({
                            targetDistanceMode: 'fixed',
                            targetDistanceMeters: Number(e.target.value),
                          })
                        }
                        className="w-full accent-red-500"
                      />
                    )}
                  </div>

                  <div className="rounded-lg border border-white/10 bg-black/35 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-zinc-300">Reload</div>
                      <div className="text-[10px] text-zinc-500">
                        {(gameplay.requireReload ?? true) ? 'Normal Mag' : 'Unlimited Fire'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateGameplay({ requireReload: !(gameplay.requireReload ?? true) })}
                      className={`rounded px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                        (gameplay.requireReload ?? true)
                          ? 'border-red-500 bg-red-500/20 text-white'
                          : 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {(gameplay.requireReload ?? true) ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Custom Overrides when difficulty === 'custom' */}
              {difficulty === 'custom' && (
                <div className="rounded-lg border border-white/10 bg-black/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200 uppercase">
                    <Sliders className="h-3.5 w-3.5 text-red-400" />
                    Custom Drill Parameters
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Target Size / Scale</span>
                      <span className="font-mono-num text-white">{customParams.targetSize}</span>
                    </div>
                    <input
                      type="range"
                      min="0.15"
                      max="1.5"
                      step="0.05"
                      value={customParams.targetSize}
                      onChange={(e) => setCustomParams((p) => ({ ...p, targetSize: Number(e.target.value) }))}
                      className="w-full accent-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Target / Bot Speed</span>
                      <span className="font-mono-num text-white">{customParams.targetSpeed} m/s</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="8"
                      step="0.2"
                      value={mode.usesBots ? customParams.botSpeed : customParams.targetSpeed}
                      onChange={(e) =>
                        setCustomParams((p) => ({
                          ...p,
                          targetSpeed: Number(e.target.value),
                          botSpeed: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Spawn Interval</span>
                      <span className="font-mono-num text-white">{customParams.spawnInterval}s</span>
                    </div>
                    <input
                      type="range"
                      min="0.05"
                      max="2.0"
                      step="0.05"
                      value={customParams.spawnInterval}
                      onChange={(e) => setCustomParams((p) => ({ ...p, spawnInterval: Number(e.target.value) }))}
                      className="w-full accent-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Active Target Count</span>
                      <span className="font-mono-num text-white">{customParams.targetCount}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="8"
                      step="1"
                      value={customParams.targetCount}
                      onChange={(e) => setCustomParams((p) => ({ ...p, targetCount: Number(e.target.value) }))}
                      className="w-full accent-red-500"
                    />
                  </div>
                </div>
              )}

              <button
                onClick={handleLaunch}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition-all cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Enter 3D Arena
              </button>

              <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                <span className="flex items-center gap-1">
                  <Crosshair className="h-3.5 w-3.5" /> Uses active crosshair &amp; eDPI
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
