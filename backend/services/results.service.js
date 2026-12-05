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
