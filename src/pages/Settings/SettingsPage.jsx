import React from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Volume2, Gamepad2, Crosshair, Sliders, Play } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { GRAPHICS_PRESETS, ARENA_THEMES } from '../../game/core/GameEngine.js';
import { ENEMY_OUTLINE_COLORS } from '../../game/targets/BotController.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { DIFFICULTY_PRESETS, TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { calculateCmPer360, calculateEDPI } from '../../game/systems/SensitivitySystem.js';

export function SettingsPage() {
  const {
    sensitivity,
    audio,
    updateAudio,
    graphics,
    updateGraphics,
    gameplay,
    updateGameplay,
    activeCrosshair,
    saveCrosshairProfile,
  } = useApp();

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const cm360 = calculateCmPer360(sensitivity.dpi, sensitivity.sensitivity);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white uppercase">Platform Settings</h1>
          <p className="text-sm text-zinc-400">
            Configure graphics performance, audio channels, gameplay defaults, and quick access to sensitivity &amp; crosshair studios.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Graphics & Performance */}
          <div className="esports-panel rounded-xl p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-white uppercase flex items-center gap-2">
              <Monitor className="h-5 w-5 text-red-400" />
              Graphics &amp; Performance
            </h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Graphics Quality Preset
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.values(GRAPHICS_PRESETS).map((gp) => (
                  <button
                    key={gp.id}
                    onClick={() => updateGraphics({ quality: gp.id })}
                    className={`rounded-lg border py-2.5 px-2 text-xs font-semibold capitalize cursor-pointer ${
                      graphics.quality === gp.id
                        ? 'border-red-500 bg-red-600/20 text-white'
                        : 'border-white/10 bg-black/35 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {gp.id}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Use <strong>Low</strong> on integrated graphics or laptops to disable real-time shadow maps and reduce pixel fill load for stable 60+ FPS.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Render Resolution Scale</span>
                <span className="font-mono-num text-white">{Math.round(graphics.resolutionScale * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.25"
                step="0.05"
                value={graphics.resolutionScale}
                onChange={(e) => updateGraphics({ resolutionScale: Number(e.target.value) })}
                className="w-full accent-red-500"
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3 text-xs cursor-pointer">
                <div>
                  <div className="font-semibold text-zinc-200">In-Game FPS Counter</div>
                  <div className="text-zinc-500">Displays real-time frame rate in the 3D range</div>
                </div>
                <input
                  type="checkbox"
                  checked={graphics.showFps}
                  onChange={(e) => updateGraphics({ showFps: e.target.checked })}
                  className="accent-red-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3 text-xs cursor-pointer">
                <div>
                  <div className="font-semibold text-zinc-200">V-Sync Frame Pacing (Browser RAF)</div>
                  <div className="text-zinc-500">
                    Browsers synchronize requestAnimationFrame to display refresh rate automatically.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={graphics.vsyncNote}
                  onChange={(e) => updateGraphics({ vsyncNote: e.target.checked })}
                  className="accent-red-500"
                />
              </label>
            </div>
          </div>

          {/* Audio Settings */}
          <div className="esports-panel rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white uppercase flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-red-400" />
                Audio Mixer
              </h2>
              <button
                onClick={() => {
                  AudioManager.init();
                  AudioManager.playWeaponFire('vandal');
                  setTimeout(() => AudioManager.playHit(true), 160);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-200 cursor-pointer"
              >
                <Play className="h-3 w-3" /> Test Audio
              </button>
            </div>

            {[
              { key: 'masterVolume', label: 'Master Volume' },
              { key: 'weaponVolume', label: 'Weapon Shooting & Reload Volume' },
              { key: 'environmentVolume', label: 'Hitmarker & Headshot Confirmation Volume' },
              { key: 'uiVolume', label: 'UI & Countdown Volume' },
            ].map((ch) => (
              <div key={ch.key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-300">{ch.label}</span>
                  <span className="font-mono-num text-white">{Math.round((audio[ch.key] ?? 0.7) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audio[ch.key] ?? 0.7}
                  onChange={(e) => updateAudio({ [ch.key]: Number(e.target.value) })}
                  className="w-full accent-red-500"
                />
              </div>
            ))}

            <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3 text-xs cursor-pointer">
              <span className="font-semibold text-zinc-200">Mute All Audio</span>
              <input
                type="checkbox"
                checked={Boolean(audio.muted)}
                onChange={(e) => updateAudio({ muted: e.target.checked })}
                className="accent-red-500"
              />
            </label>
          </div>

          {/* Gameplay Defaults */}
          <div className="esports-panel rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white uppercase flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-red-400" />
              Gameplay Defaults
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Default Weapon</label>
                <select
                  value={gameplay.defaultWeapon}
                  onChange={(e) => updateGameplay({ defaultWeapon: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  {WEAPON_LIST.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Default Training Mode</label>
                <select
                  value={gameplay.defaultMode}
                  onChange={(e) => updateGameplay({ defaultMode: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  {TRAINING_MODE_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Default Difficulty</label>
                <select
                  value={gameplay.defaultDifficulty}
                  onChange={(e) => updateGameplay({ defaultDifficulty: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  {Object.values(DIFFICULTY_PRESETS).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Default Duration (seconds)</label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  step={15}
                  value={gameplay.defaultDuration}
                  onChange={(e) => updateGameplay({ defaultDuration: Number(e.target.value) || 60 })}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 font-mono-num text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Bot &amp; Target Outline Color (Valorant Style)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.values(ENEMY_OUTLINE_COLORS).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateGameplay({ enemyOutlineColor: c.id })}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs cursor-pointer ${
                        (gameplay.enemyOutlineColor || 'red') === c.id
                          ? 'border-white bg-white/15 text-white font-semibold'
                          : 'border-white/10 bg-black/40 text-zinc-400'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">3D Shooting Range Theme</label>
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
            </div>

            {/* Reload ON/OFF + Target Distance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-lg border border-white/10 bg-black/30 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-200">Weapon Reload System</div>
                  <div className="text-[11px] text-zinc-500">
                    {(gameplay.requireReload ?? true)
                      ? 'ON: Magazine limit & reload active'
                      : 'OFF: Unlimited fire without reload'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateGameplay({ requireReload: !(gameplay.requireReload ?? true) })}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    (gameplay.requireReload ?? true)
                      ? 'border-red-500 bg-red-600/20 text-white'
                      : 'border-emerald-500 bg-emerald-600/20 text-emerald-300'
                  }`}
                >
                  {(gameplay.requireReload ?? true) ? 'ON' : 'OFF (∞)'}
                </button>
              </div>

              <div className="rounded-lg border border-white/10 bg-black/30 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">Target / Bot Distance</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateGameplay({ targetDistanceMode: 'dynamic' })}
                      className={`rounded px-2 py-0.5 text-[11px] border cursor-pointer ${
                        (gameplay.targetDistanceMode || 'dynamic') === 'dynamic'
                          ? 'border-red-500 bg-red-500/20 text-white'
                          : 'border-white/10 text-zinc-400'
                      }`}
                    >
                      Dynamic
                    </button>
                    <button
                      type="button"
                      onClick={() => updateGameplay({ targetDistanceMode: 'fixed' })}
                      className={`rounded px-2 py-0.5 text-[11px] border cursor-pointer ${
                        gameplay.targetDistanceMode === 'fixed'
                          ? 'border-red-500 bg-red-500/20 text-white'
                          : 'border-white/10 text-zinc-400'
                      }`}
                    >
                      Fixed ({gameplay.targetDistanceMeters || 18}m)
                    </button>
                  </div>
                </div>
                {gameplay.targetDistanceMode === 'fixed' && (
                  <div className="space-y-1.5">
                    <input
                      type="range"
                      min="5"
                      max="50"
                      step="1"
                      value={gameplay.targetDistanceMeters || 18}
                      onChange={(e) => updateGameplay({ targetDistanceMeters: Number(e.target.value) })}
                      className="w-full accent-red-500"
                    />
                    <div className="flex justify-between gap-1">
                      {[10, 20, 30, 40, 50].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => updateGameplay({ targetDistanceMeters: d })}
                          className={`flex-1 rounded py-0.5 text-[10px] font-mono-num border cursor-pointer ${
                            (gameplay.targetDistanceMeters || 18) === d
                              ? 'border-red-500 bg-red-500/20 text-white'
                              : 'border-white/10 text-zinc-400'
                          }`}
                        >
                          {d}m
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Crosshair Movement Error ON/OFF + Minimal HUD */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-white/10 bg-black/30 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-200">Crosshair Movement Error</div>
                  <div className="text-[11px] text-zinc-500">
                    {activeCrosshair.movementError
                      ? 'ON: Lines expand while moving'
                      : 'OFF: Static crosshair while moving'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    saveCrosshairProfile(
                      { ...activeCrosshair, movementError: !activeCrosshair.movementError },
                      true
                    )
                  }
                  className={`rounded-md px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    activeCrosshair.movementError
                      ? 'border-red-500 bg-red-600/20 text-white'
                      : 'border-emerald-500 bg-emerald-600/20 text-emerald-300'
                  }`}
                >
                  {activeCrosshair.movementError ? 'ON' : 'OFF'}
                </button>
              </div>

              <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3.5 text-xs cursor-pointer">
                <span className="font-semibold text-zinc-200">Start Range with Minimal HUD</span>
                <input
                  type="checkbox"
                  checked={Boolean(gameplay.minimalHud)}
                  onChange={(e) => updateGameplay({ minimalHud: e.target.checked })}
                  className="accent-red-500"
                />
              </label>
            </div>
          </div>

          {/* Quick Summaries for Sensitivity & Crosshair */}
          <div className="esports-panel rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white uppercase">Mouse &amp; Crosshair Profiles</h2>

            <div className="rounded-lg border border-white/10 bg-black/35 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-red-400" /> Sensitivity &amp; DPI
                </div>
                <div className="font-mono-num mt-1 text-sm font-semibold text-white">
                  {sensitivity.dpi} DPI • {sensitivity.sensitivity} Sens ({edpi} eDPI / {cm360} cm)
                </div>
              </div>
              <Link
                to="/sensitivity"
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Edit Mouse
              </Link>
            </div>

            <div className="rounded-lg border border-white/10 bg-black/35 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Crosshair className="h-3.5 w-3.5 text-cyan-400" /> Active Crosshair Profile
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: activeCrosshair.color }} />
                  <span>{activeCrosshair.name}</span>
                </div>
              </div>
              <Link
                to="/crosshair"
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Open Studio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
