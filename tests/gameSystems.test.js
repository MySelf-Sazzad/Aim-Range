import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AudioManager } from '../src/game/systems/AudioManager.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import {
  buildSageAssetTemplates,
  buildTrainingBotAssetTemplates,
} from '../src/game/targets/BotModelLoader.js';
import {
  calculateEDPI,
  calculateCmPer360,
  movementToRadians,
  horizontalFovToVertical,
} from '../src/game/systems/SensitivitySystem.js';
import {
  DEFAULT_CROSSHAIR,
  VALORANT_CUSTOM_PRESETS,
  VALORANT_PRO_CYAN_1422,
  exportCrosshairJSON,
  importCrosshairJSON,
  importValorantCrosshairCode,
  sanitizeCrosshairConfig,
} from '../src/game/systems/CrosshairSystem.js';
import { WEAPON_CONFIGS, getWeaponDamageAtDistance } from '../src/game/weapons/WeaponConfig.js';
import { Gun, toPixels } from '../src/game/weapons/RecoilSystem.js';
import { WeaponManager } from '../src/game/weapons/WeaponManager.js';
import { resolveTargetZ } from '../src/game/modes/ModeConfig.js';
import * as THREE from 'three';
import { ScoreSystem } from '../src/game/systems/ScoreSystem.js';
import { validateTrainingSubmission } from '../server/utils/scoreValidator.js';

test('SensitivitySystem computes eDPI and cm/360 accurately', () => {
  assert.equal(calculateEDPI(800, 0.35), 280);
  assert.equal(calculateEDPI(1600, 0.25), 400);
  // 280 eDPI * 0.07 deg/count = 19.6 deg/inch -> 360/19.6 = 18.367 in = 46.65 cm
  const cm = calculateCmPer360(800, 0.35);
  assert.ok(Math.abs(cm - 46.65) < 0.1, `Expected ~46.65 cm/360, got ${cm}`);
});

test('movementToRadians scales with sensitivity and ADS multiplier', () => {
  const base = movementToRadians(100, 0, { sensitivity: 0.5, horizontalMultiplier: 1, verticalMultiplier: 1 });
  const doubled = movementToRadians(100, 0, { sensitivity: 1.0, horizontalMultiplier: 1, verticalMultiplier: 1 });
  assert.ok(Math.abs(doubled.yawDelta / base.yawDelta - 2) < 1e-6);

  const ads = movementToRadians(100, 0, { sensitivity: 1.0, adsMultiplier: 0.5 }, true);
  assert.ok(Math.abs(ads.yawDelta - base.yawDelta) < 1e-6);

  const vfov = horizontalFovToVertical(103, 16 / 9);
  assert.ok(vfov > 68 && vfov < 73);
});

test('CrosshairSystem sanitizes, roundtrips JSON, and parses VALORANT crosshair share codes cleanly', () => {
  const custom = { ...DEFAULT_CROSSHAIR, name: 'Test', color: '#ff2e4c', innerLength: 999 };
  const sanitized = sanitizeCrosshairConfig(custom);
  assert.equal(sanitized.innerLength, 24);
  const exported = exportCrosshairJSON(sanitized);
  const reimported = importCrosshairJSON(exported);
  assert.equal(reimported.color, '#ff2e4c');
  assert.throws(() => importCrosshairJSON('not json'));

  const parsedVal = importValorantCrosshairCode('0;s;1;P;c;5;h;0;m;1;0l;4;0o;2;0a;1;0f;0;1b;0;S;c;4;o;1');
  assert.equal(parsedVal.color, '#00f5ff');
  assert.equal(parsedVal.outline, false);
  assert.equal(parsedVal.innerLength, 4);
  assert.equal(parsedVal.innerThickness, 2);
  assert.equal(parsedVal.innerOffset, 2);
  assert.equal(parsedVal.innerOpacity, 1);
  assert.equal(parsedVal.outerLength, 0);
  assert.equal(parsedVal.centerDot, false);
  assert.equal(parsedVal.firingError, false);
  assert.equal(parsedVal.movementError, false);
  assert.equal(VALORANT_PRO_CYAN_1422.innerLength, parsedVal.innerLength);
  assert.equal(VALORANT_PRO_CYAN_1422.innerOffset, parsedVal.innerOffset);
  assert.equal(VALORANT_PRO_CYAN_1422.outline, false);

  // Verify V1..V4 presets and parser fidelity
  assert.deepEqual(
    VALORANT_CUSTOM_PRESETS.map((p) => p.name),
    ['V1', 'V2', 'V3', 'V4']
  );
  const v1 = importValorantCrosshairCode(VALORANT_CUSTOM_PRESETS[0].valorantCode);
  assert.equal(v1.centerDot, true);
  assert.equal(v1.innerThickness, 6);
  assert.equal(v1.innerLength, 1);
  assert.equal(v1.movementError, true);

  const v2 = importValorantCrosshairCode(VALORANT_CUSTOM_PRESETS[1].valorantCode);
  assert.equal(v2.innerLength, 4);
  assert.equal(v2.outerThickness, 3);
  assert.equal(v2.outerOffset, 2);

  const v3 = importValorantCrosshairCode(VALORANT_CUSTOM_PRESETS[2].valorantCode);
  assert.equal(v3.outline, true);
  assert.equal(v3.outlineOpacity, 0.654);
  assert.equal(v3.centerDot, true);
  assert.equal(v3.innerThickness, 4);

  const v4 = importValorantCrosshairCode(VALORANT_CUSTOM_PRESETS[3].valorantCode);
  assert.equal(v4.outline, true);
  assert.equal(v4.outlineOpacity, 1);
  assert.equal(v4.innerLength, 4);
  assert.equal(v4.innerThickness, 1);
  assert.equal(v4.outerLength, 0);
});

test('Weapons follow exact build 13.10 JSON recoil, spread, fire rate, and distance damage', () => {
  assert.equal(WEAPON_CONFIGS.vandal.firing.mode, 'automatic');
  assert.equal(WEAPON_CONFIGS.vandal.fireRate, 9.75);
  assert.equal(WEAPON_CONFIGS.vandal.firing.magazine, 25);
  assert.equal(WEAPON_CONFIGS.vandal.recoil.recoveryTimeSeconds.value, 0.375);

  assert.equal(WEAPON_CONFIGS.phantom.firing.mode, 'automatic');
  assert.equal(WEAPON_CONFIGS.phantom.fireRate, 11);
  assert.equal(WEAPON_CONFIGS.phantom.firing.magazine, 30);
  assert.equal(WEAPON_CONFIGS.phantom.recoil.recoveryTimeSeconds.value, 0.35);

  assert.equal(WEAPON_CONFIGS.ghost.firing.mode, 'semiautomatic');
  assert.equal(WEAPON_CONFIGS.ghost.fireRate, 6.75);
  assert.equal(WEAPON_CONFIGS.ghost.magazineSize, 13);
  assert.equal(WEAPON_CONFIGS.ghost.firing.magazine, 13);

  assert.equal(WEAPON_CONFIGS.sheriff.firing.mode, 'semiautomatic');
  assert.equal(WEAPON_CONFIGS.sheriff.fireRate, 4);
  assert.equal(WEAPON_CONFIGS.sheriff.magazineSize, 6);
  assert.deepEqual(WEAPON_CONFIGS.sheriff.recoil.pitchAfterShots.slice(0, 3), [0.0, 1.0, 2.0]);

  // Distance falloff check
  assert.equal(getWeaponDamageAtDistance(WEAPON_CONFIGS.phantom, 15, 'head'), 156);
  assert.equal(getWeaponDamageAtDistance(WEAPON_CONFIGS.phantom, 35, 'head'), 140);
  assert.equal(getWeaponDamageAtDistance(WEAPON_CONFIGS.vandal, 45, 'head'), 160);
  assert.equal(getWeaponDamageAtDistance(WEAPON_CONFIGS.sheriff, 35, 'head'), 145);

  // Vandal exact Gun curve: shot 1 leaves at 0 pitch (before kick), heat=1 -> pitch=0.4, yaw=-0.05
  const rngZero = () => 0;
  const gun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  gun.setRequireReload(false);

  const out1 = gun.update(1000, { fire: true, pressed: true });
  assert.equal(out1.shots.length, 1);
  assert.ok(Math.abs(out1.shots[0].pitch - 0) < 1e-6);
  assert.ok(Math.abs(out1.target.pitch - 0.4) < 1e-6);

  // Advance by Vandal interval (102.564ms): shot 2 leaves at 0.4 deg, target becomes 0.9 deg
  const out2 = gun.update(1103, { fire: true, pressed: false });
  assert.equal(out2.shots.length, 1);
  assert.ok(Math.abs(out2.shots[0].pitch - 0.4) < 1e-6);
  assert.ok(Math.abs(out2.target.pitch - 0.9) < 1e-6);

  // Spray 8 more shots to verify climb & yaw sway activation past shot 6
  for (let i = 0; i < 8; i++) {
    gun.update(1206 + i * 103, { fire: true, pressed: false });
  }
  const highOut = gun.update(2030, { fire: true, pressed: false });
  assert.ok(highOut.target.pitch > 7.0 && highOut.target.pitch <= 8.5);
  assert.ok(Math.abs(highOut.target.yaw) > 0.5);

  // sqrt recovery: heat_0 ~ 10 recovers in T * sqrt(10) ~= 1.19s; partial check at 600ms, full check at 1400ms
  for (let ms = 16; ms <= 600; ms += 16) {
    gun.update(2030 + ms, { fire: false, pressed: false });
  }
  assert.ok(gun.heat > 0.5 && gun.heat < 6.0);
  for (let ms = 616; ms <= 1400; ms += 16) {
    gun.update(2030 + ms, { fire: false, pressed: false });
  }
  assert.equal(gun.heat, 0);

  // Tap efficiency check on Sheriff: tapping slower than interval halves heat faster
  const shTap = new Gun(WEAPON_CONFIGS.sheriff, rngZero);
  const sh1 = shTap.update(1000, { fire: true, pressed: true });
  assert.ok(Math.abs(sh1.target.pitch - 1.0) < 1e-6);
  const sh2 = shTap.update(1500, { fire: true, pressed: true });
  assert.ok(sh2.target.pitch < 2.0, `Expected tap efficiency to keep recoil below 2.0, got ${sh2.target.pitch}`);

  // ADS & Crouch reduce Vandal recoil pitch (0.7 * 0.85 = 0.595) and tighten spread
  const standGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  const adsCrouchGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  const sStand = standGun.update(1000, { fire: true, pressed: true });
  const sAdsCrouch = adsCrouchGun.update(1000, { fire: true, pressed: true, ads: true, crouched: true, speed: 0 });
  assert.ok(Math.abs(sAdsCrouch.target.pitch - sStand.target.pitch * 0.7 * 0.85) < 1e-6);
  assert.ok(sAdsCrouch.shots[0].errorDeg < sStand.shots[0].errorDeg);

  // Movement error: stationary = 0.25, walking (speed 0.275) = 3.25, running (speed 1.0) = 6.25, slow crouch = 0 penalty
  const stationaryGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  const walkGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  const runningGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  const crouchMoveGun = new Gun(WEAPON_CONFIGS.vandal, rngZero);
  assert.equal(stationaryGun.update(1000, { fire: true, pressed: true, speed: 0 }).shots[0].errorDeg, 0.25);
  assert.equal(walkGun.update(1000, { fire: true, pressed: true, speed: 0.275 }).shots[0].errorDeg, 3.25);
  assert.equal(runningGun.update(1000, { fire: true, pressed: true, speed: 1.0 }).shots[0].errorDeg, 6.25);
  assert.equal(crouchMoveGun.update(1000, { fire: true, pressed: true, crouched: true, speed: 0.25 }).shots[0].errorDeg, 0.25 * 0.85);

  // toPixels helper converts degrees to screen pixel offsets at 103 HFOV
  const px = toPixels({ yaw: 0, pitch: 2 }, 1920, 103);
  assert.equal(px.x, 0);
  assert.ok(px.y < -20 && px.y > -40);

  // Verify exact fire-rate pacing through WeaponManager.step:
  // Phantom: 11 RPS (90.909ms), Vandal: 9.75 RPS (102.564ms), Ghost: 6.75 RPS, Sheriff: 4 RPS
  const cam = new THREE.PerspectiveCamera();
  const wm = new WeaponManager(cam);

  const countAutoShots = (weaponId, durationMs) => {
    wm.selectWeapon(weaponId);
    wm.setRequireReload(false);
    let shots = 0;
    const stepMs = 1000 / 60;
    for (let t = 0; t < durationMs; t += stepMs) {
      const res = wm.step(1000 + t, stepMs / 1000, { fire: true, pressed: t === 0 });
      shots += res.shots.length;
    }
    return shots;
  };
  // Over 4s window (0..3990ms avoiding exact 4000ms boundary): Phantom = 44 shots (11/s), Vandal = 39 shots (9.75/s)
  assert.equal(countAutoShots('phantom', 3990), 44);
  assert.equal(countAutoShots('vandal', 3990), 39);

  // Semi-auto spam timing: Ghost 6.75/s, Sheriff 4/s
  const countSemiSpam = (weaponId, durationMs) => {
    wm.selectWeapon(weaponId);
    wm.setRequireReload(false);
    let shots = 0;
    for (let t = 0; t < durationMs; t += 10) {
      const res = wm.step(1000 + t, 0.01, { fire: true, pressed: true });
      shots += res.shots.length;
    }
    return shots;
  };
  assert.equal(countSemiSpam('ghost', 1000), 7);  // 0, 148, 296, 444, 593, 741, 889ms -> 7 shots
  assert.equal(countSemiSpam('sheriff', 1000), 4); // 0, 250, 500, 750ms -> 4 shots

  // Unlimited fire when requireReload = false (no ammo depletion or reload)
  wm.selectWeapon('sheriff');
  wm.setRequireReload(false);
  let unlimitedShots = 0;
  for (let s = 0; s < 12; s++) {
    const res = wm.step(5000 + s * 300, 0.3, { fire: true, pressed: true });
    unlimitedShots += res.shots.length;
  }
  assert.equal(unlimitedShots, 12);
  assert.equal(wm.gun.reloading, false);
  assert.equal(wm.getState().ammo, Infinity);

  // Target distance helper places fixed targets at 6 - meters
  assert.equal(resolveTargetZ({ targetDistanceMode: 'fixed', targetDistanceMeters: 30 }), -24);
  assert.equal(resolveTargetZ({ targetDistanceMode: 'fixed', targetDistanceMeters: 50 }), -44);
});

test('ScoreSystem computes accuracy, headshot %, and tracking % correctly', () => {
  const score = new ScoreSystem();
  score.elapsedSeconds = 30;
  score.recordHit({ isHeadshot: true, destroyed: true, points: 200, reactionMs: 220, spawnTimeMs: 1000, hitTimeMs: 1220 });
  score.recordHit({ isHeadshot: false, destroyed: true, points: 100, reactionMs: 280, spawnTimeMs: 2000, hitTimeMs: 2280 });
  score.recordMiss();

  const summary = score.getSummary(false);
  assert.equal(summary.totalShots, 3);
  assert.equal(summary.totalHits, 2);
  assert.equal(summary.totalMisses, 1);
  assert.equal(summary.accuracy, 66.7);
  assert.equal(summary.headshots, 1);
  assert.equal(summary.headshotPercentage, 50);
  assert.equal(summary.avgReactionMs, 250);
  assert.equal(summary.bestReactionMs, 220);
});

test('Server-side scoreValidator accepts valid runs and blocks tampered runs', () => {
  const validPayload = {
    modeId: 'static',
    difficulty: 'normal',
    weaponId: 'vandal',
    durationSeconds: 60,
    score: 4500,
    accuracy: 80,
    totalShots: 50,
    totalHits: 40,
    totalMisses: 10,
    headshots: 40,
    bodyshots: 0,
    avgReactionMs: 240,
    bestReactionMs: 175,
    targetsDestroyed: 40,
  };
  assert.equal(validateTrainingSubmission(validPayload).valid, true);

  const tamperedFireRate = { ...validPayload, totalShots: 2000, totalHits: 2000, totalMisses: 0, accuracy: 100 };
  assert.equal(validateTrainingSubmission(tamperedFireRate).valid, false);

  const tamperedScore = { ...validPayload, score: 999999 };
  assert.equal(validateTrainingSubmission(tamperedScore).valid, false);

  const tamperedReaction = { ...validPayload, bestReactionMs: 12 };
  assert.equal(validateTrainingSubmission(tamperedReaction).valid, false);
});

test('AudioManager weapon samples exist, never repeat consecutively, and choke overlapping shot tails', () => {
  const soundsDir = path.resolve(process.cwd(), 'public', 'sounds');
  for (const weapon of ['vandal', 'phantom', 'ghost', 'sheriff', 'kill']) {
    assert.ok(fs.existsSync(path.join(soundsDir, `${weapon}.mp3`)), `Missing ${weapon}.mp3`);
  }

  let prev = -1;
  for (let i = 0; i < 40; i++) {
    const idx = AudioManager._pickNonRepeatingVariation('vandal', 3);
    assert.ok(idx >= 0 && idx < 3);
    assert.notEqual(idx, prev);
    prev = idx;
  }

  let stoppedAt = null;
  let rampedTo = null;
  AudioManager.activeWeaponVoices = [
    {
      gain: {
        gain: {
          value: 0.7,
          cancelScheduledValues() {},
          setValueAtTime() {},
          linearRampToValueAtTime(val) {
            rampedTo = val;
          },
        },
      },
      src: {
        stop(when) {
          stoppedAt = when;
        },
      },
    },
  ];
  AudioManager._chokeActiveWeaponVoices(1.5);
  assert.equal(AudioManager.activeWeaponVoices.length, 0);
  assert.equal(rampedTo, 0.0001);
  assert.ok(stoppedAt > 1.5 && stoppedAt < 1.53);
});

test('WeaponManager separates movement error from firing error so static crosshair never moves when Movement Error is OFF', () => {
  const cam = new THREE.PerspectiveCamera();
  const wm = new WeaponManager(cam);
  wm.selectWeapon('vandal');

  // Moving at full run speed WITHOUT firing
  wm.step(1000, 0.016, { fire: false, pressed: false, speed: 1.0 });
  assert.equal(wm.getCrosshairErrorPx(1.0, false, true), 0);
  assert.ok(wm.getCrosshairErrorPx(1.0, true, true) > 5);

  // Standing still and spraying expands crosshair via firing error even with Movement Error OFF
  wm.step(1000, 0.016, { fire: true, pressed: true, speed: 0 });
  wm.step(1110, 0.11, { fire: true, pressed: false, speed: 0 });
  assert.ok(wm.getCrosshairErrorPx(0, false, true) > 0);
});

test('Sheriff firing produces strong upward gun kick, viewmodel tremor, and camera shake', () => {
  const cam = new THREE.PerspectiveCamera();
  const wm = new WeaponManager(cam);

  wm.selectWeapon('phantom');
  wm.step(1000, 0.016, { fire: true, pressed: true });
  const phantomKickPitch = wm.viewmodelKickPitch;
  assert.deepEqual(wm.getCrosshairKickOffset(), { xPx: 0, yPx: 0 });

  wm.selectWeapon('sheriff');
  wm.step(1000, 0.016, { fire: true, pressed: true });
  assert.ok(wm.viewmodelKickPitch > phantomKickPitch * 4 && wm.viewmodelKickPitch >= 0.3, `Expected strong Sheriff pitch kick, got ${wm.viewmodelKickPitch}`);
  assert.ok(wm.viewmodelKickY > 0.03, `Expected Sheriff upward lift, got ${wm.viewmodelKickY}`);
  assert.ok(wm.viewmodelShakeTimer > 0.18, `Expected Sheriff gun shake timer, got ${wm.viewmodelShakeTimer}`);
  const shake = wm.getCameraShakeOffset();
  assert.ok(shake.pitchRad > 0.01, `Expected upward camera punch on Sheriff shot, got ${shake.pitchRad}`);
  const chKick = wm.getCrosshairKickOffset();
  assert.ok(chKick.yPx < -15, `Expected upward Sheriff crosshair kick (negative yPx), got ${chKick.yPx}`);
});

test('Sage 3D bot model parses with proper vertex colors, facing direction, glowing orbs, and outline shell', () => {
  const objPath = path.resolve(process.cwd(), 'public', 'models', 'sage.obj');
  assert.ok(fs.existsSync(objPath), 'Missing public/models/sage.obj');
  const txt = fs.readFileSync(objPath, 'utf8');
  const parsed = new OBJLoader().parse(txt);
  const { characterGeom, orbGeom, outlineGeom } = buildSageAssetTemplates(parsed);

  assert.ok(characterGeom.attributes.position.count > 100000);
  assert.ok(characterGeom.attributes.color.count === characterGeom.attributes.position.count);
  assert.equal(orbGeom.attributes.position.count, 4320);
  assert.equal(outlineGeom.attributes.position.count, characterGeom.attributes.position.count);

  // Feet flush at ground y = 0, enlarged head (~2.12m tall) and thicker outline (>= 2cm extrusion)
  assert.ok(Math.abs(characterGeom.boundingBox.min.y) < 0.01);
  assert.ok(characterGeom.boundingBox.max.y > 2.05 && characterGeom.boundingBox.max.y < 2.2);
  assert.ok(outlineGeom.boundingBox.max.y - characterGeom.boundingBox.max.y >= 0.02);

  // Verify interior front face outline NEVER pokes in front of Sage's face (+Z)
  const cp = characterGeom.attributes.position;
  const op = outlineGeom.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    if (y >= 1.65 && y <= 1.89 && Math.abs(x) < 0.08 && z > 0.12) {
      assert.ok(op.getZ(i) <= z, `Outline protruded over front face at vertex ${i}`);
    }
  }

  // Verify multiple distinct Sage colors (skin, ivory robe, jade sash, dark hair/suit)
  const col = characterGeom.attributes.color;
  const distinctBuckets = new Set();
  for (let i = 0; i < col.count; i += 50) {
    distinctBuckets.add(`${Math.round(col.getX(i) * 5)},${Math.round(col.getY(i) * 5)},${Math.round(col.getZ(i) * 5)}`);
  }
  assert.ok(distinctBuckets.size >= 5, `Expected distinct Sage vertex color zones, got ${distinctBuckets.size}`);
});

test('Training Bot 3D STL extracts single centered bot with visor/bullseye colors and thick head outline', () => {
  const stlPath = path.resolve(process.cwd(), 'public', 'models', 'trainingbot.stl');
  assert.ok(fs.existsSync(stlPath), 'Missing public/models/trainingbot.stl');
  const buf = fs.readFileSync(stlPath);
  const rawGeom = new STLLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const { characterGeom, outlineGeom } = buildTrainingBotAssetTemplates(rawGeom);

  // Only the centered standing bot is extracted (~14k tris = 42,216 verts, not full 86k)
  assert.ok(characterGeom.attributes.position.count > 40000 && characterGeom.attributes.position.count < 50000);
  assert.equal(outlineGeom.attributes.position.count, characterGeom.attributes.position.count);
  assert.ok(Math.abs(characterGeom.boundingBox.min.y) < 0.01);
  assert.ok(characterGeom.boundingBox.max.y > 1.95 && characterGeom.boundingBox.max.y < 2.2);
  assert.ok(
    Math.abs((characterGeom.boundingBox.min.x + characterGeom.boundingBox.max.x) / 2) < 0.08,
    'Training bot should be centered horizontally on X=0'
  );
  assert.ok(outlineGeom.boundingBox.max.y - characterGeom.boundingBox.max.y >= 0.02);

  const col = characterGeom.attributes.color;
  const distinctBuckets = new Set();
  for (let i = 0; i < col.count; i += 40) {
    distinctBuckets.add(`${Math.round(col.getX(i) * 5)},${Math.round(col.getY(i) * 5)},${Math.round(col.getZ(i) * 5)}`);
  }
  assert.ok(distinctBuckets.size >= 4, `Expected distinct Training Bot color zones, got ${distinctBuckets.size}`);
});

test('Ghost 3D OBJ model parses cleanly and orients along -Z at viewmodel scale', () => {
  const ghostPath = path.resolve(process.cwd(), 'public', 'models', 'ghost.obj');
  assert.ok(fs.existsSync(ghostPath), 'Missing public/models/ghost.obj');
  const parsed = new OBJLoader().parse(fs.readFileSync(ghostPath, 'utf8'));
  let meshCount = 0;
  let hasIceMesh = false;
  let hasEmissiveMesh = false;
  parsed.traverse((c) => {
    if (c.isMesh) {
      meshCount++;
      if (c.name.includes('HieloGhost')) hasIceMesh = true;
      if (c.name.includes('Emisivo')) hasEmissiveMesh = true;
    }
  });
  assert.equal(meshCount, 17);
  assert.ok(hasIceMesh && hasEmissiveMesh);

  parsed.rotation.y = -Math.PI / 2;
  parsed.scale.setScalar(0.0021);
  parsed.position.set(0, -0.02, -0.14);
  parsed.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(parsed);
  const size = box.getSize(new THREE.Vector3());
  assert.ok(size.z > 0.45 && size.z < 0.65, `Expected pistol length ~0.55m, got ${size.z}`);
  assert.ok(box.min.z < -0.35, `Expected suppressor tip extended forward (-Z), got ${box.min.z}`);
});
