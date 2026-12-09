export const CROSSHAIR_COLOR_PRESETS = [
  { id: 'cyan', name: 'Cyan', hex: '#00f5ff' },
  { id: 'green', name: 'Green', hex: '#00ff66' },
  { id: 'red', name: 'Red', hex: '#ff2e4c' },
  { id: 'white', name: 'White', hex: '#ffffff' },
  { id: 'yellow', name: 'Yellow', hex: '#ffee00' },
  { id: 'magenta', name: 'Magenta', hex: '#ff33ee' },
];

export const VALORANT_PRO_CYAN_1422 = {
  id: 'valorant-pro-cyan-1422',
  name: 'Valorant Cyan (1-4-2-2)',
  color: '#00f5ff',
  innerLength: 4,
  innerThickness: 2,
  innerOpacity: 1.0,
  innerOffset: 2,
  outerLength: 0,
  outerThickness: 2,
  outerOpacity: 0,
  outerOffset: 0,
  centerDot: false,
  centerDotSize: 2,
  centerDotOpacity: 1.0,
  outline: false,
  outlineThickness: 1,
  outlineOpacity: 0.5,
  movementError: false,
  firingError: false,
  valorantCode: '0;s;1;P;c;5;h;0;m;1;0l;4;0o;2;0a;1;0f;0;1b;0;S;c;4;o;1',
};

export const VALORANT_CUSTOM_PRESETS = [
  {
    id: 'valorant-v1',
    name: 'V1',
    color: '#ffffff',
    innerLength: 1,
    innerThickness: 6,
    innerOpacity: 1.0,
    innerOffset: 0,
    outerLength: 0,
    outerThickness: 2,
    outerOpacity: 0,
    outerOffset: 0,
    centerDot: true,
    centerDotSize: 2,
    centerDotOpacity: 1.0,
    outline: false,
    outlineThickness: 1,
    outlineOpacity: 0.5,
    movementError: true,
    firingError: false,
    valorantCode: '0;P;h;0;d;1;f;0;0t;6;0l;1;0o;0;0a;1;0m;1;0f;0;0s;0.035;1b;0',
  },
  {
    id: 'valorant-v2',
    name: 'V2',
    color: '#ffffff',
    innerLength: 4,
    innerThickness: 1,
    innerOpacity: 1.0,
    innerOffset: 1,
    outerLength: 2,
    outerThickness: 3,
    outerOpacity: 1.0,
    outerOffset: 2,
    centerDot: false,
    centerDotSize: 2,
    centerDotOpacity: 1.0,
    outline: false,
    outlineThickness: 1,
    outlineOpacity: 0.5,
    movementError: false,
    firingError: false,
    valorantCode: '0;P;h;0;f;0;0t;1;0l;4;0o;1;0a;1;0f;0;1t;3;1o;2;1a;1;1m;0;1f;0',
  },
  {
    id: 'valorant-v3',
    name: 'V3',
    color: '#ffffff',
    innerLength: 1,
    innerThickness: 4,
    innerOpacity: 1.0,
    innerOffset: 0,
    outerLength: 0,
    outerThickness: 2,
    outerOpacity: 0,
    outerOffset: 0,
    centerDot: true,
    centerDotSize: 2,
    centerDotOpacity: 1.0,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 0.654,
    movementError: false,
    firingError: false,
    valorantCode: '0;P;o;0.654;d;1;0t;4;0l;1;0o;0;0a;1;0f;0;1b;0',
  },
  {
    id: 'valorant-v4',
    name: 'V4',
    color: '#ffffff',
    innerLength: 4,
    innerThickness: 1,
    innerOpacity: 1.0,
    innerOffset: 0,
    outerLength: 0,
    outerThickness: 2,
    outerOpacity: 0,
    outerOffset: 0,
    centerDot: false,
    centerDotSize: 2,
    centerDotOpacity: 1.0,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 1.0,
    movementError: false,
    firingError: false,
    valorantCode:
      '0;p;0;s;1;P;o;1;f;0;0t;1;0l;4;0v;2;0g;1;0o;0;0a;1;0f;0;1b;0;A;o;0.682;d;1;z;1;0t;1;0l;1;0o;0;0a;1;0f;0;1t;0;1l;0;1o;0;1a;1;1m;0;1f;0;S;s;0.945;o;1',
  },
];

export const DEFAULT_CROSSHAIR = {
  ...VALORANT_PRO_CYAN_1422,
};

export const CROSSHAIR_PRESETS = [
  DEFAULT_CROSSHAIR,
  ...VALORANT_CUSTOM_PRESETS,
  {
    ...DEFAULT_CROSSHAIR,
    id: 'default-pro-cyan',
    name: 'Pro Cyan Cross',
    innerLength: 6,
    innerOffset: 3,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 0.75,
    firingError: true,
  },
  {
    ...DEFAULT_CROSSHAIR,
    id: 'dot-precision',
    name: 'Precision Dot',
    color: '#00ff66',
    innerLength: 0,
    outerLength: 0,
    centerDot: true,
    centerDotSize: 3,
    centerDotOpacity: 1.0,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 0.85,
    movementError: false,
    firingError: false,
  },
  {
    ...DEFAULT_CROSSHAIR,
    id: 'valorant-classic',
    name: 'Dynamic Rifle',
    color: '#ffffff',
    innerLength: 5,
    innerThickness: 2,
    innerOpacity: 0.95,
    innerOffset: 3,
    outerLength: 3,
    outerThickness: 2,
    outerOpacity: 0.45,
    outerOffset: 8,
    centerDot: false,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 0.65,
    movementError: true,
    firingError: true,
  },
  {
    ...DEFAULT_CROSSHAIR,
    id: 'crimson-minimal',
    name: 'Crimson Micro',
    color: '#ff2e4c',
    innerLength: 4,
    innerThickness: 2,
    innerOpacity: 1.0,
    innerOffset: 2,
    outerLength: 0,
    centerDot: true,
    centerDotSize: 2,
    centerDotOpacity: 0.85,
    outline: true,
    outlineThickness: 1,
    outlineOpacity: 0.8,
    movementError: false,
    firingError: true,
  },
];

export function sanitizeCrosshairConfig(raw = {}) {
  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (Number.isNaN(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  const color =
    typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color)
      ? raw.color
      : DEFAULT_CROSSHAIR.color;

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `profile-${Date.now()}`,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 48) : 'Custom Crosshair',
    color,
    innerLength: clamp(raw.innerLength, 0, 24, DEFAULT_CROSSHAIR.innerLength),
    innerThickness: clamp(raw.innerThickness, 1, 8, DEFAULT_CROSSHAIR.innerThickness),
    innerOpacity: clamp(raw.innerOpacity, 0, 1, DEFAULT_CROSSHAIR.innerOpacity),
    innerOffset: clamp(raw.innerOffset, 0, 20, DEFAULT_CROSSHAIR.innerOffset),
    outerLength: clamp(raw.outerLength, 0, 24, DEFAULT_CROSSHAIR.outerLength),
    outerThickness: clamp(raw.outerThickness, 1, 8, DEFAULT_CROSSHAIR.outerThickness),
    outerOpacity: clamp(raw.outerOpacity, 0, 1, DEFAULT_CROSSHAIR.outerOpacity),
    outerOffset: clamp(raw.outerOffset, 0, 32, DEFAULT_CROSSHAIR.outerOffset),
    centerDot: Boolean(raw.centerDot ?? DEFAULT_CROSSHAIR.centerDot),
    centerDotSize: clamp(raw.centerDotSize, 1, 10, DEFAULT_CROSSHAIR.centerDotSize),
    centerDotOpacity: clamp(raw.centerDotOpacity, 0, 1, DEFAULT_CROSSHAIR.centerDotOpacity),
    outline: Boolean(raw.outline ?? DEFAULT_CROSSHAIR.outline),
    outlineThickness: clamp(raw.outlineThickness, 1, 4, DEFAULT_CROSSHAIR.outlineThickness),
    outlineOpacity: clamp(raw.outlineOpacity, 0, 1, DEFAULT_CROSSHAIR.outlineOpacity),
    movementError: Boolean(raw.movementError ?? DEFAULT_CROSSHAIR.movementError),
    firingError: Boolean(raw.firingError ?? DEFAULT_CROSSHAIR.firingError),
  };
}

export function exportCrosshairJSON(config) {
  return JSON.stringify(sanitizeCrosshairConfig(config), null, 2);
}

export function importCrosshairJSON(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid crosshair JSON object');
  }
  return sanitizeCrosshairConfig(parsed);
}

const VALORANT_CODE_COLORS = {
  0: '#ffffff',
  1: '#00ff66',
  2: '#7fff00',
  3: '#dfff00',
  4: '#ffee00',
  5: '#00f5ff',
  6: '#ff33ee',
  7: '#ff2e4c',
};

/**
 * Parses an official VALORANT crosshair profile share string (e.g. 0;s;1;P;c;5;h;0;...)
 * into an AIMFORGE CrosshairConfig object.
 */
export function importValorantCrosshairCode(codeString, customName = 'Imported Valorant Crosshair') {
  const raw = String(codeString || '').trim();
  if (!raw || !raw.includes(';')) {
    throw new Error('Invalid VALORANT crosshair share code');
  }

  const tokens = raw.split(';');
  // Parse strictly inside the Primary ('P') block, handling header tokens like 0;p;0;s;1;P;...
  const pVals = {};
  const pStart = tokens.indexOf('P');
  if (pStart !== -1) {
    for (let i = pStart + 1; i < tokens.length; i += 2) {
      const tok = tokens[i];
      if (tok === 'A' || tok === 'S' || tok === 'P') break;
      const val = tokens[i + 1];
      if (val === undefined || val === 'A' || val === 'S' || val === 'P') break;
      pVals[tok] = val;
    }
  } else {
    for (let i = 1; i < tokens.length; i += 2) {
      const val = tokens[i + 1];
      if (val !== undefined) pVals[tokens[i]] = val;
    }
  }

  const customHex =
    pVals.u && /^[0-9a-fA-F]{6,8}$/.test(pVals.u) ? `#${pVals.u.slice(0, 6)}` : null;
  const color =
    pVals.c === '8' && customHex
      ? customHex
      : VALORANT_CODE_COLORS[pVals.c] || '#ffffff';

  const showOutlines = pVals.h !== '0';
  const showInner = pVals['0b'] !== '0';
  const showOuter = pVals['1b'] !== '0';

  return sanitizeCrosshairConfig({
    id: `valorant-${Date.now()}`,
    name: customName,
    color,
    outline: showOutlines,
    outlineThickness: pVals.t !== undefined ? Number(pVals.t) : 1,
    outlineOpacity: pVals.o !== undefined ? Number(pVals.o) : 0.5,
    centerDot: pVals.d === '1',
    centerDotSize: pVals.z !== undefined ? Number(pVals.z) : 2,
    centerDotOpacity: pVals.a !== undefined ? Number(pVals.a) : 1.0,
    innerLength: showInner ? (pVals['0l'] !== undefined ? Number(pVals['0l']) : 6) : 0,
    innerThickness: pVals['0t'] !== undefined ? Number(pVals['0t']) : 2,
    innerOpacity: pVals['0a'] !== undefined ? Number(pVals['0a']) : 0.8,
    innerOffset: pVals['0o'] !== undefined ? Number(pVals['0o']) : 3,
    outerLength: showOuter ? (pVals['1l'] !== undefined ? Number(pVals['1l']) : 2) : 0,
    outerThickness: pVals['1t'] !== undefined ? Number(pVals['1t']) : 2,
    outerOpacity: pVals['1a'] !== undefined ? Number(pVals['1a']) : 0.35,
    outerOffset: pVals['1o'] !== undefined ? Number(pVals['1o']) : 10,
    movementError: pVals['0m'] === '1',
    firingError: pVals['0f'] !== undefined ? pVals['0f'] !== '0' : false,
  });
}

export function importCrosshairInput(inputText) {
  const trimmed = String(inputText || '').trim();
  if (trimmed.startsWith('{')) {
    return importCrosshairJSON(trimmed);
  }
  return importValorantCrosshairCode(trimmed);
}
