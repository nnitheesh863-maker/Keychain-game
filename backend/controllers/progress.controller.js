const progressService = require("../services/progress.service");
const { asyncHandler } = require("../middleware/error.middleware");

const getProgress = asyncHandler(async (req, res) => {
  const progress = await progressService.getProgress(req.user.playerId);
  res.json({ status: "success", data: { progress } });
});

const updateProgress = asyncHandler(async (req, res) => {
  const progress = await progressService.updateProgress(
    req.user.playerId,
    req.validated.body,
  );
  res.json({ status: "success", data: { progress } });
});

module.exports = { getProgress, updateProgress };
