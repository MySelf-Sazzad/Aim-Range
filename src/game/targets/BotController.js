import * as THREE from 'three';
import { loadSageBotAssets, loadTrainingBotAssets, preloadBotModels } from './BotModelLoader.js';

export const ENEMY_OUTLINE_COLORS = {
  red: { id: 'red', name: 'Red', hex: '#ff2e4c', int: 0xff2e4c },
  yellow: { id: 'yellow', name: 'Yellow', hex: '#fde047', int: 0xfde047 },
  cyan: { id: 'cyan', name: 'Cyan', hex: '#00f5ff', int: 0x00f5ff },
  purple: { id: 'purple', name: 'Purple', hex: '#c084fc', int: 0xc084fc },
};

export function getOutlineColorInfo(colorId = 'red') {
  return ENEMY_OUTLINE_COLORS[colorId] || ENEMY_OUTLINE_COLORS.red;
}

// Fast shared invisible hitbox primitives aligned precisely to the enlarged-head Sage 3D model
const HITBOX_GEOM = {
  head: new THREE.SphereGeometry(0.215, 12, 10),
  torso: new THREE.BoxGeometry(0.48, 0.78, 0.28),
  legs: new THREE.BoxGeometry(0.38, 0.84, 0.26),
  headHalo: new THREE.TorusGeometry(0.24, 0.015, 8, 24),
};

const INVISIBLE_HITBOX_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  colorWrite: false,
});

export class BotTarget {
  constructor(id) {
    this.id = id;
    this.kind = 'bot';
    this.active = false;
    this.hp = 100;
    this.maxHp = 100;
    this.spawnTimeMs = 0;
    this.lifetime = 0;
    this.age = 0;

    this.moveType = 'stationary';
    this.moveSpeed = 2.4;
    this.strafeDirection = 1;
    this.strafeTimer = 0;
    this.strafeDuration = 1.4;
    this.anchorPos = new THREE.Vector3();
    this.boundsX = 8.5;
    this.hitFlashTimer = 0;
    this.flinchTimer = 0;
    this.outlineColorId = 'red';
    this.botVariant = 'sage';

    // Tactical cover peek state (used when moveType === 'cover')
    this.coverAnchorX = 0;
    this.coverState = 'peeking'; // 'hidden' | 'peeking'
    this.coverStateTimer = 0;
    this.coverPeekOffset = 1.6;

    this.group = new THREE.Group();
    this._buildMesh();
  }

  _buildMesh() {
    this.sageMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.5,
      metalness: 0.14,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    this.orbMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.2,
    });
    this.outlineMat = new THREE.MeshBasicMaterial({
      color: 0xff2e4c,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.96,
    });

    // Subtle headshot-only halo above Sage's enlarged head (hidden unless headshotOnly mode)
    this.headHaloMat = new THREE.MeshBasicMaterial({
      color: 0xff2e4c,
      transparent: true,
      opacity: 0.9,
    });
    this.headHaloMesh = new THREE.Mesh(HITBOX_GEOM.headHalo, this.headHaloMat);
    this.headHaloMesh.rotation.x = Math.PI / 2;
    this.headHaloMesh.position.set(0, 2.12, 0.02);
    this.headHaloMesh.visible = false;
    this.group.add(this.headHaloMesh);

    // Accurate raycast hitboxes mapped to Sage's enlarged head & body coordinates
    this.headMesh = new THREE.Mesh(HITBOX_GEOM.head, INVISIBLE_HITBOX_MAT);
    this.headMesh.position.set(0, 1.82, 0.02);
    this.headMesh.userData = { targetRef: this, hitboxZone: 'head' };
    this.group.add(this.headMesh);

    const torsoHitbox = new THREE.Mesh(HITBOX_GEOM.torso, INVISIBLE_HITBOX_MAT);
    torsoHitbox.position.set(0, 1.24, 0);
    torsoHitbox.userData = { targetRef: this, hitboxZone: 'body' };
    this.group.add(torsoHitbox);

    const legsHitbox = new THREE.Mesh(HITBOX_GEOM.legs, INVISIBLE_HITBOX_MAT);
    legsHitbox.position.set(0, 0.44, 0);
    legsHitbox.userData = { targetRef: this, hitboxZone: 'body' };
    this.group.add(legsHitbox);

    this.hitboxMeshes = [this.headMesh, torsoHitbox, legsHitbox];

    // Attach shared vertex-colored 3D Sage & Training Bot models asynchronously in browser
    this.sageVisualGroup = new THREE.Group();
    this.trainingBotVisualGroup = new THREE.Group();
    this.trainingBotVisualGroup.visible = false;
    this.group.add(this.sageVisualGroup);
    this.group.add(this.trainingBotVisualGroup);

    if (typeof window !== 'undefined') {
      preloadBotModels();
      loadSageBotAssets()
        .then(({ characterGeom, orbGeom, outlineGeom }) => {
          const sageBody = new THREE.Mesh(characterGeom, this.sageMat);
          sageBody.castShadow = true;
          sageBody.receiveShadow = true;

          const sageOrb = new THREE.Mesh(orbGeom, this.orbMat);
          sageOrb.castShadow = true;

          const sageOutline = new THREE.Mesh(outlineGeom, this.outlineMat);

          this.sageVisualGroup.add(sageBody);
          this.sageVisualGroup.add(sageOrb);
          this.sageVisualGroup.add(sageOutline);
        })
        .catch((err) => {
          console.warn('[BotController] Failed to load sage.obj:', err);
        });

      loadTrainingBotAssets()
        .then(({ characterGeom, outlineGeom }) => {
          const botBody = new THREE.Mesh(characterGeom, this.sageMat);
          botBody.castShadow = true;
          botBody.receiveShadow = true;

          const botOutline = new THREE.Mesh(outlineGeom, this.outlineMat);

          this.trainingBotVisualGroup.add(botBody);
          this.trainingBotVisualGroup.add(botOutline);
        })
        .catch((err) => {
          console.warn('[BotController] Failed to load trainingbot.stl:', err);
        });
    }
  }

  setBotVariant(variant = 'sage') {
    this.botVariant = variant === 'trainingbot' ? 'trainingbot' : 'sage';
    if (this.sageVisualGroup) {
      this.sageVisualGroup.visible = this.botVariant === 'sage';
    }
    if (this.trainingBotVisualGroup) {
      this.trainingBotVisualGroup.visible = this.botVariant === 'trainingbot';
    }
  }

  setOutlineColor(colorId) {
    const info = getOutlineColorInfo(colorId);
    this.outlineColorId = info.id;
    this.outlineMat.color.setHex(info.int);
    this.headHaloMat.color.setHex(info.int);
  }

  activate({
    position,
    scale = 1,
    hp = 100,
    moveType = 'stationary',
    moveSpeed = 2.4,
    boundsX = 8.5,
    lifetime = 0,
    headshotOnly = false,
    outlineColorId = 'red',
    coverAnchorX = null,
    botVariant = 'sage',
  }) {
    this.active = true;
    this.hp = hp;
    this.maxHp = hp;
    this.moveType = moveType;
    this.moveSpeed = moveSpeed;
    this.boundsX = boundsX;
    this.lifetime = lifetime;
    this.age = 0;
    this.spawnTimeMs = performance.now();
    this.strafeDirection = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer = 0;
    this.strafeDuration = 0.7 + Math.random() * 1.4;
    this.hitFlashTimer = 0;
    this.flinchTimer = 0;

    this.coverAnchorX = coverAnchorX ?? position.x;
    this.coverState = Math.random() < 0.65 ? 'peeking' : 'hidden';
    this.coverStateTimer = 0.7 + Math.random() * 1.1;
    this.coverPeekOffset = (Math.random() < 0.5 ? -1 : 1) * (1.45 + Math.random() * 0.85);

    this.anchorPos.copy(position);
    this.group.position.copy(position);
    this.group.scale.setScalar(scale);
    this.group.rotation.set(0, 0, 0);
    this.group.visible = true;

    this.headHaloMesh.visible = Boolean(headshotOnly);
    this.setBotVariant(botVariant);
    this.setOutlineColor(outlineColorId);
    this.sageMat.emissive.setHex(0x000000);
    this.sageMat.emissiveIntensity = 0;
  }

  deactivate() {
    this.active = false;
    this.group.visible = false;
  }

  triggerHitReaction(isHeadshot) {
    this.hitFlashTimer = 0.1;
    this.flinchTimer = 0.14;
    if (isHeadshot) {
      this.sageMat.emissive.setHex(0xffffff);
      this.sageMat.emissiveIntensity = 0.55;
    } else {
      this.sageMat.emissive.setHex(0xff8844);
      this.sageMat.emissiveIntensity = 0.35;
    }
  }

  update(dt, cameraPos) {
    if (!this.active) return false;
    this.age += dt;

    if (this.lifetime > 0 && this.age >= this.lifetime) {
      return true;
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      if (this.hitFlashTimer <= 0) {
        this.sageMat.emissive.setHex(0x000000);
        this.sageMat.emissiveIntensity = 0;
      }
    }

    if (this.flinchTimer > 0) {
      this.flinchTimer -= dt;
      this.group.rotation.x = -0.18 * (this.flinchTimer / 0.14);
    } else {
      this.group.rotation.x = 0;
    }

    if (this.moveType === 'cover') {
      this.coverStateTimer -= dt;
      if (this.coverStateTimer <= 0) {
        if (this.coverState === 'peeking') {
          this.coverState = 'hidden';
          this.coverStateTimer = 0.65 + Math.random() * 0.85;
        } else {
          this.coverState = 'peeking';
          this.coverStateTimer = 1.2 + Math.random() * 1.3;
          this.coverPeekOffset = (Math.random() < 0.5 ? -1 : 1) * (1.45 + Math.random() * 0.9);
        }
      }
      const targetX =
        this.coverState === 'hidden'
          ? this.coverAnchorX
          : Math.max(-this.boundsX, Math.min(this.boundsX, this.coverAnchorX + this.coverPeekOffset));
      const dx = targetX - this.group.position.x;
      const maxStep = Math.max(1.8, this.moveSpeed * 1.25) * dt;
      if (Math.abs(dx) <= maxStep) {
        this.group.position.x = targetX;
      } else {
        this.group.position.x += Math.sign(dx) * maxStep;
      }
    } else if (this.moveType === 'strafe' || this.moveType === 'patrol') {
      this.strafeTimer += dt;
      if (this.strafeTimer >= this.strafeDuration) {
        this.strafeTimer = 0;
        this.strafeDirection *= -1;
        this.strafeDuration = 0.65 + Math.random() * 1.3;
      }

      this.group.position.x += this.strafeDirection * this.moveSpeed * dt;
      if (this.group.position.x > this.boundsX) {
        this.group.position.x = this.boundsX;
        this.strafeDirection = -1;
      } else if (this.group.position.x < -this.boundsX) {
        this.group.position.x = -this.boundsX;
        this.strafeDirection = 1;
      }

      if (this.moveType === 'patrol') {
        this.group.position.z =
          this.anchorPos.z + Math.sin(this.age * 1.6) * 2.2;
      }
    }

    if (cameraPos) {
      const dx = cameraPos.x - this.group.position.x;
      const dz = cameraPos.z - this.group.position.z;
      this.group.rotation.y = Math.atan2(dx, dz);
    }

    return false;
  }
}
