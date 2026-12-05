const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/environment");
const Player = require("../models/Player");
const GameProgress = require("../models/GameProgress");
const Leaderboard = require("../models/Leaderboard");
const { ConflictError, UnauthorizedError, NotFoundError } = require("../utils/errors");

function signToken(player) {
  return jwt.sign(
    {
      playerId: player._id.toString(),
      username: player.username,
      email: player.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );
}

async function register({ username, email, password }) {
  const existing = await Player.findOne({
    $or: [{ email: email.toLowerCase() }, { username }],
  }).lean();

  if (existing) {
    throw new ConflictError(
      existing.email === email.toLowerCase()
        ? "Email is already registered"
        : "Username is already taken",
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const player = await Player.create({
    username,
    email: email.toLowerCase(),
    passwordHash,
  });

  await GameProgress.create({
    playerId: player._id,
    unlockedLevels: [1],
    completedLevels: [],
    highestLevel: 1,
    totalScore: 0,
  });

  await Leaderboard.create({
    playerId: player._id,
    username: player.username,
    totalScore: 0,
    highestLevel: 1,
  });

  const token = signToken(player);
  return { token, player: player.toPublic() };
}

async function login({ email, password }) {
  const player = await Player.findOne({ email: email.toLowerCase() }).select(
    "+passwordHash",
  );

  if (!player) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const match = await bcrypt.compare(password, player.passwordHash);
  if (!match) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const token = signToken(player);
  return { token, player: player.toPublic() };
}

async function getCurrentPlayer(playerId) {
  const player = await Player.findById(playerId);
  if (!player) {
    throw new NotFoundError("Player not found");
  }
  return player.toPublic();
}

module.exports = {
  register,
  login,
  getCurrentPlayer,
};
