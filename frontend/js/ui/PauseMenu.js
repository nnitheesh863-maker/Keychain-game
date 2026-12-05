// ============================================================
// G0015 - KEY CHAIN | Pause Overlay Controller
// ============================================================

import { sharedAudio } from "../game/AudioManager.js";

export class PauseMenu {
  constructor(overlayEl, buttons) {
    this.overlayEl = overlayEl;
    this.buttons = buttons;
    this._syncAudioLabels();
  }

  bind(engine, onMainMenu) {
    this.buttons.resume?.addEventListener("click", () => {
      sharedAudio.playButton();
      engine.resume();
    });

    this.buttons.restart?.addEventListener("click", () => {
      sharedAudio.playButton();
      this.hide();
      engine.restart();
    });

    this.buttons.sfx?.addEventListener("click", () => {
      sharedAudio.setSfx(!sharedAudio.sfxEnabled);
      sharedAudio.playButton();
      this._syncAudioLabels();
    });

    this.buttons.music?.addEventListener("click", () => {
      sharedAudio.setMusic(!sharedAudio.musicEnabled);
      sharedAudio.playButton();
      this._syncAudioLabels();
    });

    this.buttons.menu?.addEventListener("click", () => {
      sharedAudio.playButton();
      onMainMenu();
    });
  }

  _syncAudioLabels() {
    if (this.buttons.sfx) {
      this.buttons.sfx.textContent = `SFX: ${sharedAudio.sfxEnabled ? "On" : "Off"}`;
    }
    if (this.buttons.music) {
      this.buttons.music.textContent = `Music: ${sharedAudio.musicEnabled ? "On" : "Off"}`;
    }
  }

  show() {
    this._syncAudioLabels();
    this.overlayEl?.classList.add("active");
    this.buttons.resume?.focus();
  }

  hide() {
    this.overlayEl?.classList.remove("active");
  }
}
