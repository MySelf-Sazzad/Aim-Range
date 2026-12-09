import * as THREE from 'three';
import { WEAPON_CONFIGS, createWeaponMaterials } from './WeaponConfig.js';
import { loadWeaponOBJ } from './WeaponModelLoader.js';

export const SheriffConfig = WEAPON_CONFIGS.sheriff;

export function createSheriffModel() {
  const group = new THREE.Group();
  const mats = createWeaponMaterials(SheriffConfig.accentColor);

  // Instant fallback placeholder while kuronamisheriff.obj loads
  const placeholder = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.064, 0.30), mats.body);
  barrel.position.set(0, 0.028, -0.17);
  placeholder.add(barrel);
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.095, 12), mats.trim);
  cylinder.rotation.x = Math.PI / 2;
  cylinder.position.set(0, 0.018, -0.01);
  placeholder.add(cylinder);
  group.add(placeholder);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.085, -0.34);
  group.add(muzzleAnchor);

  loadWeaponOBJ('/models/kuronamisheriff.obj')
    .then((obj) => {
      // +X barrel -> -Z forward via +90 deg Y rotation
      obj.rotation.y = Math.PI / 2;
      obj.scale.setScalar(0.92);
      group.remove(placeholder);
      group.add(obj);
    })
    .catch((err) => {
      if (typeof window !== 'undefined') {
        console.warn('[Sheriff] Failed to load kuronamisheriff.obj, using fallback geometry:', err);
      }
    });

  return { group, muzzleAnchor };
}
