import React from 'react';
import { Check, Crosshair, Volume2 } from 'lucide-react';
import { AudioManager } from '../../game/systems/AudioManager.js';

export function WeaponCard({ weapon, isSelected, onSelect, onTrainWithWeapon }) {
  const rec = weapon.recoil || {};
  const err = weapon.error || {};
  const firing = weapon.firing || {};
  const pitches = rec.pitchAfterShots || [0];
  const yaws = rec.yawAfterShots || [0];
  const maxPitch = Math.max(...pitches, 1);
  const maxYaw = Math.max(...yaws, 0.25);
  const protectedBullets = rec.side?.protectedBullets ?? 0;

  // Build exact build-13.10 recoil curve from pitchAfterShots & yawAfterShots
  const previewPoints = [];
  const previewShots = Math.min(weapon.magazineSize, pitches.length, 20);
  const sideSign = rec.side?.first || -1;
  for (let i = 0; i < previewShots; i++) {
    const pitch = pitches[i] ?? pitches[pitches.length - 1];
    const yaw = yaws[i] ?? yaws[yaws.length - 1];
    const signedYaw = sideSign * yaw;
    previewPoints.push({
      x: 50 + (signedYaw / (maxYaw * 1.35)) * 36,
      xMirror: 50 - (signedYaw / (maxYaw * 1.35)) * 36,
      y: 90 - (pitch / (maxPitch * 1.1)) * 78,
      protected: i < protectedBullets,
    });
  }

  const adsSpread =
    firing.ads && err.ads
      ? Math.max(0.05, Number(((err.firstShotDegrees || 0) * err.ads.error + err.ads.errorAdd).toFixed(3)))
      : null;

  return (
    <div
      className={`esports-panel rounded-xl p-5 transition-all flex flex-col justify-between ${
        isSelected ? 'border-red-500/60 ring-1 ring-red-500/40' : 'hover:border-white/20'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              {weapon.category}
            </span>
            <h3 className="font-display text-2xl font-bold text-white uppercase">{weapon.name}</h3>
          </div>
          <span
            className="rounded px-2.5 py-0.5 text-xs font-semibold border"
            style={{
              color: weapon.accentColor,
              borderColor: `${weapon.accentColor}55`,
              backgroundColor: `${weapon.accentColor}15`,
            }}
          >
            {weapon.firingModeLabel}
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{weapon.description}</p>

        {/* Stats + Exact JSON Recoil Curve Plot */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-7 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-400">Head / Body DMG</span>
              <span className="font-mono-num font-semibold text-white">
                {weapon.headDamage} / {weapon.bodyDamage}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Fire Rate</span>
              <span className="font-mono-num font-semibold text-white">
                {weapon.fireRate} /s ({Math.round(firing.intervalMs || 1000 / weapon.fireRate)}ms)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Magazine / Reload</span>
              <span className="font-mono-num font-semibold text-white">
                {weapon.magazineSize} • {weapon.reloadDuration}s
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Recovery / Tap Eff.</span>
              <span className="font-mono-num font-semibold text-emerald-400">
                {rec.recoveryTimeSeconds?.value}s • {rec.tapEfficiency?.value}x
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Protected / Max Yaw</span>
              <span className="font-mono-num font-semibold text-zinc-200">
                {protectedBullets} shots • ±{maxYaw.toFixed(1)}°
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">1st Shot Spread</span>
              <span className="font-mono-num font-semibold text-amber-300">
                {err.firstShotDegrees}°
                {adsSpread !== null ? ` (${adsSpread}° ADS)` : ''}
              </span>
            </div>
          </div>

          <div className="sm:col-span-5 rounded-lg border border-white/10 bg-black/45 p-2 flex flex-col items-center">
            <svg viewBox="0 0 100 100" className="h-28 w-28">
              <line x1="50" y1="8" x2="50" y2="94" stroke="rgba(255,255,255,0.1)" />
              <line x1="8" y1="90" x2="92" y2="90" stroke="rgba(255,255,255,0.1)" />
              {previewPoints.map((pt, i) => (
                <g key={i}>
                  {!pt.protected && (
                    <circle cx={pt.xMirror} cy={pt.y} r={1.6} fill={weapon.accentColor} opacity={0.32} />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={i === 0 ? 2.8 : 2.1}
                    fill={i === 0 ? '#ffffff' : pt.protected ? weapon.accentColor : '#f59e0b'}
                    opacity={0.92}
                  />
                </g>
              ))}
            </svg>
            <span className="text-[9px] uppercase tracking-wider text-zinc-500">
              Max {maxPitch.toFixed(1)}° Pitch • ±{maxYaw.toFixed(1)}° Yaw
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            await AudioManager.ensureDecoded();
            if (weapon.firingMode === 'auto') {
              const stepMs = 1000 / weapon.fireRate;
              for (let i = 0; i < 4; i++) {
                setTimeout(() => AudioManager.playWeaponFire(weapon.id, i), i * stepMs);
              }
            } else {
              AudioManager.playWeaponFire(weapon.id, 0);
            }
          }}
          title={weapon.firingMode === 'auto' ? 'Preview 4-round burst audio' : 'Preview single tap audio'}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-2 text-xs text-zinc-200 cursor-pointer"
        >
          <Volume2 className="h-3.5 w-3.5 text-zinc-300" />
          <span>{weapon.firingMode === 'auto' ? 'Burst' : 'Tap'}</span>
        </button>
        <button
          onClick={() => onSelect(weapon.id)}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            isSelected
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10'
          }`}
        >
          {isSelected && <Check className="h-3.5 w-3.5" />}
          {isSelected ? 'Default Weapon' : 'Set as Default'}
        </button>
        <button
          onClick={() => onTrainWithWeapon(weapon.id)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5" />
          Equip in Range
        </button>
      </div>
    </div>
  );
}
