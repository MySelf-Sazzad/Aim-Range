const VALID_MODES = new Set([
  'static',
  'gridshot',
  'flickshot',
  'tracking',
  'moving-bots',
  'moving-bots-cover',
  'reflex',
  'micro-adjustment',
  'multi-target',
  'speed-shot',
  'headshot-only',
  'bot-reflex',
  'single-bot',
]);

const VALID_WEAPONS = new Set(['vandal', 'phantom', 'ghost', 'sheriff']);
const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard', 'expert', 'custom']);

const WEAPON_MAX_RPS = {
  vandal: 11.5,
  phantom: 12.5,
  ghost: 7.5,
  sheriff: 4.5,
};

/**
 * Server-side validation of submitted training results.
 * Rejects impossible fire rates, tampered accuracy math, negative metrics,
 * sub-human reaction times, or fabricated score spikes.
 */
export function validateTrainingSubmission(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Invalid payload'] };
  }

  const {
    modeId,
    difficulty,
    weaponId,
    durationSeconds,
    score,
    accuracy,
    totalShots,
    totalHits,
    totalMisses,
    headshots = 0,
    bodyshots = 0,
    avgReactionMs = 0,
    bestReactionMs = 0,
    targetsDestroyed = 0,
  } = payload;

  if (!VALID_MODES.has(modeId)) errors.push('Invalid training mode');
  if (!VALID_WEAPONS.has(weaponId)) errors.push('Invalid weapon');
  if (!VALID_DIFFICULTIES.has(difficulty)) errors.push('Invalid difficulty');

  const dur = Number(durationSeconds);
  if (!Number.isFinite(dur) || dur < 3 || dur > 600) {
    errors.push('Training duration out of valid range (3-600s)');
  }

  const shots = Number(totalShots);
  const hits = Number(totalHits);
  const misses = Number(totalMisses);
  const hs = Number(headshots);
  const bs = Number(bodyshots);
  const numScore = Number(score);
  const numAcc = Number(accuracy);
  const destroyed = Number(targetsDestroyed);
  const avgReact = Number(avgReactionMs);
  const bestReact = Number(bestReactionMs);

  if (
    !Number.isInteger(shots) ||
    !Number.isInteger(hits) ||
    !Number.isInteger(misses) ||
    shots < 0 ||
    hits < 0 ||
    misses < 0
  ) {
    errors.push('Shot counts must be non-negative integers');
  } else {
    if (hits > shots) errors.push('Hits cannot exceed total shots');
    if (hits + misses !== shots) errors.push('Hits + misses must equal total shots');
    if (hs + bs > hits) errors.push('Headshots + bodyshots cannot exceed total hits');
  }

  // Fire-rate sanity check (with small browser timing buffer)
  if (Number.isFinite(dur) && dur > 0 && WEAPON_MAX_RPS[weaponId]) {
    const maxPossibleShots = Math.ceil(dur * WEAPON_MAX_RPS[weaponId] + 6);
    if (shots > maxPossibleShots) {
      errors.push(`Shot count (${shots}) exceeds weapon fire-rate ceiling (${maxPossibleShots})`);
    }
  }

  // Accuracy check
  if (!Number.isFinite(numAcc) || numAcc < 0 || numAcc > 100) {
    errors.push('Accuracy must be between 0 and 100');
  } else if (modeId !== 'tracking' && shots > 0) {
    const expectedAcc = (hits / shots) * 100;
    if (Math.abs(expectedAcc - numAcc) > 1.5) {
      errors.push('Submitted accuracy does not match hits/shots');
    }
  }

  // Score ceiling validation
  if (!Number.isFinite(numScore) || numScore < 0) {
    errors.push('Score must be non-negative');
  } else if (modeId === 'tracking') {
    const maxTrackingScore = dur * 500 + shots * 80 + 500;
    if (numScore > maxTrackingScore) {
      errors.push('Tracking score exceeds theoretical maximum');
    }
  } else {
    if (modeId === 'headshot-only' && hs === 0 && numScore > 0) {
      errors.push('Headshot Only score cannot be positive without headshots');
    }
    const maxScoreCeiling = hits * 450 + destroyed * 250 + 500;
    if (numScore > maxScoreCeiling) {
      errors.push('Score exceeds maximum possible points for recorded hits');
    }
  }

  // Reaction time validation (minimum 65ms plausible human/click response)
  if (avgReact < 0 || bestReact < 0) {
    errors.push('Reaction times cannot be negative');
  }
  if (bestReact > 0 && bestReact < 65) {
    errors.push('Best reaction time below human/engine plausibility threshold');
  }
  if (avgReact > 0 && bestReact > avgReact + 5) {
    errors.push('Best reaction time cannot exceed average reaction time');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
