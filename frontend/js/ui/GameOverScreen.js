// ============================================================
// G0015 - KEY CHAIN | Game Over Overlay Controller
// ============================================================

import { sharedAudio } from "../game/AudioManager.js";

export class GameOverScreen {
  constructor(overlayEl, elements) {
    this.overlayEl = overlayEl;
    this.el = elements;
  }

  show(info, handlers) {
    if (this.el.reason) {
      this.el.reason.textContent = info.reason || "Security protocol terminated.";
    }
    if (this.el.score) {
      this.el.score.textContent = `${info.score}`;
    }

    if (this.el.restartBtn) {
      this.el.restartBtn.onclick = () => {
        sharedAudio.playButton();
        this.hide();
        handlers.onRestart();
      };
    }

    if (this.el.menuBtn) {
      this.el.menuBtn.onclick = () => {
        sharedAudio.playButton();
        handlers.onMenu();
      };
    }

    this.overlayEl?.classList.add("active");
    this.el.restartBtn?.focus();
  }

  hide() {
    this.overlayEl?.classList.remove("active");
  }
}
