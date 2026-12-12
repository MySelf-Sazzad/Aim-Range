import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Crosshair,
  Gamepad2,
  Monitor,
  Play,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { GRAPHICS_PRESETS, ARENA_THEMES } from '../../game/core/GameEngine.js';
import { ENEMY_OUTLINE_COLORS } from '../../game/targets/BotController.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { DIFFICULTY_PRESETS, TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { calculateCmPer360, calculateEDPI } from '../../game/systems/SensitivitySystem.js';
import {
  Badge,
  Button,
  PageHeader,
  RangeControl,
  Segmented,
  Toggle,
} from '../../components/ui/index.jsx';

function PanelHeading({ icon: Icon, title, description, action }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-3.5 w-3.5 text-faint" strokeWidth={1.7} />
        <div>
          <h2 className="font-display text-base font-medium text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[10.5px] text-faint">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function SelectField({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="eyebrow mb-1.5 block">{label}</span>
      <select value={value} onChange={onChange} className="field">
        {children}
      </select>
    </label>
  );
}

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
        <PageHeader
          eyebrow="System / preferences"
          title="Platform settings."
          description="Output, input, audio, and default range behaviour. Settings persist locally and sync to your profile when signed in."
          actions={<Badge tone="neutral">Auto-saved</Badge>}
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="panel xl:col-span-7">
            <PanelHeading
              icon={Monitor}
              title="Graphics & performance"
              description="Rendering load on the 3D range"
            />
            <div className="space-y-5 p-5">
              <div>
                <div className="eyebrow mb-2">Quality preset</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {Object.values(GRAPHICS_PRESETS).map((preset) => {
                    const active = graphics.quality === preset.id;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => updateGraphics({ quality: preset.id })}
                        className={`rounded-lg border py-2.5 text-[11px] font-medium capitalize transition-colors ${
                          active
                            ? 'border-accent/45 bg-accent/[0.06] text-ink'
                            : 'border-line bg-black/15 text-faint hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {preset.id}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-faint">
                  Use <span className="text-muted">Low</span> on integrated graphics or laptops to disable
                  shadow maps and reduce fill load for a stable frame rate.
                </p>
              </div>

              <RangeControl
                label="Render resolution scale"
                value={graphics.resolutionScale}
                valueLabel={`${Math.round(graphics.resolutionScale * 100)}%`}
                min={0.5}
                max={1.25}
                step={0.05}
                onChange={(value) => updateGraphics({ resolutionScale: value })}
                hint="Lower values improve frame rate at the cost of sharpness."
              />

              <div className="space-y-2 border-t border-line pt-4">
                <Toggle
                  checked={graphics.showFps}
                  onChange={(value) => updateGraphics({ showFps: value })}
                  label="In-range FPS counter"
                  description="Real-time frame rate and quality preset overlay"
                />
                <Toggle
                  checked={graphics.vsyncNote}
                  onChange={(value) => updateGraphics({ vsyncNote: value })}
                  label="Frame pacing note"
                  description="Browsers synchronize requestAnimationFrame to the display refresh rate"
                />
              </div>
            </div>
          </div>

          <div className="panel xl:col-span-5">
            <PanelHeading
              icon={Volume2}
              title="Audio mixer"
              description="Synthesized weapon and UI channels"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    AudioManager.init();
                    AudioManager.playWeaponFire('vandal');
                    setTimeout(() => AudioManager.playHit(true), 160);
                  }}
                >
                  <Play className="h-3 w-3" />
                  Test
                </Button>
              }
            />
            <div className="space-y-4 p-5">
              {[
                { key: 'masterVolume', label: 'Master' },
                { key: 'weaponVolume', label: 'Weapons & reload' },
                { key: 'environmentVolume', label: 'Hit & headshot feedback' },
                { key: 'uiVolume', label: 'Interface & countdown' },
              ].map((channel) => (
                <RangeControl
                  key={channel.key}
                  label={channel.label}
                  value={audio[channel.key] ?? 0.7}
                  valueLabel={`${Math.round((audio[channel.key] ?? 0.7) * 100)}%`}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(value) => updateAudio({ [channel.key]: value })}
                />
              ))}
              <div className="border-t border-line pt-4">
                <Toggle
                  checked={Boolean(audio.muted)}
                  onChange={(value) => updateAudio({ muted: value })}
                  label="Mute all audio"
                  description="Silences every channel without changing levels"
                />
              </div>
            </div>
          </div>

          <div className="panel xl:col-span-8">
            <PanelHeading
              icon={Gamepad2}
              title="Gameplay defaults"
              description="Applied when a new range session starts"
            />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <SelectField
                label="Default weapon"
                value={gameplay.defaultWeapon}
                onChange={(event) => updateGameplay({ defaultWeapon: event.target.value })}
              >
                {WEAPON_LIST.map((weapon) => (
                  <option key={weapon.id} value={weapon.id}>
                    {weapon.name}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label="Default drill"
                value={gameplay.defaultMode}
                onChange={(event) => updateGameplay({ defaultMode: event.target.value })}
              >
                {TRAINING_MODE_LIST.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {mode.name}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label="Default difficulty"
                value={gameplay.defaultDifficulty}
                onChange={(event) => updateGameplay({ defaultDifficulty: event.target.value })}
              >
                {Object.values(DIFFICULTY_PRESETS).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </SelectField>

              <label className="block">
                <span className="eyebrow mb-1.5 block">Default duration</span>
                <div className="relative">
                  <input
                    type="number"
                    min={15}
                    max={180}
                    step={15}
                    value={gameplay.defaultDuration}
                    onChange={(event) => updateGameplay({ defaultDuration: Number(event.target.value) || 60 })}
                    className="field mono pr-8"
                  />
                  <span className="mono pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-faint">
                    sec
                  </span>
                </div>
              </label>

              <div>
                <div className="eyebrow mb-1.5">Target outline</div>
                <div className="grid grid-cols-4 gap-1">
                  {Object.values(ENEMY_OUTLINE_COLORS).map((color) => {
                    const active = (gameplay.enemyOutlineColor || 'red') === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => updateGameplay({ enemyOutlineColor: color.id })}
                        className={`flex items-center justify-center gap-1.5 rounded-md border py-2 text-[10px] transition-colors ${
                          active
                            ? 'border-line-strong bg-white/[0.05] text-ink'
                            : 'border-line bg-black/15 text-faint hover:text-ink'
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color.hex }} />
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <SelectField
                label="Range theme"
                value={gameplay.arenaTheme || 'aimlab-studio'}
                onChange={(event) => updateGameplay({ arenaTheme: event.target.value })}
              >
                {Object.values(ARENA_THEMES).map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-line p-5 sm:grid-cols-2">
              <Toggle
                checked={gameplay.requireReload ?? true}
                onChange={(value) => updateGameplay({ requireReload: value })}
                label="Magazine & reload"
                description={
                  (gameplay.requireReload ?? true)
                    ? 'Normal magazine limit with reload timing'
                    : 'Unlimited fire without reload'
                }
              />

              <Toggle
                checked={activeCrosshair.movementError}
                onChange={(value) => saveCrosshairProfile({ ...activeCrosshair, movementError: value }, true)}
                label="Crosshair movement error"
                description={
                  activeCrosshair.movementError
                    ? 'Reticle expands while moving'
                    : 'Reticle stays fixed while moving'
                }
              />

              <Toggle
                checked={Boolean(gameplay.minimalHud)}
                onChange={(value) => updateGameplay({ minimalHud: value })}
                label="Start with minimal HUD"
                description="Hides telemetry panels in the 3D range"
              />

              <div className="rounded-lg border border-line bg-black/20 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] font-medium text-ink">Target distance</span>
                  <Segmented
                    size="sm"
                    options={[
                      { id: 'dynamic', label: 'Mixed' },
                      { id: 'fixed', label: 'Fixed' },
                    ]}
                    value={gameplay.targetDistanceMode || 'dynamic'}
                    onChange={(value) => updateGameplay({ targetDistanceMode: value })}
                  />
                </div>
                {gameplay.targetDistanceMode === 'fixed' && (
                  <div className="mt-2.5">
                    <RangeControl
                      label="Range to target"
                      value={gameplay.targetDistanceMeters || 18}
                      valueLabel={`${gameplay.targetDistanceMeters || 18} m`}
                      min={5}
                      max={50}
                      step={1}
                      onChange={(value) =>
                        updateGameplay({ targetDistanceMode: 'fixed', targetDistanceMeters: value })
                      }
                    />
                  </div>
                )}
                {gameplay.targetDistanceMode !== 'fixed' && (
                  <p className="mt-1 text-[10px] text-faint">Targets spawn at varied depths between 8–30 m.</p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6 xl:col-span-4">
            <div className="panel">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-display text-base font-medium text-ink">Calibration shortcuts</h2>
                <p className="mt-0.5 text-[10.5px] text-faint">Your active input profile</p>
              </div>
              <div className="divide-y divide-line">
                <Link to="/sensitivity" className="group flex items-center justify-between gap-3 p-4 transition-colors hover:bg-white/[0.02]">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3 w-3 text-faint" strokeWidth={1.7} />
                      <span className="text-[11px] font-medium text-ink">Mouse & sensitivity</span>
                    </div>
                    <div className="mono mt-1 text-[9.5px] text-faint">
                      {sensitivity.dpi} DPI · {sensitivity.sensitivity} · {edpi} eDPI · {cm360} cm
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" strokeWidth={1.6} />
                </Link>
                <Link to="/crosshair" className="group flex items-center justify-between gap-3 p-4 transition-colors hover:bg-white/[0.02]">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Crosshair className="h-3 w-3 text-faint" strokeWidth={1.7} />
                      <span className="text-[11px] font-medium text-ink">Crosshair studio</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[9.5px] text-faint">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: activeCrosshair.color }} />
                      {activeCrosshair.name}
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" strokeWidth={1.6} />
                </Link>
              </div>
            </div>

            <div className="panel">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-display text-base font-medium text-ink">Range inputs</h2>
                <p className="mt-0.5 text-[10.5px] text-faint">Keyboard & pointer reference</p>
              </div>
              <dl className="space-y-2.5 p-5">
                {[
                  { action: 'Lock pointer / start', keys: 'Click' },
                  { action: 'Switch weapon', keys: '1 – 4' },
                  { action: 'Reload', keys: 'R' },
                  { action: 'Toggle HUD', keys: 'H' },
                  { action: 'Pause / release cursor', keys: 'Esc' },
                ].map((row) => (
                  <div key={row.action} className="flex items-center justify-between gap-3">
                    <dt className="text-[10.5px] text-faint">{row.action}</dt>
                    <dd className="kbd">{row.keys}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
