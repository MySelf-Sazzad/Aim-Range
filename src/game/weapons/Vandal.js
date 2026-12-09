import * as THREE from 'three';
import { WEAPON_CONFIGS, createWeaponMaterials } from './WeaponConfig.js';
import { loadWeaponOBJ } from './WeaponModelLoader.js';

export const VandalConfig = WEAPON_CONFIGS.vandal;

export function createVandalModel() {
  const group = new THREE.Group();
  const mats = createWeaponMaterials(VandalConfig.accentColor);

  // Instant lightweight placeholder while kuronamivandal.obj streams in
  const placeholder = new THREE.Group();
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.48), mats.body);
  receiver.position.set(0, 0, -0.05);
  placeholder.add(receiver);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.34, 12), mats.trim);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.008, -0.52);
  placeholder.add(barrel);
  group.add(placeholder);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.08, -0.74);
  group.add(muzzleAnchor);

  loadWeaponOBJ('/models/kuronamivandal.obj', 'kuronami')
    .then((obj) => {
      // +X barrel -> -Z forward via +90 deg Y rotation
      obj.rotation.y = Math.PI / 2;
      obj.scale.setScalar(0.84);
      group.remove(placeholder);
      group.add(obj);
    })
    .catch((err) => {
      if (typeof window !== 'undefined') {
        console.warn('[Vandal] Failed to load kuronamivandal.obj, using fallback geometry:', err);
      }
    });

  return { group, muzzleAnchor };
}
