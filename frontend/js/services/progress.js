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
    }
  },

  async recordLevelCompletion(result) {
    const prog = this.getLocalProgress();
    const levelId = Number(result.levelId);
    const score = Number(result.score) || 0;
    const stars = Number(result.stars) || 1;

    if (!prog.completedLevels.includes(levelId)) {
      prog.completedLevels.push(levelId);
      prog.completedLevels.sort((a, b) => a - b);
    }

    const nextLevel = Math.min(5, levelId + 1);
    if (!prog.unlockedLevels.includes(nextLevel)) {
      prog.unlockedLevels.push(nextLevel);
      prog.unlockedLevels.sort((a, b) => a - b);
    }

    prog.highestLevel = Math.max(prog.highestLevel || 1, nextLevel);
    prog.bestScores[levelId] = Math.max(prog.bestScores[levelId] || 0, score);
    prog.bestStars[levelId] = Math.max(prog.bestStars[levelId] || 0, stars);
    prog.totalScore = Object.values(prog.bestScores).reduce((sum, s) => sum + s, 0);
    this.saveLocalProgress(prog);

    const history = storage.get(HISTORY_KEY, []);
    history.unshift({
      levelId,
      score,
      completionTime: result.completionTime,
      stars,
      keysCollected: result.keysCollected,
      completedAt: new Date().toISOString(),
    });
    storage.set(HISTORY_KEY, history.slice(0, 25));

    // Sync with backend if authenticated
    if (getAuthToken()) {
      try {
        await apiRequest("/results", {
          method: "POST",
          body: {
            levelId,
            score,
            completionTime: result.completionTime,
            stars,
            keysCollected: result.keysCollected,
            damageTaken: result.damageTaken || 0,
            wrongAttempts: result.wrongAttempts || 0,
          },
        });
        await apiRequest("/progress", {
          method: "PUT",
          body: {
            unlockedLevels: prog.unlockedLevels,
            completedLevels: prog.completedLevels,
            highestLevel: prog.highestLevel,
            totalScore: prog.totalScore,
          },
        });
      } catch {
        // Offline graceful degradation: local storage already saved
      }
    }

    socketService.submitLevelComplete({
      levelId,
      score,
      stars,
      completionTime: result.completionTime,
    });

    return prog;
  },

  getLocalHistory() {
    return storage.get(HISTORY_KEY, []);
  },
};
