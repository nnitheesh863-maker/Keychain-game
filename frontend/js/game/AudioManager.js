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
