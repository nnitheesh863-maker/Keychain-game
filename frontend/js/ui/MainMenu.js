// ============================================================
// G0015 - KEY CHAIN | Main Menu Controller & Ambient Canvas
// ============================================================

import { LEVEL_SUMMARIES } from "../utils/constants.js";
import { escapeHtml } from "../utils/helpers.js";
import { sharedAudio } from "../game/AudioManager.js";
import { authService } from "../services/auth.js";
import { progressService } from "../services/progress.js";
import { checkBackendHealth } from "../services/api.js";

export class MainMenu {
  constructor() {
    this.progress = progressService.getLocalProgress();
  }

  async init() {
    this._initAmbientCanvas();
    this._bindModals();
    this._bindAudioButtons();
    this._renderProfileSummary();
    this._renderLevels();

    const health = await checkBackendHealth();
    this._updateConnectionPill(health.online);

    if (health.online && authService.isAuthenticated()) {
      await authService.fetchMe();
      this.progress = await progressService.syncFromServer();
      this._renderProfileSummary();
      this._renderLevels();
    }

    const playBtn = document.getElementById("playBtn");
    playBtn?.addEventListener("click", () => {
      sharedAudio.unlock();
      sharedAudio.playButton();
      const target = Math.min(5, this.progress.highestLevel || 1);
      progressService.setSelectedLevel(target);
      window.location.href = `pages/game.html?level=${target}`;
    });
  }

  _updateConnectionPill(online) {
    const pill = document.getElementById("connectionStatus");
    if (!pill) return;
    pill.className = `status-pill ${online ? "online" : "offline"}`;
    pill.innerHTML = `<span class="dot"></span><span>${online ? "Vault Network Online" : "Offline Guest Mode"}</span>`;
  }

  _renderProfileSummary() {
    const player = authService.getCachedPlayer();
    const nameEl = document.getElementById("playerNameLabel");
    const modeEl = document.getElementById("playerModeLabel");
    const scoreEl = document.getElementById("bestScoreStat");
    const clearedEl = document.getElementById("levelsClearedStat");
    const highestEl = document.getElementById("highestLevelStat");

    if (nameEl) nameEl.textContent = player.username || "Guest Explorer";
    if (modeEl) {
      modeEl.textContent = player.isGuest
        ? "Local Vault Profile"
        : "Authenticated Keeper";
    }
    if (scoreEl) scoreEl.textContent = `${this.progress.totalScore || 0}`;
    if (clearedEl) {
      clearedEl.textContent = `${this.progress.completedLevels?.length || 0}/5`;
    }
    if (highestEl) {
      highestEl.textContent = `L${this.progress.highestLevel || 1}`;
    }
  }

  _renderLevels() {
    const grid = document.getElementById("levelsGrid");
    if (!grid) return;

    const unlocked = new Set(this.progress.unlockedLevels || [1]);
    const completed = new Set(this.progress.completedLevels || []);

    grid.innerHTML = LEVEL_SUMMARIES.map((lvl) => {
      const isUnlocked = unlocked.has(lvl.id);
      const isCompleted = completed.has(lvl.id);
      const bestScore = this.progress.bestScores?.[lvl.id] || 0;
      const stars = this.progress.bestStars?.[lvl.id] || 0;
      const diffClass = `diff-${lvl.difficulty.toLowerCase()}`;
      const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);

      return `
        <button
          type="button"
          class="level-card ${isUnlocked ? "" : "locked"} ${isCompleted ? "completed" : ""}"
          data-level-id="${lvl.id}"
          ${isUnlocked ? "" : "disabled"}
          aria-label="Level ${lvl.id}: ${escapeHtml(lvl.name)} (${lvl.difficulty}) ${isUnlocked ? "Unlocked" : "Locked"}"
        >
          <div class="level-top">
            <span class="level-num">Vault ${lvl.code}</span>
            <span class="diff-badge ${diffClass}">${escapeHtml(lvl.difficulty)}</span>
          </div>
          <div>
            <div class="level-name">${escapeHtml(lvl.name)}</div>
            <p class="level-desc">${escapeHtml(lvl.description)}</p>
          </div>
          <div class="level-meta tabular">
            <span>${isUnlocked ? starStr : "🔒 Sealed"}</span>
            <span>${bestScore > 0 ? `${bestScore} pts` : `${lvl.timeLimit}s`}</span>
          </div>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".level-card:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        sharedAudio.unlock();
        sharedAudio.playButton();
        const id = Number(btn.dataset.levelId);
        progressService.setSelectedLevel(id);
        window.location.href = `pages/game.html?level=${id}`;
      });
    });
  }

  _bindAudioButtons() {
    const sfxBtn = document.getElementById("toggleSfxBtn");
    const musicBtn = document.getElementById("toggleMusicBtn");
    const modalSfx = document.getElementById("modalSfxToggle");
    const modalMusic = document.getElementById("modalMusicToggle");

    const sync = () => {
      if (sfxBtn) sfxBtn.textContent = `SFX: ${sharedAudio.sfxEnabled ? "On" : "Off"}`;
      if (musicBtn) musicBtn.textContent = `Music: ${sharedAudio.musicEnabled ? "On" : "Off"}`;
      if (modalSfx) modalSfx.textContent = `Sound Effects: ${sharedAudio.sfxEnabled ? "On" : "Off"}`;
      if (modalMusic) modalMusic.textContent = `Vault Synth Music: ${sharedAudio.musicEnabled ? "On" : "Off"}`;
    };
    sync();

    const toggleSfx = () => {
      sharedAudio.setSfx(!sharedAudio.sfxEnabled);
      sharedAudio.playButton();
      sync();
    };
    const toggleMusic = () => {
      sharedAudio.setMusic(!sharedAudio.musicEnabled);
      sharedAudio.playButton();
      sync();
    };

    sfxBtn?.addEventListener("click", toggleSfx);
    modalSfx?.addEventListener("click", toggleSfx);
    musicBtn?.addEventListener("click", toggleMusic);
    modalMusic?.addEventListener("click", toggleMusic);
  }

  _bindModals() {
    const howModal = document.getElementById("howToPlayModal");
    const settingsModal = document.getElementById("settingsModal");

    const openModal = (modal) => {
      sharedAudio.playButton();
      modal?.classList.add("open");
      modal?.querySelector("button")?.focus();
    };
    const closeModal = (modal) => {
      modal?.classList.remove("open");
    };

    document.getElementById("howToPlayBtn")?.addEventListener("click", () => openModal(howModal));
    document.getElementById("settingsBtn")?.addEventListener("click", () => openModal(settingsModal));

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sharedAudio.playButton();
        closeModal(btn.closest(".modal-backdrop"));
      });
    });

    [howModal, settingsModal].forEach((m) => {
      m?.addEventListener("click", (e) => {
        if (e.target === m) closeModal(m);
      });
    });

    document.getElementById("resetLocalProgressBtn")?.addEventListener("click", () => {
      sharedAudio.playButton();
      this.progress = progressService.saveLocalProgress({
        selectedLevel: 1,
        unlockedLevels: [1],
        completedLevels: [],
        highestLevel: 1,
        totalScore: 0,
        bestScores: {},
        bestStars: {},
      });
      this._renderProfileSummary();
      this._renderLevels();
      closeModal(settingsModal);
    });
  }

  _initAmbientCanvas() {
    const canvas = document.getElementById("ambientBgCanvas");
    if (!canvas) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const ctx = canvas.getContext("2d");
    const nodes = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 16,
      r: 1.5 + Math.random() * 2,
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const n of nodes) {
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.y < -10) {
          n.y = canvas.height + 10;
          n.x = Math.random() * canvas.width;
        }
        if (n.x < 0) n.x = canvas.width;
        if (n.x > canvas.width) n.x = 0;

        ctx.fillStyle = "rgba(0, 229, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }
}
