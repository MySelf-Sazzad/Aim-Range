import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class BotReflexMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.delayTimer = 0;
    this.nextDelay = 0.14;
    this.lastVariant = null;
  }

  start() {
    this.delayTimer = 0;
    this.nextDelay = 0.12;
    this.lastVariant = null;
    this._spawnReflexBot();
  }

  _pickNextVariant() {
    if (!this.lastVariant) {
      this.lastVariant = Math.random() < 0.5 ? 'sage' : 'trainingbot';
    } else if (this.lastVariant === 'sage') {
      this.lastVariant = 'trainingbot';
    } else {
      this.lastVariant = Math.random() < 0.7 ? 'sage' : 'trainingbot';
    }
    return this.lastVariant;
  }

  _spawnReflexBot() {
    const lifetime = Math.max(0.55, 0.9 * (this.settings.lifetimeMult || 1.0));
    const halfX = resolveHalfSpanX(this.settings, 6.8);
    const pos = new THREE.Vector3(
      (Math.random() - 0.5) * halfX * 2,
      0,
      resolveTargetZ(this.settings, 14.0, 22)
    );

    this.tm.spawner.acquireBot({
      position: pos,
      scale: Math.max(0.75, Math.min(1.35, this.settings.targetSize || 1.0)),
      hp: 30, // Instant 1-shot reflex elimination with any gun; headshots earn bonus points
      moveType: Math.random() < 0.35 ? 'strafe' : 'stationary',
      moveSpeed: Math.max(1.2, (this.settings.botSpeed || 2.0) * 0.85),
      boundsX: halfX + 0.8,
      lifetime,
      headshotOnly: false,
      botVariant: this._pickNextVariant(),
    });
  }

  update(dt) {
    if (this.tm.spawner.getActiveTargets().length === 0) {
      this.delayTimer += dt;
      if (this.delayTimer >= this.nextDelay) {
        this.delayTimer = 0;
        const baseInt = this.settings.spawnInterval || 0.24;
        this.nextDelay = Math.max(0.08, baseInt * (0.45 + Math.random() * 0.9));
        this._spawnReflexBot();
      }
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const isHeadshot = hitInfo.hitboxZone === 'head';
    const reactionMs = now - target.spawnTimeMs;
    target.triggerHitReaction(isHeadshot);
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, isHeadshot ? 0x00f5ff : 0xf43f5e, isHeadshot ? 10 : 6);

    const reflexBonus = Math.max(0, Math.round((950 - reactionMs) * 0.4));
    const points = (isHeadshot ? 300 : 160) + reflexBonus;
    this.score.recordHit({
      isHeadshot,
      destroyed: true,
      points,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    return { destroyed: true, isHeadshot };
  }
}
