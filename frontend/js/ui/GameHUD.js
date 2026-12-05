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

  _renderScore(score) {
    if (this.el.score) {
      this.el.score.textContent = `${score}`;
    }
  }

  _renderTime(remaining) {
    if (!this.el.timer) return;
    this.el.timer.textContent = formatTime(remaining);
    if (remaining <= 15) {
      this.el.timer.classList.add("low");
    } else {
      this.el.timer.classList.remove("low");
    }
  }

  _renderInventory(keys) {
    if (!this.el.inventory) return;
    if (keys.length === 0) {
      this.el.inventory.innerHTML =
        '<span style="color:var(--text-muted)">Keys: None</span>';
      return;
    }
    this.el.inventory.innerHTML = keys
      .map(
        (k) =>
          `<span class="inv-key-badge"><img src="../assets/icons/key-amber.svg" alt="" style="width:14px;height:14px" /> ${escapeHtml(k.label)}</span>`,
      )
      .join("");
  }

  showTutorial(text) {
    if (!this.el.tutorial) return;
    if (!text) {
      this.el.tutorial.style.display = "none";
      return;
    }
    this.el.tutorial.style.display = "block";
    this.el.tutorial.textContent = text;
  }

  showToast(message, kind = "info") {
    if (!this.el.toast) return;
    this.el.toast.textContent = message;
    this.el.toast.className = `hud-toast visible ${kind}`;
    if (this.toastTimer) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove("visible");
    }, 2200);
  }
}
