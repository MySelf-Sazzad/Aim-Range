export const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: 'Easy',
    sizeMult: 1.35,
    speedMult: 0.72,
    intervalMult: 1.35,
    lifetimeMult: 1.4,
    botHp: 80,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    sizeMult: 1.0,
    speedMult: 1.0,
    intervalMult: 1.0,
    lifetimeMult: 1.0,
    botHp: 100,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    sizeMult: 0.78,
    speedMult: 1.35,
    intervalMult: 0.78,
    lifetimeMult: 0.78,
    botHp: 120,
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    sizeMult: 0.62,
    speedMult: 1.75,
    intervalMult: 0.6,
    lifetimeMult: 0.6,
    botHp: 150,
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    sizeMult: 1.0,
    speedMult: 1.0,
    intervalMult: 1.0,
    lifetimeMult: 1.0,
    botHp: 100,
  },
};

export const TRAINING_MODES = {
  static: {
    id: 'static',
    number: 1,
    name: 'Static Target Training',
    shortName: 'Static',
    category: 'Precision',
    description:
      'Randomly positioned circular targets at varying depths and sizes. Ideal for building baseline click-timing and crisp mouse stops.',
    recommendedWeapon: 'vandal',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.45,
      targetSpeed: 0,
      spawnInterval: 0.55,
      targetCount: 3,
      botSpeed: 0,
    },
  },
  gridshot: {
    id: 'gridshot',
    number: 2,
    name: 'Grid Shot',
    shortName: 'Grid Shot',
    category: 'Speed & Rhythm',
    description:
      'Classic multi-target grid challenge. Eliminate glowing spheres arranged across a 4x3 tactical grid as quickly as possible.',
    recommendedWeapon: 'phantom',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.52,
      targetSpeed: 0,
      spawnInterval: 0.05,
      targetCount: 3,
      botSpeed: 0,
    },
  },
  flickshot: {
    id: 'flickshot',
    number: 3,
    name: 'Flick Shot',
    shortName: 'Flick Shot',
    category: 'Flicking',
    description:
      'Wide-angle sudden target spawns across the shooting bay. Measures exact reaction-to-hit flick speed and accuracy.',
    recommendedWeapon: 'sheriff',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.44,
      targetSpeed: 0,
      spawnInterval: 0.35,
      targetCount: 1,
      botSpeed: 0,
    },
  },
  tracking: {
    id: 'tracking',
    number: 4,
    name: 'Tracking Training',
    shortName: 'Tracking',
    category: 'Tracking',
    description:
      'Continuously moving targets utilizing horizontal, vertical, and randomized strafe patterns. Tracks crosshair-on-target percentage.',
    recommendedWeapon: 'phantom',
    isTracking: true,
    usesBots: false,
    defaults: {
      duration: 45,
      targetSize: 0.48,
      targetSpeed: 4.2,
      spawnInterval: 0.2,
      targetCount: 1,
      botSpeed: 0,
      trackingPattern: 'random',
    },
  },
  'moving-bots': {
    id: 'moving-bots',
    number: 5,
    name: 'Moving Bot Training',
    shortName: 'Moving Bots',
    category: 'Tactical Combat',
    description:
      'Open-range 3D practice bots with distinct head and body hitboxes. Mix of strafing and stationary bots without cover.',
    recommendedWeapon: 'vandal',
    isTracking: false,
    usesBots: true,
    defaults: {
      duration: 60,
      targetSize: 1.0,
      targetSpeed: 2.6,
      spawnInterval: 0.45,
      targetCount: 4,
      botSpeed: 2.6,
    },
  },
  reflex: {
    id: 'reflex',
    number: 6,
    name: 'Reflex Training',
    shortName: 'Reflex',
    category: 'Reaction Speed',
    description:
      'High-speed flash targets appear and vanish rapidly across random angles. Trains instant visual reaction and snap click timing.',
    recommendedWeapon: 'ghost',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.42,
      targetSpeed: 0,
      spawnInterval: 0.22,
      targetCount: 1,
      botSpeed: 0,
    },
  },
  'micro-adjustment': {
    id: 'micro-adjustment',
    number: 7,
    name: 'Micro Adjustment',
    shortName: 'Micro Adjust',
    category: 'Precision',
    description:
      'Small targets spawning in tight clusters near your previous aim point. Drills fine fingertip and wrist micro-corrections.',
    recommendedWeapon: 'sheriff',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.24,
      targetSpeed: 0,
      spawnInterval: 0.15,
      targetCount: 2,
      botSpeed: 0,
    },
  },
  'multi-target': {
    id: 'multi-target',
    number: 8,
    name: 'Multi-Target Switching',
    shortName: 'Target Switch',
    category: 'Switching',
    description:
      'Multiple armored targets spawn simultaneously across angles. Measures target-to-target transfer speed and multi-kill consistency.',
    recommendedWeapon: 'phantom',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 60,
      targetSize: 0.44,
      targetSpeed: 2.0,
      spawnInterval: 0.25,
      targetCount: 5,
      botSpeed: 0,
    },
  },
  'speed-shot': {
    id: 'speed-shot',
    number: 9,
    name: 'Speed Shot',
    shortName: 'Speed Shot',
    category: 'Speed & Rhythm',
    description:
      'Rapid-fire target bursts with short lifetimes. Pushes shots per minute and crisp semi-auto/auto target acquisition.',
    recommendedWeapon: 'ghost',
    isTracking: false,
    usesBots: false,
    defaults: {
      duration: 45,
      targetSize: 0.46,
      targetSpeed: 0,
      spawnInterval: 0.42,
      targetCount: 2,
      botSpeed: 0,
    },
  },
  'headshot-only': {
    id: 'headshot-only',
    number: 10,
    name: 'Headshot Only',
    shortName: 'Headshot Only',
    category: 'Tactical Precision',
    description:
      '3D bots with separate head and body hitboxes. Body shots deal zero score — only clean headshots eliminate bots and award points.',
    recommendedWeapon: 'vandal',
    isTracking: false,
    usesBots: true,
    defaults: {
      duration: 60,
      targetSize: 1.0,
      targetSpeed: 2.1,
      spawnInterval: 0.4,
      targetCount: 4,
      botSpeed: 2.1,
    },
  },
  'moving-bots-cover': {
    id: 'moving-bots-cover',
    number: 11,
    name: 'Moving Bots (Cover Peek)',
    shortName: 'Cover Bots',
    category: 'Tactical Cover',
    description:
      '3D practice bots behind tactical cover blocks. Bots tuck into cover and wide-swing out to peek angles, blocking bullets behind cover.',
    recommendedWeapon: 'vandal',
    isTracking: false,
    usesBots: true,
    defaults: {
      duration: 60,
      targetSize: 1.0,
      targetSpeed: 2.6,
      spawnInterval: 0.45,
      targetCount: 4,
      botSpeed: 2.6,
    },
  },
  'bot-reflex': {
    id: 'bot-reflex',
    number: 12,
    name: 'Reflex Bots',
    shortName: 'Reflex Bots',
    category: 'Bot Reaction',
    description:
      'High-speed reflex drill using 3D bots (Sage & Training Bot) instead of spheres. Snap-shoot each popping bot before it vanishes.',
    recommendedWeapon: 'sheriff',
    isTracking: false,
    usesBots: true,
    defaults: {
      duration: 60,
      targetSize: 1.0,
      targetSpeed: 1.8,
      spawnInterval: 0.24,
      targetCount: 1,
      botSpeed: 1.8,
    },
  },
  'single-bot': {
    id: 'single-bot',
    number: 13,
    name: 'Single Spawn Bots',
    shortName: 'Single Bots',
    category: '1v1 Bot Flicks',
    description:
      'One 3D bot on range at a time (Sage and Training Bot spawning randomly 1-by-1). Eliminate the active bot to spawn the next challenger.',
    recommendedWeapon: 'vandal',
    isTracking: false,
    usesBots: true,
    defaults: {
      duration: 60,
      targetSize: 1.0,
      targetSpeed: 1.6,
      spawnInterval: 0.14,
      targetCount: 1,
      botSpeed: 1.6,
    },
  },
};

export const TRAINING_MODE_LIST = Object.values(TRAINING_MODES);

export function resolveTargetZ(settings, defaultMinDist = 14, defaultMaxDist = 23) {
  const playerZ = 6;
  if (settings?.targetDistanceMode === 'fixed') {
    const dist = Math.max(5, Math.min(50, Number(settings.targetDistanceMeters) || 18));
    return playerZ - dist;
  }
  const dist = defaultMinDist + Math.random() * Math.max(0, defaultMaxDist - defaultMinDist);
  return playerZ - dist;
}

export function resolveHalfSpanX(settings, defaultSpan = 7.0) {
  if (settings?.targetDistanceMode === 'fixed') {
    const dist = Math.max(5, Math.min(50, Number(settings.targetDistanceMeters) || 18));
    return Math.min(11.5, Math.max(3.5, dist * 0.42));
  }
  return defaultSpan;
}

export function resolveModeSettings(modeId, difficulty = 'normal', overrides = {}) {
  const mode = TRAINING_MODES[modeId] || TRAINING_MODES.static;
  const diff = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.normal;
  const base = mode.defaults;

  const distMode = overrides.targetDistanceMode || 'dynamic';
  const distMeters = Math.max(5, Math.min(50, Number(overrides.targetDistanceMeters) || 18));

  if (difficulty === 'custom') {
    return {
      ...base,
      ...overrides,
      targetDistanceMode: distMode,
      targetDistanceMeters: distMeters,
      difficulty: 'custom',
      botHp: overrides.botHp ?? 100,
      lifetimeMult: 1.0,
    };
  }

  return {
    ...base,
    ...overrides,
    targetDistanceMode: distMode,
    targetDistanceMeters: distMeters,
    duration: Number(overrides.duration ?? base.duration),
    targetSize: Number(((overrides.targetSize ?? base.targetSize) * diff.sizeMult).toFixed(3)),
    targetSpeed: Number(((overrides.targetSpeed ?? base.targetSpeed) * diff.speedMult).toFixed(2)),
    spawnInterval: Number(((overrides.spawnInterval ?? base.spawnInterval) * diff.intervalMult).toFixed(2)),
    targetCount: Number(overrides.targetCount ?? base.targetCount),
    botSpeed: Number(((overrides.botSpeed ?? base.botSpeed) * diff.speedMult).toFixed(2)),
    difficulty: diff.id,
    botHp: diff.botHp,
    lifetimeMult: diff.lifetimeMult,
  };
}
