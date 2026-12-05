const Player = require("../models/Player");
const Leaderboard = require("../models/Leaderboard");
const { ConflictError, NotFoundError } = require("../utils/errors");

async function getProfile(playerId) {
  const player = await Player.findById(playerId);
  if (!player) {
    throw new NotFoundError("Player profile not found");
  }
  return player.toPublic();
}

async function updateProfile(playerId, { username }) {
  const taken = await Player.findOne({
    username,
    _id: { $ne: playerId },
  }).lean();
  if (taken) {
    throw new ConflictError("Username is already taken");
  }

  const player = await Player.findByIdAndUpdate(
    playerId,
    { $set: { username } },
    { new: true, runValidators: true },
  );
  if (!player) {
    throw new NotFoundError("Player profile not found");
  }

  await Leaderboard.updateOne(
    { playerId },
    { $set: { username: player.username } },
  );

  return player.toPublic();
}

module.exports = {
  getProfile,
  updateProfile,
};
