import * as THREE from 'three';

export class HitDetection {
  constructor() {
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 140;
    this._dir = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
  }

  /**
   * Casts a ray using exact Euler yaw & pitch radians (base aim + bullet recoil/spread degrees),
   * matching Gun._shoot()'s absolute shot direction.
   */
  castShotAngles(originPos, yawRad, pitchRad, targetMeshes = [], environmentMeshes = []) {
    this._euler.set(pitchRad, yawRad, 0, 'YXZ');
    this._dir.set(0, 0, -1).applyEuler(this._euler).normalize();
    return this._castRay(originPos, this._dir, targetMeshes, environmentMeshes);
  }

  _castRay(originPos, dirVec, targetMeshes = [], environmentMeshes = []) {
    this.raycaster.set(originPos, dirVec);

    const targetHits = targetMeshes.length > 0 ? this.raycaster.intersectObjects(targetMeshes, false) : [];
    const envHits =
      environmentMeshes.length > 0 ? this.raycaster.intersectObjects(environmentMeshes, false) : [];

    const firstTarget = targetHits[0] || null;
    const firstEnv = envHits[0] || null;

    if (firstTarget && (!firstEnv || firstTarget.distance <= firstEnv.distance)) {
      return {
        hitTarget: true,
        target: firstTarget.object.userData?.targetRef || null,
        hitboxZone: firstTarget.object.userData?.hitboxZone || 'body',
        point: firstTarget.point.clone(),
        normal: firstTarget.face ? firstTarget.face.normal.clone() : new THREE.Vector3(0, 0, 1),
        distance: firstTarget.distance,
        rayEndPoint: firstTarget.point.clone(),
      };
    }

    if (firstEnv) {
      return {
        hitTarget: false,
        hitEnvironment: true,
        point: firstEnv.point.clone(),
        normal: firstEnv.face
          ? firstEnv.face.normal
              .clone()
              .transformDirection(firstEnv.object.matrixWorld)
          : new THREE.Vector3(0, 1, 0),
        distance: firstEnv.distance,
        rayEndPoint: firstEnv.point.clone(),
      };
    }

    return {
      hitTarget: false,
      hitEnvironment: false,
      rayEndPoint: originPos.clone().addScaledVector(dirVec, 60),
    };
  }

  /**
   * Fires a ray from the camera center perturbed by spreadAngle (radians).
   * Checks targets first, then environment meshes for bullet impact decals.
   */
  castShot(camera, spreadAngle = 0, targetMeshes = [], environmentMeshes = []) {
    camera.getWorldDirection(this._dir);

    if (spreadAngle > 0.00001) {
      // Uniform circular cone perturbation
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const r = Math.sqrt(v) * Math.tan(spreadAngle);

      this._right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      this._up.set(0, 1, 0).applyQuaternion(camera.quaternion);

      this._dir
        .addScaledVector(this._right, Math.cos(theta) * r)
        .addScaledVector(this._up, Math.sin(theta) * r)
        .normalize();
    }

    this.raycaster.set(camera.position, this._dir);

    const targetHits = targetMeshes.length > 0 ? this.raycaster.intersectObjects(targetMeshes, false) : [];
    const envHits =
      environmentMeshes.length > 0 ? this.raycaster.intersectObjects(environmentMeshes, false) : [];

    const firstTarget = targetHits[0] || null;
    const firstEnv = envHits[0] || null;

    if (firstTarget && (!firstEnv || firstTarget.distance <= firstEnv.distance)) {
      return {
        hitTarget: true,
        target: firstTarget.object.userData?.targetRef || null,
        hitboxZone: firstTarget.object.userData?.hitboxZone || 'body',
        point: firstTarget.point.clone(),
        normal: firstTarget.face ? firstTarget.face.normal.clone() : new THREE.Vector3(0, 0, 1),
        distance: firstTarget.distance,
        rayEndPoint: firstTarget.point.clone(),
      };
    }

    if (firstEnv) {
      return {
        hitTarget: false,
        hitEnvironment: true,
        point: firstEnv.point.clone(),
        normal: firstEnv.face
          ? firstEnv.face.normal
              .clone()
              .transformDirection(firstEnv.object.matrixWorld)
          : new THREE.Vector3(0, 1, 0),
        distance: firstEnv.distance,
        rayEndPoint: firstEnv.point.clone(),
      };
    }

    return {
      hitTarget: false,
      hitEnvironment: false,
      rayEndPoint: camera.position.clone().addScaledVector(this._dir, 60),
    };
  }

  /**
   * Exact zero-spread center-screen raycast used for continuous tracking accuracy checks.
   */
  isCrosshairOnTarget(camera, targetMeshes = []) {
    if (targetMeshes.length === 0) return false;
    camera.getWorldDirection(this._dir);
    this.raycaster.set(camera.position, this._dir);
    const hits = this.raycaster.intersectObjects(targetMeshes, false);
    return hits.length > 0;
  }
}
