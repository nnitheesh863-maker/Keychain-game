const mongoose = require("mongoose");

const leaderboardSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
      unique: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    totalScore: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    highestLevel: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      max: 5,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  },
);

leaderboardSchema.index({ totalScore: -1, highestLevel: -1, updatedAt: 1 });

module.exports = mongoose.model("Leaderboard", leaderboardSchema);
