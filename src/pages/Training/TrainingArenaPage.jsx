import React, { useEffect, useMemo, useRef, useState } from 'react';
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

  // Previous stats for comparison
  const { personalBest, previousAttempt } = useMemo(() => {
    const modeSessions = sessions.filter((s) => s.modeId === hud.modeId);
    const best = modeSessions.reduce((max, s) => Math.max(max, Number(s.score || 0)), 0);
    return {
      personalBest: best,
      previousAttempt: modeSessions[0] || null,
    };
  }, [sessions, hud.modeId]);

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
        setCompletedResult(summary);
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

  useEffect(() => {
    pingVisitorActivity({
      page: '/arena',
      isPlaying: hud.phase === 'playing' || hud.phase === 'countdown',
      modeId: hud.modeId,
      weaponId: hud.weaponId,
      eventType: 'heartbeat',
    });
  }, [hud.modeId, hud.weaponId, hud.phase]);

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

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090b0f] select-none">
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
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-20">
          <CrosshairRenderer ref={crosshairRef} config={activeCrosshair} />
        </div>
      )}

      {/* Top Gameplay HUD */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-20 p-4 flex items-start justify-between">
        {/* Top-Left: Mode & FPS */}
        <div className="flex flex-col gap-1.5">
          {!minimalHud && (
            <div className="rounded-lg border border-white/10 bg-black/60 backdrop-blur-md px-3.5 py-2">
              <div className="text-[10px] uppercase tracking-widest text-red-400 font-semibold">
                {hud.difficulty} Mode
              </div>
              <div className="font-display text-lg font-bold text-white leading-tight">
                {hud.modeName}
              </div>
            </div>
          )}
          {graphics.showFps && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded border border-white/10 bg-black/60 px-2.5 py-1 text-xs font-mono-num text-emerald-400">
              <span>{fps} FPS</span>
              <span className="text-zinc-600">|</span>
              <span className="text-zinc-400 uppercase">{graphics.quality}</span>
            </div>
          )}
        </div>

        {/* Top-Center: Timer & Score */}
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-black/65 backdrop-blur-md px-5 py-2.5 shadow-xl">
          <div className="text-center px-2">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">Score</div>
            <div className="font-mono-num text-2xl font-bold text-red-400">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div className="text-center px-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">Time</div>
            <div className="font-mono-num text-2xl font-bold text-white">
              {hud.timeRemaining}s
            </div>
          </div>
          {!minimalHud && (
            <>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-center px-2">
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">Accuracy</div>
                <div className="font-mono-num text-xl font-bold text-emerald-400">
                  {hud.accuracy}%
                </div>
              </div>
            </>
          )}
        </div>

        {/* Top-Right: Telemetry & HUD Toggle */}
        <div className="flex flex-col items-end gap-2">
          {!minimalHud && (
            <div className="rounded-lg border border-white/10 bg-black/60 backdrop-blur-md px-3.5 py-2 text-xs font-mono-num text-zinc-300 flex items-center gap-4">
              <div>
                <span className="text-zinc-500">HITS </span>
                <span className="text-white font-semibold">{hud.totalHits}</span>
              </div>
              <div>
                <span className="text-zinc-500">MISS </span>
                <span className="text-zinc-300 font-semibold">{hud.totalMisses}</span>
              </div>
              <div>
                <span className="text-zinc-500">HS </span>
                <span className="text-cyan-400 font-semibold">{hud.headshots}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMinimalHud((v) => !v)}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white cursor-pointer"
          >
            {minimalHud ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {minimalHud ? 'Show HUD (H)' : 'Minimal HUD (H)'}
          </button>
        </div>
      </div>

      {/* Countdown Overlay */}
      {isLocked && hud.phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="rounded-2xl border border-red-500/40 bg-black/60 px-10 py-6 text-center backdrop-blur-sm">
            <div className="text-xs uppercase tracking-[0.3em] text-red-400">Prepare Aim</div>
            <div className="font-display text-7xl font-bold text-white mt-1">
              {hud.countdown > 0 ? hud.countdown : 'GO!'}
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD: Weapon & Ammo */}
      <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 p-5 flex items-end justify-between">
        {!minimalHud ? (
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/55 backdrop-blur-md p-1.5">
            {WEAPON_LIST.map((w, idx) => (
              <div
                key={w.id}
                className={`rounded px-2.5 py-1 text-xs font-medium ${
                  hud.weaponId === w.id
                    ? 'bg-red-600/30 text-white border border-red-500/50'
                    : 'text-zinc-400'
                }`}
              >
                <span className="text-zinc-500 mr-1">[{idx + 1}]</span>
                {w.name}
              </div>
            ))}
          </div>
        ) : (
          <div />
        )}

        <div className="rounded-xl border border-white/15 bg-black/65 backdrop-blur-md px-5 py-3 text-right min-w-[170px]">
          <div className="flex items-center justify-between gap-4 text-xs text-zinc-400">
            <span className="uppercase tracking-wider">{hud.weaponName}</span>
            <span>{hud.firingMode}</span>
          </div>
          {hud.isReloading ? (
            <div className="mt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
                Reloading...
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            </div>
          ) : hud.requireReload === false ? (
            <div className="font-mono-num mt-0.5 text-3xl font-bold text-emerald-400">
              ∞ <span className="text-xs font-sans font-medium text-zinc-400">Unlimited</span>
            </div>
          ) : (
            <div className="font-mono-num mt-0.5 text-3xl font-bold text-white">
              {hud.ammo} <span className="text-base text-zinc-500">/ {hud.magazineSize}</span>
            </div>
          )}
        </div>
      </div>

      {/* Pause / Start / Quick Settings Overlay when Pointer is Unlocked */}
      {!isLocked && !completedResult && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl esports-panel rounded-2xl border border-white/15 p-6 sm:p-8 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Session Controls */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div>
                <span className="rounded bg-red-600/20 border border-red-500/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-red-400">
                  {hud.phase === 'paused' ? 'Range Paused' : 'Ready to Engage'}
                </span>
                <h2 className="font-display mt-2 text-3xl font-bold text-white uppercase">
                  {hud.modeName}
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Click Resume to lock cursor and enter 3D first-person aiming. Press <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">ESC</kbd> anytime to pause.
                </p>

                <div className="mt-4 space-y-2.5">
                  <button
                    onClick={handleResumeOrStart}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/25 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {hud.phase === 'paused' ? 'Resume Training' : 'Lock Mouse & Start'}
                  </button>
                  <button
                    onClick={handleRestart}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 py-2.5 text-sm font-medium text-zinc-200 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restart Session
                  </button>
                  <button
                    onClick={() => navigate('/training')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-black/40 hover:bg-white/5 py-2.5 text-sm font-medium text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Exit Range
                  </button>
                </div>
              </div>

              {/* Quick Weapon & Mode Switcher */}
              <div className="border-t border-white/10 pt-4 space-y-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">Equip Weapon</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WEAPON_LIST.map((w) => (
                      <button
                        key={w.id}
                        onClick={() => handleSelectWeaponQuick(w.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium border text-left cursor-pointer ${
                          hud.weaponId === w.id
                            ? 'border-red-500/60 bg-red-500/15 text-white'
                            : 'border-white/10 bg-black/30 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {w.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Live In-Range Settings */}
            <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white uppercase flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-red-400" />
                  Live Range Settings
                </h3>
                <select
                  value={hud.modeId}
                  onChange={(e) => handleSwitchModeQuick(e.target.value)}
                  className="rounded-md border border-white/15 bg-black/60 px-2.5 py-1 text-xs text-zinc-200 focus:outline-none"
                >
                  {TRAINING_MODE_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sensitivity quick tuning */}
              <div className="rounded-lg border border-white/10 bg-black/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300 font-medium">In-Game Sensitivity</span>
                  <span className="font-mono-num text-red-400 font-semibold">
                    {sensitivity.sensitivity} ({edpi} eDPI • {cm360} cm/360)
                  </span>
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

              {/* Crosshair Profile quick pick + Movement / Firing Error toggles */}
              <div className="rounded-lg border border-white/10 bg-black/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-300">
                    <CrosshairIcon className="h-4 w-4 text-cyan-400" />
                    <span>Active Crosshair</span>
                  </div>
                  <select
                    value={activeCrosshair.id}
                    onChange={(e) => selectCrosshairProfile(e.target.value)}
                    className="rounded-md border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white"
                  >
                    {crosshairProfiles.map((cp) => (
                      <option key={cp.id} value={cp.id}>
                        {cp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() =>
                      saveCrosshairProfile(
                        { ...activeCrosshair, movementError: !activeCrosshair.movementError },
                        true
                      )
                    }
                    className={`flex items-center justify-between rounded px-2.5 py-1.5 text-xs border cursor-pointer ${
                      activeCrosshair.movementError
                        ? 'border-red-500 bg-red-500/20 text-white'
                        : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    <span>Movement Error</span>
                    <span className="font-bold">{activeCrosshair.movementError ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveCrosshairProfile(
                        { ...activeCrosshair, firingError: !activeCrosshair.firingError },
                        true
                      )
                    }
                    className={`flex items-center justify-between rounded px-2.5 py-1.5 text-xs border cursor-pointer ${
                      activeCrosshair.firingError
                        ? 'border-red-500 bg-red-500/20 text-white'
                        : 'border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    <span>Firing Error</span>
                    <span className="font-bold">{activeCrosshair.firingError ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>

              {/* Bot/Target Outline Color & Arena Theme */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5">
                  <div className="text-xs text-zinc-300 mb-2">Bot &amp; Target Outline Color</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.values(ENEMY_OUTLINE_COLORS).map((c) => {
                      const selected = (gameplay.enemyOutlineColor || 'red') === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => updateGameplay({ enemyOutlineColor: c.id })}
                          className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs border cursor-pointer ${
                            selected
                              ? 'border-white bg-white/15 text-white font-semibold'
                              : 'border-white/10 bg-black/30 text-zinc-400'
                          }`}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5">
                  <div className="text-xs text-zinc-300 mb-2">3D Arena Theme</div>
                  <div className="space-y-1.5">
                    {Object.values(ARENA_THEMES).map((t) => {
                      const selected = (gameplay.arenaTheme || 'aimlab-studio') === t.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => updateGameplay({ arenaTheme: t.id })}
                          className={`w-full rounded px-2.5 py-1 text-left text-xs border cursor-pointer ${
                            selected
                              ? 'border-red-500 bg-red-500/20 text-white font-semibold'
                              : 'border-white/10 bg-black/30 text-zinc-400'
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Graphics Quality & Volume */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5">
                  <div className="flex items-center gap-2 text-xs text-zinc-300 mb-2">
                    <Monitor className="h-4 w-4 text-zinc-400" />
                    <span>Graphics Quality</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.values(GRAPHICS_PRESETS).map((gp) => (
                      <button
                        key={gp.id}
                        onClick={() => updateGraphics({ quality: gp.id })}
                        className={`rounded px-2 py-1 text-xs capitalize border cursor-pointer ${
                          graphics.quality === gp.id
                            ? 'border-red-500 bg-red-500/20 text-white'
                            : 'border-white/10 bg-black/30 text-zinc-400'
                        }`}
                      >
                        {gp.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span className="flex items-center gap-1.5">
                      <Volume2 className="h-4 w-4 text-zinc-400" />
                      Master Volume
                    </span>
                    <span className="font-mono-num text-zinc-400">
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
                    className="w-full accent-red-500"
                  />
                  <label className="flex items-center gap-2 text-xs text-zinc-400 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={graphics.showFps}
                      onChange={(e) => updateGraphics({ showFps: e.target.checked })}
                      className="accent-red-500"
                    />
                    Show FPS Counter
                  </label>
                </div>
              </div>

              {/* Reload Toggle (Unlimited Fire) & Target Distance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-zinc-200">Weapon Reload</div>
                    <div className="text-[11px] text-zinc-400">
                      {(gameplay.requireReload ?? true) ? 'Magazine + Reload ON' : 'OFF: Unlimited Fire'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateGameplay({ requireReload: !(gameplay.requireReload ?? true) })}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                      (gameplay.requireReload ?? true)
                        ? 'border-red-500 bg-red-500/20 text-white'
                        : 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {(gameplay.requireReload ?? true) ? 'ON' : 'OFF (∞)'}
                  </button>
                </div>

                <div className="rounded-lg border border-white/10 bg-black/35 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-semibold">Target Distance</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => updateGameplay({ targetDistanceMode: 'dynamic' })}
                        className={`rounded px-2 py-0.5 text-[11px] border cursor-pointer ${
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
                        className={`rounded px-2 py-0.5 text-[11px] border cursor-pointer ${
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
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post-Training Results Modal */}
      <ResultsModal
        result={completedResult}
        personalBest={personalBest}
        previousAttempt={previousAttempt}
        saveStatus={saveStatus}
        onReplay={handleRestart}
        onSelectMode={() => navigate('/training')}
        onDashboard={() => navigate('/dashboard')}
      />
    </div>
  );
}
