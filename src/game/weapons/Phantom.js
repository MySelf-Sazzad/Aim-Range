import * as THREE from 'three';
import { WEAPON_CONFIGS, createWeaponMaterials } from './WeaponConfig.js';
import { loadOniPhantomSTL } from './WeaponModelLoader.js';

export const PhantomConfig = WEAPON_CONFIGS.phantom;

export function createPhantomModel() {
  const group = new THREE.Group();
  const mats = createWeaponMaterials(PhantomConfig.accentColor);

  // Instant Oni-colored fallback placeholder while oniphantom.stl streams in
  const placeholder = new THREE.Group();
  const oniRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.35 });
  const oniTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.4 });
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.088, 0.52), oniRedMat);
  receiver.position.set(0, 0, -0.06);
  placeholder.add(receiver);
  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 16), oniTealMat);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, 0.005, -0.5);
  placeholder.add(suppressor);
  group.add(placeholder);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.087, -0.58);
  group.add(muzzleAnchor);

  loadOniPhantomSTL('/models/oniphantom.stl')
    .then((obj) => {
      // STL span Z is ~29.858 units; scale 0.0375 -> ~1.12m rifle length
      obj.scale.setScalar(0.0375);
      group.remove(placeholder);
      group.add(obj);
    })
    .catch((err) => {
      if (typeof window !== 'undefined') {
        console.warn('[Phantom] Failed to load oniphantom.stl, using fallback geometry:', err);
      }
    });

  return { group, muzzleAnchor };
}
