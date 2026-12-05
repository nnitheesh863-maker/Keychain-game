// ============================================================
// G0015 - KEY CHAIN | Pooled Particle System (Zero-GC Hot Loop)
// ============================================================

export class ParticleSystem {
  constructor(maxParticles = 220, worldW = 450, worldH = 800) {
    this.pool = [];
    this.worldW = worldW;
    this.worldH = worldH;

    for (let i = 0; i < maxParticles; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 2,
        color: "#00E5FF",
        ambient: false,
      });
    }

    this.seedAmbient(28);
  }

  seedAmbient(count = 28) {
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      p.active = true;
      p.ambient = true;
      p.x = Math.random() * this.worldW;
      p.y = Math.random() * this.worldH;
      p.vx = (Math.random() - 0.5) * 10;
      p.vy = -8 - Math.random() * 14;
      p.maxLife = 4 + Math.random() * 5;
      p.life = Math.random() * p.maxLife;
      p.size = 1.2 + Math.random() * 1.8;
      p.color = Math.random() > 0.4 ? "#00E5FF" : "#9E7BFF";
    }
  }

  _acquire() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null;
  }

  burst(x, y, color = "#FFB300", count = 18, speed = 130) {
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.4 + Math.random() * 0.85);
      p.active = true;
      p.ambient = false;
      p.x = x;
