import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class ReflexMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.delayTimer = 0;
    this.nextDelay = 0.14;
  }

  start() {
    this.delayTimer = 0;
    this.nextDelay = 0.12;
    this._spawnReflexTarget();
  }

  _spawnReflexTarget() {
    // Fast flash-reflex window: target appears briefly and disappears if not hit quickly
    const lifetime = Math.max(0.38, 0.65 * (this.settings.lifetimeMult || 1.0));
    const halfX = resolveHalfSpanX(this.settings, 6.8);
    const pos = new THREE.Vector3(
      (Math.random() - 0.5) * halfX * 2,
      1.15 + Math.random() * 2.9,
      resolveTargetZ(this.settings, 15.0, 21)
    );

    this.tm.spawner.acquireSphere({
      position: pos,
      radius: Math.max(0.18, this.settings.targetSize || 0.42),
      hp: 1,
      color: 0xf43f5e,
      movePattern: 'static',
      lifetime,
    });
  }

  update(dt) {
    if (this.tm.spawner.getActiveTargets().length === 0) {
      this.delayTimer += dt;
      if (this.delayTimer >= this.nextDelay) {
        this.delayTimer = 0;
        const baseInt = this.settings.spawnInterval || 0.22;
        this.nextDelay = Math.max(0.08, baseInt * (0.45 + Math.random() * 0.9));
        this._spawnReflexTarget();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0xf43f5e, 8);
    const reflexBonus = Math.max(0, Math.round((800 - reactionMs) * 0.45));
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 200 + reflexBonus,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot: true };
  }
}
