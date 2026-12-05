// ============================================================
// G0015 - KEY CHAIN | Victory & Grand Completion Overlay
// ============================================================

import { formatTime } from "../utils/helpers.js";
import { sharedAudio } from "../game/AudioManager.js";

export class VictoryScreen {
  constructor(overlayEl, elements) {
    this.overlayEl = overlayEl;
    this.el = elements;
    this.scoreAnimRaf = null;
  }

  show(result, isFinalLevel, handlers) {
    if (this.el.title) {
      this.el.title.textContent = isFinalLevel
        ? "Master Protocol Cleared!"
        : `Level ${result.levelId} Cleared`;
    }
    if (this.el.subtitle) {
      this.el.subtitle.textContent = isFinalLevel
        ? "Every vault lock cracked in perfect order. KEYKEEPER escapes with the Grand Core!"
        : `${result.levelName} sequence verified.`;
    }
    if (this.el.time) {
      this.el.time.textContent = formatTime(result.completionTime);
    }
    if (this.el.keys) {
      this.el.keys.textContent = `${result.keysCollected}`;
    }

    if (this.el.stars) {
      const slots = this.el.stars.querySelectorAll(".star-slot");
      slots.forEach((slot, idx) => {
        slot.classList.toggle("earned", idx < result.stars);
      });
    }

    this._animateScore(result.score);

    if (this.el.nextBtn) {
      if (isFinalLevel) {
        this.el.nextBtn.textContent = "View Leaderboard";
        this.el.nextBtn.onclick = () => {
          sharedAudio.playButton();
          handlers.onLeaderboard();
        };
      } else {
        this.el.nextBtn.textContent = "Next Level";
        this.el.nextBtn.onclick = () => {
          sharedAudio.playButton();
          this.hide();
          handlers.onNextLevel(result.levelId + 1);
        };
      }
    }

    if (this.el.replayBtn) {
      this.el.replayBtn.onclick = () => {
        sharedAudio.playButton();
        this.hide();
        handlers.onReplay();
      };
    }

    if (this.el.menuBtn) {
      this.el.menuBtn.onclick = () => {
        sharedAudio.playButton();
        handlers.onMenu();
      };
    }

    this.overlayEl?.classList.add("active");
    this.el.nextBtn?.focus();
  }

  _animateScore(targetScore) {
    if (!this.el.score) return;
    if (this.scoreAnimRaf) {
      window.cancelAnimationFrame(this.scoreAnimRaf);
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      this.el.score.textContent = `${targetScore}`;
      return;
    }

    const start = performance.now();
    const duration = 650;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      this.el.score.textContent = `${Math.round(targetScore * eased)}`;
      if (p < 1) {
        this.scoreAnimRaf = window.requestAnimationFrame(step);
      }
    };
    this.scoreAnimRaf = window.requestAnimationFrame(step);
  }

  hide() {
    this.overlayEl?.classList.remove("active");
  }
}
