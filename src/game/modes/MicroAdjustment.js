import * as THREE from 'three';
import { resolveTargetZ } from './ModeConfig.js';

export class MicroAdjustmentMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.anchor = new THREE.Vector3(0, 2.0, -11.5);
    this.spawnTimer = 0;
  }

  start() {
    const z = resolveTargetZ(this.settings, 17.5, 17.5);
    this.anchor.set(0, 2.0, z);
    this.spawnTimer = 0;
    const count = Math.max(1, Math.min(4, this.settings.targetCount || 2));
    for (let i = 0; i < count; i++) {
      this._spawnMicro();
    }
  }

  _spawnMicro() {
    const zMin = this.settings?.targetDistanceMode === 'fixed' ? this.anchor.z : -18;
    const zMax = this.settings?.targetDistanceMode === 'fixed' ? this.anchor.z : -9;
    const offset = new THREE.Vector3(
      (Math.random() - 0.5) * 2.8,
      (Math.random() - 0.5) * 1.6,
      this.settings?.targetDistanceMode === 'fixed' ? 0 : (Math.random() - 0.5) * 1.4
    );
    const pos = this.anchor.clone().add(offset);
    pos.x = Math.max(-7, Math.min(7, pos.x));
    pos.y = Math.max(1.0, Math.min(4.0, pos.y));
    pos.z = Math.max(zMin, Math.min(zMax, pos.z));

    this.tm.spawner.acquireSphere({
      position: pos,
      radius: Math.max(0.11, this.settings.targetSize || 0.24),
      hp: 1,
      color: 0xa855f7,
      movePattern: 'static',
    });
  }

  update(dt) {
    const desired = Math.max(1, Math.min(4, this.settings.targetCount || 2));
    const active = this.tm.spawner.getActiveTargets().length;
    if (active < desired) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= (this.settings.spawnInterval || 0.15) || active === 0) {
        this.spawnTimer = 0;
        this._spawnMicro();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    this.anchor.copy(target.group.position);
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0xa855f7, 7);
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 180,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot: true };
  }
}
