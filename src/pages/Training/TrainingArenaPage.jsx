import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Eye,
  EyeOff,
  LogOut,
  Sliders,
  Volume2,
  Monitor,
  Crosshair as CrosshairIcon,
} from 'lucide-react';
import { GameEngine, GRAPHICS_PRESETS, ARENA_THEMES } from '../../game/core/GameEngine.js';
import { ENEMY_OUTLINE_COLORS } from '../../game/targets/BotController.js';
import { TRAINING_MODES, TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST } from '../../game/weapons/WeaponConfig.js';
import { calculateCmPer360, calculateEDPI } from '../../game/systems/SensitivitySystem.js';
import { CrosshairRenderer } from '../../components/Crosshair/CrosshairRenderer.jsx';
import { ResultsModal } from '../../components/ScoreBoard/ResultsModal.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { pingVisitorActivity } from '../../services/analytics.js';
import { Badge, Button, RangeControl, Segmented } from '../../components/ui/index.jsx';

function HudLabel({ children }) {
  return <span className="mono text-[8px] uppercase tracking-[0.16em] text-faint">{children}</span>;
}

export function TrainingArenaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    sensitivity,
    updateSensitivity,
    activeCrosshair,
    crosshairProfiles,
    selectCrosshairProfile,
    saveCrosshairProfile,
    audio,
    updateAudio,
    graphics,
    updateGraphics,
    gameplay,
    updateGameplay,
    sessions,
    recordCompletedSession,
  } = useApp();

  const initialMode = searchParams.get('mode') || gameplay.defaultMode || 'static';
  const initialDiff = searchParams.get('difficulty') || gameplay.defaultDifficulty || 'normal';
  const initialWeapon = searchParams.get('weapon') || gameplay.defaultWeapon || 'vandal';
  const initialDuration = Number(searchParams.get('duration')) || undefined;
  const initialSize = searchParams.get('size') ? Number(searchParams.get('size')) : undefined;
  const initialSpeed = searchParams.get('speed') ? Number(searchParams.get('speed')) : undefined;
  const initialInterval = searchParams.get('interval') ? Number(searchParams.get('interval')) : undefined;
  const initialCount = searchParams.get('count') ? Number(searchParams.get('count')) : undefined;
  const initialBotSpeed = searchParams.get('botSpeed') ? Number(searchParams.get('botSpeed')) : undefined;

  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const crosshairRef = useRef(null);
  const crosshairCfgRef = useRef(activeCrosshair);

  const [isLocked, setIsLocked] = useState(false);
  const [minimalHud, setMinimalHud] = useState(Boolean(gameplay.minimalHud));
  const [fps, setFps] = useState(60);
  const [completedResult, setCompletedResult] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [hud, setHud] = useState({
    phase: 'countdown',
    countdown: 3,
    timeRemaining: initialDuration || 60,
    modeId: initialMode,
    modeName: TRAINING_MODES[initialMode]?.name || 'Static Target Training',
    difficulty: initialDiff,
    weaponId: initialWeapon,
    weaponName: 'Vandal',
    ammo: 25,
    magazineSize: 25,
    isReloading: false,
    reloadProgress: 0,
    score: 0,
    accuracy: 0,
    totalShots: 0,
    totalHits: 0,
    totalMisses: 0,
    headshots: 0,
  });

  useEffect(() => {
    crosshairCfgRef.current = activeCrosshair;
    if (crosshairRef.current && engineRef.current?.weaponManager) {
      const px = engineRef.current.weaponManager.getCrosshairErrorPx(
        0,
        activeCrosshair.movementError,
        activeCrosshair.firingError
      );
      crosshairRef.current.setError(px);
    }
  }, [activeCrosshair]);

  useEffect(() => {
    if (hud.phase === 'paused' || hud.phase === 'finished') {
      crosshairRef.current?.setError(0);
      crosshairRef.current?.setKickOffset?.(0, 0);
    }
  }, [hud.phase]);

  // Previous stats for comparison. Captured from the pre-completion snapshot
  // when a run ends, because the live `sessions` list already contains it.
  const sessionsRef = useRef(sessions);
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  // Mount Three.js GameEngine once
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new GameEngine(containerRef.current, {
      onPointerLockChange: (locked) => setIsLocked(locked),
      onFpsUpdate: (val) => setFps(val),
      onHudUpdate: (snapshot) => setHud(snapshot),
      onToggleMinimalHud: () => setMinimalHud((v) => !v),
      onCrosshairSpread: (recoil, moveRatio) => {
        if (!crosshairRef.current) return;
        const cfg = crosshairCfgRef.current;
        const px = recoil.getCrosshairErrorPx(moveRatio, cfg.movementError, cfg.firingError);
        crosshairRef.current.setError(px);
        const kick = recoil.getCrosshairKickOffset?.();
        crosshairRef.current.setKickOffset?.(kick?.xPx || 0, kick?.yPx || 0);
      },
      onTrainingComplete: async (summary) => {
        const priorModeSessions = sessionsRef.current.filter((s) => s.modeId === summary.modeId);
        const priorBest = priorModeSessions.reduce(
          (max, s) => Math.max(max, Number(s.score || 0)),
          0
        );
        setCompletedResult({
          ...summary,
          priorBest,
          priorAttempt: priorModeSessions[0] || null,
        });
        pingVisitorActivity({
          page: '/arena',
          isPlaying: false,
          modeId: summary.modeId,
          weaponId: summary.weaponId,
          eventType: 'play_complete',
        });
        setSaveStatus('Saving session...');
        const res = await recordCompletedSession(summary);
        if (res.savedToServer) {
          setSaveStatus('Synced to profile & leaderboard');
        } else if (res.isGuest) {
          setSaveStatus('Saved locally (Guest Mode)');
        } else {
          setSaveStatus(res.error ? `Local only: ${res.error}` : 'Saved locally');
        }
      },
    });

    engineRef.current = engine;

    const customOverrides = {};
    if (initialDuration) customOverrides.duration = initialDuration;
    if (initialSize) customOverrides.targetSize = initialSize;
    if (initialSpeed) customOverrides.targetSpeed = initialSpeed;
    if (initialInterval) customOverrides.spawnInterval = initialInterval;
    if (initialCount) customOverrides.targetCount = initialCount;
    if (initialBotSpeed) customOverrides.botSpeed = initialBotSpeed;
    customOverrides.targetDistanceMode = gameplay.targetDistanceMode || 'dynamic';
    customOverrides.targetDistanceMeters = gameplay.targetDistanceMeters || 18;

    engine.applySensitivitySettings(sensitivity);
    engine.applyGraphicsSettings(graphics.quality, graphics.resolutionScale);
    engine.applyArenaTheme(gameplay.arenaTheme || 'aimlab-studio');
    engine.applyEnemyOutlineColor(gameplay.enemyOutlineColor || 'red');
    engine.applyRequireReload(gameplay.requireReload ?? true);
    engine.configureSession({
      modeId: initialMode,
      difficulty: initialDiff,
      customSettings: customOverrides,
      weaponId: initialWeapon,
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live sync sensitivity, graphics, arena theme, bot outline color, reload, and distance into running engine
  useEffect(() => {
    engineRef.current?.applySensitivitySettings(sensitivity);
  }, [sensitivity]);

  useEffect(() => {
    engineRef.current?.applyGraphicsSettings(graphics.quality, graphics.resolutionScale);
  }, [graphics.quality, graphics.resolutionScale]);

  useEffect(() => {
    engineRef.current?.applyArenaTheme(gameplay.arenaTheme || 'aimlab-studio');
  }, [gameplay.arenaTheme]);

  useEffect(() => {
    engineRef.current?.applyEnemyOutlineColor(gameplay.enemyOutlineColor || 'red');
  }, [gameplay.enemyOutlineColor]);

  useEffect(() => {
    engineRef.current?.applyRequireReload(gameplay.requireReload ?? true);
  }, [gameplay.requireReload]);

  useEffect(() => {
    engineRef.current?.applyTargetDistance(
      gameplay.targetDistanceMode || 'dynamic',
      gameplay.targetDistanceMeters || 18
    );
  }, [gameplay.targetDistanceMode, gameplay.targetDistanceMeters]);

  // Report arena presence, and count a drill only when the countdown hands
  // off to live play (resuming from a pause must not create a new drill).
  const previousPhaseRef = useRef(hud.phase);
  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    previousPhaseRef.current = hud.phase;

    if (hud.phase === 'playing' && previousPhase === 'countdown') {
      pingVisitorActivity({
        page: '/arena',
        isPlaying: true,
        modeId: hud.modeId,
        weaponId: hud.weaponId,
        eventType: 'play_start',
      });
    }

    const sendHeartbeat = () => {
      pingVisitorActivity({
        page: '/arena',
        isPlaying: hud.phase === 'playing',
        modeId: hud.modeId,
        weaponId: hud.weaponId,
        eventType: 'heartbeat',
      });
    };

    sendHeartbeat();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') sendHeartbeat();
    }, 30_000);

    return () => clearInterval(timer);
  }, [hud.phase, hud.modeId, hud.weaponId]);

  const handleResumeOrStart = () => {
    setCompletedResult(null);
    engineRef.current?.startTraining();
  };

  const handleRestart = () => {
    setCompletedResult(null);
    engineRef.current?.restartTraining();
  };

  const handleSwitchModeQuick = (nextModeId) => {
    setCompletedResult(null);
    setSearchParams({ mode: nextModeId, difficulty: hud.difficulty, weapon: hud.weaponId });
    engineRef.current?.configureSession({
      modeId: nextModeId,
      difficulty: hud.difficulty,
      customSettings: {
        targetDistanceMode: gameplay.targetDistanceMode || 'dynamic',
        targetDistanceMeters: gameplay.targetDistanceMeters || 18,
      },
      weaponId: hud.weaponId,
    });
  };

  const handleSelectWeaponQuick = (wId) => {
    engineRef.current?.selectWeapon(wId);
  };

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const cm360 = calculateCmPer360(sensitivity.dpi, sensitivity.sensitivity);

  const phaseLabel = hud.phase === 'paused' ? 'Paused' : hud.phase === 'playing' ? 'Live' : hud.phase === 'finished' ? 'Complete' : 'Ready';

  return (
    <div className="relative h-screen w-screen select-none overflow-hidden bg-[#0a0b09] text-ink">
      {/* Three.js Canvas Mount */}
      <div
        ref={containerRef}
        onClick={() => {
          if (!isLocked && !completedResult) {
            handleResumeOrStart();
          }
        }}
        className="h-full w-full cursor-crosshair"
      />

      {/* Center Crosshair */}
      {!completedResult && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <CrosshairRenderer ref={crosshairRef} config={activeCrosshair} />
        </div>
      )}

      {/* Top Gameplay HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4">
        <div className="flex flex-col gap-2">
          {!minimalHud && (
            <div className="rounded-lg border border-white/10 bg-black/55 px-3.5 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-accent animate-pulse-soft" />
                <HudLabel>{phaseLabel} drill</HudLabel>
              </div>
              <div className="mt-1 font-display text-[15px] font-medium leading-tight text-white">
                {hud.modeName}
              </div>
              <div className="mono mt-1 text-[8px] uppercase tracking-[0.14em] text-white/40">
                {hud.difficulty} · {hud.modeId}
              </div>
            </div>
          )}
          {graphics.showFps && (
            <div className="mono inline-flex w-fit items-center gap-2 rounded border border-white/10 bg-black/55 px-2.5 py-1 text-[9px] tracking-[0.08em] text-white/50 backdrop-blur-md">
              <span className="text-accent">{fps}</span> FPS
              <span className="h-2.5 w-px bg-white/15" />
              <span className="uppercase">{graphics.quality}</span>
            </div>
          )}
        </div>

        <div className="flex items-stretch divide-x divide-white/10 rounded-lg border border-white/12 bg-black/60 backdrop-blur-md">
          <div className="px-4 py-2 text-center">
            <HudLabel>Score</HudLabel>
            <div className="mono mt-0.5 text-[22px] font-medium leading-none text-accent">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="px-4 py-2 text-center">
            <HudLabel>Time</HudLabel>
            <div className="mono mt-0.5 text-[22px] font-medium leading-none text-white">
              {hud.timeRemaining}
              <span className="text-[10px] text-white/35">s</span>
            </div>
          </div>
          {!minimalHud && (
            <div className="px-4 py-2 text-center">
              <HudLabel>Accuracy</HudLabel>
              <div className="mono mt-0.5 text-[22px] font-medium leading-none text-white">
                {hud.accuracy}
                <span className="text-[10px] text-white/35">%</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          {!minimalHud && (
            <div className="flex items-center gap-4 rounded-lg border border-white/10 bg-black/55 px-3.5 py-2 backdrop-blur-md">
              {[
                { label: 'Hits', value: hud.totalHits, tone: 'text-white' },
                { label: 'Miss', value: hud.totalMisses, tone: 'text-white/45' },
                { label: 'HS', value: hud.headshots, tone: 'text-accent' },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <HudLabel>{stat.label}</HudLabel>
                  <div className={`mono mt-0.5 text-[13px] font-medium ${stat.tone}`}>{stat.value}</div>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setMinimalHud((v) => !v)}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded border border-white/12 bg-black/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.12em] text-white/45 backdrop-blur-md transition-colors hover:text-white"
          >
            {minimalHud ? <Eye className="h-3 w-3" strokeWidth={1.7} /> : <EyeOff className="h-3 w-3" strokeWidth={1.7} />}
            HUD
          </button>
        </div>
      </div>

      {/* Countdown Overlay */}
      {isLocked && hud.phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="text-center">
            <div className="mono text-[9px] uppercase tracking-[0.32em] text-accent">Prepare</div>
            <div className="mono mt-2 text-[96px] font-medium leading-none tracking-[-0.06em] text-white drop-shadow-[0_0_30px_rgba(0,0,0,0.8)]">
              {hud.countdown > 0 ? hud.countdown : 'GO'}
            </div>
            <div className="mono mt-3 text-[9px] uppercase tracking-[0.2em] text-white/35">
              Click to fire · lock is active
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD: Weapon & Ammo */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-4">
        {!minimalHud ? (
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/55 p-1.5 backdrop-blur-md">
            {WEAPON_LIST.map((w, idx) => {
              const active = hud.weaponId === w.id;
              return (
                <div
                  key={w.id}
                  className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[10.5px] font-medium transition-colors ${
                    active
                      ? 'bg-white/[0.09] text-white'
                      : 'text-white/35'
                  }`}
                >
                  <span className="mono text-[8px] text-white/25">{idx + 1}</span>
                  {w.name}
                  {active && <span className="h-1 w-1 rounded-full bg-accent" />}
                </div>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="min-w-[180px] rounded-lg border border-white/12 bg-black/60 px-4 py-2.5 text-right backdrop-blur-md">
          <div className="flex items-center justify-between gap-4">
            <HudLabel>{hud.weaponName}</HudLabel>
            <span className="mono text-[8px] uppercase tracking-[0.14em] text-white/30">{hud.firingMode}</span>
          </div>
          {hud.isReloading ? (
            <div className="mt-2">
              <div className="mono flex items-center justify-between text-[8.5px] uppercase tracking-[0.1em] text-warn">
                <span>Reloading</span>
                <span>{Math.round(hud.reloadProgress * 100)}%</span>
              </div>
              <div className="mt-1 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-warn transition-all duration-75"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            </div>
          ) : hud.requireReload === false ? (
            <div className="mono mt-0.5 text-[24px] font-medium leading-none text-accent">
              ∞ <span className="text-[9px] uppercase tracking-[0.1em] text-white/35">Unlimited</span>
            </div>
          ) : (
            <div className="mono mt-0.5 text-[26px] font-medium leading-none text-white">
              {hud.ammo}
              <span className="text-[12px] text-white/30"> / {hud.magazineSize}</span>
            </div>
          )}
        </div>
      </div>

      {/* Pause / Start / Quick Settings Overlay when Pointer is Unlocked */}
      {!isLocked && !completedResult && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md">
          <div className="panel my-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden lg:grid-cols-12">
            {/* Left Column: Session Controls */}
            <div className="flex flex-col justify-between gap-6 border-b border-line p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={hud.phase === 'paused' ? 'warn' : 'accent'}>
                    {hud.phase === 'paused' ? 'Paused' : 'Standby'}
                  </Badge>
                  <span className="mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
                    {hud.difficulty} · {hud.timeRemaining}s
                  </span>
                </div>

                <h2 className="mt-4 font-display text-[30px] font-medium leading-[1.02] tracking-[-0.035em] text-ink">
                  {hud.modeName}
                </h2>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  {hud.phase === 'paused'
                    ? 'Pointer lock released. Resume to re-enter the range — your run timer is held.'
                    : 'Lock the pointer to enter first-person aiming. Press Esc at any time to pause.'}
                </p>

                <div className="mt-6 space-y-2">
                  <Button variant="accent" size="lg" onClick={handleResumeOrStart} className="w-full">
                    <Play className="h-4 w-4 fill-current" />
                    {hud.phase === 'paused' ? 'Resume session' : 'Lock mouse & start'}
                  </Button>
                  <Button variant="outline" size="lg" onClick={handleRestart} className="w-full">
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Restart session
                  </Button>
                  <Button variant="ghost" size="lg" onClick={() => navigate('/training')} className="w-full">
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
                    Exit range
                  </Button>
                </div>

                <div className="mono mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[8px] uppercase tracking-[0.1em] text-faint">
                  <span>Click · fire</span>
                  <span>R · reload</span>
                  <span>H · HUD</span>
                  <span>Esc · pause</span>
                </div>
              </div>

              <div>
                <div className="eyebrow mb-2">Equip weapon</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {WEAPON_LIST.map((w) => {
                    const active = hud.weaponId === w.id;
                    return (
                      <button
                        key={w.id}
                        onClick={() => handleSelectWeaponQuick(w.id)}
                        className={`rounded-md border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-accent/45 bg-accent/[0.06] text-ink'
                            : 'border-line bg-black/15 text-faint hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {w.name}
                        <span className="mono mt-0.5 block text-[8px] uppercase tracking-[0.08em] text-faint">
                          {w.firingModeLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Live In-Range Settings */}
            <div className="max-h-[75vh] overflow-y-auto lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
                <div className="flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                  <h3 className="font-display text-base font-medium text-ink">Range settings</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="eyebrow text-[8px]">Drill</span>
                  <select
                    value={hud.modeId}
                    onChange={(e) => handleSwitchModeQuick(e.target.value)}
                    className="field !w-auto !py-1.5 !text-[10.5px]"
                  >
                    {TRAINING_MODE_LIST.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-5 p-6">
                {/* Sensitivity quick tuning */}
                <div className="panel-inset p-4">
                  <RangeControl
                    label="In-game sensitivity"
                    value={sensitivity.sensitivity}
                    valueLabel={`${sensitivity.sensitivity} · ${edpi} eDPI · ${cm360} cm`}
                    min={0.05}
                    max={2.5}
                    step={0.01}
                    onChange={(value) => updateSensitivity({ sensitivity: value })}
                  />
                </div>

                {/* Crosshair Profile quick pick + Movement / Firing Error toggles */}
                <div className="panel-inset p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CrosshairIcon className="h-3.5 w-3.5 text-faint" strokeWidth={1.7} />
                      <span className="text-[11px] text-muted">Active crosshair</span>
                    </div>
                    <select
                      value={activeCrosshair.id}
                      onChange={(e) => selectCrosshairProfile(e.target.value)}
                      className="field !w-auto !py-1.5 !text-[10.5px]"
                    >
                      {crosshairProfiles.map((cp) => (
                        <option key={cp.id} value={cp.id}>
                          {cp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        saveCrosshairProfile(
                          { ...activeCrosshair, movementError: !activeCrosshair.movementError },
                          true
                        )
                      }
                      className={`flex items-center justify-between rounded border px-2.5 py-1.5 text-[10.5px] transition-colors ${
                        activeCrosshair.movementError
                          ? 'border-accent/40 bg-accent/[0.06] text-ink'
                          : 'border-line bg-black/15 text-faint'
                      }`}
                    >
                      <span>Movement error</span>
                      <span className="mono font-medium">{activeCrosshair.movementError ? 'On' : 'Off'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        saveCrosshairProfile(
                          { ...activeCrosshair, firingError: !activeCrosshair.firingError },
                          true
                        )
                      }
                      className={`flex items-center justify-between rounded border px-2.5 py-1.5 text-[10.5px] transition-colors ${
                        activeCrosshair.firingError
                          ? 'border-accent/40 bg-accent/[0.06] text-ink'
                          : 'border-line bg-black/15 text-faint'
                      }`}
                    >
                      <span>Firing error</span>
                      <span className="mono font-medium">{activeCrosshair.firingError ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Bot/Target Outline Color */}
                  <div className="panel-inset p-4">
                    <div className="eyebrow mb-2.5">Target outline</div>
                    <div className="grid grid-cols-2 gap-1">
                      {Object.values(ENEMY_OUTLINE_COLORS).map((c) => {
                        const selected = (gameplay.enemyOutlineColor || 'red') === c.id;
                        return (
                          <button
                            key={c.id}
                            onClick={() => updateGameplay({ enemyOutlineColor: c.id })}
                            className={`inline-flex items-center gap-1.5 rounded px-2 py-1.5 text-[10.5px] transition-colors ${
                              selected
                                ? 'bg-white/[0.07] text-ink'
                                : 'text-faint hover:bg-white/[0.03] hover:text-muted'
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.hex }} />
                            <span>{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Arena Theme */}
                  <div className="panel-inset p-4">
                    <div className="eyebrow mb-2.5">Arena theme</div>
                    <div className="space-y-1">
                      {Object.values(ARENA_THEMES).map((t) => {
                        const selected = (gameplay.arenaTheme || 'aimlab-studio') === t.id;
                        return (
                          <button
                            key={t.id}
                            onClick={() => updateGameplay({ arenaTheme: t.id })}
                            className={`w-full rounded px-2 py-1.5 text-left text-[10.5px] transition-colors ${
                              selected
                                ? 'bg-white/[0.07] text-ink'
                                : 'text-faint hover:bg-white/[0.03] hover:text-muted'
                            }`}
                          >
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Graphics Quality */}
                  <div className="panel-inset p-4">
                    <div className="mb-2.5 flex items-center gap-2">
                      <Monitor className="h-3.5 w-3.5 text-faint" strokeWidth={1.7} />
                      <span className="eyebrow">Graphics quality</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {Object.values(GRAPHICS_PRESETS).map((gp) => (
                        <button
                          key={gp.id}
                          onClick={() => updateGraphics({ quality: gp.id })}
                          className={`rounded px-2 py-1.5 text-[10.5px] capitalize transition-colors ${
                            graphics.quality === gp.id
                              ? 'bg-white/[0.07] text-ink'
                              : 'text-faint hover:bg-white/[0.03] hover:text-muted'
                          }`}
                        >
                          {gp.id}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Volume + FPS */}
                  <div className="panel-inset space-y-3 p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[10.5px] text-muted">
                          <Volume2 className="h-3.5 w-3.5 text-faint" strokeWidth={1.7} />
                          Master volume
                        </span>
                        <span className="mono text-[10px] text-faint">
                          {Math.round(audio.masterVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={audio.masterVolume}
                        onChange={(e) => updateAudio({ masterVolume: Number(e.target.value) })}
                        className="range mt-1"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateGraphics({ showFps: !graphics.showFps })}
                      className="flex w-full items-center justify-between gap-2 text-[10.5px] text-muted"
                    >
                      <span>FPS counter</span>
                      <span
                        className={`relative h-[16px] w-7 rounded-full border transition-colors ${
                          graphics.showFps ? 'border-accent/60 bg-accent/25' : 'border-line-strong bg-white/[0.03]'
                        }`}
                      >
                        <span
                          className={`absolute top-[2px] h-[10px] w-[10px] rounded-full transition-all ${
                            graphics.showFps ? 'left-[13px] bg-accent' : 'left-[2px] bg-faint'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Reload Toggle */}
                  <div className="panel-inset flex items-center justify-between gap-3 p-4">
                    <div>
                      <div className="text-[11px] font-medium text-ink">Weapon reload</div>
                      <div className="mt-0.5 text-[10px] text-faint">
                        {gameplay.requireReload ?? true ? 'Magazine cycle active' : 'Unlimited fire'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateGameplay({ requireReload: !(gameplay.requireReload ?? true) })}
                      className={`rounded border px-2.5 py-1 text-[10px] font-medium transition-colors ${
                        gameplay.requireReload ?? true
                          ? 'border-line-strong bg-white/[0.05] text-ink'
                          : 'border-accent/40 bg-accent/[0.08] text-accent'
                      }`}
                    >
                      {gameplay.requireReload ?? true ? 'On' : 'Off'}
                    </button>
                  </div>

                  {/* Target Distance */}
                  <div className="panel-inset p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-ink">Target distance</span>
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
                        onChange={(e) =>
                          updateGameplay({
                            targetDistanceMode: 'fixed',
                            targetDistanceMeters: Number(e.target.value),
                          })
                        }
                        className="range mt-2"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post-Training Results Modal */}
      <ResultsModal
        result={completedResult}
        personalBest={completedResult?.priorBest || 0}
        previousAttempt={completedResult?.priorAttempt || null}
        saveStatus={saveStatus}
        onReplay={handleRestart}
        onSelectMode={() => navigate('/training')}
        onDashboard={() => navigate('/dashboard')}
      />
    </div>
  );
}
