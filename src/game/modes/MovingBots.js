import * as THREE from 'three';
import { getWeaponDamageAtDistance } from '../weapons/WeaponConfig.js';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

/**
 * Computes tactical cover pillar positions matching MovingBotsMode and GameEngine's 3D cover blocks.
 */
export function getMovingBotCoverSpots(settings) {
  const halfX = resolveHalfSpanX(settings, 7.5);
  const spread = Math.min(8.5, Math.max(3.8, halfX * 0.9));

  if (settings?.targetDistanceMode === 'fixed') {
    const botZ = resolveTargetZ(settings, 18, 18);
    const coverZ = botZ + 1.55;
    return [
      { x: -spread * 0.82, coverZ, botZ, width: 1.7, height: 2.55 },
      { x: -spread * 0.25, coverZ, botZ, width: 2.0, height: 2.35 },
      { x: spread * 0.28, coverZ, botZ, width: 1.7, height: 2.55 },
      { x: spread * 0.82, coverZ, botZ, width: 2.0, height: 2.35 },
    ];
  }

  return [
    { x: -5.8, coverZ: -7.0, botZ: -8.6, width: 1.7, height: 2.55 },
    { x: -1.9, coverZ: -11.5, botZ: -13.1, width: 2.0, height: 2.35 },
    { x: 2.1, coverZ: -15.5, botZ: -17.1, width: 1.7, height: 2.55 },
    { x: 5.9, coverZ: -9.5, botZ: -11.1, width: 2.0, height: 2.35 },
  ];
}

export class MovingBotsMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.useCover = Boolean(settings?.useCover);
    this.spawnTimer = 0;
  }

  start() {
    this.spawnTimer = 0;
    const count = Math.max(1, Math.min(8, this.settings.targetCount || 4));
    for (let i = 0; i < count; i++) {
      if (this.useCover) {
        this._spawnBot(i % 3 === 1 ? 'strafe' : 'cover', i);
      } else {
        this._spawnBot(i % 3 === 0 ? 'stationary' : 'strafe', i);
      }
    }
  }

  _spawnBot(moveType, slotIdx = null) {
    const chosenType =
      moveType ||
      (this.useCover
        ? Math.random() < 0.72
          ? 'cover'
          : 'strafe'
        : Math.random() < 0.28
          ? 'stationary'
          : Math.random() < 0.7
            ? 'strafe'
            : 'patrol');
    const halfX = resolveHalfSpanX(this.settings, 7.5);
    const covers = getMovingBotCoverSpots(this.settings);
    const coverSpot =
      covers[(slotIdx !== null ? slotIdx : Math.floor(Math.random() * covers.length)) % covers.length];

    let spawnPos;
    if (this.useCover && chosenType === 'cover') {
      const startExposed = Math.random() < 0.65;
      const peekX = coverSpot.x + (Math.random() < 0.5 ? -1.6 : 1.6);
      spawnPos = new THREE.Vector3(startExposed ? peekX : coverSpot.x, 0, coverSpot.botZ);
    } else {
      spawnPos = new THREE.Vector3(
        (Math.random() - 0.5) * halfX * 2,
        0,
        resolveTargetZ(this.settings, 13.5, 23.5)
      );
    }

    this.tm.spawner.acquireBot({
      position: spawnPos,
      scale: Math.max(0.65, Math.min(1.4, this.settings.targetSize || 1.0)),
      hp: this.settings.botHp || 100,
      moveType: chosenType,
      moveSpeed: Math.max(1.2, this.settings.botSpeed || 2.6),
      boundsX: halfX + 1.0,
      headshotOnly: false,
      coverAnchorX: coverSpot.x,
    });
  }

  update(dt) {
    const desired = Math.max(1, Math.min(8, this.settings.targetCount || 4));
    const activeCount = this.tm.spawner.getActiveTargets().length;
    if (activeCount < desired) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= (this.settings.spawnInterval || 0.45) || activeCount === 0) {
        this.spawnTimer = 0;
        this._spawnBot();
      }
    }
  }

  onTargetHit(target, hitInfo, weaponConfig) {
    const isHeadshot = hitInfo.hitboxZone === 'head';
    const damage = getWeaponDamageAtDistance(
      weaponConfig,
      hitInfo.distance ?? 15,
      isHeadshot ? 'head' : 'body'
    );
    target.hp -= damage;
    target.triggerHitReaction(isHeadshot);
    this.tm.spawnHitSparks(hitInfo.point, isHeadshot ? 0x00f5ff : 0xff9f43, isHeadshot ? 9 : 5);

    const now = performance.now();
    const destroyed = target.hp <= 0;
    if (destroyed) {
      target.deactivate();
    }

    this.score.recordHit({
      isHeadshot,
      destroyed,
      points: destroyed ? (isHeadshot ? 250 : 120) : isHeadshot ? 120 : 40,
      reactionMs: destroyed ? now - target.spawnTimeMs : null,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });

    return { destroyed, isHeadshot };
  }
}
