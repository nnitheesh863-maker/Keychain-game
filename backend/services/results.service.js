const LevelResult = require("../models/LevelResult");
const GameProgress = require("../models/GameProgress");
const Leaderboard = require("../models/Leaderboard");
const Player = require("../models/Player");
const { getLevelMeta, computeMaxScoreForLevel } = require("../utils/levelCatalog");
const { ValidationError, NotFoundError } = require("../utils/errors");
const { formatProgress } = require("./progress.service");

async function submitResult(playerId, payload) {
  const meta = getLevelMeta(payload.levelId);
  if (!meta) {
    throw new ValidationError("Unknown levelId");
  }

  if (payload.completionTime < meta.minClearTimeSec || payload.completionTime > meta.timeLimit) {
    throw new ValidationError(
      `Completion time out of valid range (${meta.minClearTimeSec}s - ${meta.timeLimit}s)`,
    );
  }

  if (payload.keysCollected > meta.keyCount) {
    throw new ValidationError("Collected key count exceeds level maximum");
  }

  const maxScore = computeMaxScoreForLevel(meta);
  if (payload.score > maxScore) {
    throw new ValidationError(
      `Submitted score (${payload.score}) exceeds maximum possible score (${maxScore})`,
    );
  }

  const player = await Player.findById(playerId).lean();
  if (!player) {
    throw new NotFoundError("Player not found");
  }

  const result = await LevelResult.create({
    playerId,
    levelId: payload.levelId,
    score: payload.score,
    completionTime: payload.completionTime,
    stars: payload.stars,
    keysCollected: payload.keysCollected,
  });

  // Update GameProgress atomically
  let progress = await GameProgress.findOne({ playerId });
  if (!progress) {
    progress = new GameProgress({
      playerId,
      unlockedLevels: [1],
      completedLevels: [],
      highestLevel: 1,
      totalScore: 0,
      bestScores: new Map(),
      bestStars: new Map(),
    });
  }

  const key = String(payload.levelId);
  const prevBest = progress.bestScores.get(key) || 0;
  const prevStars = progress.bestStars.get(key) || 0;
  progress.bestScores.set(key, Math.max(prevBest, payload.score));
  progress.bestStars.set(key, Math.max(prevStars, payload.stars));

  if (!progress.completedLevels.includes(payload.levelId)) {
    progress.completedLevels.push(payload.levelId);
    progress.completedLevels.sort((a, b) => a - b);
  }
  const nextLevel = Math.min(5, payload.levelId + 1);
  if (!progress.unlockedLevels.includes(nextLevel)) {
    progress.unlockedLevels.push(nextLevel);
    progress.unlockedLevels.sort((a, b) => a - b);
  }
  progress.highestLevel = Math.max(progress.highestLevel, nextLevel);

  let totalScore = 0;
  for (const val of progress.bestScores.values()) {
    totalScore += val;
  }
  progress.totalScore = totalScore;
  await progress.save();

  await Leaderboard.findOneAndUpdate(
    { playerId },
    {
      $set: {
        username: player.username,
        totalScore: progress.totalScore,
        highestLevel: progress.highestLevel,
      },
    },
    { upsert: true, new: true },
  );

  return {
    result: {
      id: result._id.toString(),
      levelId: result.levelId,
      score: result.score,
      completionTime: result.completionTime,
      stars: result.stars,
      keysCollected: result.keysCollected,
      completedAt: result.completedAt,
    },
    progress: formatProgress(progress),
  };
}

async function getHistory(playerId, limit = 20) {
  const capped = Math.min(50, Math.max(1, Number(limit) || 20));
  const results = await LevelResult.find({ playerId })
    .sort({ completedAt: -1 })
    .limit(capped)
    .lean();

  return results.map((r) => ({
    id: r._id.toString(),
    levelId: r.levelId,
    score: r.score,
    completionTime: r.completionTime,
    stars: r.stars,
    keysCollected: r.keysCollected,
    completedAt: r.completedAt,
  }));
}

module.exports = {
  submitResult,
  getHistory,
};
