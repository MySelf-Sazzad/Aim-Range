import * as THREE from 'three';
import { resolveHalfSpanX, resolveTargetZ } from './ModeConfig.js';

export class TrackingMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.patternSwitchTimer = 0;
    this.patterns = ['horizontal', 'vertical', 'random'];
    this.patternIdx = 0;
  }

  start() {
    this.patternSwitchTimer = 0;
    const initialPattern = this.settings.trackingPattern || 'random';
    const count = Math.max(1, Math.min(2, this.settings.targetCount || 1));
    const z = resolveTargetZ(this.settings, 17.5, 17.5);
    const halfX = resolveHalfSpanX(this.settings, 7.8);
    const zMin = this.settings?.targetDistanceMode === 'fixed' ? z - 0.5 : -18;
    const zMax = this.settings?.targetDistanceMode === 'fixed' ? z + 0.5 : -8.5;

    for (let i = 0; i < count; i++) {
      this.tm.spawner.acquireSphere({
        position: new THREE.Vector3((i - 0.5) * 3, 2.0, z),
        radius: Math.max(0.24, this.settings.targetSize || 0.48),
        hp: 999999,
        color: 0x34d399,
        movePattern: initialPattern,
        moveSpeed: Math.max(1.5, this.settings.targetSpeed || 4.2),
        bounds: { minX: -halfX, maxX: halfX, minY: 1.0, maxY: 4.2, minZ: zMin, maxZ: zMax },
      });
    }
  }

  update(dt, camera) {
    const meshes = this.tm.spawner.getActiveHitboxMeshes();
    const onTarget = this.tm.hitDetection.isCrosshairOnTarget(camera, meshes);
    this.score.recordTrackingTick(dt, onTarget);

    for (const t of this.tm.spawner.spherePool) {
      if (!t.active) continue;
      t.coreMat.color.setHex(onTarget ? 0x00ff88 : 0x38bdf8);
      t.coreMat.emissive.setHex(onTarget ? 0x00ff88 : 0x0284c7);
    }

    this.patternSwitchTimer += dt;
    if (this.patternSwitchTimer >= 12) {
      this.patternSwitchTimer = 0;
      this.patternIdx = (this.patternIdx + 1) % this.patterns.length;
      const nextPattern = this.patterns[this.patternIdx];
      for (const t of this.tm.spawner.spherePool) {
        if (!t.active) continue;
        t.movePattern = nextPattern;
        if (nextPattern === 'horizontal') {
          t.velocity.set(t.moveSpeed, 0, 0);
        } else if (nextPattern === 'vertical') {
          t.velocity.set(0, t.moveSpeed * 0.8, 0);
        } else {
          t._pickRandomVelocity();
        }
      }
    }
  }

  onTargetHit(target, hitInfo) {
    target.triggerHitFlash();
    this.tm.spawnHitSparks(hitInfo.point, 0x34d399, 4);
    this.score.recordHit({
      isHeadshot: true,
      destroyed: false,
      points: 40,
      spawnTimeMs: target.spawnTimeMs,
    });
    return { destroyed: false, isHeadshot: true };
  }
}
