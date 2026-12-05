const mongoose = require("mongoose");

const gameProgressSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
      unique: true,
    },
    unlockedLevels: {
      type: [Number],
      default: [1],
    },
    completedLevels: {
      type: [Number],
      default: [],
    },
    highestLevel: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    totalScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    bestScores: {
      type: Map,
      of: Number,
      default: {},
    },
    bestStars: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  },
);

module.exports = mongoose.model("GameProgress", gameProgressSchema);
