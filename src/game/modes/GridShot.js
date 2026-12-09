import * as THREE from 'three';
import { resolveTargetZ } from './ModeConfig.js';

export class GridShotMode {
  constructor(targetManager, scoreSystem, settings) {
    this.tm = targetManager;
    this.score = scoreSystem;
    this.settings = settings;
    this.cells = [];
    this._rebuildCells();
  }

  _rebuildCells() {
    const z = resolveTargetZ(this.settings, 16.5, 16.5);
    const dist = Math.max(5, 6 - z);
    const spacingX = Math.min(3.0, Math.max(1.2, dist * 0.125));
    const spacingY = Math.min(2.0, Math.max(0.95, dist * 0.088));
    this.cells = [];
    const cols = 4;
    const rows = 3;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.cells.push({
          id: r * cols + c,
          pos: new THREE.Vector3((c - 1.5) * spacingX, 1.4 + r * spacingY, z),
        });
      }
    }
  }

  start() {
    this._rebuildCells();
    const count = Math.max(1, Math.min(6, this.settings.targetCount || 3));
    for (let i = 0; i < count; i++) {
      this._spawnInFreeCell();
    }
  }

  _spawnInFreeCell() {
    const occupied = new Set(
      this.tm.spawner.getActiveTargets().map((t) => t.gridCell)
    );
    const available = this.cells.filter((c) => !occupied.has(c.id));
    if (available.length === 0) return;
    const pick = available[Math.floor(Math.random() * available.length)];
    this.tm.spawner.acquireSphere({
      position: pick.pos,
      radius: Math.max(0.22, this.settings.targetSize || 0.52),
      hp: 1,
      color: 0x38bdf8,
      movePattern: 'static',
      gridCell: pick.id,
    });
  }

  update() {
    const desired = Math.max(1, Math.min(6, this.settings.targetCount || 3));
    while (this.tm.spawner.getActiveTargets().length < desired) {
      this._spawnInFreeCell();
    }
  }

  onTargetHit(target, hitInfo) {
    const now = performance.now();
    const reactionMs = now - target.spawnTimeMs;
    target.deactivate();
    this.tm.spawnHitSparks(hitInfo.point, 0x38bdf8, 6);
    this.score.recordHit({
      isHeadshot: true,
      destroyed: true,
      points: 125,
      reactionMs,
      spawnTimeMs: target.spawnTimeMs,
      hitTimeMs: now,
    });
    this._spawnInFreeCell();
    return { destroyed: true, isHeadshot: true };
  }
}
