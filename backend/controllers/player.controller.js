const playerService = require("../services/player.service");
const { asyncHandler } = require("../middleware/error.middleware");

const getProfile = asyncHandler(async (req, res) => {
  const player = await playerService.getProfile(req.user.playerId);
  res.json({ status: "success", data: { player } });
});

const updateProfile = asyncHandler(async (req, res) => {
  const player = await playerService.updateProfile(
    req.user.playerId,
    req.validated.body,
  );
  res.json({ status: "success", data: { player } });
});

module.exports = { getProfile, updateProfile };
