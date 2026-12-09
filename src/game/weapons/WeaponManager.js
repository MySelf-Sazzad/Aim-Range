import * as THREE from 'three';
import { getWeaponConfig } from './WeaponConfig.js';
import { createVandalModel } from './Vandal.js';
import { createPhantomModel } from './Phantom.js';
import { createGhostModel } from './Ghost.js';
import { createSheriffModel } from './Sheriff.js';
import { Gun } from './Gun.js';
import { AudioManager } from '../systems/AudioManager.js';
import { preloadWeaponModels } from './WeaponModelLoader.js';

const DEG_TO_RAD = Math.PI / 180;

export class WeaponManager {
  constructor(camera) {
    this.camera = camera;
    this.mountGroup = new THREE.Group();
    this.camera.add(this.mountGroup);

    // Dedicated viewmodel key light so weapons are always crisp & never pitch black
    this.viewmodelLight = new THREE.PointLight(0xf8fafc, 2.4, 3.2);
    this.viewmodelLight.position.set(0.35, 0.35, 0.25);
    this.camera.add(this.viewmodelLight);

    this.currentWeaponId = 'vandal';
    this.config = getWeaponConfig('vandal');
    this.gun = new Gun(this.config);
    this.requireReload = true;

    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.viewmodelKickZ = 0;
    this.viewmodelKickY = 0;
    this.viewmodelKickPitch = 0;
    this.viewmodelKickRoll = 0;
    this.viewmodelShakeTimer = 0;
    this.viewmodelShakeSeed = 0;
    this.cameraShakeTimer = 0;
    this.cameraShakeDuration = 0.16;
    this.cameraShakeAmp = 0;
    this.cameraShakeDir = 1;
    this.lastErrorDeg = this.config.error?.firstShotDegrees || 0.25;
    this.lastFiringErrorDeg = this.lastErrorDeg;
    this.lastMovementErrorDeg = 0;

    this.isADS = false;
    this.models = {};
    this.muzzleAnchors = {};
    this.muzzleFlashMesh = null;
    this.muzzleLight = null;
    this.muzzleFlashTimer = 0;

    this.bobTimer = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.basePos = new THREE.Vector3(0.23, -0.22, -0.35);

    this._buildModels();
    preloadWeaponModels();
    this.selectWeapon('vandal');
  }

  _buildModels() {
    const builders = {
      vandal: createVandalModel,
      phantom: createPhantomModel,
      ghost: createGhostModel,
      sheriff: createSheriffModel,
    };

    for (const [id, build] of Object.entries(builders)) {
      const { group, muzzleAnchor } = build();
      group.visible = false;
      this.mountGroup.add(group);
      this.models[id] = group;
      this.muzzleAnchors[id] = muzzleAnchor;
    }

    const flashGeom = new THREE.OctahedronGeometry(0.055, 0);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0.9,
    });
    this.muzzleFlashMesh = new THREE.Mesh(flashGeom, flashMat);
    this.muzzleFlashMesh.visible = false;
    this.mountGroup.add(this.muzzleFlashMesh);

    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 4);
    this.mountGroup.add(this.muzzleLight);
  }

  selectWeapon(weaponId) {
    const cfg = getWeaponConfig(weaponId);
    this.currentWeaponId = cfg.id;
    this.config = cfg;
    this.gun = new Gun(cfg);
    this.gun.setRequireReload(this.requireReload);
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.viewmodelKickZ = 0;
    this.viewmodelKickY = 0;
    this.viewmodelKickPitch = 0;
    this.viewmodelKickRoll = 0;
    this.viewmodelShakeTimer = 0;
    this.cameraShakeTimer = 0;
    this.cameraShakeAmp = 0;
    this.lastErrorDeg = cfg.error?.firstShotDegrees || 0.25;
    this.lastFiringErrorDeg = this.lastErrorDeg;
    this.lastMovementErrorDeg = 0;

    for (const [id, model] of Object.entries(this.models)) {
      model.visible = id === cfg.id;
    }

    if (cfg.id === 'sheriff') {
      this.basePos.set(0.22, -0.19, -0.34);
    } else if (cfg.id === 'ghost') {
      this.basePos.set(0.22, -0.19, -0.40);
    } else {
      this.basePos.set(0.23, -0.22, -0.35);
    }
  }

  setRequireReload(enabled) {
    this.requireReload = Boolean(enabled);
    this.gun.setRequireReload(this.requireReload);
  }

  setADS(active) {
    this.isADS = Boolean(active) && Boolean(this.config.firing.ads);
  }

  addMouseSway(dx, dy) {
    this.swayX = Math.max(-0.025, Math.min(0.025, this.swayX - dx * 0.000045));
    this.swayY = Math.max(-0.025, Math.min(0.025, this.swayY + dy * 0.000045));
  }

  startReload(nowMs = performance.now()) {
    const started = this.gun.reload(nowMs);
    if (started) {
      AudioManager.playReload();
    }
    return started;
  }

  /**
   * Advances the Gun clock, heat recovery, view smoothing, viewmodel animation,
   * and returns any shots fired this frame in degrees { yaw, pitch }.
   */
  step(nowMs, dt, inp = {}) {
    const adsActive = Boolean(inp.ads) && Boolean(this.config.firing.ads);
    this.isADS = adsActive;

    const out = this.gun.update(nowMs, {
      fire: Boolean(inp.fire),
      pressed: Boolean(inp.pressed),
      ads: adsActive,
      crouched: Boolean(inp.crouched),
      speed: Number(inp.speed || 0),
      airborne: Boolean(inp.airborne),
    });

    if (out.emptyClick) {
      AudioManager.playEmptyClick();
    }
    if (out.triggeredReload) {
      AudioManager.playReload();
    }

    // Smooth camera recoil (degrees -> Three.js radians: +X=up, -Y=right)
    this.recoilPitch = out.view.pitch * DEG_TO_RAD;
    this.recoilYaw = -out.view.yaw * DEG_TO_RAD;

    const moveSpeedRatio = Number(inp.speed || 0);
    const pureFiringErrDeg = this.gun._error(
      { crouched: inp.crouched, speed: 0, airborne: false },
      adsActive
    );
    const totalErrDeg = this.gun._error(inp, adsActive);
    this.lastFiringErrorDeg = pureFiringErrDeg;
    this.lastMovementErrorDeg = Math.max(0, totalErrDeg - pureFiringErrDeg);
    this.lastErrorDeg = totalErrDeg;

    const anchor = this.muzzleAnchors[this.currentWeaponId];
    const muzzleWorldPos = new THREE.Vector3();
    if (anchor) {
      anchor.getWorldPosition(muzzleWorldPos);
    }

    if (out.shots.length > 0) {
      for (const s of out.shots) {
        AudioManager.playWeaponFire(this.currentWeaponId, s.shotIndex || 0);
      }

      if (this.currentWeaponId === 'sheriff') {
        this.viewmodelKickZ = Math.min(0.13, this.viewmodelKickZ + 0.078);
        this.viewmodelKickY = Math.min(0.095, this.viewmodelKickY + 0.056);
        this.viewmodelKickPitch = Math.min(0.48, this.viewmodelKickPitch + 0.38);
        this.viewmodelKickRoll = Math.max(
          -0.22,
          Math.min(0.22, this.viewmodelKickRoll + (Math.random() > 0.5 ? 1 : -1) * 0.12)
        );
        this.viewmodelShakeTimer = 0.24;
        this.viewmodelShakeSeed = Math.random() * 10;
        this.cameraShakeDuration = 0.17;
        this.cameraShakeTimer = 0.17;
        this.cameraShakeAmp = 1.0;
        this.cameraShakeDir = Math.random() > 0.5 ? 1 : -1;
      } else {
        this.viewmodelKickZ = Math.min(
          0.085,
          this.viewmodelKickZ + 0.032 * (this.config.recoilIntensity || 1)
        );
        this.viewmodelKickY = Math.min(
          0.03,
          this.viewmodelKickY + 0.008 * (this.config.recoilIntensity || 1)
        );
        this.viewmodelKickPitch = Math.min(
          0.16,
          this.viewmodelKickPitch + 0.055 * (this.config.recoilIntensity || 1)
        );
        if (this.currentWeaponId === 'vandal') {
          this.viewmodelShakeTimer = 0.075;
          this.viewmodelShakeSeed = Math.random() * 10;
        }
      }

      if (anchor) {
        this.muzzleFlashMesh.position.copy(anchor.position);
        this.muzzleFlashMesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        const scale =
          this.currentWeaponId === 'phantom' || this.currentWeaponId === 'ghost' ? 0.55 : 1.1;
        this.muzzleFlashMesh.scale.setScalar(scale * (0.85 + Math.random() * 0.4));
        this.muzzleFlashMesh.visible = true;
        this.muzzleLight.position.copy(anchor.position);
        this.muzzleLight.intensity = this.currentWeaponId === 'phantom' ? 1.0 : 2.8;
        this.muzzleFlashTimer = 0.038;
      }
    }

    // Smooth viewmodel decay & movement bob
    const isHeavy = this.currentWeaponId === 'sheriff';
    const vmDecayPitch = Math.exp((isHeavy ? -9.5 : -18) * dt);
    const vmDecayPos = Math.exp((isHeavy ? -12 : -18) * dt);
    this.viewmodelKickZ *= vmDecayPos;
    this.viewmodelKickY *= vmDecayPitch;
    this.viewmodelKickPitch *= vmDecayPitch;
    this.viewmodelKickRoll *= vmDecayPos;

    if (this.viewmodelShakeTimer > 0) {
      this.viewmodelShakeTimer = Math.max(0, this.viewmodelShakeTimer - dt);
    }
    if (this.cameraShakeTimer > 0) {
      this.cameraShakeTimer = Math.max(0, this.cameraShakeTimer - dt);
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashMesh.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    const swayDecay = Math.exp(-10 * dt);
    this.swayX *= swayDecay;
    this.swayY *= swayDecay;

    if (moveSpeedRatio > 0.05) {
      this.bobTimer += dt * 10 * moveSpeedRatio;
    } else {
      this.bobTimer += dt * 1.5;
    }

    const bobX = moveSpeedRatio > 0.05 ? Math.cos(this.bobTimer) * 0.008 * moveSpeedRatio : 0;
    const bobY =
      moveSpeedRatio > 0.05
        ? Math.abs(Math.sin(this.bobTimer)) * -0.01 * moveSpeedRatio
        : Math.sin(this.bobTimer) * 0.0018;

    let reloadDrop = 0;
    let reloadTilt = 0;
    if (out.reloading) {
      const curve = Math.sin(out.reloadProgress * Math.PI);
      reloadDrop = -0.14 * curve;
      reloadTilt = -0.55 * curve;
    }

    let shakeX = 0;
    let shakeY = 0;
    let shakePitch = 0;
    let shakeRoll = 0;
    if (this.viewmodelShakeTimer > 0) {
      const dur = this.currentWeaponId === 'sheriff' ? 0.24 : 0.075;
      const u = this.viewmodelShakeTimer / dur;
      const env = u * u;
      const strength = this.currentWeaponId === 'sheriff' ? 1.0 : 0.22;
      const tPhase = (dur - this.viewmodelShakeTimer) * 78 + this.viewmodelShakeSeed;
      shakeX = Math.sin(tPhase * 1.15) * 0.011 * env * strength;
      shakeY = Math.cos(tPhase * 1.45) * 0.012 * env * strength;
      shakePitch = Math.sin(tPhase * 1.8) * 0.045 * env * strength;
      shakeRoll = Math.cos(tPhase * 1.3) * 0.06 * env * strength;
    }

    const adsShiftX = adsActive ? -0.11 : 0;
    const adsShiftY = adsActive ? 0.03 : 0;

    this.mountGroup.position.set(
      this.basePos.x + adsShiftX + this.swayX + bobX + shakeX,
      this.basePos.y + adsShiftY + this.swayY + bobY + this.viewmodelKickY + reloadDrop + shakeY,
      this.basePos.z + this.viewmodelKickZ
    );

    this.mountGroup.rotation.set(
      this.viewmodelKickPitch + reloadTilt + shakePitch,
      this.swayX * 1.2,
      this.viewmodelKickRoll + reloadTilt * 0.45 + shakeRoll
    );

    return {
      ...out,
      muzzleWorldPos,
    };
  }

  getCameraShakeOffset() {
    if (this.cameraShakeTimer <= 0 || this.cameraShakeAmp <= 0) {
      return { pitchRad: 0, yawRad: 0, rollRad: 0 };
    }
    const dur = this.cameraShakeDuration || 0.17;
    const u = this.cameraShakeTimer / dur;
    const env = u * u;
    const elapsed = dur - this.cameraShakeTimer;
    return {
      pitchRad: (0.014 * env + 0.005 * env * Math.sin(elapsed * 75)) * this.cameraShakeAmp,
      yawRad: 0.004 * env * Math.sin(elapsed * 92 + 0.7) * this.cameraShakeDir * this.cameraShakeAmp,
      rollRad: 0.011 * env * Math.sin(elapsed * 62) * this.cameraShakeDir * this.cameraShakeAmp,
    };
  }

  getCrosshairKickOffset() {
    if (this.currentWeaponId !== 'sheriff') {
      return { xPx: 0, yPx: 0 };
    }
    const liftPx = -(this.viewmodelKickPitch * 52 + this.viewmodelKickY * 80);
    let shakeXPx = 0;
    let shakeYPx = 0;
    if (this.viewmodelShakeTimer > 0) {
      const dur = 0.24;
      const u = this.viewmodelShakeTimer / dur;
      const env = u * u;
      const tPhase = (dur - this.viewmodelShakeTimer) * 78 + this.viewmodelShakeSeed;
      shakeXPx = Math.sin(tPhase * 1.15) * 3.5 * env;
      shakeYPx = Math.cos(tPhase * 1.45) * 3.0 * env;
    }
    const yPx = liftPx + shakeYPx;
    if (Math.abs(shakeXPx) < 0.05 && Math.abs(yPx) < 0.05) {
      return { xPx: 0, yPx: 0 };
    }
    return { xPx: shakeXPx, yPx };
  }

  getCrosshairErrorPx(moveSpeedRatio = 0, useMovementError = false, useFiringError = true) {
    let errorPx = 0;
    if (useFiringError) {
      let baseDeg = this.config.error?.firstShotDegrees || 0.25;
      if (this.isADS && this.config.error?.ads) {
        baseDeg = Math.max(
          0.05,
          baseDeg * this.config.error.ads.error + this.config.error.ads.errorAdd
        );
      }
      const fireHeatDeg = Math.max(0, this.lastFiringErrorDeg - baseDeg);
      errorPx += fireHeatDeg * 14;
    }
    if (useMovementError) {
      const moveDeg = this.lastMovementErrorDeg;
      errorPx += moveDeg > 0 ? moveDeg * 2.4 : moveSpeedRatio * 14;
    }
    return Math.min(42, Math.max(0, errorPx));
  }

  getState() {
    return {
      weaponId: this.currentWeaponId,
      weaponName: this.config.name,
      firingMode: this.config.firingModeLabel,
      ammo: this.requireReload ? this.gun.ammo : Infinity,
      magazineSize: this.config.magazineSize,
      requireReload: this.requireReload,
      isReloading: this.gun.reloading,
      reloadProgress: this.gun.reloading
        ? Math.max(
            0,
            Math.min(
              1,
              1 - (this.gun.reloadEnd - performance.now()) / (this.config.reloadDuration * 1000)
            )
          )
        : 0,
    };
  }
}
