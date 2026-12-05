// ============================================================
// G0015 - KEY CHAIN | Key Collectible Manager
// ============================================================

import { distance } from "../utils/helpers.js";

export class KeyManager {
  constructor(keys = []) {
    this.keys = keys.map((k, index) => ({
      id: k.id,
      label: k.label || k.id,
      x: k.x,
      y: k.y,
      radius: k.radius || 15,
      color: k.color || "#FFB300",
      unlocks: k.unlocks || null,
      collected: false,
      wrongFlash: 0,
      phase: index * 1.1,
      nearby: false,
    }));
  }

  reset(keys = []) {
    this.keys = keys.map((k, index) => ({
      id: k.id,
      label: k.label || k.id,
      x: k.x,
      y: k.y,
      radius: k.radius || 15,
      color: k.color || "#FFB300",
      unlocks: k.unlocks || null,
      collected: false,
      wrongFlash: 0,
      phase: index * 1.1,
      nearby: false,
    }));
  }

  update(dt, player, dependencyEngine) {
    let nearKey = null;
    for (const key of this.keys) {
      key.phase += dt * 3.1;
      if (key.wrongFlash > 0) {
        key.wrongFlash = Math.max(0, key.wrongFlash - dt);
      }
      if (key.collected) {
        key.nearby = false;
        continue;
      }

      const d = distance(player.x, player.y, key.x, key.y);
      key.nearby = d <= player.interactRadius + 24;
      if (d <= player.radius + key.radius + 4) {
        nearKey = key;
      }
    }
    return nearKey;
  }

  triggerWrongFeedback(keyId) {
    const key = this.keys.find((k) => k.id === keyId);
    if (key) {
      key.wrongFlash = 0.65;
    }
  }

  markCollected(keyId) {
    const key = this.keys.find((k) => k.id === keyId);
    if (key) {
      key.collected = true;
      key.nearby = false;
    }
    return key;
  }

  getCollectedCount() {
    return this.keys.filter((k) => k.collected).length;
  }
}
