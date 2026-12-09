import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class HeadshotOnlyMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.spawnTimer = 0;
  }

  start() {
    this.spawnTimer = 0;
    const count = Math.max(1, Math.min(8, this.settings.targetCount || 4));
    for (let i = 0; i < count; i++) {
      this._spawnBot(i % 2 === 0 ? 'strafe' : 'stationary');
    }
  }

  _spawnBot(moveType) {
    const halfX = resolveHalfSpanX(this.settings, 7.2);
    this.tm.spawner.acquireBot({
      position: new THREE.Vector3(
        (Math.random() - 0.5) * halfX * 2,
        0,
        resolveTargetZ(this.settings, 14, 23)
      ),
      scale: Math.max(0.65, Math.min(1.4, this.settings.targetSize || 1.0)),
      hp: 100,
      moveType: moveType || (Math.random() < 0.65 ? 'strafe' : 'stationary'),
      moveSpeed: Math.max(1.0, this.settings.botSpeed || 2.1),
      boundsX: halfX + 1.0,
      headshotOnly: true,
    });
  }

  update(dt) {
    const desired = Math.max(1, Math.min(8, this.settings.targetCount || 4));
    const active = this.tm.spawner.getActiveTargets().length;
    if (active < desired) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= (this.settings.spawnInterval || 0.4) || active === 0) {
        this.spawnTimer = 0;
        this._spawnBot();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const isHeadshot = hitInfo.hitboxZone === 'head';

    if (isHeadshot) {
      target.triggerHitReaction(true);
      this.tm.spawnHitSparks(hitInfo.point, 0x00f5ff, 10);
      target.deactivate();
      this.score.recordHit({
        isHeadshot: true,
        destroyed: true,
        points: 250,
        reactionMs: now - target.spawnTimeMs,
        spawnTimeMs: target.spawnTimeMs,
        hitTimeMs: now,
      });
      return { destroyed: true, isHeadshot: true };
    }

    target.triggerHitReaction(false);
    this.tm.spawnHitSparks(hitInfo.point, 0x64748b, 3);
    this.score.recordHit({
      isHeadshot: false,
      destroyed: false,
      points: 0,
    });
    return { destroyed: false, isHeadshot: false };
  }
}
