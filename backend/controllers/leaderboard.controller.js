const leaderboardService = require("../services/leaderboard.service");
const { asyncHandler } = require("../middleware/error.middleware");

const getLeaderboard = asyncHandler(async (req, res) => {
  const data = await leaderboardService.getLeaderboard(
    req.query.limit,
    req.query.page,
  );
  res.json({ status: "success", data });
});

const getTop = asyncHandler(async (req, res) => {
  const leaderboard = await leaderboardService.getTopLeaderboard(req.query.limit);
  res.json({ status: "success", data: { leaderboard } });
});

module.exports = { getLeaderboard, getTop };
