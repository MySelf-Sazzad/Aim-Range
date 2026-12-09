import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class MultiTargetMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.spawnTimer = 0;
  }

  start() {
    this.spawnTimer = 0;
    const count = Math.max(3, Math.min(8, this.settings.targetCount || 5));
    for (let i = 0; i < count; i++) {
      this._spawnTarget();
    }
  }

  _spawnTarget() {
    const patterns = ['static', 'horizontal', 'random'];
    const movePattern = (this.settings.targetSpeed || 2.0) > 0.2
      ? patterns[Math.floor(Math.random() * patterns.length)]
      : 'static';
    const halfX = resolveHalfSpanX(this.settings, 7.5);
    const z = resolveTargetZ(this.settings, 14.5, 22);

    this.tm.spawner.acquireSphere({
      position: new THREE.Vector3(
        (Math.random() - 0.5) * halfX * 2,
        1.1 + Math.random() * 3.1,
        z
      ),
      radius: Math.max(0.2, this.settings.targetSize || 0.44),
      hp: 2,
      color: 0x06b6d4,
      movePattern,
      moveSpeed: Math.max(1.0, this.settings.targetSpeed || 2.0),
      bounds: {
        minX: -halfX - 1,
        maxX: halfX + 1,
        minY: 0.9,
        maxY: 4.5,
        minZ: this.settings?.targetDistanceMode === 'fixed' ? z - 0.5 : -18,
        maxZ: this.settings?.targetDistanceMode === 'fixed' ? z + 0.5 : -6,
      },
    });
  }

  update(dt) {
    const desired = Math.max(3, Math.min(8, this.settings.targetCount || 5));
    const active = this.tm.spawner.getActiveTargets().length;
    if (active < desired) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= (this.settings.spawnInterval || 0.25) || active === 0) {
        this.spawnTimer = 0;
        this._spawnTarget();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    target.hp -= 1;
    target.triggerHitFlash();
    this.tm.spawnHitSparks(hitInfo.point, 0x06b6d4, 5);

    const destroyed = target.hp <= 0;
    if (destroyed) {
      target.deactivate();
    }

    this.score.recordHit({
      isHeadshot: destroyed,
      destroyed,
      points: destroyed ? 160 : 50,
      reactionMs: destroyed ? now - target.spawnTimeMs : null,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed, isHeadshot: destroyed };
  }
}
