import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class FlickShotMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.waitTimer = 0;
    this.expectCenterNext = true;
  }

  start() {
    this.waitTimer = 0;
    this.expectCenterNext = true;
    this._spawnTarget(true);
  }

  _spawnTarget(isCenterReset) {
    const z = resolveTargetZ(this.settings, 15, 20);
    const halfX = resolveHalfSpanX(this.settings, 8.7);
    const pos = isCenterReset
      ? new THREE.Vector3(0, 1.85, z)
      : new THREE.Vector3(
          (Math.random() < 0.5 ? -1 : 1) * (halfX * 0.4 + Math.random() * halfX * 0.6),
          1.0 + Math.random() * 3.1,
          z
        );

    this.tm.spawner.acquireSphere({
      position: pos,
      radius: Math.max(0.18, this.settings.targetSize || 0.44),
      hp: 1,
      color: isCenterReset ? 0xfbbf24 : 0xff4655,
      movePattern: 'static',
    });
  }

  update(dt) {
    if (this.tm.spawner.getActiveTargets().length === 0) {
      this.waitTimer += dt;
      const delay = this.expectCenterNext ? 0.1 : Math.min(0.6, this.settings.spawnInterval || 0.25);
      if (this.waitTimer >= delay) {
        this.waitTimer = 0;
        this._spawnTarget(this.expectCenterNext);
        this.expectCenterNext = !this.expectCenterNext;
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0xfbbf24, 7);
    const speedBonus = Math.max(0, Math.round((900 - reactionMs) * 0.25));
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 150 + speedBonus,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot: true };
  }
}
