// ============================================================
// G0015 - KEY CHAIN | KEYKEEPER Player Controller & Animations
// ============================================================

export class Player {
  constructor(x = 225, y = 720) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 14;
    this.interactRadius = 32;
    this.walkSpeed = 165;
    this.runSpeed = 235;
    this.accel = 1500;
    this.friction = 12;

    this.facingX = 0;
    this.facingY = -1;
    this.animState = "idle"; // idle | walk | run | collect | unlock | wrongKey | damage | victory | defeat
    this.animTime = 0;
    this.actionLockTimer = 0;
    this.invulnTimer = 0;
    this.wrongCooldown = 0;
    this.health = 3;
    this.maxHealth = 3;
  }

  reset(x, y, maxHealth = 3) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 0;
    this.facingY = -1;
    this.animState = "idle";
    this.animTime = 0;
    this.actionLockTimer = 0;
    this.invulnTimer = 0;
    this.wrongCooldown = 0;
    this.maxHealth = maxHealth;
    this.health = maxHealth;
  }

  triggerAnim(state, duration = 0.45) {
    this.animState = state;
    this.animTime = 0;
    this.actionLockTimer = duration;
  }

  takeDamage(sourceX, sourceY) {
    if (this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - 1);
    this.invulnTimer = 1.25;
    this.triggerAnim("damage", 0.42);

    const dx = this.x - sourceX;
    const dy = this.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * 210;
    this.vy = (dy / len) * 210;
    return true;
  }

  triggerWrongKey(sourceX, sourceY) {
    if (this.wrongCooldown > 0) return false;
    this.wrongCooldown = 0.65;
    this.triggerAnim("wrongKey", 0.45);
    const dx = this.x - sourceX;
    const dy = this.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * 145;
    this.vy = (dy / len) * 145;
    return true;
  }

  update(dt, inputMove) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.wrongCooldown > 0) this.wrongCooldown = Math.max(0, this.wrongCooldown - dt);
    if (this.actionLockTimer > 0) {
      this.actionLockTimer = Math.max(0, this.actionLockTimer - dt);
    }

    const { x: ix, y: iy, sprinting } = inputMove;
    const hasInput = Math.hypot(ix, iy) > 0.05;
    const maxSpd = sprinting ? this.runSpeed : this.walkSpeed;

    if (hasInput) {
      this.vx += ix * this.accel * dt;
      this.vy += iy * this.accel * dt;
      const spd = Math.hypot(this.vx, this.vy);
      if (spd > maxSpd) {
        this.vx = (this.vx / spd) * maxSpd;
        this.vy = (this.vy / spd) * maxSpd;
      }
      this.facingX = ix;
      this.facingY = iy;
    } else {
      const damping = Math.exp(-this.friction * dt);
      this.vx *= damping;
      this.vy *= damping;
      if (Math.hypot(this.vx, this.vy) < 4) {
        this.vx = 0;
        this.vy = 0;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.actionLockTimer <= 0 && this.animState !== "victory" && this.animState !== "defeat") {
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > this.walkSpeed * 1.08) {
        this.animState = "run";
      } else if (speed > 18) {
        this.animState = "walk";
      } else {
        this.animState = "idle";
      }
    }
  }
}
