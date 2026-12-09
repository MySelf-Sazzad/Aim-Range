import * as THREE from 'three';
import { TargetSpawner } from './TargetSpawner.js';
import { HitDetection } from './HitDetection.js';

const SHARED_SPARK_GEOM = new THREE.BoxGeometry(0.045, 0.045, 0.045);
const SHARED_IMPACT_GEOM = new THREE.CircleGeometry(0.045, 10);

export class TargetManager {
  constructor(scene) {
    this.scene = scene;
    this.spawner = new TargetSpawner(scene);
    this.hitDetection = new HitDetection();

    this.tracers = [];
    this.sparks = [];
    this.impactMarks = [];
    this.maxImpactMarks = 40;

    this._initEffectPools();
  }

  _initEffectPools() {
    // Pool bullet impact marks
    for (let i = 0; i < this.maxImpactMarks; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x0a0c10,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const mesh = new THREE.Mesh(SHARED_IMPACT_GEOM, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.impactMarks.push({ mesh, age: 0, active: false });
    }
    this.impactCursor = 0;

    // Pool tracers
    for (let i = 0; i < 12; i++) {
      const geom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 0, -1),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd27d,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(geom, mat);
      line.visible = false;
      this.scene.add(line);
      this.tracers.push({ line, mat, life: 0, maxLife: 0.075, active: false });
    }

    // Pool sparks for hit/destruction particles
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff4655,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(SHARED_SPARK_GEOM, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.3,
        active: false,
      });
    }
  }

  spawnTracer(startPos, endPos, colorHex = 0xffd27d) {
    const slot = this.tracers.find((t) => !t.active);
    if (!slot) return;
    const posAttr = slot.line.geometry.attributes.position;
    posAttr.setXYZ(0, startPos.x, startPos.y, startPos.z);
    posAttr.setXYZ(1, endPos.x, endPos.y, endPos.z);
    posAttr.needsUpdate = true;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.85;
    slot.life = slot.maxLife;
    slot.active = true;
    slot.line.visible = true;
  }

  spawnImpactMark(point, normal) {
    const slot = this.impactMarks[this.impactCursor];
    this.impactCursor = (this.impactCursor + 1) % this.maxImpactMarks;

    slot.mesh.position.copy(point).addScaledVector(normal, 0.008);
    const lookTarget = point.clone().add(normal);
    slot.mesh.lookAt(lookTarget);
    slot.mesh.visible = true;
    slot.active = true;
    slot.age = 0;
  }

  spawnHitSparks(point, colorHex = 0xff4655, count = 6) {
    let spawned = 0;
    for (const s of this.sparks) {
      if (s.active) continue;
      s.active = true;
      s.life = 0.22 + Math.random() * 0.16;
      s.maxLife = s.life;
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 1;
      s.mesh.position.copy(point);
      s.mesh.visible = true;
      s.vel.set(
        (Math.random() - 0.5) * 6.5,
        Math.random() * 4.5 + 0.5,
        (Math.random() - 0.5) * 6.5
      );
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  update(dt, cameraPos, onTargetExpired) {
    for (const t of this.spawner.spherePool) {
      if (!t.active) continue;
      const expired = t.update(dt);
      if (expired) {
        t.deactivate();
        onTargetExpired?.(t);
      }
    }

    for (const b of this.spawner.botPool) {
      if (!b.active) continue;
      const expired = b.update(dt, cameraPos);
      if (expired) {
        b.deactivate();
        onTargetExpired?.(b);
      }
    }

    for (const tr of this.tracers) {
      if (!tr.active) continue;
      tr.life -= dt;
      if (tr.life <= 0) {
        tr.active = false;
        tr.line.visible = false;
      } else {
        tr.mat.opacity = (tr.life / tr.maxLife) * 0.85;
      }
    }

    for (const s of this.sparks) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
      } else {
        s.vel.y -= 14 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mat.opacity = s.life / s.maxLife;
      }
    }

    for (const m of this.impactMarks) {
      if (!m.active) continue;
      m.age += dt;
      if (m.age > 12) {
        m.active = false;
        m.mesh.visible = false;
      }
    }
  }

  clearAll() {
    this.spawner.releaseAll();
    this.impactMarks.forEach((m) => {
      m.active = false;
      m.mesh.visible = false;
    });
  }

  setOutlineColor(colorId) {
    this.spawner.setOutlineColor(colorId);
  }
}
