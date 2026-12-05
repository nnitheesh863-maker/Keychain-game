// ============================================================
// G0015 - KEY CHAIN | Progress & Result Persistence Service
// ============================================================

import { apiRequest, getAuthToken } from "./api.js";
import { storage } from "../utils/storage.js";
import { socketService } from "./socket.js";

const PROGRESS_KEY = "guest_progress";
const HISTORY_KEY = "guest_history";

const DEFAULT_PROGRESS = {
  selectedLevel: 1,
  unlockedLevels: [1],
  completedLevels: [],
  highestLevel: 1,
  totalScore: 0,
  bestScores: {},
  bestStars: {},
};

export const progressService = {
  getLocalProgress() {
    const saved = storage.get(PROGRESS_KEY, null);
    return {
      ...DEFAULT_PROGRESS,
      ...(saved || {}),
      unlockedLevels: Array.isArray(saved?.unlockedLevels)
        ? saved.unlockedLevels
        : [1],
      completedLevels: Array.isArray(saved?.completedLevels)
        ? saved.completedLevels
        : [],
      bestScores: saved?.bestScores || {},
      bestStars: saved?.bestStars || {},
    };
  },

  saveLocalProgress(progress) {
    storage.set(PROGRESS_KEY, progress);
    return progress;
  },

  getSelectedLevel() {
    return this.getLocalProgress().selectedLevel || 1;
  },

  setSelectedLevel(levelId) {
    const prog = this.getLocalProgress();
    prog.selectedLevel = Number(levelId) || 1;
    this.saveLocalProgress(prog);
  },

  async syncFromServer() {
    const local = this.getLocalProgress();
    if (!getAuthToken()) return local;

    try {
      const res = await apiRequest("/progress");
      const remote = res.data?.progress;
      if (!remote) return local;

      const merged = {
        ...local,
        unlockedLevels: Array.from(
          new Set([...(local.unlockedLevels || [1]), ...(remote.unlockedLevels || [1])]),
        ).sort((a, b) => a - b),
        completedLevels: Array.from(
          new Set([...(local.completedLevels || []), ...(remote.completedLevels || [])]),
        ).sort((a, b) => a - b),
        highestLevel: Math.max(local.highestLevel || 1, remote.highestLevel || 1),
        totalScore: Math.max(local.totalScore || 0, remote.totalScore || 0),
        bestScores: { ...(local.bestScores || {}), ...(remote.bestScores || {}) },
        bestStars: { ...(local.bestStars || {}), ...(remote.bestStars || {}) },
      };

      this.saveLocalProgress(merged);
      return merged;
    } catch {
      return local;
