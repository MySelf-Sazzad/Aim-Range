import * as THREE from 'three';
import { getWeaponDamageAtDistance } from '../weapons/WeaponConfig.js';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class SingleBotsMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.spawnTimer = 0;
    this.lastVariant = null;
    this.lastX = 0;
  }

  start() {
    this.spawnTimer = 0;
    this.lastVariant = null;
    this.lastX = 0;
    this._spawnSingleBot();
  }

  _pickNextVariant() {
    if (!this.lastVariant) {
      this.lastVariant = 'sage';
    } else if (this.lastVariant === 'sage') {
      // After eliminating Sage, spawn the second bot (Training Bot) cleanly
      this.lastVariant = 'trainingbot';
    } else {
      this.lastVariant = Math.random() < 0.72 ? 'sage' : 'trainingbot';
    }
    return this.lastVariant;
  }

  _spawnSingleBot() {
    const halfX = resolveHalfSpanX(this.settings, 7.2);
    // Avoid spawning right on top of the previous eliminated bot
    let nextX = (Math.random() - 0.5) * halfX * 2;
    if (Math.abs(nextX - this.lastX) < Math.min(2.6, halfX * 0.6)) {
      nextX = nextX >= 0 ? -Math.max(1.5, Math.abs(nextX)) : Math.max(1.5, Math.abs(nextX));
    }
    nextX = Math.max(-halfX, Math.min(halfX, nextX));
    this.lastX = nextX;

    const pos = new THREE.Vector3(nextX, 0, resolveTargetZ(this.settings, 13.5, 23));
    const speed = Number(this.settings.botSpeed || 1.6);

    this.tm.spawner.acquireBot({
      position: pos,
      scale: Math.max(0.7, Math.min(1.4, this.settings.targetSize || 1.0)),
      hp: this.settings.botHp || 100,
      moveType: speed > 0.2 && Math.random() < 0.4 ? 'strafe' : 'stationary',
      moveSpeed: Math.max(1.0, speed),
      boundsX: halfX + 0.9,
      lifetime: 0,
      headshotOnly: false,
      botVariant: this._pickNextVariant(),
    });
  }

  update(dt) {
    if (this.tm.spawner.getActiveTargets().length === 0) {
      this.spawnTimer += dt;
      const interval = Math.max(0.05, Number(this.settings.spawnInterval ?? 0.14));
      if (this.spawnTimer >= interval) {
        this.spawnTimer = 0;
        this._spawnSingleBot();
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
    this.tm.spawnHitSparks(hitInfo.point, isHeadshot ? 0x00f5ff : 0xff9f43, isHeadshot ? 10 : 5);

    const now = performance.now();
    const destroyed = target.hp <= 0;
    if (destroyed) {
      target.deactivate();
    }

    const basePts = isHeadshot ? 240 : 95;
    const bonus = destroyed ? 110 : 0;
    this.score.recordHit({
      isHeadshot,
      destroyed,
      points: basePts + bonus,
      reactionMs: destroyed ? now - target.spawnTimeMs : 0,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });

    return { destroyed, isHeadshot };
  }
}
