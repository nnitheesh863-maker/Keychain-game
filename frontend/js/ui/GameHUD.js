// ============================================================
// G0015 - KEY CHAIN | Event-Driven In-Game HUD
// ============================================================

import { formatTime, escapeHtml } from "../utils/helpers.js";

export class GameHUD {
  constructor(elements) {
    this.el = elements;
    this.toastTimer = null;
  }

  bind(engine) {
    const level = engine.currentLevel;
    if (this.el.levelTitle && level) {
      this.el.levelTitle.textContent = `L${level.id}: ${level.name}`;
    }
    if (this.el.difficulty && level) {
      this.el.difficulty.textContent = `${level.difficulty} • ${level.environment}`;
    }

    this._renderHealth(engine.state.health, engine.state.maxHealth);
    this._renderScore(engine.state.score);
    this._renderTime(engine.state.timeRemaining, engine.state.timeLimit);

    const unsub1 = engine.state.on("healthChanged", ({ health, maxHealth }) =>
      this._renderHealth(health, maxHealth),
    );
    const unsub2 = engine.state.on("scoreChanged", (score) =>
      this._renderScore(score),
    );
    const unsub3 = engine.state.on("timeChanged", ({ remaining, limit }) =>
      this._renderTime(remaining, limit),
    );
    const unsub4 = engine.inventory.subscribe((keys) =>
      this._renderInventory(keys),
    );

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }

  _renderHealth(health, maxHealth) {
    if (!this.el.health) return;
    let pips = "";
    for (let i = 0; i < maxHealth; i++) {
      pips += `<span class="shield-pip ${i < health ? "" : "lost"}" aria-hidden="true"></span>`;
    }
    this.el.health.innerHTML = pips;
    this.el.health.setAttribute("aria-label", `Suit integrity ${health} of ${maxHealth}`);
  }
