import * as THREE from 'three';

// Data source: valorant.gs (values read from VALORANT game files, build 13.10.00.5893614, extracted 2026-11-10).
// Game data belongs to Riot Games. Extraction: https://valorant.gs. Fan-made, not affiliated with Riot Games.

export const WEAPON_CONFIGS = {
  vandal: {
    id: 'vandal',
    name: 'Vandal',
    category: 'Assault Rifles',
    price: 2900,
    firingMode: 'auto',
    firingModeLabel: 'Full-Automatic',
    fireRate: 9.75,
    magazineSize: 25,
    reloadDuration: 2.5,
    bodyDamage: 40,
    headDamage: 160,
    headshotMultiplier: 4.0,
    firstShotAccuracy: 98.5,
    recoilIntensity: 1.0,
    accentColor: '#ff4655',
    description:
      '25-round automatic rifle (9.75 RPS, 160 HS / 40 body 0–50m). Exact build 13.10 recoil heat curve with 6 protected bullets and 0.375s sqrt recovery.',
    firing: {
      mode: 'automatic',
      roundsPerSecond: 9.75,
      intervalMs: 102.564,
      ads: { roundsPerSecond: 8.775, intervalMs: 113.96, zoom: 1.25 },
      magazine: 25,
      reserve: 50,
      reloadSeconds: 2.5,
      equipSeconds: 1,
      runSpeedMultiplier: 0.8,
      wallPenetration: 'Medium',
      firstShotDelayMs: 0,
    },
    damage: [{ fromM: 0, toM: 50, head: 160, body: 40, leg: 34 }],
    recoil: {
      pitchAfterShots: [
        0.0, 0.4, 0.9, 2.24, 3.58, 4.92, 6.26, 7.6, 7.5185, 7.5383, 7.9045, 7.9625, 7.7251,
        7.5947, 7.8984, 8.1446, 8.002, 7.8595, 7.8771, 8.1437, 8.3296, 8.1488, 7.968, 7.9314,
        7.9314, 7.9314,
      ],
      yawAfterShots: [
        0.0, 0.05, 0.1, 0.15, 0.3478, 0.5456, 0.7434, 0.9412, 1.139, 1.3368, 1.5346, 1.7324,
        1.9303, 1.9846, 1.9609, 1.9412, 2.0057, 2.0702, 2.0255, 1.9588, 1.9883, 2.0607, 2.1023,
        2.0134, 1.9246, 1.9198,
      ],
      heatCap: 25,
      recoveryTimeSeconds: { value: 0.375, source: 'game-files' },
      tapEfficiency: { value: 6, source: 'game-files' },
      viewFollowRate: { up: 12, down: 1, source: 'game-files' },
      side: { first: -1, protectedBullets: 6, switchChanceAfterProtected: 0.1, switchTimeSeconds: 0.6 },
      ads: { error: 1.15, errorAdd: -0.13, pitch: 0.7, yaw: 0.7 },
      crouching: { error: 0.85, pitch: 0.85, yaw: 0.85 },
      running: { pitch: 1.8 },
    },
    error: {
      firstShotDegrees: 0.25,
      perShotDegrees: [
        0.25, 0.3, 0.35, 0.5667, 0.7833, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0,
        1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0,
      ],
      adsFormula: 'error*mul+add (min 0.05)',
      crouchingMultiplier: 0.85,
      ads: { error: 1.15, errorAdd: -0.13, pitch: 0.7, yaw: 0.7 },
    },
    movementError: {
      walking: { speedFractionToDegrees: [[0, 0], [0.275, 3], [0.601, 5]] },
      running: 6,
      jumping: null,
      crouching: [[0, 0], [0.29, 0], [0.3, 0.8]],
      landing: [[0, 0.7], [0.225, 0]],
      deadzoneSpeedFraction: 0.275,
    },
  },

  phantom: {
    id: 'phantom',
    name: 'Phantom',
    category: 'Assault Rifles',
    price: 2900,
    firingMode: 'auto',
    firingModeLabel: 'Full-Automatic',
    fireRate: 11,
    magazineSize: 30,
    reloadDuration: 2.5,
    bodyDamage: 39,
    headDamage: 156,
    headshotMultiplier: 4.0,
    firstShotAccuracy: 99,
    recoilIntensity: 0.82,
    accentColor: '#38bdf8',
    description:
      '30-round suppressed automatic rifle (11 RPS, 156 HS 0–20m). Exact build 13.10 recoil curve with 8 protected bullets, tighter 0.2° spread, and 0.35s sqrt recovery.',
    firing: {
      mode: 'automatic',
      roundsPerSecond: 11,
      intervalMs: 90.909,
      ads: { roundsPerSecond: 9.9, intervalMs: 101.01, zoom: 1.25 },
      magazine: 30,
      reserve: 60,
      reloadSeconds: 2.5,
      equipSeconds: 1,
      runSpeedMultiplier: 0.8,
      wallPenetration: 'Medium',
      firstShotDelayMs: 0,
    },
    damage: [
      { fromM: 0, toM: 20, head: 156, body: 39, leg: 33.15 },
      { fromM: 20, toM: 50, head: 140, body: 35, leg: 29.75 },
    ],
    recoil: {
      pitchAfterShots: [
        0.0, 0.3, 0.7, 1.84, 2.98, 4.12, 5.26, 6.4, 6.5759, 6.7517, 6.6832, 6.5922, 6.5012,
        6.5887, 6.753, 6.9174, 6.8914, 6.7923, 6.6933, 6.7956, 6.9497, 7.1039, 7.0236, 6.9079,
        6.7921, 6.7356, 6.8581, 6.9805, 7.0918, 7.0918, 7.0918,
      ],
      yawAfterShots: [
        0.0, 0.0291, 0.0582, 0.0873, 0.2374, 0.411, 0.5847, 0.7583, 0.9319, 1.1055, 1.2791,
        1.4528, 1.6264, 1.8, 1.7755, 1.751, 1.7537, 1.791, 1.8283, 1.7854, 1.7238, 1.7437,
        1.805, 1.753, 1.7003, 1.7551, 1.8127, 1.7787, 1.7197, 1.7142, 1.7142,
      ],
      heatCap: 30,
      recoveryTimeSeconds: { value: 0.35, source: 'game-files' },
      tapEfficiency: { value: 4, source: 'game-files' },
      viewFollowRate: { up: 12, down: 1, source: 'game-files' },
      side: { first: 1, protectedBullets: 8, switchChanceAfterProtected: 0.1, switchTimeSeconds: 0.6 },
      ads: { error: 1.15, errorAdd: -0.12, pitch: 0.7, yaw: 0.7 },
      crouching: { error: 0.85, pitch: 0.85, yaw: 0.85 },
      running: { pitch: 1.8 },
    },
    error: {
      firstShotDegrees: 0.2,
      perShotDegrees: [
        0.2, 0.28, 0.36, 0.63, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9,
        0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9,
      ],
      adsFormula: 'error*mul+add (min 0.05)',
      crouchingMultiplier: 0.85,
      ads: { error: 1.15, errorAdd: -0.12, pitch: 0.7, yaw: 0.7 },
    },
    movementError: {
      walking: { speedFractionToDegrees: [[0, 0], [0.275, 3], [0.601, 5]] },
      running: 6,
      jumping: 13,
      crouching: [[0, 0], [0.29, 0], [0.3, 0.8]],
      landing: [[0, 0.7], [0.225, 0]],
      deadzoneSpeedFraction: 0.275,
    },
  },

  ghost: {
    id: 'ghost',
    name: 'Ghost',
    category: 'Sidearms',
    price: 500,
    firingMode: 'semi',
    firingModeLabel: 'Semi-Automatic',
    fireRate: 6.75,
    magazineSize: 13,
    reloadDuration: 1.5,
    bodyDamage: 30,
    headDamage: 105,
    headshotMultiplier: 3.5,
    firstShotAccuracy: 99,
    recoilIntensity: 0.5,
    accentColor: '#34d399',
    description:
      '13-round silenced semi-auto sidearm (6.75 RPS, 105 HS 0–30m). Exact build 13.10 pitch curve (0°–2.0°), 0.3s sqrt recovery, and 4x tap efficiency.',
    firing: {
      mode: 'semiautomatic',
      roundsPerSecond: 6.75,
      intervalMs: 148.148,
      ads: null,
      magazine: 13,
      reserve: 39,
      reloadSeconds: 1.5,
      equipSeconds: 0.75,
      runSpeedMultiplier: 0.85,
      wallPenetration: 'Medium',
      firstShotDelayMs: 0,
    },
    damage: [
      { fromM: 0, toM: 30, head: 105, body: 30, leg: 25.5 },
      { fromM: 30, toM: 50, head: 87.5, body: 25, leg: 21.25 },
    ],
    recoil: {
      pitchAfterShots: [0.0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.0, 2.0, 2.0, 2.0, 2.0, 2.0, 2.0, 2.0],
      yawAfterShots: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      heatCap: 13,
      recoveryTimeSeconds: { value: 0.3, source: 'game-files' },
      tapEfficiency: { value: 4, source: 'game-files' },
      viewFollowRate: { up: 12, down: 1, source: 'assumed' },
      side: { first: -1, protectedBullets: 2, switchChanceAfterProtected: 0.1, switchTimeSeconds: 0.6 },
      ads: null,
      crouching: null,
      running: null,
    },
    error: {
      firstShotDegrees: 0.3,
      perShotDegrees: [0.3, 0.65, 1.15, 1.65, 1.65, 1.65, 1.65, 1.65, 1.65, 1.65, 1.65, 1.65, 1.65],
      adsFormula: null,
      crouchingMultiplier: 0.75,
    },
    movementError: {
      walking: { speedFractionToDegrees: [[0, 0], [0.275, 1.1], [0.62, 2.3]] },
      running: 2.3,
      jumping: 7,
      crouching: [[0, 0], [0.25, 0], [0.3, 0.5]],
      landing: [[0, 0.7], [0.225, 0]],
      deadzoneSpeedFraction: 0.275,
    },
  },

  sheriff: {
    id: 'sheriff',
    name: 'Sheriff',
    category: 'Sidearms',
    price: 800,
    firingMode: 'semi',
    firingModeLabel: 'Semi-Automatic',
    fireRate: 4,
    magazineSize: 6,
    reloadDuration: 2.25,
    bodyDamage: 55,
    headDamage: 159.5,
    headshotMultiplier: 2.9,
    firstShotAccuracy: 99.5,
    recoilIntensity: 1.35,
    accentColor: '#f59e0b',
    description:
      '6-round heavy revolver (4 RPS, 159.5 HS 0–30m). Exact build 13.10 curve (1° kick after shot 1, 2° after shot 2), 0.5s sqrt recovery, 2x tap efficiency.',
    firing: {
      mode: 'semiautomatic',
      roundsPerSecond: 4,
      intervalMs: 250.0,
      ads: null,
      magazine: 6,
      reserve: 24,
      reloadSeconds: 2.25,
      equipSeconds: 1,
      runSpeedMultiplier: 0.8,
      wallPenetration: 'High',
      firstShotDelayMs: 0,
    },
    damage: [
      { fromM: 0, toM: 30, head: 159.5, body: 55, leg: 46.75 },
      { fromM: 30, toM: 50, head: 145, body: 50, leg: 42.5 },
    ],
    recoil: {
      pitchAfterShots: [0.0, 1.0, 2.0, 2.0, 2.0, 2.0, 2.0],
      yawAfterShots: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      heatCap: 6,
      recoveryTimeSeconds: { value: 0.5, source: 'game-files' },
      tapEfficiency: { value: 2, source: 'game-files' },
      viewFollowRate: { up: 12, down: 1, source: 'assumed' },
      side: { first: -1, protectedBullets: 1, switchChanceAfterProtected: 0.1, switchTimeSeconds: 0.6 },
      ads: null,
      crouching: null,
      running: null,
    },
    error: {
      firstShotDegrees: 0.25,
      perShotDegrees: [0.25, 1.1, 2.75, 2.75, 2.75, 2.75],
      adsFormula: null,
      crouchingMultiplier: 0.75,
    },
    movementError: {
      walking: { speedFractionToDegrees: [[0, 0], [0.275, 1.2], [0.62, 3]] },
      running: 3,
      jumping: 7,
      crouching: [[0, 0], [0.25, 0], [0.3, 0.5]],
      landing: [[0, 0.7], [0.225, 0]],
      deadzoneSpeedFraction: 0.275,
    },
  },
};

export const WEAPON_LIST = Object.values(WEAPON_CONFIGS);

export function getWeaponConfig(weaponId) {
  return WEAPON_CONFIGS[weaponId] || WEAPON_CONFIGS.vandal;
}

export function getWeaponDamageAtDistance(weaponConfig, distanceMeters = 15, zone = 'body') {
  const tiers = weaponConfig.damage || [];
  const tier =
    tiers.find((d) => distanceMeters >= d.fromM && distanceMeters <= d.toM) ||
    tiers[tiers.length - 1];
  if (!tier) {
    return zone === 'head' ? weaponConfig.headDamage : weaponConfig.bodyDamage;
  }
  if (zone === 'head') return tier.head;
  if (zone === 'leg') return tier.leg;
  return tier.body;
}

export function createWeaponMaterials(accentHex = '#ff4655') {
  return {
    body: new THREE.MeshStandardMaterial({
      color: 0x6b778c,
      roughness: 0.42,
      metalness: 0.35,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x333c4d,
      roughness: 0.45,
      metalness: 0.45,
    }),
    grip: new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.72,
      metalness: 0.12,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: 0xb6c2d4,
      roughness: 0.32,
      metalness: 0.6,
    }),
    accent: new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.3,
    }),
  };
}
