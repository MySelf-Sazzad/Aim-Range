import * as THREE from 'three';
import { BotTarget, getOutlineColorInfo } from './BotController.js';

const SHARED_SPHERE_GEOM = new THREE.SphereGeometry(1, 24, 18);
const SHARED_RING_GEOM = new THREE.TorusGeometry(1.09, 0.055, 8, 32);

export class SphereTarget {
  constructor(id) {
    this.id = id;
    this.kind = 'sphere';
    this.active = false;
    this.hp = 1;
    this.maxHp = 1;
    this.radius = 0.45;
    this.spawnTimeMs = 0;
    this.lifetime = 0;
    this.age = 0;

    this.movePattern = 'static';
    this.velocity = new THREE.Vector3();
    this.anchorPos = new THREE.Vector3();
    this.moveSpeed = 3.0;
    this.moveBounds = { minX: -8.5, maxX: 8.5, minY: 0.9, maxY: 4.5, minZ: -16, maxZ: -6 };
    this.directionTimer = 0;
    this.hitFlashTimer = 0;
    this.gridCell = null;

    this.group = new THREE.Group();
    this.coreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.15,
    });
    this.outlineMat = new THREE.MeshBasicMaterial({
      color: 0xff2e4c,
      side: THREE.BackSide,
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
    });

    this.coreMesh = new THREE.Mesh(SHARED_SPHERE_GEOM, this.coreMat);
    this.coreMesh.castShadow = true;
    this.coreMesh.userData = { targetRef: this, hitboxZone: 'head' };

    this.outlineMesh = new THREE.Mesh(SHARED_SPHERE_GEOM, this.outlineMat);
    this.outlineMesh.scale.setScalar(1.085);

    this.ringMesh = new THREE.Mesh(SHARED_RING_GEOM, this.ringMat);

    this.group.add(this.coreMesh);
    this.group.add(this.outlineMesh);
    this.group.add(this.ringMesh);
    this.group.visible = false;
    this.hitboxMeshes = [this.coreMesh];
  }

  setOutlineColor(colorId) {
    const info = getOutlineColorInfo(colorId);
    this.outlineMat.color.setHex(info.int);
    this.coreMat.color.setHex(info.int);
    this.coreMat.emissive.setHex(info.int);
  }

  activate({
    position,
    radius = 0.45,
    hp = 1,
    movePattern = 'static',
    moveSpeed = 3.0,
    lifetime = 0,
    gridCell = null,
    bounds = null,
    outlineColorId = 'red',
  }) {
    this.active = true;
    this.radius = radius;
    this.hp = hp;
    this.maxHp = hp;
    this.movePattern = movePattern;
    this.moveSpeed = moveSpeed;
    this.lifetime = lifetime;
    this.age = 0;
    this.spawnTimeMs = performance.now();
    this.gridCell = gridCell;
    this.hitFlashTimer = 0;
    this.directionTimer = 0;

    if (bounds) {
      this.moveBounds = { ...this.moveBounds, ...bounds };
    }

    this.anchorPos.copy(position);
    this.group.position.copy(position);
    this.group.scale.setScalar(0.15);
    this.group.visible = true;

    this.setOutlineColor(outlineColorId);
    this.coreMat.emissiveIntensity = 0.35;
    this.ringMat.opacity = 0.8;

    if (movePattern === 'horizontal') {
      this.velocity.set((Math.random() < 0.5 ? -1 : 1) * moveSpeed, 0, 0);
    } else if (movePattern === 'vertical') {
      this.velocity.set(0, (Math.random() < 0.5 ? -1 : 1) * moveSpeed, 0);
    } else if (movePattern === 'random') {
      this._pickRandomVelocity();
    } else {
      this.velocity.set(0, 0, 0);
    }
  }

  _pickRandomVelocity() {
    const angle = Math.random() * Math.PI * 2;
    this.velocity.set(
      Math.cos(angle) * this.moveSpeed,
      Math.sin(angle) * this.moveSpeed * 0.65,
      (Math.random() - 0.5) * this.moveSpeed * 0.35
    );
  }

  deactivate() {
    this.active = false;
    this.group.visible = false;
  }

  triggerHitFlash() {
    this.hitFlashTimer = 0.08;
    this.coreMat.emissiveIntensity = 1.4;
  }

  update(dt) {
    if (!this.active) return false;
    this.age += dt;

    const popProgress = Math.min(1, this.age / 0.09);
    const scale = this.radius * (0.3 + 0.7 * popProgress);
    this.group.scale.setScalar(scale);

    if (this.lifetime > 0 && this.age >= this.lifetime) {
      return true;
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      if (this.hitFlashTimer <= 0) {
        this.coreMat.emissiveIntensity = 0.35;
      }
    }

    if (this.movePattern !== 'static') {
      if (this.movePattern === 'random') {
        this.directionTimer += dt;
        if (this.directionTimer >= 0.8 + Math.random() * 0.9) {
          this.directionTimer = 0;
          this._pickRandomVelocity();
        }
      }

      const pos = this.group.position;
      pos.addScaledVector(this.velocity, dt);

      if (pos.x < this.moveBounds.minX) {
        pos.x = this.moveBounds.minX;
        this.velocity.x = Math.abs(this.velocity.x);
      } else if (pos.x > this.moveBounds.maxX) {
        pos.x = this.moveBounds.maxX;
        this.velocity.x = -Math.abs(this.velocity.x);
      }

      if (pos.y < this.moveBounds.minY) {
        pos.y = this.moveBounds.minY;
        this.velocity.y = Math.abs(this.velocity.y);
      } else if (pos.y > this.moveBounds.maxY) {
        pos.y = this.moveBounds.maxY;
        this.velocity.y = -Math.abs(this.velocity.y);
      }

      if (pos.z < this.moveBounds.minZ) {
        pos.z = this.moveBounds.minZ;
        this.velocity.z = Math.abs(this.velocity.z);
      } else if (pos.z > this.moveBounds.maxZ) {
        pos.z = this.moveBounds.maxZ;
        this.velocity.z = -Math.abs(this.velocity.z);
      }
    }

    return false;
  }
}

export class TargetSpawner {
  constructor(scene, spherePoolSize = 32, botPoolSize = 14) {
    this.scene = scene;
    this.spherePool = [];
    this.botPool = [];
    this.outlineColorId = 'red';
    this.lastBotVariant = 'trainingbot';

    for (let i = 0; i < spherePoolSize; i++) {
      const t = new SphereTarget(`sphere-${i}`);
      this.scene.add(t.group);
      this.spherePool.push(t);
    }

    for (let i = 0; i < botPoolSize; i++) {
      const b = new BotTarget(`bot-${i}`);
      this.scene.add(b.group);
      this.botPool.push(b);
    }
  }

  setOutlineColor(colorId) {
    this.outlineColorId = colorId || 'red';
    this.spherePool.forEach((s) => s.setOutlineColor(this.outlineColorId));
    this.botPool.forEach((b) => b.setOutlineColor(this.outlineColorId));
  }

  acquireSphere(options) {
    const slot = this.spherePool.find((t) => !t.active);
    if (!slot) return null;
    slot.activate({ outlineColorId: this.outlineColorId, ...options });
    return slot;
  }

  acquireBot(options = {}) {
    const slot = this.botPool.find((b) => !b.active);
    if (!slot) return null;
    let botVariant = options.botVariant;
    if (!botVariant || botVariant === 'random') {
      botVariant = Math.random() < 0.5 ? 'sage' : 'trainingbot';
    }
    this.lastBotVariant = botVariant;
    slot.activate({ outlineColorId: this.outlineColorId, ...options, botVariant });
    return slot;
  }

  releaseAll() {
    this.spherePool.forEach((t) => t.deactivate());
    this.botPool.forEach((b) => b.deactivate());
  }

  getActiveTargets() {
    const active = [];
    for (const s of this.spherePool) if (s.active) active.push(s);
    for (const b of this.botPool) if (b.active) active.push(b);
    return active;
  }

  getActiveHitboxMeshes() {
    const meshes = [];
    for (const s of this.spherePool) {
      if (s.active) meshes.push(...s.hitboxMeshes);
    }
    for (const b of this.botPool) {
      if (b.active) meshes.push(...b.hitboxMeshes);
    }
    return meshes;
  }
}
