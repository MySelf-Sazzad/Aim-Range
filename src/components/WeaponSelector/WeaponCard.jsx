import React from 'react';
import { Check, Crosshair, Volume2 } from 'lucide-react';
import { AudioManager } from '../../game/systems/AudioManager.js';
import { Badge, Button } from '../ui/index.jsx';

export function WeaponCard({ weapon, isSelected, onSelect, onTrainWithWeapon }) {
  const recoil = weapon.recoil || {};
  const error = weapon.error || {};
  const firing = weapon.firing || {};
  const pitches = recoil.pitchAfterShots || [0];
  const yaws = recoil.yawAfterShots || [0];
  const maxPitch = Math.max(...pitches, 1);
  const maxYaw = Math.max(...yaws, 0.25);
  const protectedBullets = recoil.side?.protectedBullets ?? 0;

  const previewPoints = [];
  const previewShots = Math.min(weapon.magazineSize, pitches.length, 20);
  const sideSign = recoil.side?.first || -1;
  for (let index = 0; index < previewShots; index += 1) {
    const pitch = pitches[index] ?? pitches[pitches.length - 1];
    const yaw = yaws[index] ?? yaws[yaws.length - 1];
    const signedYaw = sideSign * yaw;
    previewPoints.push({
      x: 50 + (signedYaw / (maxYaw * 1.35)) * 36,
      xMirror: 50 - (signedYaw / (maxYaw * 1.35)) * 36,
      y: 90 - (pitch / (maxPitch * 1.1)) * 78,
      protected: index < protectedBullets,
    });
  }

  const adsSpread =
    firing.ads && error.ads
      ? Math.max(0.05, Number(((error.firstShotDegrees || 0) * error.ads.error + error.ads.errorAdd).toFixed(3)))
      : null;

  const specs = [
    {
      label: 'Head / body damage',
      value: `${weapon.headDamage} / ${weapon.bodyDamage}`,
    },
    {
      label: 'Fire rate',
      value: `${weapon.fireRate}/s · ${Math.round(firing.intervalMs || 1000 / weapon.fireRate)} ms`,
    },
    {
      label: 'Magazine / reload',
      value: `${weapon.magazineSize} · ${weapon.reloadDuration}s`,
    },
    {
      label: 'Recovery / tap efficiency',
      value: `${recoil.recoveryTimeSeconds?.value}s · ${recoil.tapEfficiency?.value}×`,
    },
    {
      label: 'First-shot spread',
      value: `${error.firstShotDegrees}°${adsSpread !== null ? ` · ${adsSpread}° ADS` : ''}`,
    },
    {
      label: 'Protected / max yaw',
      value: `${protectedBullets} shots · ±${maxYaw.toFixed(1)}°`,
    },
  ];

  return (
    <div className={`panel flex flex-col transition-colors ${isSelected ? 'border-accent/35' : ''}`}>
      <div className="flex items-start justify-between gap-3 border-b border-line p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">{weapon.category}</span>
            {isSelected && (
              <Badge tone="accent">
                <Check className="h-2.5 w-2.5" strokeWidth={2.2} />
                Default
              </Badge>
            )}
          </div>
          <h3 className="mt-2 font-display text-[26px] font-medium leading-none tracking-[-0.03em] text-ink">
            {weapon.name}
          </h3>
        </div>
        <Badge tone="neutral">{weapon.firingModeLabel}</Badge>
      </div>

      <div className="flex-1 p-5">
        <p className="text-[11.5px] leading-relaxed text-muted">{weapon.description}</p>

        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
          <dl className="divide-y divide-line sm:col-span-7">
            {specs.map((spec, index) => (
              <div key={spec.label} className={`flex items-center justify-between gap-3 py-2 ${index === 0 ? 'pt-0' : ''}`}>
                <dt className="text-[10.5px] text-faint">{spec.label}</dt>
                <dd className="mono text-right text-[10.5px] font-medium text-muted">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="sm:col-span-5">
            <div className="rounded-lg border border-line bg-black/20 p-2.5">
              <svg viewBox="0 0 100 100" className="mx-auto h-28 w-28" aria-label={`${weapon.name} recoil pattern`}>
                {[25, 50, 75].map((y) => (
                  <line key={y} x1="8" y1={y} x2="92" y2={y} stroke="rgba(241,242,233,0.05)" strokeDasharray="2 4" />
                ))}
                <line x1="50" y1="8" x2="50" y2="94" stroke="rgba(241,242,233,0.12)" />
                <line x1="8" y1="92" x2="92" y2="92" stroke="rgba(241,242,233,0.12)" />

                {previewPoints.map((point, index) => (
                  <g key={index}>
                    {!point.protected && (
                      <circle cx={point.xMirror} cy={point.y} r={1.5} fill={weapon.accentColor} opacity={0.14} />
                    )}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={index === 0 ? 2.7 : 1.9}
                      fill={index === 0 ? '#f1f2e9' : point.protected ? weapon.accentColor : '#707468'}
                      opacity={index === 0 ? 1 : 0.9}
                    />
                  </g>
                ))}
              </svg>
              <div className="mono mt-1 text-center text-[7.5px] uppercase tracking-[0.12em] text-faint">
                Recoil / {previewShots} shots
              </div>
            </div>
            <div className="mono mt-2 flex justify-between text-[8px] uppercase tracking-[0.08em] text-faint">
              <span>Max {maxPitch.toFixed(1)}° pitch</span>
              <span>±{maxYaw.toFixed(1)}° yaw</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto flex items-center gap-1.5 border-t border-line p-4">
        <button
          type="button"
          onClick={async () => {
            await AudioManager.ensureDecoded();
            if (weapon.firingMode === 'auto') {
              const stepMs = 1000 / weapon.fireRate;
              for (let index = 0; index < 4; index += 1) {
                setTimeout(() => AudioManager.playWeaponFire(weapon.id, index), index * stepMs);
              }
            } else {
              AudioManager.playWeaponFire(weapon.id, 0);
            }
          }}
          title={weapon.firingMode === 'auto' ? 'Preview 4-round burst' : 'Preview single tap'}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-white/[0.02] text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <Volume2 className="h-3.5 w-3.5" strokeWidth={1.7} />
        </button>

        <Button
          variant={isSelected ? 'soft' : 'outline'}
          size="md"
          className="flex-1"
          onClick={() => onSelect(weapon.id)}
        >
          {isSelected && <Check className="h-3 w-3" />}
          {isSelected ? 'Default' : 'Set default'}
        </Button>

        <Button
          variant="accent"
          size="md"
          className="flex-1"
          onClick={() => onTrainWithWeapon(weapon.id)}
        >
          <Crosshair className="h-3.5 w-3.5" strokeWidth={1.7} />
          Equip
        </Button>
      </div>
    </div>
  );
}
