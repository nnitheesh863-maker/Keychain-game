const Leaderboard = require("../models/Leaderboard");

async function getLeaderboard(limit = 50, page = 1) {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;

  const [entries, total] = await Promise.all([
    Leaderboard.find({})
      .sort({ totalScore: -1, highestLevel: -1, updatedAt: 1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Leaderboard.countDocuments({}),
  ]);

  return {
    leaderboard: entries.map((e, i) => ({
      rank: skip + i + 1,
      playerId: e.playerId.toString(),
      username: e.username,
      totalScore: e.totalScore,
      highestLevel: e.highestLevel,
      updatedAt: e.updatedAt,
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
    },
  };
}

async function getTopLeaderboard(limit = 10) {
  const data = await getLeaderboard(Math.min(25, Math.max(1, Number(limit) || 10)), 1);
  return data.leaderboard;
}

module.exports = {
  getLeaderboard,
  getTopLeaderboard,
};
