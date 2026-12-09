export class GameLoop {
  constructor(onTick, onFpsUpdate) {
    this.onTick = onTick;
    this.onFpsUpdate = onFpsUpdate;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.frameCount = 0;
    this.fpsAccum = 0;
    this.currentFps = 60;
    this._loop = this._loop.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.fpsAccum = 0;
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(now) {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    // Clamp delta time so tab switching never causes huge teleportation
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));

    this.frameCount += 1;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.frameCount / this.fpsAccum);
      this.onFpsUpdate?.(this.currentFps);
      this.frameCount = 0;
      this.fpsAccum = 0;
    }

    this.onTick?.(dt, now);
    this.rafId = requestAnimationFrame(this._loop);
  }
}
