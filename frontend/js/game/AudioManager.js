// ============================================================
// G0015 - KEY CHAIN | Web Audio API Synthesizer & Music Engine
// ============================================================

import { storage } from "../utils/storage.js";

export class AudioManager {
  constructor() {
    const saved = storage.get("audio_prefs", { sfx: true, music: true });
    this.sfxEnabled = saved.sfx !== false;
    this.musicEnabled = saved.music !== false;
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  unlock() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  savePrefs() {
    storage.set("audio_prefs", {
      sfx: this.sfxEnabled,
      music: this.musicEnabled,
    });
  }

  setSfx(enabled) {
    this.sfxEnabled = Boolean(enabled);
    this.savePrefs();
  }

  setMusic(enabled) {
    this.musicEnabled = Boolean(enabled);
    this.savePrefs();
    if (!this.musicEnabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  _tone(freq, duration, type = "sine", gainVal = 0.11, slideTo = null, delay = 0) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playButton() {
    this._tone(520, 0.07, "triangle", 0.06, 680);
  }

  playKeyCollect() {
    this._tone(587.33, 0.12, "triangle", 0.12, 880, 0);
    this._tone(880, 0.18, "sine", 0.11, 1174.66, 0.06);
  }

  playUnlock() {
    this._tone(330, 0.12, "sawtooth", 0.07, 440, 0);
    this._tone(659.25, 0.22, "triangle", 0.11, 987.77, 0.08);
  }

  playDoorOpen() {
    this._tone(160, 0.26, "sawtooth", 0.08, 280);
  }

  playWrongKey() {
    this._tone(210, 0.15, "square", 0.08, 130, 0);
    this._tone(150, 0.18, "square", 0.08, 110, 0.1);
  }

  playDamage() {
    this._tone(190, 0.22, "sawtooth", 0.12, 75);
  }

  playWarning() {
    this._tone(740, 0.08, "sine", 0.05, 740);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.22, "triangle", 0.1, null, idx * 0.09);
    });
  }

  playDefeat() {
    const notes = [392, 311.13, 261.63, 196];
    notes.forEach((n, idx) => {
      this._tone(n, 0.24, "sawtooth", 0.08, null, idx * 0.11);
    });
  }

  startMusic() {
    if (!this.musicEnabled || this.musicTimer) return;
    this.unlock();
    const scale = [130.81, 155.56, 174.61, 196.0, 233.08, 196.0, 174.61, 155.56];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== "running") return;
      const freq = scale[this.musicStep % scale.length];
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    }, 480);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sharedAudio = new AudioManager();
