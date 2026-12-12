import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { CrosshairRenderer } from '../../components/Crosshair/CrosshairRenderer.jsx';
import {
  CROSSHAIR_COLOR_PRESETS,
  DEFAULT_CROSSHAIR,
  exportCrosshairJSON,
  importCrosshairInput,
} from '../../game/systems/CrosshairSystem.js';
import { useApp } from '../../context/AppContext.jsx';
import {
  Badge,
  Button,
  PageHeader,
  RangeControl,
} from '../../components/ui/index.jsx';

const BACKGROUNDS = [
  {
    id: 'dark',
    label: 'Range',
    style: {
      backgroundColor: '#0c0d0a',
      backgroundImage:
        'radial-gradient(circle at 50% 45%, rgba(205,255,63,0.05), transparent 35%), linear-gradient(to right, rgba(241,242,233,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(241,242,233,0.04) 1px, transparent 1px)',
      backgroundSize: 'auto, 32px 32px, 32px 32px',
    },
  },
  {
    id: 'concrete',
    label: 'Concrete',
    style: {
      backgroundColor: '#3a3d34',
      backgroundImage:
        'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.06), transparent 45%)',
    },
  },
  {
    id: 'sky',
    label: 'Sky',
    style: {
      backgroundColor: '#a9c1c8',
      backgroundImage: 'linear-gradient(to bottom, #9bb6bf, #d3dedc)',
    },
  },
  {
    id: 'red',
    label: 'Target',
    style: {
      backgroundColor: '#3d2320',
      backgroundImage:
        'radial-gradient(circle at 50% 40%, rgba(255,120,100,0.14), transparent 50%)',
    },
  },
];

function SwitchRow({ label, checked, onChange, className }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-3 ${className || ''}`}>
      <span className="text-[11px] text-muted">{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
      <span
        className={`relative h-[16px] w-7 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-accent/60 bg-accent/25' : 'border-line-strong bg-white/[0.03]'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[10px] w-[10px] rounded-full transition-all ${
            checked ? 'left-[13px] bg-accent' : 'left-[2px] bg-faint'
          }`}
        />
      </span>
    </label>
  );
}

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
      name: `${draft.name} copy`,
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

  const previewStyle = BACKGROUNDS.find((background) => background.id === previewBg)?.style;

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Calibration / reticle"
          title="Crosshair studio."
          description="Build a reticle pixel-accurate to the in-game HUD. The preview and the 3D range render from the same config."
          actions={
            statusMsg ? (
              <span className="inline-flex items-center gap-2 rounded-lg border border-ok/20 bg-ok/[0.05] px-3 py-1.5 text-[10.5px] text-ok">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                {statusMsg}
              </span>
            ) : (
              <Badge tone="neutral">1:1 render sync</Badge>
            )
          }
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-5">
            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <span className="mono text-[9px] uppercase tracking-[0.14em] text-faint">Live preview</span>
                <div className="flex gap-1">
                  {BACKGROUNDS.map((background) => (
                    <button
                      key={background.id}
                      onClick={() => setPreviewBg(background.id)}
                      className={`rounded px-2 py-1 text-[9.5px] transition-colors ${
                        previewBg === background.id
                          ? 'bg-white/[0.07] text-ink'
                          : 'text-faint hover:text-muted'
                      }`}
                    >
                      {background.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative h-72 w-full overflow-hidden" style={previewStyle}>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative">
                    <div className="h-24 w-24 rounded-full border border-white/20" />
                    <div className="absolute inset-[18px] rounded-full border border-white/15" />
                    <div className="absolute inset-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/25" />
                  </div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <CrosshairRenderer config={draft} errorPx={simErrorPx} />
                </div>

                <div className="pointer-events-none absolute left-3 top-3 space-y-0.5">
                  <p className="mono text-[8px] uppercase tracking-[0.14em] text-white/35">1:1 pixel scale</p>
                  <p className="mono text-[8px] uppercase tracking-[0.14em] text-white/25">{draft.color}</p>
                </div>
                <div className="pointer-events-none absolute bottom-3 right-3">
                  <p className="mono text-[8px] uppercase tracking-[0.14em] text-white/25">
                    {BACKGROUNDS.find((background) => background.id === previewBg)?.label} / target plane
                  </p>
                </div>
              </div>

              <div className="border-t border-line p-4">
                <RangeControl
                  label="Simulate dynamic spread"
                  value={simErrorPx}
                  valueLabel={`${simErrorPx} px`}
                  min={0}
                  max={24}
                  step={1}
                  onChange={setSimErrorPx}
                  hint="Preview how movement and firing error expand the reticle."
                />
              </div>
            </div>

            <div className="panel">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="mono text-[9px] uppercase tracking-[0.14em] text-faint">
                  Saved profiles / {crosshairProfiles.length}
                </span>
                <button
                  onClick={handleCreateNew}
                  className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted transition-colors hover:text-ink"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.8} />
                  New copy
                </button>
              </div>

              <div className="max-h-60 space-y-0.5 overflow-y-auto p-2">
                {crosshairProfiles.map((profile) => {
                  const active = profile.id === activeCrosshair.id;
                  return (
                    <div
                      key={profile.id}
                      className={`group flex items-center justify-between gap-2 rounded-md px-2.5 py-2 transition-colors ${
                        active ? 'bg-accent/[0.04]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <button
                        onClick={() => handleLoadProfile(profile)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: profile.color }}
                        />
                        <span className={`truncate text-[11.5px] ${active ? 'text-ink' : 'text-muted'}`}>
                          {profile.name}
                        </span>
                        {active && <Badge tone="accent">Active</Badge>}
                      </button>
                      {crosshairProfiles.length > 1 && (
                        <button
                          onClick={() => deleteCrosshairProfile(profile.id)}
                          className="p-1 text-faint opacity-0 transition-all hover:text-danger group-hover:opacity-100"
                          title="Delete profile"
                        >
                          <Trash2 className="h-3 w-3" strokeWidth={1.7} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="xl:col-span-7">
            <div className="panel">
              <div className="flex flex-col gap-3 border-b border-line p-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-[180px] flex-1">
                    <label htmlFor="profile-name" className="eyebrow mb-1.5 block">Profile name</label>
                    <input
                      id="profile-name"
                      type="text"
                      value={draft.name}
                      onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
                      className="field"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="ghost" size="md" onClick={handleReset}>
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Reset
                    </Button>
                    <Button variant="outline" size="md" onClick={handleExport}>
                      <Download className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Export
                    </Button>
                    <Button variant="outline" size="md" onClick={() => setShowImport((value) => !value)}>
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Import
                    </Button>
                    <Button variant="accent" size="md" onClick={handleSave}>
                      <Save className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Save &amp; equip
                    </Button>
                  </div>
                </div>
              </div>

              {showImport && (
                <div className="space-y-2.5 border-b border-line bg-black/15 p-5">
                  <label className="eyebrow block">Valorant share code or JSON</label>
                  <textarea
                    rows={5}
                    value={jsonInput}
                    onChange={(event) => setJsonInput(event.target.value)}
                    placeholder="Paste a VALORANT crosshair code (0;s;1;P;c;5;h;0;…) or exported JSON…"
                    className="field mono resize-none text-[11px]"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => setShowImport(false)}>
                      Close
                    </Button>
                    <Button variant="accent" size="sm" onClick={handleImport}>
                      Apply crosshair
                    </Button>
                  </div>
                </div>
              )}

              <div className="border-b border-line p-5">
                <div className="eyebrow mb-2.5">Reticle color</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CROSSHAIR_COLOR_PRESETS.map((color) => {
                    const active = draft.color.toLowerCase() === color.hex.toLowerCase();
                    return (
                      <button
                        key={color.id}
                        onClick={() => setDraft((previous) => ({ ...previous, color: color.hex }))}
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[10.5px] transition-colors ${
                          active
                            ? 'border-line-strong bg-white/[0.05] text-ink'
                            : 'border-line bg-black/10 text-faint hover:text-muted'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color.hex }} />
                        {color.name}
                      </button>
                    );
                  })}
                  <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-black/10 px-2.5 py-1.5 text-[10.5px] text-muted">
                    <input
                      type="color"
                      value={draft.color}
                      onChange={(event) => setDraft((previous) => ({ ...previous, color: event.target.value }))}
                      className="h-3.5 w-4 border-0 bg-transparent p-0"
                    />
                    <span className="mono text-[9.5px]">{draft.color}</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 border-b border-line p-5 md:grid-cols-2">
                <div className="panel-inset space-y-4 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11.5px] font-medium text-ink">Inner lines</h3>
                    <span className="mono text-[8px] uppercase tracking-[0.1em] text-faint">Primary</span>
                  </div>
                  <RangeControl
                    label="Line length"
                    value={draft.innerLength}
                    min={0}
                    max={24}
                    onChange={(value) => setDraft((previous) => ({ ...previous, innerLength: value }))}
                  />
                  <RangeControl
                    label="Thickness"
                    value={draft.innerThickness}
                    min={1}
                    max={8}
                    onChange={(value) => setDraft((previous) => ({ ...previous, innerThickness: value }))}
                  />
                  <RangeControl
                    label="Offset"
                    value={draft.innerOffset}
                    min={0}
                    max={20}
                    onChange={(value) => setDraft((previous) => ({ ...previous, innerOffset: value }))}
                  />
                  <RangeControl
                    label="Opacity"
                    value={draft.innerOpacity}
                    valueLabel={Number(draft.innerOpacity).toFixed(2)}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(value) => setDraft((previous) => ({ ...previous, innerOpacity: value }))}
                  />
                </div>

                <div className="panel-inset space-y-4 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11.5px] font-medium text-ink">Outer lines</h3>
                    <span className="mono text-[8px] uppercase tracking-[0.1em] text-faint">Secondary</span>
                  </div>
                  <RangeControl
                    label="Line length"
                    value={draft.outerLength}
                    min={0}
                    max={24}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outerLength: value }))}
                  />
                  <RangeControl
                    label="Thickness"
                    value={draft.outerThickness}
                    min={1}
                    max={8}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outerThickness: value }))}
                  />
                  <RangeControl
                    label="Offset"
                    value={draft.outerOffset}
                    min={0}
                    max={32}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outerOffset: value }))}
                  />
                  <RangeControl
                    label="Opacity"
                    value={draft.outerOpacity}
                    valueLabel={Number(draft.outerOpacity).toFixed(2)}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outerOpacity: value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-3">
                <div className="panel-inset space-y-3.5 p-4">
                  <SwitchRow
                    label="Center dot"
                    checked={draft.centerDot}
                    onChange={(value) => setDraft((previous) => ({ ...previous, centerDot: value }))}
                  />
                  <RangeControl
                    label="Dot size"
                    value={draft.centerDotSize}
                    min={1}
                    max={10}
                    onChange={(value) => setDraft((previous) => ({ ...previous, centerDotSize: value }))}
                  />
                  <RangeControl
                    label="Dot opacity"
                    value={draft.centerDotOpacity}
                    valueLabel={Number(draft.centerDotOpacity).toFixed(2)}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(value) => setDraft((previous) => ({ ...previous, centerDotOpacity: value }))}
                  />
                </div>

                <div className="panel-inset space-y-3.5 p-4">
                  <SwitchRow
                    label="Outline"
                    checked={draft.outline}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outline: value }))}
                  />
                  <RangeControl
                    label="Thickness"
                    value={draft.outlineThickness}
                    min={1}
                    max={4}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outlineThickness: value }))}
                  />
                  <RangeControl
                    label="Opacity"
                    value={draft.outlineOpacity}
                    valueLabel={Number(draft.outlineOpacity).toFixed(2)}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(value) => setDraft((previous) => ({ ...previous, outlineOpacity: value }))}
                  />
                </div>

                <div className="panel-inset space-y-3.5 p-4">
                  <span className="block text-[11px] text-muted">Dynamic error</span>
                  <SwitchRow
                    label="Movement error"
                    checked={draft.movementError}
                    onChange={(value) => setDraft((previous) => ({ ...previous, movementError: value }))}
                  />
                  <SwitchRow
                    label="Firing error"
                    checked={draft.firingError}
                    onChange={(value) => setDraft((previous) => ({ ...previous, firingError: value }))}
                  />
                  <p className="text-[9.5px] leading-relaxed text-faint">
                    Dynamic error expands the reticle based on player movement and weapon bloom.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
