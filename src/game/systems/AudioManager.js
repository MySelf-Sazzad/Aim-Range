export const DEFAULT_AUDIO_SETTINGS = {
  masterVolume: 0.75,
  weaponVolume: 0.85,
  environmentVolume: 0.8,
  uiVolume: 0.65,
  muted: false,
};

const WEAPON_SAMPLE_IDS = ['vandal', 'phantom', 'ghost', 'sheriff'];

/**
 * Weapon firing & foley audio engine with anti-overlap voice management.
 * Preloads & trims all 4 weapons (vandal.mp3, phantom.mp3, ghost.mp3, sheriff.mp3) into Web Audio
 * AudioBuffers and smoothly chokes prior shot tails during rapid fire so shots stay crisp.
 */
class AudioManagerClass {
  constructor() {
    this.ctx = null;
    this.settings = { ...DEFAULT_AUDIO_SETTINGS };
    this.masterBus = null;
    this.roomConvolver = null;
    this.weaponPools = {}; // Procedural fallback pools { [id]: { tap: AudioBuffer[], spray: AudioBuffer[] } }
    this.loadedWeaponBuffers = {}; // Real decoded samples { [id]: AudioBuffer[] }
    this.rawWeaponPromises = {};
    this.weaponDecodeStarted = false;
    this.weaponDecodePromise = null;
    this.lastVariationIndex = {};
    this.activeWeaponVoices = [];
    this.hitBuffers = {};
    this.killSoundBuffer = null;
    this.rawKillSoundPromise = null;
    this.killDecodeStarted = false;

    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      this.rawKillSoundPromise = fetch('/sounds/kill.mp3')
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this._prefetchWeaponSamples();
    }
  }

  _prefetchWeaponSamples() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    for (const weaponId of WEAPON_SAMPLE_IDS) {
      this.rawWeaponPromises[weaponId] = [
        fetch(`/sounds/${weaponId}.mp3`)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null),
      ];
    }
  }

  init() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterBus = this.ctx.createDynamicsCompressor();
      this.masterBus.threshold.value = -8;
      this.masterBus.knee.value = 10;
      this.masterBus.ratio.value = 4;
      this.masterBus.attack.value = 0.001;
      this.masterBus.release.value = 0.08;
      this.masterBus.connect(this.ctx.destination);

      this.roomConvolver = this._createRoomReverb(0.32, 4.2);
      if (this.roomConvolver) {
        const wetMaster = this.ctx.createGain();
        wetMaster.gain.value = 0.18;
        this.roomConvolver.connect(wetMaster);
        wetMaster.connect(this.masterBus);
      }

      this._bakeAllWeaponPools();
      this._bakeHitBuffers();
    }

    if (!this.killDecodeStarted) {
      this.killDecodeStarted = true;
      this._decodeKillSound();
    }

    if (!this.weaponDecodeStarted) {
      this.weaponDecodeStarted = true;
      this._decodeWeaponSounds();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async ensureDecoded() {
    this.init();
    await Promise.all([this.killDecodePromise, this.weaponDecodePromise].filter(Boolean));
  }

  _decodeWeaponSounds() {
    if (typeof window === 'undefined' || typeof fetch !== 'function' || !this.ctx) return;
    if (Object.keys(this.rawWeaponPromises).length === 0) {
      this._prefetchWeaponSamples();
    }

    const tasks = [];
    for (const weaponId of WEAPON_SAMPLE_IDS) {
      const list = this.rawWeaponPromises[weaponId] || [];
      this.loadedWeaponBuffers[weaponId] = new Array(list.length).fill(null);
      list.forEach((prom, idx) => {
        const t = prom
          .then(async (arr) => {
            if (!arr || !this.ctx) return;
            const decoded = await this.ctx.decodeAudioData(arr.slice(0));
            this.loadedWeaponBuffers[weaponId][idx] = this._trimLeadingSilence(decoded);
          })
          .catch(() => {});
        tasks.push(t);
      });
    }
    this.weaponDecodePromise = Promise.all(tasks);
  }

  _decodeKillSound() {
    if (typeof window === 'undefined' || typeof fetch !== 'function' || !this.ctx) return;
    if (!this.rawKillSoundPromise) {
      this.rawKillSoundPromise = fetch('/sounds/kill.mp3')
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
    this.killDecodePromise = this.rawKillSoundPromise
      .then(async (arr) => {
        if (!arr || !this.ctx) return;
        const decoded = await this.ctx.decodeAudioData(arr.slice(0));
        this.killSoundBuffer = this._trimLeadingSilence(decoded);
      })
      .catch(() => {});
  }

  _trimLeadingSilence(audioBuffer) {
    const sr = audioBuffer.sampleRate;
    const ch0 = audioBuffer.getChannelData(0);
    let max = 0;
    for (let i = 0; i < ch0.length; i++) {
      const a = Math.abs(ch0[i]);
      if (a > max) max = a;
    }
    if (max < 0.001) return audioBuffer;

    const thresh = max * 0.03;
    let startIdx = 0;
    for (let i = 0; i < ch0.length; i++) {
      if (Math.abs(ch0[i]) >= thresh) {
        startIdx = Math.max(0, i - Math.floor(sr * 0.002));
        break;
      }
    }
    if (startIdx === 0) return audioBuffer;

    const len = ch0.length - startIdx;
    const trimmed = this.ctx.createBuffer(audioBuffer.numberOfChannels, len, sr);
    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
      const src = audioBuffer.getChannelData(c);
      const dst = trimmed.getChannelData(c);
      dst.set(src.subarray(startIdx));
    }
    return trimmed;
  }

  setSettings(nextSettings) {
    this.settings = { ...this.settings, ...nextSettings };
  }

  _getGain(channel) {
    if (this.settings.muted) return 0;
    const master = Math.max(0, Math.min(1, Number(this.settings.masterVolume) ?? 0.75));
    const ch = Math.max(0, Math.min(1, Number(this.settings[channel]) ?? 0.8));
    return master * ch;
  }

  _createRoomReverb(durationSec = 0.32, decay = 4.2) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lp = lp * 0.68 + white * 0.32;
        const env = Math.pow(1 - i / len, decay);
        data[i] = lp * env;
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  _normalizeBuffer(buf, targetPeak = 0.92) {
    const data = buf.getChannelData(0);
    let max = 0;
    for (let i = 0; i < data.length; i++) {
      const a = Math.abs(data[i]);
      if (a > max) max = a;
    }
    if (max > 0.0001) {
      const scale = targetPeak / max;
      for (let i = 0; i < data.length; i++) {
        data[i] *= scale;
      }
    }
    return buf;
  }

  /**
   * Builds a crisp multi-band gunshot waveform:
   * - Supersonic muzzle crack (high-mid impulse)
   * - Chamber / suppressor body (band-shaped noise)
   * - Physical sub-140Hz chest punch (fast downward sweep, zero tonal beep)
   * - Mechanical bolt/slide transient
   * - Controlled decay tail (shorter & drier on spray shots so rapid fire stays razor-clear)
   */
  _synthesizeBallisticShot({
    durationSec,
    crackAmp,
    crackDecay,
    midAmp,
    midDecay,
    midAlpha,
    subStartHz,
    subEndHz,
    subAmp,
    subDecay,
    mechDelaySec,
    mechAmp,
    tailAmp,
    tailDecay,
    saturationDrive,
    targetPeak = 0.92,
  }) {
    const sr = this.ctx.sampleRate;
    const length = Math.floor(sr * durationSec);
    const buf = this.ctx.createBuffer(1, length, sr);
    const data = buf.getChannelData(0);

    let lpMid = 0;
    let lpTail = 0;
    let prev1 = 0;
    let prev2 = 0;
    let phase = 0;

    // Smooth fade-out at the very end so buffers never click
    const fadeLen = Math.min(Math.floor(sr * 0.018), Math.floor(length * 0.25));

    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;

      // Band-focused supersonic snap (1.8kHz - 5kHz punch without harsh hiss)
      const hp = white - prev1 * 0.72;
      const bpSnap = (hp - prev2 * 0.35) * 0.85;
      prev2 = prev1;
      prev1 = white;

      // 1. Muzzle blast crack (0 - 14ms)
      const crack = bpSnap * Math.exp(-t * crackDecay) * crackAmp;

      // 2. Chamber bark / suppressor body
      lpMid = lpMid * (1 - midAlpha) + white * midAlpha;
      const midAttack = 1 - Math.exp(-t * 1400);
      const mid = lpMid * Math.exp(-t * midDecay) * midAttack * midAmp;

      // 3. Sub-bass chest thump (pure sub-140Hz physical impulse)
      const freq = subEndHz + (subStartHz - subEndHz) * Math.exp(-t * 68);
      phase += (2 * Math.PI * freq) / sr;
      const sub = Math.sin(phase) * Math.exp(-t * subDecay) * subAmp;

      // 4. Crisp mechanical bolt/slide click (broadband micro-impulse)
      let mech = 0;
      if (t >= mechDelaySec && t < mechDelaySec + 0.014) {
        const mt = t - mechDelaySec;
        mech = bpSnap * Math.exp(-mt * 260) * mechAmp;
      }

      // 5. Controlled acoustic tail
      lpTail = lpTail * 0.84 + white * 0.16;
      const tail = lpTail * Math.exp(-t * tailDecay) * Math.min(1, t * 55) * tailAmp;

      let sample = Math.tanh((crack + mid + sub + mech + tail) * saturationDrive);
      if (i >= length - fadeLen) {
        sample *= (length - i) / fadeLen;
      }
      data[i] = sample;
    }

    return this._normalizeBuffer(buf, targetPeak);
  }

  _bakeAllWeaponPools() {
    // VANDAL (9.75 RPS): Fierce 7.62 crack + chest thump; spray shots stay dry & punchy
    this.weaponPools.vandal = {
      tap: [0, 1].map((v) =>
        this._synthesizeBallisticShot({
          durationSec: 0.27,
          crackAmp: 1.55 + v * 0.08,
          crackDecay: 110,
          midAmp: 1.35,
          midDecay: 24,
          midAlpha: 0.28,
          subStartHz: 132,
          subEndHz: 42,
          subAmp: 0.85,
          subDecay: 34,
          mechDelaySec: 0.011,
          mechAmp: 0.42,
          tailAmp: 0.34,
          tailDecay: 13,
          saturationDrive: 1.65,
          targetPeak: 0.94,
        })
      ),
      spray: [0, 1, 2].map((v) =>
        this._synthesizeBallisticShot({
          durationSec: 0.125,
          crackAmp: 1.65 + v * 0.06,
          crackDecay: 135,
          midAmp: 1.25,
          midDecay: 38,
          midAlpha: 0.32,
          subStartHz: 128,
          subEndHz: 46,
          subAmp: 0.78,
          subDecay: 44,
          mechDelaySec: 0.009,
          mechAmp: 0.46,
          tailAmp: 0.12,
          tailDecay: 28,
          saturationDrive: 1.6,
          targetPeak: 0.9,
        })
      ),
    };

    // PHANTOM (11.0 RPS): Tight suppressed pneumatic snap + rapid rhythmic bolt cycle
    this.weaponPools.phantom = {
      tap: [0, 1].map((v) =>
        this._synthesizeBallisticShot({
          durationSec: 0.16,
          crackAmp: 0.92 + v * 0.05,
          crackDecay: 165,
          midAmp: 1.15,
          midDecay: 36,
          midAlpha: 0.2,
          subStartHz: 145,
          subEndHz: 60,
          subAmp: 0.68,
          subDecay: 42,
          mechDelaySec: 0.006,
          mechAmp: 0.48,
          tailAmp: 0.16,
          tailDecay: 22,
          saturationDrive: 1.4,
          targetPeak: 0.88,
        })
      ),
      spray: [0, 1, 2].map((v) =>
        this._synthesizeBallisticShot({
          durationSec: 0.095,
          crackAmp: 0.96 + v * 0.04,
          crackDecay: 195,
          midAmp: 1.05,
          midDecay: 52,
          midAlpha: 0.22,
          subStartHz: 142,
          subEndHz: 64,
          subAmp: 0.62,
          subDecay: 56,
          mechDelaySec: 0.005,
          mechAmp: 0.52,
          tailAmp: 0.06,
          tailDecay: 38,
          saturationDrive: 1.38,
          targetPeak: 0.84,
        })
      ),
    };

    // GHOST (6.75 RPS): Crisp whispered silenced sidearm snap + clean slide tick
    this.weaponPools.ghost = {
      tap: [0, 1].map(() =>
        this._synthesizeBallisticShot({
          durationSec: 0.125,
          crackAmp: 0.78,
          crackDecay: 210,
          midAmp: 0.82,
          midDecay: 50,
          midAlpha: 0.25,
          subStartHz: 160,
          subEndHz: 74,
          subAmp: 0.42,
          subDecay: 55,
          mechDelaySec: 0.004,
          mechAmp: 0.45,
          tailAmp: 0.1,
          tailDecay: 28,
          saturationDrive: 1.25,
          targetPeak: 0.8,
        })
      ),
      spray: [0, 1].map(() =>
        this._synthesizeBallisticShot({
          durationSec: 0.09,
          crackAmp: 0.82,
          crackDecay: 230,
          midAmp: 0.78,
          midDecay: 62,
          midAlpha: 0.28,
          subStartHz: 156,
          subEndHz: 78,
          subAmp: 0.38,
          subDecay: 64,
          mechDelaySec: 0.004,
          mechAmp: 0.48,
          tailAmp: 0.05,
          tailDecay: 40,
          saturationDrive: 1.25,
          targetPeak: 0.78,
        })
      ),
    };

    // SHERIFF (4.0 RPS): Authoritative high-caliber hand-cannon boom + crisp range tail
    this.weaponPools.sheriff = {
      tap: [0, 1].map(() =>
        this._synthesizeBallisticShot({
          durationSec: 0.38,
          crackAmp: 1.75,
          crackDecay: 78,
          midAmp: 1.65,
          midDecay: 17,
          midAlpha: 0.24,
          subStartHz: 112,
          subEndHz: 34,
          subAmp: 0.98,
          subDecay: 24,
          mechDelaySec: 0.015,
          mechAmp: 0.32,
          tailAmp: 0.46,
          tailDecay: 8.5,
          saturationDrive: 1.85,
          targetPeak: 0.95,
        })
      ),
      spray: [0, 1].map(() =>
        this._synthesizeBallisticShot({
          durationSec: 0.24,
          crackAmp: 1.72,
          crackDecay: 92,
          midAmp: 1.5,
          midDecay: 25,
          midAlpha: 0.26,
          subStartHz: 110,
          subEndHz: 36,
          subAmp: 0.92,
          subDecay: 30,
          mechDelaySec: 0.013,
          mechAmp: 0.35,
          tailAmp: 0.24,
          tailDecay: 16,
          saturationDrive: 1.8,
          targetPeak: 0.92,
        })
      ),
    };
  }

  _bakeHitBuffers() {
    const sr = this.ctx.sampleRate;

    // Body hit: tight armored thud (zero high-pitched beep)
    const bodyLen = Math.floor(sr * 0.055);
    const bodyBuf = this.ctx.createBuffer(1, bodyLen, sr);
    const bData = bodyBuf.getChannelData(0);
    let lp = 0;
    let ph = 0;
    for (let i = 0; i < bodyLen; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      lp = lp * 0.75 + w * 0.25;
      ph += (2 * Math.PI * (125 - 65 * Math.min(1, t * 40))) / sr;
      bData[i] = Math.tanh((lp * Math.exp(-t * 85) * 0.9 + Math.sin(ph) * Math.exp(-t * 75) * 0.65) * 1.4);
    }
    this.hitBuffers.body = this._normalizeBuffer(bodyBuf, 0.75);

    // Headshot hit: crisp tactical helmet crunch / snap (zero arcade "tit")
    const hsLen = Math.floor(sr * 0.09);
    const hsBuf = this.ctx.createBuffer(1, hsLen, sr);
    const hData = hsBuf.getChannelData(0);
    let prev = 0;
    let hPh = 0;
    for (let i = 0; i < hsLen; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      const crunch = w - prev * 0.65;
      prev = w;
      hPh += (2 * Math.PI * (185 - 90 * Math.min(1, t * 35))) / sr;
      const crunchEnv = Math.exp(-t * 95);
      const doubleTap = t > 0.014 ? Math.exp(-(t - 0.014) * 110) * 0.55 : 0;
      const thud = Math.sin(hPh) * Math.exp(-t * 60) * 0.55;
      hData[i] = Math.tanh((crunch * (crunchEnv + doubleTap) * 0.95 + thud) * 1.5);
    }
    this.hitBuffers.head = this._normalizeBuffer(hsBuf, 0.85);

    // Target destroy shatter/pop
    const destLen = Math.floor(sr * 0.085);
    const destBuf = this.ctx.createBuffer(1, destLen, sr);
    const dData = destBuf.getChannelData(0);
    let dLp = 0;
    for (let i = 0; i < destLen; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      dLp = dLp * 0.65 + w * 0.35;
      dData[i] = Math.tanh(dLp * Math.exp(-t * 55) * 0.7);
    }
    this.hitBuffers.destroy = this._normalizeBuffer(destBuf, 0.65);
  }

  _playBuffer(buffer, gainLevel, { playbackRate = 1.0, roomWet = 0.1 } = {}) {
    if (!this.ctx || !buffer || gainLevel <= 0.001) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;

    const gain = this.ctx.createGain();
    gain.gain.value = gainLevel;

    src.connect(gain);
    gain.connect(this.masterBus || this.ctx.destination);

    if (this.roomConvolver && roomWet > 0.01) {
      const wet = this.ctx.createGain();
      wet.gain.value = roomWet;
      gain.connect(wet);
      wet.connect(this.roomConvolver);
    }

    src.start(this.ctx.currentTime);
  }

  _pickNonRepeatingVariation(weaponId, count) {
    if (count <= 1) return 0;
    const prev = this.lastVariationIndex[weaponId];
    const choices = [];
    for (let i = 0; i < count; i++) {
      if (i !== prev) choices.push(i);
    }
    const picked = choices[Math.floor(Math.random() * choices.length)];
    this.lastVariationIndex[weaponId] = picked;
    return picked;
  }

  _chokeActiveWeaponVoices(now) {
    if (!this.activeWeaponVoices.length) return;
    const fadeSec = 0.018;
    for (const voice of this.activeWeaponVoices) {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
        voice.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        voice.src.stop(now + fadeSec + 0.004);
      } catch {
        // Voice already ended
      }
    }
    this.activeWeaponVoices = [];
  }

  _playWeaponVoice(buffer, gainLevel, { playbackRate = 1.0, roomWet = 0 } = {}) {
    if (!this.ctx || !buffer || gainLevel <= 0.001) return;
    const now = this.ctx.currentTime;
    this._chokeActiveWeaponVoices(now);

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, now);

    src.connect(gain);
    gain.connect(this.masterBus || this.ctx.destination);

    if (this.roomConvolver && roomWet > 0.01) {
      const wet = this.ctx.createGain();
      wet.gain.value = roomWet;
      gain.connect(wet);
      wet.connect(this.roomConvolver);
    }

    const voice = { src, gain };
    this.activeWeaponVoices.push(voice);
    src.onended = () => {
      const idx = this.activeWeaponVoices.indexOf(voice);
      if (idx !== -1) this.activeWeaponVoices.splice(idx, 1);
    };

    src.start(now);
  }

  playWeaponFire(weaponId, shotIndex = 0) {
    const ctx = this.init();
    const vol = this._getGain('weaponVolume');
    if (!ctx || vol <= 0.001) return;

    const realSamples = (this.loadedWeaponBuffers[weaponId] || []).filter(Boolean);
    if (realSamples.length > 0) {
      const idx = this._pickNonRepeatingVariation(weaponId, realSamples.length);
      const buffer = realSamples[idx];
      const rate = 0.985 + Math.random() * 0.03;
      this._playWeaponVoice(buffer, vol * 0.92, { playbackRate: rate, roomWet: 0 });
      return;
    }

    // Fallback before sample decode finishes or offline
    const poolGroup = this.weaponPools[weaponId] || this.weaponPools.vandal;
    const isTap = shotIndex === 0;
    const pool = isTap ? poolGroup.tap : poolGroup.spray;
    const idx = this._pickNonRepeatingVariation(`${weaponId}_fallback`, pool.length);
    const rate = 0.98 + Math.random() * 0.04;
    this._playWeaponVoice(pool[idx], vol * 0.9, { playbackRate: rate, roomWet: 0 });
  }

  playEmptyClick() {
    const ctx = this.init();
    const vol = this._getGain('weaponVolume');
    if (!ctx || vol <= 0.001) return;
    this._playBuffer(this.hitBuffers.body, vol * 0.25, { playbackRate: 1.8, roomWet: 0 });
  }

  playReload() {
    const ctx = this.init();
    if (!ctx || this._getGain('weaponVolume') <= 0.001) return;
    const playStep = (delay, rate, g) => {
      setTimeout(() => {
        if (!this.ctx) return;
        const stepVol = this._getGain('weaponVolume');
        if (stepVol <= 0.001) return;
        this._playBuffer(this.hitBuffers.body, stepVol * g, { playbackRate: rate, roomWet: 0.05 });
      }, delay * 1000);
    };
    playStep(0.02, 1.35, 0.35);
    playStep(0.55, 0.95, 0.45);
    playStep(0.95, 1.55, 0.4);
  }

  playKill() {
    const ctx = this.init();
    const vol = this._getGain('environmentVolume');
    if (!ctx || vol <= 0.001) return;
    if (this.killSoundBuffer) {
      this._playBuffer(this.killSoundBuffer, vol * 0.58, {
        playbackRate: 1.0,
        roomWet: 0.04,
      });
    } else {
      this._playBuffer(this.hitBuffers.head, vol * 0.55, {
        playbackRate: 1.0,
        roomWet: 0.1,
      });
    }
  }

  playHit(isHeadshot = false) {
    const ctx = this.init();
    const vol = this._getGain('environmentVolume');
    if (!ctx || vol <= 0.001) return;

    if (isHeadshot) {
      this.playKill();
    } else {
      this._playBuffer(this.hitBuffers.body, vol * 0.6, {
        playbackRate: 0.95 + Math.random() * 0.1,
        roomWet: 0.05,
      });
    }
  }

  playTargetDestroy() {
    const ctx = this.init();
    const vol = this._getGain('environmentVolume');
    if (!ctx || vol <= 0.001) return;
    this._playBuffer(this.hitBuffers.destroy, vol * 0.42, {
      playbackRate: 0.95 + Math.random() * 0.12,
      roomWet: 0.1,
    });
  }

  playCountdown(final = false) {
    const ctx = this.init();
    const vol = this._getGain('uiVolume');
    if (!ctx || vol <= 0.001) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(final ? 880 : 440, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (final ? 0.18 : 0.09));
    osc.connect(gain);
    gain.connect(this.masterBus || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playMenuClick() {
    const ctx = this.init();
    const vol = this._getGain('uiVolume');
    if (!ctx || vol <= 0.001) return;
    this._playBuffer(this.hitBuffers.body, vol * 0.18, { playbackRate: 1.9, roomWet: 0 });
  }
}

export const AudioManager = new AudioManagerClass();
