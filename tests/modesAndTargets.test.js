import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TargetManager } from '../src/game/targets/TargetManager.js';
import { ScoreSystem } from '../src/game/systems/ScoreSystem.js';
import { TRAINING_MODE_LIST, resolveModeSettings } from '../src/game/modes/ModeConfig.js';
import { getWeaponConfig } from '../src/game/weapons/WeaponConfig.js';
import { StaticTargetsMode } from '../src/game/modes/StaticTargets.js';
import { GridShotMode } from '../src/game/modes/GridShot.js';
import { FlickShotMode } from '../src/game/modes/FlickShot.js';
import { TrackingMode } from '../src/game/modes/Tracking.js';
import { MovingBotsMode, getMovingBotCoverSpots } from '../src/game/modes/MovingBots.js';
import { ReflexMode } from '../src/game/modes/Reflex.js';
import { MicroAdjustmentMode } from '../src/game/modes/MicroAdjustment.js';
import { MultiTargetMode } from '../src/game/modes/MultiTarget.js';
import { SpeedShotMode } from '../src/game/modes/SpeedShot.js';
import { HeadshotOnlyMode } from '../src/game/modes/HeadshotOnly.js';
import { BotReflexMode } from '../src/game/modes/BotReflex.js';
import { SingleBotsMode } from '../src/game/modes/SingleBots.js';

const MODE_CLASSES = {
  static: StaticTargetsMode,
  gridshot: GridShotMode,
  flickshot: FlickShotMode,
  tracking: TrackingMode,
  'moving-bots': MovingBotsMode,
  'moving-bots-cover': MovingBotsMode,
  reflex: ReflexMode,
  'micro-adjustment': MicroAdjustmentMode,
  'multi-target': MultiTargetMode,
  'speed-shot': SpeedShotMode,
  'headshot-only': HeadshotOnlyMode,
  'bot-reflex': BotReflexMode,
  'single-bot': SingleBotsMode,
};

test('All 13 training modes initialize, spawn targets/bots, update, and score hits', () => {
  assert.equal(TRAINING_MODE_LIST.length, 13);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(71, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.65, 6);
  const tm = new TargetManager(scene);
  const score = new ScoreSystem();
  const vandal = getWeaponConfig('vandal');

  for (const modeDef of TRAINING_MODE_LIST) {
    tm.clearAll();
    score.reset();
    const settings = resolveModeSettings(modeDef.id, 'normal');
    const ModeCls = MODE_CLASSES[modeDef.id];
    assert.ok(ModeCls, `Missing mode class for ${modeDef.id}`);

    const instance = new ModeCls(tm, score, settings);
    instance.start();
    // Advance briefly (within Reflex's fast 0.65s window) so active targets exist
    for (let i = 0; i < 3; i++) {
      instance.update(0.05, camera);
      tm.update(0.05, camera.position);
    }

    const activeTargets = tm.spawner.getActiveTargets();
    assert.ok(activeTargets.length > 0, `Mode ${modeDef.id} should have active targets`);

    const target = activeTargets[0];
    const hitPoint = target.group.position.clone();

    if (modeDef.id === 'headshot-only') {
      // Body hit should yield 0 score and not destroy bot
      const bodyRes = instance.onTargetHit(target, { hitboxZone: 'body', point: hitPoint }, vandal);
      assert.equal(bodyRes.destroyed, false);
      assert.equal(score.score, 0);

      // Head hit should destroy bot and award score
      const headRes = instance.onTargetHit(target, { hitboxZone: 'head', point: hitPoint }, vandal);
      assert.equal(headRes.destroyed, true);
      assert.ok(score.score > 0);
    } else {
      instance.onTargetHit(target, { hitboxZone: 'head', point: hitPoint }, vandal);
      assert.ok(score.score > 0, `Mode ${modeDef.id} should award score on hit`);
    }
  }
});

test('MovingBotsMode uses cover spots and ReflexMode flashes fast', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(71, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.65, 6);
  const tm = new TargetManager(scene);
  const score = new ScoreSystem();

  // MovingBots without cover vs with cover
  const openSettings = { ...resolveModeSettings('moving-bots', 'normal'), useCover: false };
  const openMb = new MovingBotsMode(tm, score, openSettings);
  openMb.start();
  assert.equal(
    tm.spawner.getActiveTargets().some((b) => b.moveType === 'cover'),
    false,
    'Open MovingBotsMode should not spawn cover-peeking bots'
  );

  tm.clearAll();
  const mbSettings = { ...resolveModeSettings('moving-bots-cover', 'normal'), useCover: true };
  const spots = getMovingBotCoverSpots(mbSettings);
  assert.equal(spots.length, 4);

  const mb = new MovingBotsMode(tm, score, mbSettings);
  mb.start();
  const coverBot = tm.spawner.getActiveTargets().find((b) => b.moveType === 'cover');
  assert.ok(coverBot, 'MovingBots Cover mode should spawn cover-using bots');
  const startX = coverBot.group.position.x;
  let moved = false;
  for (let i = 0; i < 30; i++) {
    coverBot.update(0.1, camera.position);
    if (Math.abs(coverBot.group.position.x - startX) > 0.05) {
      moved = true;
    }
  }
  assert.ok(moved, 'Cover bot should peek in/out of cover across time');

  // Reflex fast expiry & respawn
  tm.clearAll();
  const rx = new ReflexMode(tm, score, resolveModeSettings('reflex', 'normal'));
  rx.start();
  assert.equal(tm.spawner.getActiveTargets().length, 1);
  let expiredCount = 0;
  for (let i = 0; i < 8; i++) {
    tm.update(0.1, camera.position, () => expiredCount++);
    rx.update(0.1, camera);
  }
  assert.equal(expiredCount, 1, 'Reflex target should vanish quickly (~0.65s)');
  // Advance 0.35s so next reflex target flashes in
  for (let i = 0; i < 4; i++) {
    tm.update(0.1, camera.position);
    rx.update(0.1, camera);
  }
  assert.equal(tm.spawner.getActiveTargets().length, 1, 'Reflex target should respawn rapidly');
});

test('BotReflexMode and SingleBotsMode spawn 1 bot at a time and switch between Sage and Training Bot', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(71, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.65, 6);
  const tm = new TargetManager(scene);
  const score = new ScoreSystem();
  const vandal = getWeaponConfig('vandal');

  // 1. Reflex Bots mode spawns 3D bots (not spheres) and expires rapidly if missed
  const brx = new BotReflexMode(tm, score, resolveModeSettings('bot-reflex', 'normal'));
  brx.start();
  const rxTargets = tm.spawner.getActiveTargets();
  assert.equal(rxTargets.length, 1);
  assert.equal(rxTargets[0].kind, 'bot');
  let expiredBots = 0;
  for (let i = 0; i < 11; i++) {
    tm.update(0.1, camera.position, () => expiredBots++);
    brx.update(0.1, camera);
  }
  assert.equal(expiredBots, 1, 'Reflex Bots target should vanish rapidly (~0.9s)');

  // 2. Single Spawn Bots spawns Sage first, then after killing Sage spawns Training Bot 1-by-1
  tm.clearAll();
  score.reset();
  const sb = new SingleBotsMode(tm, score, resolveModeSettings('single-bot', 'normal'));
  sb.start();
  const firstActive = tm.spawner.getActiveTargets();
  assert.equal(firstActive.length, 1);
  assert.equal(firstActive[0].kind, 'bot');
  assert.equal(firstActive[0].botVariant, 'sage');

  const hit = sb.onTargetHit(
    firstActive[0],
    { hitboxZone: 'head', distance: 15, point: firstActive[0].group.position.clone() },
    vandal
  );
  assert.equal(hit.destroyed, true);
  assert.equal(tm.spawner.getActiveTargets().length, 0);

  for (let i = 0; i < 3; i++) {
    sb.update(0.1, camera);
    tm.update(0.1, camera.position);
  }
  const secondActive = tm.spawner.getActiveTargets();
  assert.equal(secondActive.length, 1);
  assert.equal(secondActive[0].botVariant, 'trainingbot');
});
