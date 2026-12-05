// ============================================================
// G0015 - KEY CHAIN | Camera Shake & Subtle Framing
// ============================================================

export class Camera {
  constructor() {
    this.shakeIntensity = 0;
    this.shakeTime = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  }

  shake(intensity = 6, duration = 0.25) {
    if (this.reducedMotion) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime * 3.5;
      const mag = Math.min(this.shakeIntensity, this.shakeIntensity * decay);
      this.offsetX = (Math.random() * 2 - 1) * mag;
      this.offsetY = (Math.random() * 2 - 1) * mag;
      if (this.shakeTime === 0) {
        this.shakeIntensity = 0;
        this.offsetX = 0;
        this.offsetY = 0;
      }
    }
  }
}
