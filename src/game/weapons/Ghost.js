import * as THREE from 'three';
import { WEAPON_CONFIGS, createWeaponMaterials } from './WeaponConfig.js';
import { loadWeaponOBJ } from './WeaponModelLoader.js';

export const GhostConfig = WEAPON_CONFIGS.ghost;

export function createGhostModel() {
  const group = new THREE.Group();
  const mats = createWeaponMaterials(GhostConfig.accentColor);

  // Instant fallback placeholder while ghost.obj loads
  const placeholder = new THREE.Group();
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.052, 0.26), mats.body);
  slide.position.set(0, 0.025, -0.06);
  placeholder.add(slide);
  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 14), mats.darkMetal);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, 0.024, -0.31);
  placeholder.add(suppressor);
  group.add(placeholder);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.044, -0.415);
  group.add(muzzleAnchor);

  loadWeaponOBJ('/models/ghost.obj')
    .then((obj) => {
      // ghost.obj has -X suppressor barrel and ~262 unit length -> rotateY(-90deg) puts -X forward along -Z
      obj.rotation.y = -Math.PI / 2;
      obj.scale.setScalar(0.0021);
      obj.position.set(0, -0.02, -0.14);
      group.remove(placeholder);
      group.add(obj);
    })
    .catch((err) => {
      if (typeof window !== 'undefined') {
        console.warn('[Ghost] Failed to load ghost.obj, using fallback geometry:', err);
      }
    });

  return { group, muzzleAnchor };
}
