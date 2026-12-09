import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Upload, Download, Trash2, Plus, CheckCircle2 } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { CrosshairRenderer } from '../../components/Crosshair/CrosshairRenderer.jsx';
import {
  CROSSHAIR_COLOR_PRESETS,
  DEFAULT_CROSSHAIR,
  exportCrosshairJSON,
  importCrosshairInput,
} from '../../game/systems/CrosshairSystem.js';
import { useApp } from '../../context/AppContext.jsx';

const BACKGROUNDS = [
  { id: 'dark', label: 'Range Dark', bg: 'bg-[#121620]' },
  { id: 'concrete', label: 'Concrete Wall', bg: 'bg-zinc-500' },
  { id: 'sky', label: 'Bright Sky', bg: 'bg-sky-300' },
  { id: 'red', label: 'Target Red', bg: 'bg-[#7f1d1d]' },
];

export function CrosshairPage() {
  const {
    activeCrosshair,
    crosshairProfiles,
    saveCrosshairProfile,
    selectCrosshairProfile,
    deleteCrosshairProfile,
  } = useApp();

  const [draft, setDraft] = useState({ ...activeCrosshair });

  useEffect(() => {
    setDraft({ ...activeCrosshair });
  }, [activeCrosshair.id]);
  const [previewBg, setPreviewBg] = useState('dark');
  const [simErrorPx, setSimErrorPx] = useState(0);
  const [jsonInput, setJsonInput] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleLoadProfile = (profile) => {
    selectCrosshairProfile(profile.id);
    setDraft({ ...profile });
    setStatusMsg(`Loaded "${profile.name}"`);
  };

  const handleSave = () => {
    const saved = saveCrosshairProfile(draft, true);
    setDraft(saved);
    setStatusMsg(`Saved & activated "${saved.name}"`);
  };

  const handleCreateNew = () => {
    const newProfile = {
      ...draft,
      id: `profile-${Date.now()}`,
      name: `${draft.name} Copy`,
    };
    const saved = saveCrosshairProfile(newProfile, true);
    setDraft(saved);
    setStatusMsg(`Created profile "${saved.name}"`);
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_CROSSHAIR, id: draft.id, name: draft.name });
    setStatusMsg('Reset sliders to default');
  };

  const handleExport = async () => {
    const text = exportCrosshairJSON(draft);
    setJsonInput(text);
    setShowImport(true);
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg('Crosshair JSON copied to clipboard');
    } catch {
      setStatusMsg('Crosshair JSON generated below');
    }
  };

  const handleImport = () => {
    try {
      const imported = importCrosshairInput(jsonInput);
      const saved = saveCrosshairProfile({ ...imported, id: `imported-${Date.now()}` }, true);
      setDraft(saved);
      setShowImport(false);
      setStatusMsg(`Imported "${saved.name}"`);
    } catch (err) {
      setStatusMsg(`Import failed: ${err.message}`);
    }
  };

  const SliderRow = ({ label, prop, min, max, step = 1 }) => (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono-num text-white">{draft[prop]}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft[prop]}
        onChange={(e) => setDraft((p) => ({ ...p, [prop]: Number(e.target.value) }))}
        className="w-full accent-red-500"
      />
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase">Crosshair Studio</h1>
            <p className="text-sm text-zinc-400">
              Pixel-accurate customization rendered identically in the preview and inside the 3D FPS range.
            </p>
          </div>
          {statusMsg && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {statusMsg}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Live Preview & Profiles */}
          <div className="xl:col-span-5 space-y-5">
            <div className="esports-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Live Preview (1:1 Scale)
                </span>
                <div className="flex gap-1.5">
                  {BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setPreviewBg(b.id)}
                      className={`rounded px-2 py-1 text-[11px] border cursor-pointer ${
                        previewBg === b.id
                          ? 'border-red-500 bg-red-500/20 text-white'
                          : 'border-white/10 text-zinc-400'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`relative h-64 w-full rounded-xl border border-white/15 flex items-center justify-center overflow-hidden ${
                  BACKGROUNDS.find((b) => b.id === previewBg)?.bg
                }`}
              >
                {/* Simulated distant target silhouette */}
                <div className="h-7 w-7 rounded-full border border-white/25 bg-red-500/40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <CrosshairRenderer config={draft} errorPx={simErrorPx} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Test Dynamic Firing/Movement Spread</span>
                  <span className="font-mono-num text-white">{simErrorPx}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="24"
                  step="1"
                  value={simErrorPx}
                  onChange={(e) => setSimErrorPx(Number(e.target.value))}
                  className="w-full accent-red-500"
                />
              </div>
            </div>

            {/* Saved Profiles */}
            <div className="esports-panel rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white uppercase">Crosshair Profiles</h2>
                <button
                  onClick={handleCreateNew}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs text-zinc-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> New Copy
                </button>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {crosshairProfiles.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      p.id === activeCrosshair.id
                        ? 'border-red-500/50 bg-red-500/10 text-white'
                        : 'border-white/10 bg-black/30 text-zinc-300'
                    }`}
                  >
                    <button
                      onClick={() => handleLoadProfile(p)}
                      className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      <span className="h-3 w-3 rounded-full border border-white/20" style={{ backgroundColor: p.color }} />
                      <span className="font-medium">{p.name}</span>
                    </button>
                    {crosshairProfiles.length > 1 && (
                      <button
                        onClick={() => deleteCrosshairProfile(p.id)}
                        className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                        title="Delete profile"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Customization Controls */}
          <div className="xl:col-span-7 esports-panel rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
                  Profile Name
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-4 sm:pt-0">
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export JSON
                </button>
                <button
                  onClick={() => setShowImport((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" /> Import Code / JSON
                </button>
                <button
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> Save &amp; Equip
                </button>
              </div>
            </div>

            {showImport && (
              <div className="rounded-lg border border-white/15 bg-black/45 p-4 space-y-2.5">
                <label className="block text-xs font-medium text-zinc-300">
                  VALORANT Crosshair Code (`0;s;1;P;...`) or JSON Configuration
                </label>
                <textarea
                  rows={5}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder='Paste VALORANT crosshair share code (e.g. 0;s;1;P;c;5;h;0;...) or exported JSON here...'
                  className="w-full rounded-md border border-white/10 bg-black/60 p-2.5 font-mono text-xs text-zinc-200 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowImport(false)}
                    className="rounded px-3 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleImport}
                    className="rounded bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Apply Crosshair
                  </button>
                </div>
              </div>
            )}

            {/* Color Presets & Custom HEX */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Crosshair Color
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {CROSSHAIR_COLOR_PRESETS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setDraft((p) => ({ ...p, color: c.hex }))}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs cursor-pointer ${
                      draft.color.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-white bg-white/10 text-white'
                        : 'border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </button>
                ))}
                <label className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="color"
                    value={draft.color}
                    onChange={(e) => setDraft((p) => ({ ...p, color: e.target.value }))}
                    className="h-4 w-5 bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono">{draft.color}</span>
                </label>
              </div>
            </div>

            {/* Inner & Outer Lines */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Inner Lines</h3>
                <SliderRow label="Inner Line Length" prop="innerLength" min={0} max={24} />
                <SliderRow label="Inner Line Thickness" prop="innerThickness" min={1} max={8} />
                <SliderRow label="Inner Line Offset" prop="innerOffset" min={0} max={20} />
                <SliderRow label="Inner Line Opacity" prop="innerOpacity" min={0} max={1} step={0.05} />
              </div>

              <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Outer Lines</h3>
                <SliderRow label="Outer Line Length" prop="outerLength" min={0} max={24} />
                <SliderRow label="Outer Line Thickness" prop="outerThickness" min={1} max={8} />
                <SliderRow label="Outer Line Offset" prop="outerOffset" min={0} max={32} />
                <SliderRow label="Outer Line Opacity" prop="outerOpacity" min={0} max={1} step={0.05} />
              </div>
            </div>

            {/* Center Dot, Outline, Dynamic Errors */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-4">
                <label className="flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer">
                  <span>Center Dot</span>
                  <input
                    type="checkbox"
                    checked={draft.centerDot}
                    onChange={(e) => setDraft((p) => ({ ...p, centerDot: e.target.checked }))}
                    className="accent-red-500"
                  />
                </label>
                <SliderRow label="Dot Size" prop="centerDotSize" min={1} max={10} />
                <SliderRow label="Dot Opacity" prop="centerDotOpacity" min={0} max={1} step={0.05} />
              </div>

              <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-4">
                <label className="flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer">
                  <span>Outline</span>
                  <input
                    type="checkbox"
                    checked={draft.outline}
                    onChange={(e) => setDraft((p) => ({ ...p, outline: e.target.checked }))}
                    className="accent-red-500"
                  />
                </label>
                <SliderRow label="Outline Thickness" prop="outlineThickness" min={1} max={4} />
                <SliderRow label="Outline Opacity" prop="outlineOpacity" min={0} max={1} step={0.05} />
              </div>

              <div className="space-y-3 rounded-lg border border-white/10 bg-black/25 p-4">
                <span className="block text-xs font-semibold text-zinc-200">Dynamic Error</span>
                <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer pt-1">
                  <span>Movement Error</span>
                  <input
                    type="checkbox"
                    checked={draft.movementError}
                    onChange={(e) => setDraft((p) => ({ ...p, movementError: e.target.checked }))}
                    className="accent-red-500"
                  />
                </label>
                <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer pt-1">
                  <span>Firing Error (Bloom)</span>
                  <input
                    type="checkbox"
                    checked={draft.firingError}
                    onChange={(e) => setDraft((p) => ({ ...p, firingError: e.target.checked }))}
                    className="accent-red-500"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
