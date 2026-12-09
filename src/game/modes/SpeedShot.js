import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class SpeedShotMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.spawnTimer = 0;
  }

  start() {
    this.spawnTimer = 0;
    this._spawnTarget();
  }

  _spawnTarget() {
    const lifetime = 1.15 * (this.settings.lifetimeMult || 1.0);
    const halfX = resolveHalfSpanX(this.settings, 6.5);
    this.tm.spawner.acquireSphere({
      position: new THREE.Vector3(
        (Math.random() - 0.5) * halfX * 2,
        1.15 + Math.random() * 2.9,
        resolveTargetZ(this.settings, 14.5, 20.5)
      ),
      radius: Math.max(0.2, this.settings.targetSize || 0.46),
      hp: 1,
      color: 0xf97316,
      movePattern: 'static',
      lifetime,
    });
  }

  update(dt) {
    const desired = Math.max(1, Math.min(4, this.settings.targetCount || 2));
    const active = this.tm.spawner.getActiveTargets().length;
    this.spawnTimer += dt;
    if (active < desired && (this.spawnTimer >= (this.settings.spawnInterval || 0.42) || active === 0)) {
      this.spawnTimer = 0;
      this._spawnTarget();
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0xf97316, 7);
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 140,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot: true };
  }
}
