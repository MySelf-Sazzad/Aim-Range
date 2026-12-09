import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Play, Save, RotateCcw, Sliders } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import {
  DEFAULT_SENSITIVITY_SETTINGS,
  SENSITIVITY_PRESETS,
  calculateCmPer360,
  calculateEDPI,
} from '../../game/systems/SensitivitySystem.js';
import { useApp } from '../../context/AppContext.jsx';

export function SensitivityPage() {
  const { sensitivity, updateSensitivity, gameplay } = useApp();
  const navigate = useNavigate();

  const [savedConfigs, setSavedConfigs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('aimforge_saved_sens_configs') || '[]');
    } catch {
      return [];
    }
  });
  const [configName, setConfigName] = useState('');

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const cm360 = calculateCmPer360(sensitivity.dpi, sensitivity.sensitivity);

  const handleSaveCustomConfig = () => {
    const label = configName.trim() || `${edpi} eDPI Setup`;
    const next = [
      { id: `sens-${Date.now()}`, name: label, ...sensitivity },
      ...savedConfigs,
    ].slice(0, 12);
    setSavedConfigs(next);
    localStorage.setItem('aimforge_saved_sens_configs', JSON.stringify(next));
    setConfigName('');
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase">Mouse DPI &amp; Sensitivity</h1>
            <p className="text-sm text-zinc-400">
              Valorant-calibrated yaw scale (0.07°/count). Changes apply directly to the 3D Pointer Lock camera.
            </p>
          </div>
          <button
            onClick={() =>
              navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`)
            }
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Test Sensitivity in 3D Range
          </button>
        </div>

        {/* Browser DPI Limitation Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-200">
          <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white">Hardware DPI Browser Limitation: </span>
            Web browsers cannot read your physical mouse&apos;s hardware DPI setting for security and hardware abstraction reasons.
            Enter your actual mouse DPI below (e.g., 400, 800, 1600) so AIM RANGE can accurately calculate your{' '}
            <strong>eDPI</strong> and physical <strong>cm/360</strong> distance. In-game camera rotation uses Pointer Lock{' '}
            <code>movementX / movementY</code> at Valorant&apos;s yaw scale.
          </div>
        </div>

        {/* Live Readouts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="esports-panel rounded-xl p-5 esports-accent-border">
            <div className="text-xs uppercase tracking-wider text-zinc-400">Effective DPI (eDPI)</div>
            <div className="font-mono-num mt-1 text-4xl font-bold text-red-400">{edpi}</div>
            <div className="mt-1 text-xs text-zinc-500">
              {sensitivity.dpi} DPI × {sensitivity.sensitivity} Sens
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="text-xs uppercase tracking-wider text-zinc-400">Estimated cm / 360°</div>
            <div className="font-mono-num mt-1 text-4xl font-bold text-white">{cm360} cm</div>
            <div className="mt-1 text-xs text-zinc-500">
              {(cm360 / 2.54).toFixed(1)} inches per full 360° turn
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="text-xs uppercase tracking-wider text-zinc-400">Horizontal FOV</div>
            <div className="font-mono-num mt-1 text-4xl font-bold text-emerald-400">{sensitivity.fov}°</div>
            <div className="mt-1 text-xs text-zinc-500">Valorant default is 103° HFOV</div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Main Controls */}
          <div className="xl:col-span-7 esports-panel rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-xl font-bold text-white uppercase flex items-center gap-2">
                <Sliders className="h-4 w-4 text-red-400" />
                Sensitivity Tuning
              </h2>
              <button
                onClick={() => updateSensitivity(DEFAULT_SENSITIVITY_SETTINGS)}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
              </button>
            </div>

            {/* Mouse DPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Mouse Hardware DPI</label>
                <input
                  type="number"
                  min={100}
                  max={25600}
                  step={50}
                  value={sensitivity.dpi}
                  onChange={(e) => updateSensitivity({ dpi: Number(e.target.value) || 800 })}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono-num text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="flex gap-1.5">
                {[400, 800, 1200, 1600, 3200].map((d) => (
                  <button
                    key={d}
                    onClick={() => updateSensitivity({ dpi: d })}
                    className={`flex-1 rounded-md border py-2.5 text-xs font-mono-num cursor-pointer ${
                      sensitivity.dpi === d
                        ? 'border-red-500 bg-red-500/20 text-white'
                        : 'border-white/10 bg-black/35 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* In-game Sensitivity */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-300">In-Game Sensitivity</label>
                <input
                  type="number"
                  min={0.01}
                  max={5}
                  step={0.01}
                  value={sensitivity.sensitivity}
                  onChange={(e) => updateSensitivity({ sensitivity: Number(e.target.value) || 0.35 })}
                  className="w-24 rounded-md border border-white/10 bg-black/50 px-2.5 py-1 text-right font-mono-num text-sm text-white"
                />
              </div>
              <input
                type="range"
                min="0.05"
                max="2.5"
                step="0.01"
                value={sensitivity.sensitivity}
                onChange={(e) => updateSensitivity({ sensitivity: Number(e.target.value) })}
                className="w-full accent-red-500"
              />
            </div>

            {/* Axis Multipliers & ADS & FOV */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Horizontal Multiplier</span>
                  <span className="font-mono-num text-white">{sensitivity.horizontalMultiplier}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.05"
                  value={sensitivity.horizontalMultiplier}
                  onChange={(e) => updateSensitivity({ horizontalMultiplier: Number(e.target.value) })}
                  className="w-full accent-red-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Vertical Multiplier</span>
                  <span className="font-mono-num text-white">{sensitivity.verticalMultiplier}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.05"
                  value={sensitivity.verticalMultiplier}
                  onChange={(e) => updateSensitivity({ verticalMultiplier: Number(e.target.value) })}
                  className="w-full accent-red-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">ADS Sensitivity Multiplier</span>
                  <span className="font-mono-num text-white">{sensitivity.adsMultiplier}x</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="1.5"
                  step="0.05"
                  value={sensitivity.adsMultiplier}
                  onChange={(e) => updateSensitivity({ adsMultiplier: Number(e.target.value) })}
                  className="w-full accent-red-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Field of View (HFOV)</span>
                  <span className="font-mono-num text-white">{sensitivity.fov}°</span>
                </div>
                <input
                  type="range"
                  min="75"
                  max="120"
                  step="1"
                  value={sensitivity.fov}
                  onChange={(e) => updateSensitivity({ fov: Number(e.target.value) })}
                  className="w-full accent-red-500"
                />
              </div>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3 text-xs cursor-pointer">
                <div>
                  <div className="font-semibold text-zinc-200">Raw Mouse Input</div>
                  <div className="text-zinc-500">Requests unadjustedMovement in Pointer Lock</div>
                </div>
                <input
                  type="checkbox"
                  checked={sensitivity.rawInput}
                  onChange={(e) => updateSensitivity({ rawInput: e.target.checked })}
                  className="accent-red-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 p-3 text-xs cursor-pointer">
                <div>
                  <div className="font-semibold text-zinc-200">Mouse Smoothing</div>
                  <div className="text-zinc-500">Interpolates jitter (off recommended for FPS)</div>
                </div>
                <input
                  type="checkbox"
                  checked={sensitivity.mouseSmoothing}
                  onChange={(e) => updateSensitivity({ mouseSmoothing: e.target.checked })}
                  className="accent-red-500"
                />
              </label>
            </div>
          </div>

          {/* Right: Presets & Saved Custom Configurations */}
          <div className="xl:col-span-5 space-y-5">
            <div className="esports-panel rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-white uppercase">Pro Sensitivity Presets</h2>
              <div className="space-y-2">
                {SENSITIVITY_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => updateSensitivity(p)}
                    className="w-full rounded-lg border border-white/10 bg-black/35 hover:border-red-500/50 p-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-white">
                      <span>{p.name}</span>
                      <span className="font-mono-num text-red-400">
                        {p.dpi} DPI • {p.sensitivity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400">{p.description}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="esports-panel rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-white uppercase">Save Custom Setup</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={configName}
                  onChange={(e) => setConfigName(e.target.value)}
                  placeholder="Setup name (e.g. Rifle Anchor)"
                  className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white focus:outline-none"
                />
                <button
                  onClick={handleSaveCustomConfig}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
              </div>
              {savedConfigs.length > 0 && (
                <div className="space-y-1.5 pt-2 max-h-44 overflow-y-auto">
                  {savedConfigs.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => updateSensitivity(c)}
                      className="w-full flex items-center justify-between rounded-md border border-white/10 bg-black/30 hover:border-red-500/40 px-3 py-2 text-xs text-zinc-300 cursor-pointer"
                    >
                      <span className="font-medium text-white">{c.name}</span>
                      <span className="font-mono-num text-zinc-400">
                        {calculateEDPI(c.dpi, c.sensitivity)} eDPI
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
