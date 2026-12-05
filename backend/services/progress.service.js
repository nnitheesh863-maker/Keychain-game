const GameProgress = require("../models/GameProgress");
const Leaderboard = require("../models/Leaderboard");
const Player = require("../models/Player");

async function getProgress(playerId) {
  let progress = await GameProgress.findOne({ playerId });
  if (!progress) {
    progress = await GameProgress.create({
      playerId,
      unlockedLevels: [1],
      completedLevels: [],
      highestLevel: 1,
      totalScore: 0,
    });
  }
  return formatProgress(progress);
}

async function updateProgress(playerId, payload) {
  const existing = await GameProgress.findOne({ playerId });
  const unlocked = Array.from(
    new Set([1, ...(existing?.unlockedLevels || []), ...(payload.unlockedLevels || [])]),
  )
    .filter((n) => n >= 1 && n <= 5)
    .sort((a, b) => a - b);

  const completed = Array.from(
    new Set([...(existing?.completedLevels || []), ...(payload.completedLevels || [])]),
  )
    .filter((n) => n >= 1 && n <= 5)
    .sort((a, b) => a - b);

  const highestLevel = Math.min(
    5,
    Math.max(existing?.highestLevel || 1, payload.highestLevel || 1),
  );

  const updated = await GameProgress.findOneAndUpdate(
    { playerId },
    {
      $set: {
        unlockedLevels: unlocked,
        completedLevels: completed,
        highestLevel,
      },
    },
    { upsert: true, new: true },
  );

  const player = await Player.findById(playerId).lean();
  if (player) {
    await Leaderboard.findOneAndUpdate(
      { playerId },
      {
        $set: { username: player.username },
        $max: { highestLevel },
      },
      { upsert: true },
    );
  }

  return formatProgress(updated);
}

function formatProgress(doc) {
  return {
    playerId: doc.playerId.toString(),
    unlockedLevels: doc.unlockedLevels,
    completedLevels: doc.completedLevels,
    highestLevel: doc.highestLevel,
    totalScore: doc.totalScore,
    bestScores: doc.bestScores ? Object.fromEntries(doc.bestScores) : {},
    bestStars: doc.bestStars ? Object.fromEntries(doc.bestStars) : {},
    updatedAt: doc.updatedAt,
  };
}

module.exports = {
  getProgress,
  updateProgress,
  formatProgress,
};
