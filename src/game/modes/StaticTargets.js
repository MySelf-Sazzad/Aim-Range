import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class StaticTargetsMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.spawnTimer = 0;
  }

  start() {
    this.spawnTimer = 0;
    const count = Math.max(1, Math.min(8, this.settings.targetCount || 3));
    for (let i = 0; i < count; i++) {
      this._spawnOne();
    }
  }

  _spawnOne() {
    const sizeVar = 0.45 + Math.random() * 1.15;
    const radius = Math.max(0.18, Math.min(0.75, (this.settings.targetSize || 0.45) * sizeVar));
    const halfX = resolveHalfSpanX(this.settings, 7.0);
    const z = resolveTargetZ(this.settings, 14, 23);
    const pos = new THREE.Vector3(
      (Math.random() - 0.5) * halfX * 2,
      1.1 + Math.random() * 3.1,
      z
    );
    this.tm.spawner.acquireSphere({
      position: pos,
      radius,
      hp: 1,
      color: 0xff4655,
      movePattern: 'static',
    });
  }

  update(dt) {
    const desired = Math.max(1, Math.min(8, this.settings.targetCount || 3));
    const activeCount = this.tm.spawner.getActiveTargets().length;
    if (activeCount < desired) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= (this.settings.spawnInterval || 0.45) || activeCount === 0) {
        this.spawnTimer = 0;
        this._spawnOne();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0xff4655, 7);
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 150,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot: true };
  }
}
