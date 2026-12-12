import * as THREE from 'three';
import { GameLoop } from './GameLoop.js';
import { CameraController } from './CameraController.js';
import { InputController } from './InputController.js';
import { WeaponManager } from '../weapons/WeaponManager.js';
import { TargetManager } from '../targets/TargetManager.js';
import { preloadBotModels } from '../targets/BotModelLoader.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { AudioManager } from '../systems/AudioManager.js';
import { TRAINING_MODES, resolveModeSettings } from '../modes/ModeConfig.js';
import { StaticTargetsMode } from '../modes/StaticTargets.js';
import { GridShotMode } from '../modes/GridShot.js';
import { FlickShotMode } from '../modes/FlickShot.js';
import { TrackingMode } from '../modes/Tracking.js';
import { MovingBotsMode, getMovingBotCoverSpots } from '../modes/MovingBots.js';
import { ReflexMode } from '../modes/Reflex.js';
import { MicroAdjustmentMode } from '../modes/MicroAdjustment.js';
import { MultiTargetMode } from '../modes/MultiTarget.js';
import { SpeedShotMode } from '../modes/SpeedShot.js';
import { HeadshotOnlyMode } from '../modes/HeadshotOnly.js';
import { BotReflexMode } from '../modes/BotReflex.js';
import { SingleBotsMode } from '../modes/SingleBots.js';

export const GRAPHICS_PRESETS = {
  low: {
    id: 'low',
    label: 'Low (Max FPS)',
    pixelRatio: 0.75,
    shadows: false,
    antialias: false,
    fog: false,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    pixelRatio: 1.0,
    shadows: false,
    antialias: true,
    fog: true,
  },
  high: {
    id: 'high',
    label: 'High',
    pixelRatio: 1.25,
    shadows: true,
    antialias: true,
    fog: true,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    pixelRatio: 2.0,
    shadows: true,
    antialias: true,
    fog: true,
  },
};

export const ARENA_THEMES = {
  'aimlab-studio': {
    id: 'aimlab-studio',
    name: 'Aim Lab Studio',
    skyColor: 0xc2cedd,
    floorBg: 0x64748b,
    floorGrid: 0x94a3b8,
    floorAccent: 0x38bdf8,
    wallBg: 0x7b899c,
    wallGrid: 0xa2b1c4,
    pillarColor: 0x475569,
    trimColor: 0x38bdf8,
    boothColor: 0x334155,
    hemiSky: 0xffffff,
    hemiGround: 0x64748b,
    hemiIntensity: 1.85,
    dirIntensity: 1.6,
  },
  'valorant-daylight': {
    id: 'valorant-daylight',
    name: 'Valorant Daylight',
    skyColor: 0xdbeafe,
    floorBg: 0x78716c,
    floorGrid: 0xa8a29e,
    floorAccent: 0xff4655,
    wallBg: 0x9a9288,
    wallGrid: 0xbcb5ab,
    pillarColor: 0x57534e,
    trimColor: 0xff4655,
    boothColor: 0x44403c,
    hemiSky: 0xfffbeb,
    hemiGround: 0x78716c,
    hemiIntensity: 1.85,
    dirIntensity: 1.75,
  },
  'esports-slate': {
    id: 'esports-slate',
    name: 'Pro Slate Grid',
    skyColor: 0x263042,
    floorBg: 0x293548,
    floorGrid: 0x4b5d78,
    floorAccent: 0xff4655,
    wallBg: 0x334155,
    wallGrid: 0x526580,
    pillarColor: 0x1e293b,
    trimColor: 0xff4655,
    boothColor: 0x1e293b,
    hemiSky: 0xe2e8f0,
    hemiGround: 0x334155,
    hemiIntensity: 1.65,
    dirIntensity: 1.5,
  },
};

export class GameEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.graphicsQuality = 'high';
    preloadBotModels();
    this.resolutionScale = 1.0;
    this.arenaThemeId = 'aimlab-studio';

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const theme = ARENA_THEMES[this.arenaThemeId];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.FogExp2(theme.skyColor, 0.009);

    this.cameraController = new CameraController(width / height);
    this.camera = this.cameraController.camera;
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.environmentMeshes = [];
    this.baseEnvironmentMeshes = [];
    this.coverMeshes = [];
    this.coverGroup = new THREE.Group();
    this._buildShootingRangeEnvironment();
    this._buildCoverBlocks();

    this.weaponManager = new WeaponManager(this.camera);
    this.targetManager = new TargetManager(this.scene);
    this.scoreSystem = new ScoreSystem();

    this.input = new InputController(this.renderer.domElement, {
      onLockChange: (locked) => this._handleLockChange(locked),
      onMouseMove: (dx, dy) => this._handleMouseMove(dx, dy),
      onADSChange: (ads) => {
        const adsZoom = this.weaponManager.config?.firing?.ads?.zoom;
        const canAds = Boolean(ads) && Boolean(adsZoom);
        this.cameraController.setADS(canAds, adsZoom || 1.25);
        this.weaponManager.setADS(canAds);
      },
      onReload: () => this.weaponManager.startReload(),
      onSwitchWeapon: (wId) => {
        this.weaponManager.selectWeapon(wId);
        const adsZoom = this.weaponManager.config?.firing?.ads?.zoom;
        const canAds = this.input.mouseDownRight && Boolean(adsZoom);
        this.cameraController.setADS(canAds, adsZoom || 1.25);
        this.weaponManager.setADS(canAds);
        this.callbacks.onWeaponChanged?.(wId);
        this._emitHudSnapshot(true);
      },
      onToggleMinimalHud: () => this.callbacks.onToggleMinimalHud?.(),
    });

    this.modeId = 'static';
    this.difficulty = 'normal';
    this.modeSettings = resolveModeSettings('static', 'normal');
    this.activeMode = null;

    this.phase = 'idle';
    this.pausedFromPhase = 'playing';
    this.countdownTimer = 0;
    this.lastCountdownDigit = 0;
    this.timeRemaining = 60;
    this.hudEmitAccum = 0;

    this.loop = new GameLoop(
      (dt, now) => this._tick(dt, now),
      (fps) => this.callbacks.onFpsUpdate?.(fps)
    );

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this.applyGraphicsSettings('high', 1.0);
    this.applyArenaTheme('aimlab-studio');
    this.loop.start();
  }

  _createGridWallMaterial(bgHex, gridHex, scale = 1.0) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uBg: { value: new THREE.Color(bgHex) },
        uGrid: { value: new THREE.Color(gridHex) },
        uScale: { value: scale },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uBg;
        uniform vec3 uGrid;
        uniform float uScale;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        void main() {
          vec2 uv = abs(vNormal.x) > 0.5 ? vWorldPos.zy : vWorldPos.xy;
          vec2 coord = uv * uScale;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = min(grid.x, grid.y);
          float mask = 1.0 - min(line, 1.0);
          vec3 col = mix(uBg, uGrid, mask * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  _buildShootingRangeEnvironment() {
    const theme = ARENA_THEMES[this.arenaThemeId];

    // Bright studio hemisphere + directional + fill lights
    this.hemiLight = new THREE.HemisphereLight(
      theme.hemiSky,
      theme.hemiGround,
      theme.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, theme.dirIntensity);
    this.dirLight.position.set(8, 22, 12);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 55;
    this.dirLight.shadow.camera.left = -16;
    this.dirLight.shadow.camera.right = 16;
    this.dirLight.shadow.camera.top = 12;
    this.dirLight.shadow.camera.bottom = -12;
    this.scene.add(this.dirLight);

    this.fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    this.fillLight.position.set(-10, 12, 14);
    this.scene.add(this.fillLight);

    // Tactical Grid Floor Shader
    this.floorMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorBg: { value: new THREE.Color(theme.floorBg) },
        uColorGrid: { value: new THREE.Color(theme.floorGrid) },
        uColorAccent: { value: new THREE.Color(theme.floorAccent) },
      },
      vertexShader: `
        varying vec2 vWorldXZ;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldXZ = worldPos.xz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorBg;
        uniform vec3 uColorGrid;
        uniform vec3 uColorAccent;
        varying vec2 vWorldXZ;
        void main() {
          vec2 coord = vWorldXZ;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = min(grid.x, grid.y);
          float gridMask = 1.0 - min(line, 1.0);

          float distLine = abs(fract(coord.y / 5.0 - 0.5) - 0.5) / fwidth(coord.y / 5.0);
          float accentMask = (1.0 - min(distLine * 1.4, 1.0)) * 0.5;

          vec3 col = mix(uColorBg, uColorGrid, gridMask * 0.7);
          col = mix(col, uColorAccent, accentMask);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 76), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -18);
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.environmentMeshes.push(floor);

    this.wallMat = this._createGridWallMaterial(theme.wallBg, theme.wallGrid, 0.5);
    this.trimMat = new THREE.MeshStandardMaterial({
      color: theme.trimColor,
      emissive: theme.trimColor,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    this.pillarMat = new THREE.MeshStandardMaterial({
      color: theme.pillarColor,
      roughness: 0.55,
      metalness: 0.25,
    });
    this.boothMat = new THREE.MeshStandardMaterial({
      color: theme.boothColor,
      roughness: 0.5,
      metalness: 0.3,
    });

    // Backstop wall (z = -52 allows 5m-50m target distances)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(40, 13, 1), this.wallMat);
    backWall.position.set(0, 6.5, -52);
    backWall.receiveShadow = true;
    this.scene.add(backWall);
    this.environmentMeshes.push(backWall);

    // Back wall target-horizon guide band (eye-level reference like Valorant/Aim Lab)
    const backStrip = new THREE.Mesh(new THREE.BoxGeometry(30, 0.12, 0.12), this.trimMat);
    backStrip.position.set(0, 1.75, -51.42);
    this.scene.add(backStrip);

    const upperStrip = new THREE.Mesh(new THREE.BoxGeometry(30, 0.14, 0.12), this.trimMat);
    upperStrip.position.set(0, 6.2, -51.42);
    this.scene.add(upperStrip);

    // Left & Right Range Walls
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1, 13, 76), this.wallMat);
    leftWall.position.set(-15, 6.5, -18);
    this.scene.add(leftWall);
    this.environmentMeshes.push(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1, 13, 76), this.wallMat);
    rightWall.position.set(15, 6.5, -18);
    this.scene.add(rightWall);
    this.environmentMeshes.push(rightWall);

    // Architectural side pillars & distance lane markers
    for (let z = -46; z <= 4; z += 5) {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 11.5, 0.85), this.pillarMat);
      pL.position.set(-14.2, 5.75, z);
      this.scene.add(pL);
      this.environmentMeshes.push(pL);

      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 11.5, 0.85), this.pillarMat);
      pR.position.set(14.2, 5.75, z);
      this.scene.add(pR);
      this.environmentMeshes.push(pR);
    }

    // Shooting booth low barrier desk in front of player (z = 0.8)
    const boothWall = new THREE.Mesh(new THREE.BoxGeometry(14, 0.92, 0.45), this.boothMat);
    boothWall.position.set(0, 0.46, 0.8);
    boothWall.castShadow = true;
    boothWall.receiveShadow = true;
    this.scene.add(boothWall);
    this.environmentMeshes.push(boothWall);

    const boothTrim = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.48), this.trimMat);
    boothTrim.position.set(0, 0.93, 0.8);
    this.scene.add(boothTrim);

    // Bright overhead ceiling skylight panels + cross beams (open sky feel)
    const lightPanelMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let z = -46; z <= 6; z += 7) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(30, 0.38, 0.55), this.pillarMat);
      beam.position.set(0, 11.2, z);
      this.scene.add(beam);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(20, 0.08, 0.3), lightPanelMat);
      strip.position.set(0, 10.98, z);
      this.scene.add(strip);
    }

    this.baseEnvironmentMeshes = [...this.environmentMeshes];
  }

  _buildCoverBlocks() {
    this.coverGroup.visible = false;
    this.scene.add(this.coverGroup);
    this.coverMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.52,
      metalness: 0.3,
    });
    const crateTopMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.35,
    });

    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.05), this.coverMat);
      box.castShadow = true;
      box.receiveShadow = true;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 1.09), crateTopMat);
      cap.position.y = 0.5;
      box.add(cap);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 1.07), this.trimMat);
      stripe.position.y = 0.28;
      box.add(stripe);

      this.coverGroup.add(box);
      this.coverMeshes.push(box);
    }
  }

  _syncCoverForMode(modeId, settings) {
    if (modeId === 'moving-bots-cover') {
      const spots = getMovingBotCoverSpots(settings);
      this.coverMeshes.forEach((mesh, idx) => {
        const spot = spots[idx % spots.length];
        mesh.scale.set(spot.width, spot.height, 1);
        mesh.position.set(spot.x, spot.height / 2, spot.coverZ);
      });
      this.coverGroup.visible = true;
      this.environmentMeshes = [...this.baseEnvironmentMeshes, ...this.coverMeshes];
    } else {
      this.coverGroup.visible = false;
      this.environmentMeshes = [...this.baseEnvironmentMeshes];
    }
  }

  applyArenaTheme(themeId = 'aimlab-studio') {
    const theme = ARENA_THEMES[themeId] || ARENA_THEMES['aimlab-studio'];
    this.arenaThemeId = theme.id;

    this.scene.background = new THREE.Color(theme.skyColor);
    const preset = GRAPHICS_PRESETS[this.graphicsQuality] || GRAPHICS_PRESETS.high;
    this.scene.fog = preset.fog ? new THREE.FogExp2(theme.skyColor, 0.0055) : null;

    this.floorMat.uniforms.uColorBg.value.setHex(theme.floorBg);
    this.floorMat.uniforms.uColorGrid.value.setHex(theme.floorGrid);
    this.floorMat.uniforms.uColorAccent.value.setHex(theme.floorAccent);

    this.wallMat.uniforms.uBg.value.setHex(theme.wallBg);
    this.wallMat.uniforms.uGrid.value.setHex(theme.wallGrid);

    this.pillarMat.color.setHex(theme.pillarColor);
    this.boothMat.color.setHex(theme.boothColor);
    this.trimMat.color.setHex(theme.trimColor);
    this.trimMat.emissive.setHex(theme.trimColor);

    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.dirLight.intensity = theme.dirIntensity;
  }

  applyEnemyOutlineColor(colorId = 'red') {
    this.targetManager.setOutlineColor(colorId);
  }

  applyRequireReload(enabled) {
    this.weaponManager.setRequireReload(enabled);
    this._emitHudSnapshot(true);
  }

  applyTargetDistance(distMode, distMeters) {
    const prevMode = this.modeSettings.targetDistanceMode;
    const prevMeters = this.modeSettings.targetDistanceMeters;
    this.modeSettings = {
      ...this.modeSettings,
      targetDistanceMode: distMode || 'dynamic',
      targetDistanceMeters: Math.max(5, Math.min(50, Number(distMeters) || 18)),
    };
    if (this.activeMode) {
      this.activeMode.settings = this.modeSettings;
      if (
        (prevMode !== this.modeSettings.targetDistanceMode ||
          prevMeters !== this.modeSettings.targetDistanceMeters) &&
        (this.phase === 'playing' || this.phase === 'paused')
      ) {
        this._syncCoverForMode(this.modeId, this.modeSettings);
        this.targetManager.clearAll();
        this.activeMode.start();
      }
    }
  }

  applyGraphicsSettings(quality = 'high', resolutionScale = 1.0) {
    const preset = GRAPHICS_PRESETS[quality] || GRAPHICS_PRESETS.high;
    this.graphicsQuality = preset.id;
    this.resolutionScale = Math.max(0.5, Math.min(1.5, Number(resolutionScale) || 1.0));

    const dpr = Math.min(window.devicePixelRatio || 1, preset.pixelRatio) * this.resolutionScale;
    this.renderer.setPixelRatio(Math.max(0.5, dpr));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.dirLight.castShadow = preset.shadows;

    const theme = ARENA_THEMES[this.arenaThemeId] || ARENA_THEMES['aimlab-studio'];
    this.scene.fog = preset.fog ? new THREE.FogExp2(theme.skyColor, 0.0055) : null;
  }

  applySensitivitySettings(sensSettings) {
    this.cameraController.setSettings(sensSettings);
    this.input.setRawInputPreferred(sensSettings.rawInput ?? true);
  }

  selectWeapon(weaponId) {
    this.weaponManager.selectWeapon(weaponId);
    this._emitHudSnapshot(true);
  }

  configureSession({ modeId, difficulty, customSettings, weaponId }) {
    this.modeId = TRAINING_MODES[modeId] ? modeId : 'static';
    this.difficulty = difficulty || 'normal';
    this.modeSettings = resolveModeSettings(this.modeId, this.difficulty, customSettings);

    if (weaponId) {
      this.weaponManager.selectWeapon(weaponId);
    }

    this.targetManager.clearAll();
    this.scoreSystem.reset();
    this.cameraController.resetPose();
    this.timeRemaining = this.modeSettings.duration || 60;
    this._syncCoverForMode(this.modeId, this.modeSettings);

    this.activeMode = this._createModeInstance(this.modeId, this.modeSettings);
    this.phase = 'countdown';
    this.pausedFromPhase = 'countdown';
    this.countdownTimer = 3.0;
    this.lastCountdownDigit = 4;
    this.callbacks.onCrosshairSpread?.(this.weaponManager, 0);
    this._emitHudSnapshot(true);
  }

  _createModeInstance(modeId, settings) {
    switch (modeId) {
      case 'gridshot':
        return new GridShotMode(this.targetManager, this.scoreSystem, settings);
      case 'flickshot':
        return new FlickShotMode(this.targetManager, this.scoreSystem, settings);
      case 'tracking':
        return new TrackingMode(this.targetManager, this.scoreSystem, settings);
      case 'moving-bots':
        return new MovingBotsMode(this.targetManager, this.scoreSystem, {
          ...settings,
          useCover: false,
        });
      case 'moving-bots-cover':
        return new MovingBotsMode(this.targetManager, this.scoreSystem, {
          ...settings,
          useCover: true,
        });
      case 'reflex':
        return new ReflexMode(this.targetManager, this.scoreSystem, settings);
      case 'micro-adjustment':
        return new MicroAdjustmentMode(this.targetManager, this.scoreSystem, settings);
      case 'multi-target':
        return new MultiTargetMode(this.targetManager, this.scoreSystem, settings);
      case 'speed-shot':
        return new SpeedShotMode(this.targetManager, this.scoreSystem, settings);
      case 'headshot-only':
        return new HeadshotOnlyMode(this.targetManager, this.scoreSystem, settings);
      case 'bot-reflex':
        return new BotReflexMode(this.targetManager, this.scoreSystem, settings);
      case 'single-bot':
        return new SingleBotsMode(this.targetManager, this.scoreSystem, settings);
      case 'static':
      default:
        return new StaticTargetsMode(this.targetManager, this.scoreSystem, settings);
    }
  }

  startTraining() {
    AudioManager.init();
    if (this.phase === 'idle' || this.phase === 'finished') {
      this.configureSession({
        modeId: this.modeId,
        difficulty: this.difficulty,
        customSettings: this.modeSettings,
        weaponId: this.weaponManager.currentWeaponId,
      });
    }
    this._requestLockAndResume();
  }

  resumeTraining() {
    AudioManager.init();
    this._requestLockAndResume();
  }

  /**
   * Request pointer lock and only leave the paused state once the browser
   * confirms lock (via _handleLockChange). Previously the phase flipped to
   * "playing" immediately, so a blocked lock request (Chrome throttles
   * re-locking right after Esc) started a blind, unaimable run.
   */
  _requestLockAndResume() {
    if (this.input.isLocked) {
      this._resumeFromPaused();
      return;
    }
    this.input.requestLock();
  }

  _resumeFromPaused() {
    if (this.phase !== 'paused') return;
    this.phase = this.pausedFromPhase === 'countdown' ? 'countdown' : 'playing';
    this._emitHudSnapshot(true);
  }

  restartTraining() {
    this.configureSession({
      modeId: this.modeId,
      difficulty: this.difficulty,
      customSettings: this.modeSettings,
      weaponId: this.weaponManager.currentWeaponId,
    });
    this.input.requestLock();
  }

  _handleLockChange(locked) {
    this.callbacks.onPointerLockChange?.(locked);
    if (!locked && (this.phase === 'playing' || this.phase === 'countdown')) {
      this.pausedFromPhase = this.phase;
      this.phase = 'paused';
      this.cameraController.setRecoilOffset(0, 0, 0);
      this.callbacks.onCrosshairSpread?.(this.weaponManager, 0);
      this._emitHudSnapshot(true);
    } else if (locked && this.phase === 'paused') {
      this._resumeFromPaused();
    }
  }

  _handleMouseMove(dx, dy) {
    if (this.phase !== 'playing' && this.phase !== 'countdown') return;
    this.cameraController.handleMouseMove(dx, dy);
    this.weaponManager.addMouseSway(dx, dy);
  }

  _tick(dt, now = performance.now()) {
    if (this.phase === 'countdown') {
      if (this.input.isLocked) {
        this.countdownTimer -= dt;
        const digit = Math.ceil(this.countdownTimer);
        if (digit !== this.lastCountdownDigit && digit > 0) {
          this.lastCountdownDigit = digit;
          AudioManager.playCountdown(false);
          this._emitHudSnapshot(true);
        }
        if (this.countdownTimer <= 0) {
          AudioManager.playCountdown(true);
          this.phase = 'playing';
          this.activeMode?.start();
          this._emitHudSnapshot(true);
        }
      }
      this.cameraController.update(dt, this.input.getMovementVector(), true, this.input.isCrouching());
      this.weaponManager.step(now, dt, {
        fire: false,
        pressed: false,
        ads: this.input.mouseDownRight,
        crouched: this.input.isCrouching(),
        speed: this.cameraController.currentSpeedRatio,
      });
    } else if (this.phase === 'playing') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      this.scoreSystem.elapsedSeconds += dt;

      const moveVec = this.input.getMovementVector();
      const crouching = this.input.isCrouching();
      this.cameraController.update(dt, moveVec, true, crouching);

      const pressedThisFrame = this.input.isLocked ? this.input.consumeFirePressed(now) : false;
      const gunOut = this.weaponManager.step(now, dt, {
        fire: this.input.isLocked && this.input.mouseDownLeft,
        pressed: pressedThisFrame,
        ads: this.input.isLocked && this.input.mouseDownRight,
        crouched: crouching,
        speed: this.cameraController.currentSpeedRatio,
        airborne: false,
      });

      const camShake = this.weaponManager.getCameraShakeOffset();
      this.cameraController.setRecoilOffset(
        this.weaponManager.recoilPitch + camShake.pitchRad,
        this.weaponManager.recoilYaw + camShake.yawRad,
        camShake.rollRad
      );

      if (gunOut.shots.length > 0) {
        for (const shot of gunOut.shots) {
          this._processShotAngles(shot, gunOut.muzzleWorldPos);
        }
      }

      this.activeMode?.update(dt, this.camera);
      this.targetManager.update(dt, this.camera.position, () => {
        this.scoreSystem.recordExpiredTarget();
      });

      this.callbacks.onCrosshairSpread?.(
        this.weaponManager,
        this.cameraController.currentSpeedRatio
      );

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this._emitHudSnapshot(false);
      }

      if (this.timeRemaining <= 0) {
        this._finishTraining();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  _processShotAngles(shot, muzzleWorldPos) {
    const targetMeshes = this.targetManager.spawner.getActiveHitboxMeshes();
    const degToRad = Math.PI / 180;
    const shotYawRad = this.cameraController.yaw - shot.yaw * degToRad;
    const shotPitchRad = this.cameraController.pitch + shot.pitch * degToRad;

    const hit = this.targetManager.hitDetection.castShotAngles(
      this.camera.position,
      shotYawRad,
      shotPitchRad,
      targetMeshes,
      this.environmentMeshes
    );

    const tracerColor = hit.hitTarget
      ? hit.hitboxZone === 'head'
        ? 0x00f5ff
        : 0xffd27d
      : 0xffb347;
    this.targetManager.spawnTracer(muzzleWorldPos, hit.rayEndPoint, tracerColor);

    if (hit.hitTarget && hit.target) {
      const result = this.activeMode.onTargetHit(hit.target, hit, this.weaponManager.config);
      if (hit.target.kind === 'sphere' || result.isHeadshot || result.destroyed) {
        AudioManager.playKill();
      } else {
        AudioManager.playHit(false);
      }
      this.callbacks.onHitFeedback?.({
        isHeadshot: result.isHeadshot,
        destroyed: result.destroyed,
        timestamp: performance.now(),
      });
    } else {
      if (hit.hitEnvironment && hit.point && hit.normal) {
        this.targetManager.spawnImpactMark(hit.point, hit.normal);
        this.targetManager.spawnHitSparks(hit.point, 0xfbbf24, 3);
      }
      this.scoreSystem.recordMiss(0);
    }

    this._emitHudSnapshot(true);
  }

  _finishTraining() {
    this.phase = 'finished';
    this.pausedFromPhase = 'playing';
    this.cameraController.setRecoilOffset(0, 0, 0);
    this.input.exitLock();
    this.callbacks.onCrosshairSpread?.(this.weaponManager, 0);
    const isTracking = Boolean(TRAINING_MODES[this.modeId]?.isTracking);
    const summary = this.scoreSystem.getSummary(isTracking);
    this._emitHudSnapshot(true);
    this.callbacks.onTrainingComplete?.({
      ...summary,
      modeId: this.modeId,
      modeName: TRAINING_MODES[this.modeId]?.name || this.modeId,
      difficulty: this.difficulty,
      weaponId: this.weaponManager.currentWeaponId,
      weaponName: this.weaponManager.config.name,
    });
  }

  _emitHudSnapshot() {
    const isTracking = Boolean(TRAINING_MODES[this.modeId]?.isTracking);
    const summary = this.scoreSystem.getSummary(isTracking);
    const weaponState = this.weaponManager.getState();

    this.callbacks.onHudUpdate?.({
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdownTimer)),
      timeRemaining: Math.ceil(this.timeRemaining),
      modeId: this.modeId,
      modeName: TRAINING_MODES[this.modeId]?.name || 'Static',
      difficulty: this.difficulty,
      ...weaponState,
      ...summary,
    });
  }

  _onResize() {
    if (!this.container) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.cameraController.setAspect(width / height);
    this.renderer.setSize(width, height);
  }

  dispose() {
    this.loop.stop();
    this.input.detach();
    window.removeEventListener('resize', this._onResize);
    if (this.renderer.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    // Release all GPU resources held by this renderer. Without the forced
    // context loss, every range visit leaks the WebGL context and its buffers.
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}
