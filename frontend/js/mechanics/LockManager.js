// ============================================================
// G0015 - KEY CHAIN | Lock & Energy Mechanism Manager
// ============================================================

import { distance } from "../utils/helpers.js";

export class LockManager {
  constructor(locks = []) {
    this.locks = [];
    this.reset(locks);
  }

  reset(locks = []) {
    this.locks = locks.map((l, idx) => ({
      id: l.id,
      label: l.label || l.id,
      kind: l.kind || "lock", // 'lock' | 'power_node' | 'energy_core' | 'terminal' | 'master_lock'
      x: l.x,
      y: l.y,
      radius: l.radius || 20,
      opensDoors: Array.isArray(l.opensDoors) ? [...l.opensDoors] : [],
      activatesBridges: Array.isArray(l.activatesBridges)
        ? [...l.activatesBridges]
        : [],
      unlocked: false,
      unlockAnim: 0,
      wrongFlash: 0,
      pulsePhase: idx * 0.9,
      nearby: false,
    }));
  }

  update(dt, player) {
    let touchingLock = null;
    for (const lock of this.locks) {
      lock.pulsePhase += dt * 2.6;
      if (lock.wrongFlash > 0) {
        lock.wrongFlash = Math.max(0, lock.wrongFlash - dt);
      }
      if (lock.unlocked && lock.unlockAnim < 1) {
        lock.unlockAnim = Math.min(1, lock.unlockAnim + dt * 2.4);
      }
      if (lock.unlocked) {
        lock.nearby = false;
        continue;
      }

      const d = distance(player.x, player.y, lock.x, lock.y);
      lock.nearby = d <= player.interactRadius + 28;
      if (d <= player.radius + lock.radius + 6) {
        touchingLock = lock;
      }
    }
    return touchingLock;
  }

  triggerWrongFeedback(lockId) {
    const lock = this.locks.find((l) => l.id === lockId);
    if (lock) {
      lock.wrongFlash = 0.65;
    }
  }

  unlock(lockId) {
    const lock = this.locks.find((l) => l.id === lockId);
    if (lock) {
      lock.unlocked = true;
      lock.nearby = false;
    }
    return lock;
  }
}
