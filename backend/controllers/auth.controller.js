const authService = require("../services/auth.service");
const { asyncHandler } = require("../middleware/error.middleware");

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.validated.body);
  res.status(201).json({ status: "success", data });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.validated.body);
  res.json({ status: "success", data });
});

const me = asyncHandler(async (req, res) => {
  const player = await authService.getCurrentPlayer(req.user.playerId);
  res.json({ status: "success", data: { player } });
});

module.exports = { register, login, me };
