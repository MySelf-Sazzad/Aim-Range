import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Play, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import {
  DEFAULT_SENSITIVITY_SETTINGS,
  SENSITIVITY_PRESETS,
  calculateCmPer360,
  calculateEDPI,
} from '../../game/systems/SensitivitySystem.js';
import { useApp } from '../../context/AppContext.jsx';
import {
  Badge,
  Button,
  PageHeader,
  RangeControl,
  Toggle,
} from '../../components/ui/index.jsx';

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
    const label = configName.trim() || `${edpi} eDPI setup`;
    const next = [{ id: `sens-${Date.now()}`, name: label, ...sensitivity }, ...savedConfigs].slice(0, 12);
    setSavedConfigs(next);
    localStorage.setItem('aimforge_saved_sens_configs', JSON.stringify(next));
    setConfigName('');
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Calibration / mouse"
          title="Mouse & sensitivity."
          description="Valorant-calibrated yaw scale at 0.07° per count. Your DPI, sensitivity, and multipliers apply directly to the Pointer Lock camera."
          actions={
            <Button
              variant="accent"
              onClick={() =>
                navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`)
              }
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Test in range
            </Button>
          }
        />

        <div className="panel flex items-start gap-3 border-line-strong/60 p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.7} />
          <div>
            <p className="text-[11.5px] font-medium text-ink">Hardware DPI cannot be read by the browser</p>
            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-muted">
              Web browsers abstract physical mouse DPI for security reasons. Enter the DPI from your mouse
              software (400, 800, 1600…) so AIM RANGE can compute eDPI and physical cm/360°. In-game camera
              rotation uses raw Pointer Lock <span className="mono text-[10px] text-ink">movementX / movementY</span>{' '}
              values at Valorant&apos;s yaw scale.
            </p>
          </div>
        </div>

        <div className="panel grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5 sm:p-6">
            <div className="eyebrow">Effective DPI</div>
            <div className="mono mt-2 text-[38px] font-medium leading-none tracking-[-0.03em] text-accent">
              {edpi}
            </div>
            <div className="mono mt-3 text-[9px] uppercase tracking-[0.1em] text-faint">
              {sensitivity.dpi} DPI × {sensitivity.sensitivity} sens
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="eyebrow">cm / 360°</div>
            <div className="mono mt-2 text-[38px] font-medium leading-none tracking-[-0.03em] text-ink">
              {cm360}
            </div>
            <div className="mono mt-3 text-[9px] uppercase tracking-[0.1em] text-faint">
              {(cm360 / 2.54).toFixed(1)} inches per full turn
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="eyebrow">Horizontal FOV</div>
            <div className="mono mt-2 text-[38px] font-medium leading-none tracking-[-0.03em] text-ink">
              {sensitivity.fov}°
            </div>
            <div className="mono mt-3 text-[9px] uppercase tracking-[0.1em] text-faint">
              Valorant default · 103°
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="panel xl:col-span-7">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                <h2 className="font-display text-base font-medium text-ink">Calibration</h2>
              </div>
              <button
                onClick={() => updateSensitivity(DEFAULT_SENSITIVITY_SETTINGS)}
                className="inline-flex items-center gap-1.5 text-[10.5px] text-faint transition-colors hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.7} />
                Reset defaults
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="dpi-input" className="text-[11.5px] text-muted">
                    Mouse hardware DPI
                  </label>
                  <span className="mono text-[9px] uppercase tracking-[0.1em] text-faint">Native sensor</span>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="dpi-input"
                    type="number"
                    min={100}
                    max={25600}
                    step={50}
                    value={sensitivity.dpi}
                    onChange={(event) => updateSensitivity({ dpi: Number(event.target.value) || 800 })}
                    className="field mono sm:w-32"
                  />
                  <div className="grid flex-1 grid-cols-5 gap-1">
                    {[400, 800, 1200, 1600, 3200].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => updateSensitivity({ dpi: value })}
                        className={`rounded-md border py-2 text-[10.5px] font-medium transition-colors ${
                          sensitivity.dpi === value
                            ? 'border-accent/45 bg-accent/[0.07] text-ink'
                            : 'border-line bg-black/15 text-faint hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="sens-input" className="text-[11.5px] text-muted">
                    In-game sensitivity
                  </label>
                  <input
                    id="sens-input"
                    type="number"
                    min={0.01}
                    max={5}
                    step={0.01}
                    value={sensitivity.sensitivity}
                    onChange={(event) =>
                      updateSensitivity({ sensitivity: Number(event.target.value) || 0.35 })
                    }
                    className="field mono !w-20 !py-1.5 text-right !text-[11px]"
                  />
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="2.5"
                  step="0.01"
                  value={sensitivity.sensitivity}
                  onChange={(event) => updateSensitivity({ sensitivity: Number(event.target.value) })}
                  className="range"
                />
                <div className="mono mt-1 flex justify-between text-[8px] uppercase tracking-[0.1em] text-faint">
                  <span>0.05</span>
                  <span>{edpi} eDPI</span>
                  <span>2.50</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 border-t border-line pt-5 sm:grid-cols-2">
                <RangeControl
                  label="Horizontal multiplier"
                  value={sensitivity.horizontalMultiplier}
                  valueLabel={`${sensitivity.horizontalMultiplier}×`}
                  min={0.5}
                  max={2}
                  step={0.05}
                  onChange={(value) => updateSensitivity({ horizontalMultiplier: value })}
                />
                <RangeControl
                  label="Vertical multiplier"
                  value={sensitivity.verticalMultiplier}
                  valueLabel={`${sensitivity.verticalMultiplier}×`}
                  min={0.5}
                  max={2}
                  step={0.05}
                  onChange={(value) => updateSensitivity({ verticalMultiplier: value })}
                />
                <RangeControl
                  label="ADS multiplier"
                  value={sensitivity.adsMultiplier}
                  valueLabel={`${sensitivity.adsMultiplier}×`}
                  min={0.4}
                  max={1.5}
                  step={0.05}
                  onChange={(value) => updateSensitivity({ adsMultiplier: value })}
                />
                <RangeControl
                  label="Field of view (HFOV)"
                  value={sensitivity.fov}
                  valueLabel={`${sensitivity.fov}°`}
                  min={75}
                  max={120}
                  step={1}
                  onChange={(value) => updateSensitivity({ fov: value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-line pt-5 sm:grid-cols-2">
                <Toggle
                  checked={sensitivity.rawInput}
                  onChange={(value) => updateSensitivity({ rawInput: value })}
                  label="Raw mouse input"
                  description="Requests unadjustedMovement in Pointer Lock"
                />
                <Toggle
                  checked={sensitivity.mouseSmoothing}
                  onChange={(value) => updateSensitivity({ mouseSmoothing: value })}
                  label="Mouse smoothing"
                  description="Interpolates jitter — off recommended for FPS"
                />
              </div>
            </div>
          </div>

          <div className="space-y-5 xl:col-span-5">
            <div className="panel">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-base font-medium text-ink">Pro presets</h2>
                <span className="mono text-[8.5px] uppercase tracking-[0.1em] text-faint">1-click apply</span>
              </div>
              <div className="space-y-1.5 p-3">
                {SENSITIVITY_PRESETS.map((preset) => {
                  const isActive =
                    sensitivity.dpi === preset.dpi &&
                    Number(sensitivity.sensitivity) === Number(preset.sensitivity);
                  return (
                    <button
                      key={preset.id}
                      onClick={() => updateSensitivity(preset)}
                      className={`group flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors ${
                        isActive
                          ? 'border-accent/35 bg-accent/[0.04]'
                          : 'border-transparent hover:border-line hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11.5px] font-medium text-ink">{preset.name}</span>
                          {isActive && <Badge tone="accent">Active</Badge>}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-faint">{preset.description}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="mono text-[11px] text-muted">
                          {preset.dpi} · {preset.sensitivity}
                        </div>
                        <div className="mono mt-0.5 text-[8.5px] uppercase tracking-[0.08em] text-faint">
                          {calculateEDPI(preset.dpi, preset.sensitivity)} eDPI
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="panel">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-display text-base font-medium text-ink">Saved setups</h2>
                <p className="mt-0.5 text-[10.5px] text-faint">Stored locally in this browser</p>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={configName}
                    onChange={(event) => setConfigName(event.target.value)}
                    placeholder="Setup name, e.g. rifle anchor"
                    className="field"
                  />
                  <Button variant="accent" size="md" onClick={handleSaveCustomConfig} className="shrink-0">
                    <Save className="h-3.5 w-3.5" strokeWidth={1.7} />
                    Save
                  </Button>
                </div>

                {savedConfigs.length === 0 ? (
                  <p className="py-4 text-center text-[10.5px] text-faint">
                    No saved setups yet. Calibrate, then save this configuration.
                  </p>
                ) : (
                  <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                    {savedConfigs.map((config) => (
                      <button
                        key={config.id}
                        onClick={() => updateSensitivity(config)}
                        className="flex w-full items-center justify-between gap-3 rounded-md border border-transparent px-2.5 py-2 text-left transition-colors hover:border-line hover:bg-white/[0.02]"
                      >
                        <span className="truncate text-[11px] text-muted">{config.name}</span>
                        <span className="mono shrink-0 text-[9.5px] text-faint">
                          {calculateEDPI(config.dpi, config.sensitivity)} eDPI
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="panel border-dashed p-5">
              <div className="eyebrow">Calibration note</div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Match the sensitivity you use in-game, not a pro&apos;s. Consistency beats optimum. If
                your cm/360° is under 20, expect to rely on wrist flicks; over 50 requires broader arm
                movement.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
