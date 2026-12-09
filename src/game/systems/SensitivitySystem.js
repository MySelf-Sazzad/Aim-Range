// Valorant standard yaw factor: 0.07 degrees per mouse count at sensitivity 1.0
export const VALORANT_YAW_DEG = 0.07;

export const SENSITIVITY_PRESETS = [
  {
    id: 'low-control',
    name: 'Low Sens (Precision)',
    dpi: 800,
    sensitivity: 0.25,
    horizontalMultiplier: 1.0,
    verticalMultiplier: 1.0,
    adsMultiplier: 1.0,
    description: '200 eDPI — Very stable micro-adjustments for rifle anchoring.',
  },
  {
    id: 'pro-balanced',
    name: 'Esports Balanced',
    dpi: 800,
    sensitivity: 0.35,
    horizontalMultiplier: 1.0,
    verticalMultiplier: 1.0,
    adsMultiplier: 1.0,
    description: '280 eDPI — Popular pro-level balance between flick speed and control.',
  },
  {
    id: 'tenz-style',
    name: 'Aggressive Entry',
    dpi: 800,
    sensitivity: 0.44,
    horizontalMultiplier: 1.0,
    verticalMultiplier: 1.0,
    adsMultiplier: 1.0,
    description: '352 eDPI — Fast 180° turns and wide flick capability.',
  },
  {
    id: 'high-wrist',
    name: 'High Sens (Wrist)',
    dpi: 1600,
    sensitivity: 0.3,
    horizontalMultiplier: 1.0,
    verticalMultiplier: 1.0,
    adsMultiplier: 0.9,
    description: '480 eDPI — Compact mousepad friendly, quick target switching.',
  },
];

export const DEFAULT_SENSITIVITY_SETTINGS = {
  dpi: 800,
  sensitivity: 0.35,
  horizontalMultiplier: 1.0,
  verticalMultiplier: 1.0,
  adsMultiplier: 1.0,
  fov: 103, // Horizontal FOV approx (Valorant 103 HFOV -> ~71 VFOV on 16:9)
  mouseSmoothing: false,
  smoothingFactor: 0.35,
  rawInput: true,
};

/**
 * Calculate effective DPI (eDPI = DPI * in-game sensitivity).
 */
export function calculateEDPI(dpi, sensitivity) {
  const safeDpi = Math.max(100, Math.min(25600, Number(dpi) || 800));
  const safeSens = Math.max(0.01, Math.min(10, Number(sensitivity) || 0.35));
  return Math.round(safeDpi * safeSens * 100) / 100;
}

/**
 * Calculate estimated cm/360 using Valorant's 0.07 deg/count yaw scale.
 * Note: Browsers cannot read physical mouse hardware DPI directly; the user's
 * manually entered DPI is used for this physical distance calculation.
 */
export function calculateCmPer360(dpi, sensitivity) {
  const edpi = calculateEDPI(dpi, sensitivity);
  const countsPer360 = 360 / (edpi * VALORANT_YAW_DEG);
  const inchesPer360 = countsPer360 / 1; // Wait: counts / DPI * 2.54 -> edpi already has DPI, wait:
  // countsFor360 = 360 / (sensitivity * VALORANT_YAW_DEG)
  // inchesFor360 = countsFor360 / dpi = 360 / (dpi * sensitivity * VALORANT_YAW_DEG)
  const inches = 360 / (edpi * VALORANT_YAW_DEG);
  return Math.round(inches * 2.54 * 100) / 100;
}

/**
 * Convert raw browser Pointer Lock movementX/movementY (in counts) into radians.
 * Pointer Lock reports raw mouse counts at the OS/hardware DPI when unadjustedMovement
 * is enabled (or OS-scaled counts otherwise). Thus camera rotation depends on
 * sensitivity * 0.07 deg/count, matching in-game feel regardless of the DPI display box!
 */
export function movementToRadians(deltaX, deltaY, settings, isADS = false) {
  const sens = Math.max(0.01, Math.min(10, Number(settings?.sensitivity) || 0.35));
  const hMult = Number(settings?.horizontalMultiplier) || 1.0;
  const vMult = Number(settings?.verticalMultiplier) || 1.0;
  const adsMult = isADS ? Number(settings?.adsMultiplier) || 1.0 : 1.0;
  const degPerCount = VALORANT_YAW_DEG * sens * adsMult;
  const radPerCount = (degPerCount * Math.PI) / 180;

  return {
    yawDelta: -deltaX * radPerCount * hMult,
    pitchDelta: -deltaY * radPerCount * vMult,
  };
}

/**
 * Convert horizontal FOV (e.g. Valorant 103 deg) to Three.js vertical FOV.
 */
export function horizontalFovToVertical(hfovDeg, aspect = 16 / 9) {
  const safeAspect = Math.max(0.5, aspect || 16 / 9);
  const hfovRad = (Math.max(60, Math.min(130, hfovDeg)) * Math.PI) / 180;
  const vfovRad = 2 * Math.atan(Math.tan(hfovRad / 2) / safeAspect);
  return (vfovRad * 180) / Math.PI;
}
