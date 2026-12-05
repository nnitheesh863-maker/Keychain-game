// ============================================================
// G0015 - KEY CHAIN | Single-Instance requestAnimationFrame Loop
// ============================================================

import { CONFIG } from "../config.js";

export class GameLoop {
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.rafId = null;
    this.lastTime = 0;
    this.running = false;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = window.requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(CONFIG.FIXED_DT_CAP, Math.max(0.001, rawDt));

    this.updateFn(dt);
    this.renderFn();

    if (this.running) {
      this.rafId = window.requestAnimationFrame(this._tick);
    }
  }
}
