// ============================================================
// G0015 - KEY CHAIN | Smooth Animation & Pulse Helper
// ============================================================

export class AnimationManager {
  constructor() {
    this.time = 0;
    this.rings = [];
  }

  spawnRing(x, y, color = "#00E5FF", maxRadius = 46, duration = 0.45) {
    this.rings.push({
      x,
      y,
      color,
      maxRadius,
      duration,
      elapsed: 0,
    });
  }

  update(dt) {
    this.time += dt;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.elapsed += dt;
      if (r.elapsed >= r.duration) {
        this.rings.splice(i, 1);
      }
    }
  }

  renderRings(ctx) {
    for (const r of this.rings) {
      const p = Math.min(1, r.elapsed / r.duration);
      const easeOut = 1 - Math.pow(1 - p, 3);
      const radius = 8 + (r.maxRadius - 8) * easeOut;
      const alpha = 1 - p;

      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
