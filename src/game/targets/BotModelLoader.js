import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

const objLoader = new OBJLoader();
const stlLoader = new STLLoader();
let sageAssetsPromise = null;
let trainingBotAssetsPromise = null;

/**
 * Evaluates proper VALORANT Sage colors in sage.obj original coordinates
 * (before -90deg Y turn: +X = face/front, Y = 0..2.185m height, Z = left/right).
 */
function sampleSageVertexColor(mtlName, x, y, z, nx, ny, out) {
  const mat = (mtlName || '').toLowerCase();

  if (mat.includes('hair')) {
    // Deep raven-black hair with cool indigo crown sheen
    if (y > 1.98 && ny > 0.25) {
      out.setHex(0x283048);
    } else {
      out.setHex(0x161925);
    }
    return;
  }

  if (mat.includes('eye')) {
    // Bright sclera + crisp deep dark-indigo iris + pupil contrast
    if (Math.abs(z) >= 0.025 && Math.abs(z) <= 0.042 && x > 0.120) {
      out.setHex(0x0f172a);
    } else {
      out.setHex(0xf8fafc);
    }
    return;
  }

  // CS_Thorne_S0_MI: Sage head/skin, ivory-white robe coat, jade sash/collar, gold trim, dark suit/boots
  const absZ = Math.abs(z);

  // Face & upper neck
  if (y >= 1.805 && x > -0.025) {
    // Dark raven eyebrows above eye line (eyes y=1.940..1.958, z=±0.025..0.058)
    if (y >= 1.964 && y <= 1.982 && x > 0.106 && absZ >= 0.017 && absZ <= 0.058) {
      out.setHex(0x1b1e2c);
    } else if (y >= 1.936 && y <= 1.959 && x > 0.112 && absZ >= 0.020 && absZ <= 0.055) {
      // Subtle lashline framing eyes
      out.setHex(0x3a2b28);
    } else if (y >= 1.882 && y <= 1.906 && x > 0.122 && absZ < 0.024) {
      // Soft natural lips
      out.setHex(0xc97a6c);
    } else if (y < 1.845) {
      // Subtle chin/neck shadow warmth
      out.setHex(0xe3b59b);
    } else if (x > 0.132) {
      // Brighter nose bridge / front cheek highlight
      out.setHex(0xf8d8c4);
    } else {
      out.setHex(0xf2cbb3);
    }
    return;
  }

  // High Jade-Emerald collar + gold outer rim
  if (y >= 1.715 && y < 1.825 && (x <= 0.055 || absZ > 0.065)) {
    if (y >= 1.792 && x <= 0.05) {
      out.setHex(0xf59e0b);
    } else {
      out.setHex(0x0f766e);
    }
    return;
  }

  // Hands & fingerless glove wrists
  if (absZ > 0.315 || (y >= 1.08 && y < 1.25 && absZ > 0.245)) {
    if (absZ < 0.34) {
      out.setHex(0x1e293b);
    } else {
      out.setHex(0xf0c5ad);
    }
    return;
  }

  // Upper torso, chest armor, coat & sleeves
  if (y >= 1.24 && y < 1.72) {
    // Jade cuff rings near wrists
    if (absZ >= 0.25 && absZ <= 0.305) {
      out.setHex(0x0d9488);
      return;
    }
    // Dark tactical chest undersuit + center gold clasp
    if (x > 0.045 && absZ < 0.11) {
      if (absZ < 0.024 && y > 1.38) {
        out.setHex(0xf59e0b);
      } else {
        out.setHex(0x1e293b);
      }
      return;
    }
    // Signature crisp ivory-white coat & shoulders with gold seam highlight
    if (x > 0.02 && x < 0.05 && absZ < 0.14) {
      out.setHex(0x14b8a6);
    } else {
      out.setHex(0xf1f5f9);
    }
    return;
  }

  // Waist belt & Jade Radianite sash + gold buckle
  if (y >= 0.98 && y < 1.24) {
    if (x > 0.06 && absZ < 0.072) {
      out.setHex(0xf59e0b);
    } else {
      out.setHex(0x0d9488);
    }
    return;
  }

  // Flowing lower coat panels & inner leggings
  if (y >= 0.26 && y < 0.98) {
    if (absZ > 0.115 || x < -0.02) {
      // Lower jade trim near hem
      if (y < 0.365) {
        out.setHex(0x0f766e);
      } else {
        out.setHex(0xedf2f7);
      }
    } else {
      out.setHex(0x1f2937);
    }
    return;
  }

  // Boots
  out.setHex(y < 0.05 ? 0x0f766e : 0x161a24);
}

/**
 * Smoothly enlarges Sage's head (skull, face, eyes, crown/hair above neck) so
 * her head is clearly readable & easier to aim at even at 25m-50m distances,
 * with smooth neck/ponytail blending so there are zero mesh seams.
 */
function applyHeadEnlargement(x, y, z, headScale = 1.38) {
  if (y <= 1.73) return [x, y, z];
  const t = Math.min(1, (y - 1.73) / (1.82 - 1.73));
  const smooth = t * t * (3 - 2 * t);
  const s = 1 + (headScale - 1) * smooth;
  const cx = 0.015;
  const cy = 1.76;
  const cz = 0;
  return [cx + (x - cx) * s, cy + (y - cy) * s, cz + (z - cz) * s];
}

/**
 * Builds welded-position vertex-averaged normal extruded hull for thick, vivid Valorant enemy outline.
 * Extrudes slightly thicker around the head so Head vs Body reads clearly at all distances.
 */
function buildOutlineGeometry(
  sourceGeom,
  bodyOffsetMeters = 0.008,
  headOffsetMeters = 0.026,
  keepFaceClear = false
) {
  const geom = sourceGeom.clone();
  geom.deleteAttribute('color');
  geom.deleteAttribute('uv');

  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const accum = new Map();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 10000)},${Math.round(pos.getY(i) * 10000)},${Math.round(pos.getZ(i) * 10000)}`;
    let entry = accum.get(key);
    if (!entry) {
      entry = [0, 0, 0];
      accum.set(key, entry);
    }
    entry[0] += norm.getX(i);
    entry[1] += norm.getY(i);
    entry[2] += norm.getZ(i);
  }

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
    const n = accum.get(key);
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const ux = n[0] / len;
    const uy = n[1] / len;
    const uz = n[2] / len;

    // Keep body outline slim (8mm) while preserving thick head outline (26mm) above neck
    const headBlend = y <= 1.54 ? 0 : y >= 1.62 ? 1 : (y - 1.54) / (1.62 - 1.54);
    let offset = bodyOffsetMeters + (headOffsetMeters - bodyOffsetMeters) * headBlend;

    // Keep front of Sage's face 100% unobstructed: pull outline strictly -Z behind skin on interior face
    if (keepFaceClear && y >= 1.62 && y <= 1.97 && z > 0.045) {
      const sideFactor = Math.min(1, Math.max(0, (Math.abs(x) - 0.088) / 0.032));
      const topFactor = Math.min(1, Math.max(0, (y - 1.91) / 0.055));
      const edgeFactor = Math.max(sideFactor, topFactor);
      if (edgeFactor < 1) {
        const blendedOffset = offset * edgeFactor;
        const tuckZ = (1 - edgeFactor) * -0.004;
        pos.setXYZ(i, x + ux * blendedOffset, y + uy * blendedOffset, z + uz * blendedOffset + tuckZ);
        continue;
      }
    }

    pos.setXYZ(i, x + ux * offset, y + uy * offset, z + uz * offset);
  }

  pos.needsUpdate = true;
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Parses loaded sage.obj into shared normalized, ground-aligned, front-facing (+Z) BufferGeometries:
 * - characterGeom (vertex-colored hair, face, skin, coat, sash, armor, boots, eyes)
 * - orbGeom (luminous emerald-jade Radianite orbs)
 * - outlineGeom (seamless BackSide Valorant outline shell)
 */
export function buildSageAssetTemplates(root) {
  let sourceMesh = null;
  root.traverse((child) => {
    if (!sourceMesh && child.isMesh && child.geometry) {
      sourceMesh = child;
    }
  });

  if (!sourceMesh) {
    throw new Error('sage.obj did not contain a valid mesh');
  }

  const rawGeom = sourceMesh.geometry.index ? sourceMesh.geometry.toNonIndexed() : sourceMesh.geometry;
  if (!rawGeom.attributes.normal) {
    rawGeom.computeVertexNormals();
  }

  const posAttr = rawGeom.attributes.position;
  const normAttr = rawGeom.attributes.normal;
  const rawMats = Array.isArray(sourceMesh.material) ? sourceMesh.material : [sourceMesh.material];
  const groups =
    rawGeom.groups && rawGeom.groups.length > 0
      ? rawGeom.groups
      : [{ start: 0, count: posAttr.count, materialIndex: 0 }];

  const charPos = [];
  const charNorm = [];
  const charCol = [];
  const orbPos = [];
  const orbNorm = [];
  const tmpColor = new THREE.Color();

  for (const grp of groups) {
    const mtlName = rawMats[grp.materialIndex]?.name || '';
    const isOrb = mtlName.toLowerCase().includes('orb');
    const end = Math.min(posAttr.count, grp.start + grp.count);

    for (let i = grp.start; i < end; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const nx = normAttr.getX(i);
      const ny = normAttr.getY(i);
      const nz = normAttr.getZ(i);

      if (isOrb) {
        orbPos.push(x, y, z);
        orbNorm.push(nx, ny, nz);
      } else {
        sampleSageVertexColor(mtlName, x, y, z, nx, ny, tmpColor);
        const [ex, ey, ez] = applyHeadEnlargement(x, y, z, 1.38);
        charPos.push(ex, ey, ez);
        charNorm.push(nx, ny, nz);
        charCol.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }
  }

  const characterGeom = new THREE.BufferGeometry();
  characterGeom.setAttribute('position', new THREE.Float32BufferAttribute(charPos, 3));
  characterGeom.setAttribute('normal', new THREE.Float32BufferAttribute(charNorm, 3));
  characterGeom.setAttribute('color', new THREE.Float32BufferAttribute(charCol, 3));

  const orbGeom = new THREE.BufferGeometry();
  orbGeom.setAttribute('position', new THREE.Float32BufferAttribute(orbPos, 3));
  orbGeom.setAttribute('normal', new THREE.Float32BufferAttribute(orbNorm, 3));

  // Orient +X face -> +Z toward player, place feet flush at y = 0, scale cleanly
  characterGeom.computeBoundingBox();
  const minY = characterGeom.boundingBox.min.y;
  const botScale = 0.9;

  for (const g of [characterGeom, orbGeom]) {
    g.translate(0, -minY, 0);
    g.rotateY(-Math.PI / 2);
    g.scale(botScale, botScale, botScale);
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }

  const outlineGeom = buildOutlineGeometry(characterGeom, 0.008, 0.026, true);

  return { characterGeom, orbGeom, outlineGeom };
}

export function loadSageBotAssets() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required to load sage.obj'));
  }
  if (!sageAssetsPromise) {
    sageAssetsPromise = new Promise((resolve, reject) => {
      objLoader.load(
        '/models/sage.obj',
        (obj) => {
          try {
            resolve(buildSageAssetTemplates(obj));
          } catch (err) {
            reject(err);
          }
        },
        undefined,
        (err) => reject(err)
      );
    });
  }
  return sageAssetsPromise;
}

function sampleTrainingBotColor(x, y, z, nx, ny, out) {
  const absX = Math.abs(x);

  // Head & glowing cybernetic visor (y >= 1.66)
  if (y >= 1.66) {
    if (z > 0.04 && y >= 1.74 && y <= 1.94 && absX < 0.145) {
      out.setHex(0x38bdf8); // Bright cyan-blue Valorant bot visor
    } else if (ny > 0.55 || absX < 0.032) {
      out.setHex(0x94a3b8); // Brushed titanium helmet crest
    } else {
      out.setHex(0x475569); // Tactical steel helmet shell
    }
    return;
  }

  // Torso chest target emblem & armor plates
  if (y >= 1.06 && absX < 0.24) {
    if (z > 0.07 && absX < 0.11 && y >= 1.29 && y <= 1.56) {
      const distCore = Math.hypot(x, y - 1.43);
      out.setHex(distCore < 0.055 ? 0xf59e0b : 0xfef3c7); // Amber/ivory bullseye target core
    } else if (y >= 1.56) {
      out.setHex(0x0ea5e9); // Cyan collar rim
    } else {
      out.setHex(0x334155); // Armored chest plate
    }
    return;
  }

  // Shoulder pads
  if (y >= 1.34 && y <= 1.66 && absX >= 0.24) {
    out.setHex(0x64748b);
    return;
  }

  // Boots
  if (y < 0.24) {
    out.setHex(y < 0.055 ? 0x38bdf8 : 0x181e29);
    return;
  }

  // Limbs & joints
  out.setHex(0x263143);
}

/**
 * Extracts the centered standing Practice Bot figure (cy >= -0.48) from trainingbot.stl,
 * orients +Y up / +Z front toward the player, colors armor/visor/bullseye, enlarges head cleanly,
 * and generates matching slim-body + bold-head Valorant outline geometry.
 */
export function buildTrainingBotAssetTemplates(rawGeometry) {
  const nonIndexed = rawGeometry.index ? rawGeometry.toNonIndexed() : rawGeometry;
  const posAttr = nonIndexed.attributes.position;
  const extracted = [];

  for (let i = 0; i + 2 < posAttr.count; i += 3) {
    const cy = (posAttr.getY(i) + posAttr.getY(i + 1) + posAttr.getY(i + 2)) / 3;
    if (cy >= -0.48) {
      for (let k = 0; k < 3; k++) {
        extracted.push(posAttr.getX(i + k), posAttr.getY(i + k), posAttr.getZ(i + k));
      }
    }
  }

  const characterGeom = new THREE.BufferGeometry();
  characterGeom.setAttribute('position', new THREE.Float32BufferAttribute(extracted, 3));

  // Raw STL has +Z up, +X front -> rotateX(-90deg) then rotateY(-90deg) => +Y up, +Z front
  characterGeom.rotateX(-Math.PI / 2);
  characterGeom.rotateY(-Math.PI / 2);
  characterGeom.computeBoundingBox();

  const cx = (characterGeom.boundingBox.min.x + characterGeom.boundingBox.max.x) / 2;
  const minY = characterGeom.boundingBox.min.y;
  characterGeom.translate(-cx, -minY, 0);

  // Smoothly enlarge Training Bot's head above y = 1.72 so headshots read cleanly at range
  const p = characterGeom.attributes.position;
  const headScale = 1.24;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (y > 1.70) {
      const t = Math.min(1, (y - 1.70) / (1.79 - 1.70));
      const smooth = t * t * (3 - 2 * t);
      const s = 1 + (headScale - 1) * smooth;
      p.setXYZ(i, x * s, 1.72 + (y - 1.72) * s, (z - 0.01) * s + 0.01);
    }
  }
  p.needsUpdate = true;

  const botScale = 0.96;
  characterGeom.scale(botScale, botScale, botScale);
  characterGeom.computeVertexNormals();
  characterGeom.computeBoundingBox();
  characterGeom.computeBoundingSphere();

  const normAttr = characterGeom.attributes.normal;
  const colors = new Float32Array(p.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < p.count; i++) {
    sampleTrainingBotColor(
      p.getX(i),
      p.getY(i),
      p.getZ(i),
      normAttr.getX(i),
      normAttr.getY(i),
      tmpColor
    );
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  characterGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const outlineGeom = buildOutlineGeometry(characterGeom, 0.008, 0.026, true);
  return { characterGeom, orbGeom: null, outlineGeom };
}

export function loadTrainingBotAssets() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required to load trainingbot.stl'));
  }
  if (!trainingBotAssetsPromise) {
    trainingBotAssetsPromise = new Promise((resolve, reject) => {
      stlLoader.load(
        '/models/trainingbot.stl',
        (geom) => {
          try {
            resolve(buildTrainingBotAssetTemplates(geom));
          } catch (err) {
            reject(err);
          }
        },
        undefined,
        (err) => reject(err)
      );
    });
  }
  return trainingBotAssetsPromise;
}

export function preloadBotModels() {
  if (typeof window !== 'undefined') {
    loadSageBotAssets().catch(() => {});
    loadTrainingBotAssets().catch(() => {});
  }
}
