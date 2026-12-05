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
