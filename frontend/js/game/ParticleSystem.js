// ============================================================
// G0015 - KEY CHAIN | Pooled Particle System (Zero-GC Hot Loop)
// ============================================================

export class ParticleSystem {
  constructor(maxParticles = 260, worldW = 450, worldH = 800) {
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

    this.seedAmbient(58);
  }

  seedAmbient(count = 58) {
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      p.active = true;
      p.ambient = true;
      p.x = Math.random() * this.worldW;
      p.y = Math.random() * this.worldH;
      p.vx = (Math.random() - 0.5) * 14;
      p.vy = 6 + Math.random() * 14;
      p.maxLife = 4 + Math.random() * 5;
      p.life = Math.random() * p.maxLife;
      p.size = 1.0 + Math.random() * 2.1;
      const roll = Math.random();
      p.color = roll > 0.5 ? "#DCEEFF" : roll > 0.2 ? "#00E5FF" : "#FFD54F";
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
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.maxLife = 0.35 + Math.random() * 0.45;
      p.life = p.maxLife;
      p.size = 2.2 + Math.random() * 2.8;
      p.color = color;
    }
  }

  update(dt) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        if (p.ambient) {
          p.x = Math.random() * this.worldW;
          p.y = this.worldH + 8;
          p.life = p.maxLife;
        } else {
          p.active = false;
        }
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (!p.ambient) {
        p.vx *= 0.94;
        p.vy *= 0.94;
      } else if (p.y < -8) {
        p.y = this.worldH + 6;
        p.x = Math.random() * this.worldW;
      }
    }
  }

  render(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      const alpha = p.ambient
        ? 0.25 * Math.sin((p.life / p.maxLife) * Math.PI)
        : Math.max(0, p.life / p.maxLife);

      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
