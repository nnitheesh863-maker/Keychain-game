// ============================================================
// G0015 - KEY CHAIN | Event-Driven Game State & HUD Bus
// ============================================================

import { GAME_STATES } from "../utils/constants.js";

export class GameState {
  constructor() {
    this.status = GAME_STATES.MENU;
    this.levelId = 1;
    this.score = 0;
    this.timeRemaining = 0;
    this.timeLimit = 90;
    this.health = 3;
    this.maxHealth = 3;
    this.listeners = new Map();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }

  setStatus(newStatus) {
    if (this.status === newStatus) return;
    this.status = newStatus;
    this.emit("statusChanged", newStatus);
  }

  setScore(score) {
    if (this.score === score) return;
    this.score = score;
    this.emit("scoreChanged", score);
  }

  setHealth(health, maxHealth = this.maxHealth) {
    this.maxHealth = maxHealth;
    if (this.health === health) return;
    this.health = health;
    this.emit("healthChanged", { health, maxHealth });
  }

  setTime(remaining, limit = this.timeLimit) {
    this.timeLimit = limit;
    const prevCeil = Math.ceil(this.timeRemaining);
    const nextCeil = Math.ceil(remaining);
    this.timeRemaining = remaining;
    if (prevCeil !== nextCeil) {
      this.emit("timeChanged", { remaining: nextCeil, limit });
    }
  }
}
