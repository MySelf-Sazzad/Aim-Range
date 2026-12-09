import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

const objLoader = new OBJLoader();
const stlLoader = new STLLoader();
const modelCache = new Map();

function getKuronamiMaterial(mtlName = '') {
  const name = mtlName.toLowerCase();
  if (name.includes('water')) {
    return new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.75,
      roughness: 0.15,
      metalness: 0.3,
    });
  }
  if (name.includes('shuriken')) {
    return new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.82,
    });
  }
  if (name.includes('decals')) {
    return new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.5,
    });
  }
  if (name.includes('magazine')) {
    return new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.45,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.36,
    metalness: 0.52,
  });
}

function getStyledMeshMaterial(meshName = '', mtlName = '') {
  const msh = meshName.toLowerCase();
  if (msh.includes('hieloghost')) {
    return new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.25,
    });
  }
  if (msh.includes('emisivo')) {
    return new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x00f5ff,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.2,
    });
  }
  if (msh.includes('mat_arma')) {
    if (msh.includes('punta') || msh.includes('recarga')) {
      return new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.38,
        metalness: 0.62,
      });
    }
    return new THREE.MeshStandardMaterial({
      color: 0x2d3748,
      roughness: 0.32,
      metalness: 0.56,
    });
  }
  return getKuronamiMaterial(mtlName);
}

function applyStyledObjMaterials(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (child.geometry && !child.geometry.attributes.normal) {
      child.geometry.computeVertexNormals();
    }
    child.castShadow = true;
    child.receiveShadow = true;

    if (Array.isArray(child.material)) {
      child.material = child.material.map((m) =>
        getStyledMeshMaterial(child.name, m?.name || '')
      );
    } else {
      child.material = getStyledMeshMaterial(child.name, child.material?.name || '');
    }
  });
}

/**
 * Paints iconic Oni Phantom spatial colors (crimson/obsidian body, jade-teal suppressor,
 * brushed gold accents, dark grip/mag) directly onto the centered & oriented STL BufferGeometry.
 */
function buildOniPhantomGroup(rawGeometry) {
  const geom = rawGeometry.clone();
  geom.center();
  // STL is X=forward, Z=up -> rotate to Three.js -Z=forward, +Y=up
  geom.rotateX(-Math.PI / 2);
  geom.rotateY(Math.PI / 2);
  geom.computeVertexNormals();
  geom.computeBoundingBox();

  const bbox = geom.boundingBox;
  const minZ = bbox.min.z;
  const maxZ = bbox.max.z;
  const minY = bbox.min.y;
  const maxY = bbox.max.y;
  const spanZ = maxZ - minZ || 1;
  const spanY = maxY - minY || 1;

  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const colors = new Float32Array(pos.count * 3);

  const cCrimson = new THREE.Color(0xb91c1c);
  const cDarkObsidian = new THREE.Color(0x1f2937);
  const cJadeTeal = new THREE.Color(0x0f766e);
  const cBrightTeal = new THREE.Color(0x2dd4bf);
  const cGold = new THREE.Color(0xf59e0b);
  const cSlate = new THREE.Color(0x374151);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm ? norm.getY(i) : 0;
    const nx = norm ? norm.getX(i) : 0;

    // Normalized forward position: 0 = stock (+Z), 1 = suppressor tip (-Z)
    const fwdT = (maxZ - z) / spanZ;
    // Normalized height: 0 = bottom mag/grip, 1 = top sight/rail
    const upT = (y - minY) / spanY;

    if (fwdT > 0.72) {
      // Suppressor zone: Oni Jade-Teal with dark muzzle ring and gold collar
      if (fwdT > 0.96) {
        tmp.copy(cDarkObsidian);
      } else if (fwdT < 0.75) {
        tmp.copy(cGold);
      } else if (Math.abs(ny) > 0.75) {
        tmp.copy(cBrightTeal);
      } else {
        tmp.copy(cJadeTeal);
      }
    } else if (upT < 0.34) {
      // Lower magazine & pistol grip: dark obsidian charcoal with subtle crimson trim
      tmp.copy(fwdT > 0.42 && fwdT < 0.56 ? cCrimson : cDarkObsidian);
    } else if (upT > 0.80) {
      // Top rail & holographic Oni sight: dark slate with gold & teal highlights
      tmp.copy(ny > 0.6 ? cGold : cDarkObsidian);
    } else if (fwdT < 0.22) {
      // Buttstock: obsidian slate with crimson core & gold edge
      tmp.copy(upT > 0.62 ? cCrimson : cSlate);
    } else {
      // Main Oni Mask / Receiver shroud: rich crimson red with gold carved ridges & teal eye accents
      const ridgeFactor = Math.abs(nx) < 0.35 && ny > 0.45;
      if (ridgeFactor) {
        tmp.copy(cGold);
      } else if (Math.abs(x) > 0.72 && upT > 0.55 && upT < 0.66) {
        tmp.copy(cBrightTeal);
      } else if (upT < 0.46) {
        tmp.copy(cDarkObsidian);
      } else {
        tmp.copy(cCrimson);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.36,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

export function loadWeaponOBJ(url) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required for URL loading'));
  }
  if (!modelCache.has(url)) {
    const promise = new Promise((resolve, reject) => {
      objLoader.load(
        url,
        (obj) => {
          applyStyledObjMaterials(obj);
          resolve(obj);
        },
        undefined,
        (err) => reject(err)
      );
    });
    modelCache.set(url, promise);
  }
  return modelCache.get(url).then((obj) => obj.clone(true));
}

export function loadOniPhantomSTL(url) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required for URL loading'));
  }
  if (!modelCache.has(url)) {
    const promise = new Promise((resolve, reject) => {
      stlLoader.load(
        url,
        (geom) => resolve(buildOniPhantomGroup(geom)),
        undefined,
        (err) => reject(err)
      );
    });
    modelCache.set(url, promise);
  }
  return modelCache.get(url).then((group) => group.clone(true));
}

export function preloadWeaponModels() {
  loadWeaponOBJ('/models/kuronamivandal.obj').catch(() => {});
  loadOniPhantomSTL('/models/oniphantom.stl').catch(() => {});
  loadWeaponOBJ('/models/ghost.obj').catch(() => {});
  loadWeaponOBJ('/models/kuronamisheriff.obj').catch(() => {});
}
