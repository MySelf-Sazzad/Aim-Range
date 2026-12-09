import * as THREE from 'three';
import {
  DEFAULT_SENSITIVITY_SETTINGS,
  horizontalFovToVertical,
  movementToRadians,
} from '../systems/SensitivitySystem.js';

const MAX_PITCH = (88 * Math.PI) / 180;

export class CameraController {
  constructor(aspect = 16 / 9) {
    this.settings = { ...DEFAULT_SENSITIVITY_SETTINGS };
    this.aspect = aspect;

    const initialVfov = horizontalFovToVertical(this.settings.fov, aspect);
    this.camera = new THREE.PerspectiveCamera(initialVfov, aspect, 0.05, 160);
    this.camera.rotation.order = 'YXZ';

    this.basePosition = new THREE.Vector3(0, 1.65, 6);
    this.camera.position.copy(this.basePosition);

    // Player look orientation (aim)
    this.yaw = 0;
    this.pitch = 0;
    // Separate recoil offset so recovery brings aim smoothly back
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilRoll = 0;

    // Smoothing queue
    this.pendingYaw = 0;
    this.pendingPitch = 0;

    this.isADS = false;
    this.adsZoom = 1.25;
    this.currentHFov = this.settings.fov;

    // Movement bounds inside the shooting booth
    this.bounds = { minX: -5.5, maxX: 5.5, minZ: 1.5, maxZ: 9.0 };
    this.moveSpeed = 5.4;
    this.currentSpeedRatio = 0;
    this.isCrouching = false;
  }

  setSettings(nextSettings) {
    this.settings = { ...this.settings, ...nextSettings };
    this.updateProjection();
  }

  setAspect(aspect) {
    this.aspect = Math.max(0.5, aspect || 16 / 9);
    this.updateProjection();
  }

  updateProjection() {
    const zoom = this.isADS ? (this.adsZoom || 1.25) : 1.0;
    const targetHFov = this.settings.fov / zoom;
    this.camera.fov = horizontalFovToVertical(targetHFov, this.aspect);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
  }

  setADS(active, zoom = 1.25) {
    this.isADS = Boolean(active);
    this.adsZoom = Math.max(1.0, Number(zoom) || 1.25);
  }

  resetPose() {
    this.yaw = 0;
    this.pitch = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilRoll = 0;
    this.pendingYaw = 0;
    this.pendingPitch = 0;
    this.camera.position.copy(this.basePosition);
    this._syncRotation();
  }

  handleMouseMove(dx, dy) {
    const { yawDelta, pitchDelta } = movementToRadians(dx, dy, this.settings, this.isADS);
    if (this.settings.mouseSmoothing) {
      this.pendingYaw += yawDelta;
      this.pendingPitch += pitchDelta;
    } else {
      this.yaw += yawDelta;
      this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch + pitchDelta));
      this._syncRotation();
    }
  }

  setRecoilOffset(pitch, yaw, roll = 0) {
    this.recoilPitch = pitch;
    this.recoilYaw = yaw;
    this.recoilRoll = roll;
  }

  update(dt, movementInput = { forward: 0, strafe: 0 }, allowMovement = true, isCrouching = false) {
    this.isCrouching = Boolean(isCrouching);
    const targetEyeY = this.isCrouching ? 1.18 : this.basePosition.y;
    this.camera.position.y += (targetEyeY - this.camera.position.y) * Math.min(1, dt * 14);

    if (this.settings.mouseSmoothing && (Math.abs(this.pendingYaw) > 1e-6 || Math.abs(this.pendingPitch) > 1e-6)) {
      const alpha = 1 - Math.exp(-(1 - (this.settings.smoothingFactor || 0.35)) * 45 * dt);
      const stepYaw = this.pendingYaw * alpha;
      const stepPitch = this.pendingPitch * alpha;
      this.pendingYaw -= stepYaw;
      this.pendingPitch -= stepPitch;
      this.yaw += stepYaw;
      this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch + stepPitch));
    }

    // Smooth ADS FOV transition
    const zoom = this.isADS ? (this.adsZoom || 1.25) : 1.0;
    const desiredHFov = this.settings.fov / zoom;
    if (Math.abs(this.currentHFov - desiredHFov) > 0.05) {
      this.currentHFov += (desiredHFov - this.currentHFov) * Math.min(1, dt * 16);
      this.camera.fov = horizontalFovToVertical(this.currentHFov, this.aspect);
      this.camera.updateProjectionMatrix();
    }

    // WASD Movement within shooting box (slower when crouching like Valorant)
    const speedScale = this.isCrouching ? 0.55 : 1.0;
    if (allowMovement && (movementInput.forward !== 0 || movementInput.strafe !== 0)) {
      const forwardVec = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const rightVec = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const moveVec = new THREE.Vector3()
        .addScaledVector(forwardVec, movementInput.forward)
        .addScaledVector(rightVec, movementInput.strafe);

      if (moveVec.lengthSq() > 0) {
        moveVec.normalize().multiplyScalar(this.moveSpeed * speedScale * dt);
        this.camera.position.x = Math.max(
          this.bounds.minX,
          Math.min(this.bounds.maxX, this.camera.position.x + moveVec.x)
        );
        this.camera.position.z = Math.max(
          this.bounds.minZ,
          Math.min(this.bounds.maxZ, this.camera.position.z + moveVec.z)
        );
      }
      this.currentSpeedRatio = Math.min(1, Math.hypot(movementInput.forward, movementInput.strafe)) * speedScale;
    } else {
      this.currentSpeedRatio = Math.max(0, this.currentSpeedRatio - dt * 8);
    }

    this._syncRotation();
  }

  _syncRotation() {
    this.camera.rotation.y = this.yaw + this.recoilYaw;
    this.camera.rotation.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch + this.recoilPitch));
    this.camera.rotation.z = this.recoilRoll;
  }
}
