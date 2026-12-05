const mongoose = require("mongoose");

const levelResultSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true,
    },
    levelId: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    completionTime: {
      type: Number,
      required: true,
      min: 0,
    },
    stars: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    keysCollected: {
      type: Number,
      required: true,
      min: 0,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  },
);

// ESR compound index: equality (playerId), sort (completedAt desc)
levelResultSchema.index({ playerId: 1, completedAt: -1 });

module.exports = mongoose.model("LevelResult", levelResultSchema);
