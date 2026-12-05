const resultsService = require("../services/results.service");
const leaderboardService = require("../services/leaderboard.service");
const { asyncHandler } = require("../middleware/error.middleware");

const submitResult = asyncHandler(async (req, res) => {
  const outcome = await resultsService.submitResult(
    req.user.playerId,
    req.validated.body,
  );

  // Broadcast live leaderboard update via Socket.IO if attached
  const io = req.app.get("io");
  if (io) {
    const leaderboard = await leaderboardService.getTopLeaderboard(10);
    io.to("leaderboard").emit("leaderboard:update", { leaderboard });
    io.emit("level:completed", {
      username: req.user.username,
      levelId: outcome.result.levelId,
      score: outcome.result.score,
    });
  }

  res.status(201).json({ status: "success", data: outcome });
});

const getHistory = asyncHandler(async (req, res) => {
  const results = await resultsService.getHistory(
    req.user.playerId,
    req.query.limit,
  );
  res.json({ status: "success", data: { results } });
});

module.exports = { submitResult, getHistory };
