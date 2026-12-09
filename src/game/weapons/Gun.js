// VALORANT-style gun: firing clock + recoil + spread, driven by the weapon JSON files.
// Recoil/spread numbers: valorant.gs (VALORANT game files, build 13.10). Fan-made, not affiliated with Riot Games.

export class Gun {
  constructor(def, rng = Math.random) {
    this.d = def;
    this.rng = rng;
    this.requireReload = true;
    this.ammo = def.firing.magazine;
    this.heat = 0;
    this.yawHeat = 0;
    this.side = def.recoil.side.first;
    this.sideBlend = this.side;
    this.sprayShots = 0;
    this.nextShotAt = 0;
    this.lastShot = -1e9;
    this.last = null;
    this.wasDown = false;
    this.reloadEnd = 0;
    this.equipEnd = 0;
    this.camPitch = 0;
    this.camYaw = 0;
  }

  get reloading() {
    return this.reloadEnd > 0;
  }

  setRequireReload(enabled) {
    this.requireReload = Boolean(enabled);
    if (!this.requireReload) {
      this.reloadEnd = 0;
      this.ammo = this.d.firing.magazine;
    }
  }

  reset() {
    this.ammo = this.d.firing.magazine;
    this.heat = 0;
    this.yawHeat = 0;
    this.side = this.d.recoil.side.first;
    this.sideBlend = this.side;
    this.sprayShots = 0;
    this.nextShotAt = 0;
    this.lastShot = -1e9;
    this.last = null;
    this.wasDown = false;
    this.reloadEnd = 0;
    this.camPitch = 0;
    this.camYaw = 0;
  }

  reload(now = performance.now()) {
    if (!this.requireReload) return false;
    if (!this.reloading && this.ammo < this.d.firing.magazine) {
      this.reloadEnd = now + this.d.firing.reloadSeconds * 1000;
      this.heat = 0;
      this.yawHeat = 0;
      return true;
    }
    return false;
  }

  static lerp(t, x) {
    if (x <= 0) return t[0];
    const i = Math.floor(x);
    if (i >= t.length - 1) return t[t.length - 1];
    return t[i] + (t[i + 1] - t[i]) * (x - i);
  }

  static keys(k, x) {
    if (!k || !k.length) return 0;
    if (x <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (x <= k[i][0]) {
        const [a, va] = k[i - 1];
        const [b, vb] = k[i];
        return va + ((vb - va) * (x - a)) / (b - a);
      }
    }
    return k[k.length - 1][1];
  }

  // inp: { fire:boolean, pressed:boolean, ads:boolean, crouched:boolean, speed:number (0..1), airborne:boolean }
  update(now, inp = {}) {
    const d = this.d;
    const f = d.firing;
    const r = d.recoil;
    const dt = this.last == null ? 0 : Math.min(Math.max(0, (now - this.last) / 1000), 0.1);
    this.last = now;

    const auto = f.mode === 'automatic';
    const ads = !!inp.ads && !!f.ads;
    const interval = ads ? f.ads.intervalMs : f.intervalMs;
    const shots = [];

    if (this.reloadEnd && now >= this.reloadEnd) {
      this.reloadEnd = 0;
      this.ammo = f.magazine;
    }

    const wantShot = auto ? !!inp.fire : !!inp.pressed;
    const firingNow = wantShot && !this.reloading && (this.ammo > 0 || !this.requireReload);

    // Recovery while not firing: heat falls by 2*sqrt(heat)/recoveryTime per second
    if (!firingNow) {
      const rec = r.recoveryTimeSeconds.value;
      this.heat = Math.max(0, this.heat - (dt * 2 * Math.sqrt(Math.max(this.heat, 1e-3))) / rec);
      this.yawHeat = Math.max(0, this.yawHeat - (dt * 2 * Math.sqrt(Math.max(this.yawHeat, 1e-3))) / rec);
      if (this.heat <= 0) this.sprayShots = 0;
    }

    let triggeredReload = false;
    let emptyClick = false;
    if (wantShot && !this.reloading && this.requireReload && this.ammo <= 0) {
      emptyClick = !!inp.pressed;
      triggeredReload = this.reload(now);
    }

    if (firingNow) {
      if (!this.wasDown || this.nextShotAt < now - interval) {
        this.nextShotAt = Math.max(this.nextShotAt, now);
      }
      let guard = 0;
      while (now >= this.nextShotAt && (this.ammo > 0 || !this.requireReload) && guard++ < 4) {
        shots.push(this._shoot(this.nextShotAt, inp, ads));
        this.nextShotAt += interval;
        if (!auto) {
          this.nextShotAt = now + interval;
          break;
        }
      }
      if (this.requireReload && this.ammo <= 0) {
        triggeredReload = this.reload(now) || triggeredReload;
      }
    }
    this.wasDown = auto && !!inp.fire && !this.reloading;

    // Side swap blends over switchTimeSeconds
    const blendStep = (dt * 2) / r.side.switchTimeSeconds;
    this.sideBlend += Math.max(-blendStep, Math.min(blendStep, this.side - this.sideBlend));

    const tgt = this._kick(inp, ads);
    // Smooth camera: eases up with viewFollowRate.up, back with heat recovery
    const rate = tgt.pitch >= this.camPitch ? r.viewFollowRate.up : 1e9;
    const k = dt > 0 ? 1 - Math.exp(-rate * dt) : 1;
    this.camPitch += (tgt.pitch - this.camPitch) * k;
    this.camYaw += (tgt.yaw - this.camYaw) * k;

    return {
      shots,
      view: { yaw: this.camYaw, pitch: this.camPitch },
      target: tgt,
      ammo: this.requireReload ? this.ammo : Infinity,
      reloading: this.reloading,
      reloadProgress: this.reloading
        ? Math.max(0, Math.min(1, 1 - (this.reloadEnd - now) / (f.reloadSeconds * 1000)))
        : 0,
      triggeredReload,
      emptyClick,
      adsActive: ads,
    };
  }

  _mul(inp, ads) {
    const r = this.d.recoil;
    const crouch = inp.crouched && (inp.speed || 0) < 0.05 && r.crouching ? r.crouching : null;
    const run = (inp.speed || 0) > 0.6 && r.running ? r.running : null;
    return {
      p: (crouch?.pitch ?? 1) * (run?.pitch ?? 1) * (ads && r.ads ? r.ads.pitch : 1),
      y: (crouch?.yaw ?? 1) * (run?.yaw ?? 1) * (ads && r.ads ? r.ads.yaw : 1),
    };
  }

  _kick(inp, ads) {
    const r = this.d.recoil;
    const m = this._mul(inp, ads);
    return {
      pitch: Gun.lerp(r.pitchAfterShots, this.heat) * m.p,
      yaw: this.sideBlend * Gun.lerp(r.yawAfterShots, this.yawHeat) * m.y,
    };
  }

  _error(inp, ads) {
    const e = this.d.error;
    const mv = this.d.movementError;
    let err = Gun.lerp(e.perShotDegrees, this.heat);
    if (ads && e.ads) err = Math.max(0.05, err * e.ads.error + e.ads.errorAdd);
    if (inp.crouched) err *= e.crouchingMultiplier;
    const sp = inp.speed || 0;
    if (inp.airborne && mv.jumping != null) err += mv.jumping;
    else if (inp.crouched && sp > 0.05 && mv.crouching) err += Gun.keys(mv.crouching, sp);
    else if (sp > 0.6) err += mv.running;
    else if (sp > 0.05) err += Gun.keys(mv.walking.speedFractionToDegrees, sp);
    return err;
  }

  _shoot(at, inp, ads) {
    const d = this.d;
    const r = d.recoil;
    const f = d.firing;
    const gap = (at - this.lastShot) / 1000;
    this.lastShot = at;

    if (this.requireReload) {
      this.ammo = Math.max(0, this.ammo - 1);
    }

    const iv = (ads ? f.ads.intervalMs : f.intervalMs) / 1000;
    const err = this._error(inp, ads);
    const moving = (inp.speed || 0) > 0.275 || inp.airborne;

    // Bullet leaves along the view BEFORE its own kick, then the error cone is applied
    const base = this._kick(inp, ads);
    const ang = this.rng() * Math.PI * 2;
    const rad = err * (moving ? Math.sqrt(this.rng()) : this.rng());
    const shot = {
      yaw: base.yaw + Math.cos(ang) * rad,
      pitch: base.pitch + Math.sin(ang) * rad,
      errorDeg: err,
      shotIndex: this.sprayShots,
    };

    const spray = gap <= 1.2 * iv;
    const add =
      spray || this.heat <= 0
        ? 1
        : 1 / (1 + (r.tapEfficiency.value * (gap - iv)) / r.recoveryTimeSeconds.value);
    this.heat = Math.min(this.heat + add, r.heatCap);
    this.yawHeat = Math.min(this.yawHeat + (spray ? 1 : 0.5 * add), r.yawAfterShots.length - 1);
    this.sprayShots = spray ? this.sprayShots + 1 : 1;
    if (this.sprayShots > r.side.protectedBullets && this.rng() < r.side.switchChanceAfterProtected) {
      this.side = -this.side;
    }

    return shot;
  }
}

// degrees -> pixels from the screen centre (VALORANT horizontal FOV 103 degrees)
export function toPixels({ yaw, pitch }, screenWidth = 1920, hfov = 103) {
  const f = screenWidth / 2 / Math.tan(((hfov / 2) * Math.PI) / 180);
  const rad = Math.PI / 180;
  return { x: f * Math.tan(yaw * rad), y: -f * Math.tan(pitch * rad) };
}
