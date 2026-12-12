import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Crosshair, Play, Sliders } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { DIFFICULTY_PRESETS, TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { ENEMY_OUTLINE_COLORS } from '../../game/targets/BotController.js';
import { ARENA_THEMES } from '../../game/core/GameEngine.js';
import { calculateEDPI } from '../../game/systems/SensitivitySystem.js';
import { useApp } from '../../context/AppContext.jsx';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { Badge, Button, PageHeader, RangeControl, Segmented } from '../../components/ui/index.jsx';

export function TrainingSelectPage() {
  const { gameplay, updateGameplay, sensitivity } = useApp();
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

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const selectedWeapon = WEAPON_LIST.find((weapon) => weapon.id === weaponId) || WEAPON_LIST[0];

  const handleSelectMode = (nextMode) => {
    AudioManager.playMenuClick();
    setSelectedModeId(nextMode.id);
    setWeaponId(nextMode.recommendedWeapon || weaponId);
    setCustomParams({
      duration: nextMode.defaults.duration,
      targetSize: nextMode.defaults.targetSize,
      targetSpeed: nextMode.defaults.targetSpeed,
      spawnInterval: nextMode.defaults.spawnInterval,
      targetCount: nextMode.defaults.targetCount,
      botSpeed: nextMode.defaults.botSpeed,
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
      <div className="space-y-6 pb-24 xl:pb-0">
        <PageHeader
          eyebrow="Training / configuration"
          title="Drill configuration"
          description={`Select one of ${TRAINING_MODE_LIST.length} measured scenarios, set the loadout and difficulty, then enter the 3D range. Every run is recorded.`}
          actions={
            <span className="mono hidden items-center gap-2 text-[9px] uppercase tracking-[0.12em] text-faint sm:flex">
              <span className="h-1 w-1 rounded-full bg-accent" />
              Pointer lock required
            </span>
          }
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">Drill catalog / {String(TRAINING_MODE_LIST.length).padStart(2, '0')} scenarios</span>
              <span className="mono text-[9px] uppercase tracking-[0.1em] text-faint">
                Selected / {String(mode.number).padStart(2, '0')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TRAINING_MODE_LIST.map((item) => {
                const active = item.id === selectedModeId;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectMode(item)}
                    className={`group relative flex h-full flex-col rounded-xl border p-4 text-left transition-colors ${
                      active
                        ? 'border-accent/45 bg-accent/[0.035]'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    {active && (
                      <span className="absolute bottom-4 left-0 top-4 w-[2px] rounded-full bg-accent" />
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="mono text-[9px] tracking-[0.1em] text-faint">
                          {String(item.number).padStart(2, '0')}
                        </span>
                        <span className={`mono text-[8.5px] uppercase tracking-[0.12em] ${active ? 'text-accent' : 'text-faint'}`}>
                          {item.category}
                        </span>
                      </div>
                      <span
                        className={`grid h-4 w-4 place-items-center rounded-full border transition-colors ${
                          active ? 'border-accent bg-accent' : 'border-line-strong group-hover:border-faint'
                        }`}
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-void" />}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-[17px] font-medium tracking-[-0.015em] text-ink">
                      {item.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-[11px] leading-relaxed text-muted">
                      {item.description}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                      <span className="mono text-[8px] uppercase tracking-[0.12em] text-faint">
                        {item.isTracking ? 'Tracking' : item.usesBots ? 'Bot targets' : 'Static targets'}
                      </span>
                      <span className={`text-[10px] font-medium ${active ? 'text-accent' : 'text-faint group-hover:text-muted'}`}>
                        {active ? 'Selected' : 'Configure'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-4">
            <div className="panel sticky top-24 overflow-hidden">
              <div className="border-b border-line p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="eyebrow">Session brief</span>
                  <Badge tone={difficulty === 'custom' ? 'warn' : 'neutral'}>{difficulty}</Badge>
                </div>
                <h2 className="mt-2.5 font-display text-[22px] font-medium leading-tight tracking-[-0.02em] text-ink">
                  {mode.name}
                </h2>
                <p className="mono mt-1.5 text-[9px] uppercase tracking-[0.11em] text-faint">
                  Mode {String(mode.number).padStart(2, '0')} / {mode.category}
                </p>
              </div>

              <div className="divide-y divide-line">
                <div className="p-5">
                  <div className="eyebrow mb-2.5">Loadout</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WEAPON_LIST.map((weapon) => {
                      const active = weaponId === weapon.id;
                      return (
                        <button
                          key={weapon.id}
                          type="button"
                          onClick={() => setWeaponId(weapon.id)}
                          className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                            active
                              ? 'border-accent/45 bg-accent/[0.06]'
                              : 'border-line bg-black/15 hover:border-line-strong'
                          }`}
                        >
                          <span
                            className={`block text-[11.5px] font-medium ${active ? 'text-ink' : 'text-muted'}`}
                          >
                            {weapon.name}
                          </span>
                          <span className="mt-0.5 block text-[9px] text-faint">{weapon.firingModeLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="eyebrow">Difficulty</span>
                    <span className="mono text-[8.5px] uppercase tracking-[0.1em] text-faint">
                      {DIFFICULTY_PRESETS[difficulty]?.label || difficulty}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {Object.values(DIFFICULTY_PRESETS).map((preset) => {
                      const active = difficulty === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setDifficulty(preset.id)}
                          className={`rounded-md border py-1.5 text-[10px] font-medium transition-colors ${
                            active
                              ? 'border-accent bg-accent text-void'
                              : 'border-line bg-black/15 text-faint hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-end justify-between">
                    <span className="eyebrow">Duration</span>
                    <span className="mono text-xl font-medium leading-none text-ink">
                      {customParams.duration}
                      <span className="ml-0.5 text-[10px] text-faint">s</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="180"
                    step="15"
                    value={customParams.duration}
                    onChange={(event) =>
                      setCustomParams((previous) => ({ ...previous, duration: Number(event.target.value) }))
                    }
                    className="range mt-2"
                  />
                  <div className="mono flex justify-between text-[8px] uppercase tracking-[0.1em] text-faint">
                    <span>15s</span>
                    <span>180s</span>
                  </div>
                </div>

                {difficulty === 'custom' && (
                  <div className="space-y-4 bg-black/15 p-5">
                    <div className="flex items-center gap-2">
                      <Sliders className="h-3.5 w-3.5 text-warn" strokeWidth={1.7} />
                      <span className="eyebrow text-warn">Custom parameters</span>
                    </div>
                    <RangeControl
                      label="Target size"
                      value={customParams.targetSize}
                      valueLabel={`${customParams.targetSize}×`}
                      min={0.15}
                      max={1.5}
                      step={0.05}
                      onChange={(value) => setCustomParams((previous) => ({ ...previous, targetSize: value }))}
                    />
                    <RangeControl
                      label={mode.usesBots ? 'Bot speed' : 'Target speed'}
                      value={mode.usesBots ? customParams.botSpeed : customParams.targetSpeed}
                      valueLabel={`${(mode.usesBots ? customParams.botSpeed : customParams.targetSpeed).toFixed(1)} m/s`}
                      min={0}
                      max={8}
                      step={0.2}
                      onChange={(value) =>
                        setCustomParams((previous) => ({
                          ...previous,
                          targetSpeed: value,
                          botSpeed: value,
                        }))
                      }
                    />
                    <RangeControl
                      label="Spawn interval"
                      value={customParams.spawnInterval}
                      valueLabel={`${customParams.spawnInterval}s`}
                      min={0.05}
                      max={2}
                      step={0.05}
                      onChange={(value) =>
                        setCustomParams((previous) => ({ ...previous, spawnInterval: value }))
                      }
                    />
                    <RangeControl
                      label="Active targets"
                      value={customParams.targetCount}
                      min={1}
                      max={8}
                      step={1}
                      onChange={(value) =>
                        setCustomParams((previous) => ({ ...previous, targetCount: value }))
                      }
                    />
                  </div>
                )}

                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between p-5 transition-colors hover:bg-white/[0.015]">
                    <div>
                      <span className="eyebrow">Range environment</span>
                      <p className="mt-1 text-[10.5px] text-faint">Targets, theme, distance, reload</p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-faint transition-transform group-open:rotate-180" strokeWidth={1.6} />
                  </summary>

                  <div className="space-y-4 border-t border-line p-5">
                    <div>
                      <div className="eyebrow mb-2">Target outline</div>
                      <div className="grid grid-cols-4 gap-1">
                        {Object.values(ENEMY_OUTLINE_COLORS).map((color) => {
                          const active = (gameplay.enemyOutlineColor || 'red') === color.id;
                          return (
                            <button
                              key={color.id}
                              type="button"
                              onClick={() => updateGameplay({ enemyOutlineColor: color.id })}
                              className={`flex flex-col items-center gap-1.5 rounded-md border py-2 transition-colors ${
                                active
                                  ? 'border-line-strong bg-white/[0.05]'
                                  : 'border-line bg-black/15 hover:border-line-strong'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: color.hex }}
                              />
                              <span className={`text-[8.5px] ${active ? 'text-ink' : 'text-faint'}`}>
                                {color.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="eyebrow mb-2 block">Range theme</label>
                      <select
                        value={gameplay.arenaTheme || 'aimlab-studio'}
                        onChange={(event) => updateGameplay({ arenaTheme: event.target.value })}
                        className="field"
                      >
                        {Object.values(ARENA_THEMES).map((theme) => (
                          <option key={theme.id} value={theme.id}>
                            {theme.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="eyebrow">Target distance</span>
                        <Segmented
                          size="sm"
                          options={[
                            { id: 'dynamic', label: 'Mixed' },
                            { id: 'fixed', label: `${gameplay.targetDistanceMeters || 18}m` },
                          ]}
                          value={gameplay.targetDistanceMode || 'dynamic'}
                          onChange={(value) => updateGameplay({ targetDistanceMode: value })}
                        />
                      </div>
                      {gameplay.targetDistanceMode === 'fixed' && (
                        <input
                          type="range"
                          min="5"
                          max="50"
                          step="1"
                          value={gameplay.targetDistanceMeters || 18}
                          onChange={(event) =>
                            updateGameplay({
                              targetDistanceMode: 'fixed',
                              targetDistanceMeters: Number(event.target.value),
                            })
                          }
                          className="range"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                      <div>
                        <div className="text-[11.5px] font-medium text-ink">Magazine reload</div>
                        <div className="mt-0.5 text-[10px] text-faint">
                          {(gameplay.requireReload ?? true) ? 'Normal magazine cycle' : 'Unlimited fire'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateGameplay({ requireReload: !(gameplay.requireReload ?? true) })}
                        className={`rounded-md border px-3 py-1.5 text-[10.5px] font-semibold transition-colors ${
                          (gameplay.requireReload ?? true)
                            ? 'border-line-strong bg-white/[0.05] text-ink'
                            : 'border-accent/40 bg-accent/[0.08] text-accent'
                        }`}
                      >
                        {(gameplay.requireReload ?? true) ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                </details>
              </div>

              <div className="border-t border-line p-5">
                <Button variant="accent" size="lg" onClick={handleLaunch} className="w-full">
                  <Play className="h-4 w-4 fill-current" />
                  Enter 3D arena
                </Button>
                <div className="mono mt-3 flex items-center justify-between text-[8.5px] uppercase tracking-[0.1em] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <Crosshair className="h-3 w-3" strokeWidth={1.7} />
                    Active crosshair
                  </span>
                  <span>{edpi} eDPI</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-void/95 px-4 py-3 backdrop-blur-xl xl:hidden">
          <div className="mx-auto flex max-w-[720px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="mono text-[8.5px] tracking-[0.1em] text-faint">
                  {String(mode.number).padStart(2, '0')}
                </span>
                <span className="truncate text-[12px] font-medium text-ink">{mode.shortName}</span>
                <span className="mono rounded border border-line px-1 py-px text-[8px] uppercase tracking-[0.08em] text-faint">
                  {difficulty}
                </span>
              </div>
              <div className="mono mt-0.5 text-[8.5px] uppercase tracking-[0.08em] text-faint">
                {selectedWeapon?.name} · {customParams.duration}s · {edpi} eDPI
              </div>
            </div>
            <Button variant="accent" size="md" onClick={handleLaunch} className="shrink-0">
              <Play className="h-3.5 w-3.5 fill-current" />
              Enter arena
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
