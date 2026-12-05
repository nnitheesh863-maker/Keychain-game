const { z } = require("zod");
const leaderboardService = require("../services/leaderboard.service");
const resultsService = require("../services/results.service");
const { getLevelMeta, computeMaxScoreForLevel } = require("../utils/levelCatalog");

const joinSchema = z.object({
  username: z.string().trim().min(1).max(32).optional(),
  levelId: z.number().int().min(1).max(5).optional(),
});

const scoreSubmitSchema = z.object({
  levelId: z.number().int().min(1).max(5),
  score: z.number().int().min(0).max(10000),
  completionTime: z.number().positive().max(300),
  stars: z.number().int().min(1).max(3).optional(),
  keysCollected: z.number().int().min(1).max(10).optional(),
});

function createSocketRateLimiter(maxEvents = 20, windowMs = 10000) {
  const hits = [];
  return () => {
    const now = Date.now();
    while (hits.length > 0 && now - hits[0] > windowMs) {
      hits.shift();
    }
    if (hits.length >= maxEvents) return false;
    hits.push(now);
    return true;
  };
}

function registerLeaderboardSocket(io, socket, onlinePlayers) {
  const allowEvent = createSocketRateLimiter(25, 10000);

  socket.on("player:join", (rawPayload = {}) => {
    if (!allowEvent()) return;
    const parsed = joinSchema.safeParse(rawPayload);
    const username =
      socket.user?.username ||
      (parsed.success && parsed.data.username) ||
      "Guest Explorer";

    onlinePlayers.set(socket.id, {
      username,
      levelId: parsed.success ? parsed.data.levelId || 1 : 1,
      joinedAt: Date.now(),
    });

    io.emit("player:online", {
      count: onlinePlayers.size,
      players: Array.from(onlinePlayers.values()).slice(0, 20),
    });
  });

  socket.on("leaderboard:subscribe", async () => {
    if (!allowEvent()) return;
    socket.join("leaderboard");
    try {
      const leaderboard = await leaderboardService.getTopLeaderboard(10);
      socket.emit("leaderboard:update", { leaderboard });
    } catch {
      socket.emit("leaderboard:update", { leaderboard: [] });
    }
  });

  socket.on("level:complete", (rawPayload = {}) => {
    if (!allowEvent()) return;
    const parsed = scoreSubmitSchema.safeParse(rawPayload);
    if (!parsed.success) return;

    const meta = getLevelMeta(parsed.data.levelId);
    if (!meta || parsed.data.score > computeMaxScoreForLevel(meta)) return;

    const player = onlinePlayers.get(socket.id);
    io.emit("level:completed", {
      username: socket.user?.username || player?.username || "Guest Explorer",
      levelId: parsed.data.levelId,
      score: parsed.data.score,
    });
  });

  socket.on("score:submit", async (rawPayload = {}) => {
    if (!allowEvent()) return;
    const parsed = scoreSubmitSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit("score:updated", { ok: false, message: "Invalid score payload" });
      return;
    }

    const meta = getLevelMeta(parsed.data.levelId);
    if (!meta || parsed.data.score > computeMaxScoreForLevel(meta)) {
      socket.emit("score:updated", { ok: false, message: "Score exceeds level bounds" });
      return;
    }

    // Only authenticated sockets persist directly through socket; guest broadcasts stay ephemeral
    if (socket.user?.playerId) {
      try {
        await resultsService.submitResult(socket.user.playerId, {
          levelId: parsed.data.levelId,
          score: parsed.data.score,
          completionTime: parsed.data.completionTime,
          stars: parsed.data.stars || 1,
          keysCollected: parsed.data.keysCollected || meta.keyCount,
        });
      } catch {
        // REST /api/results may already have recorded this exact run; ignore duplicate validation errors
      }
    }

    try {
      const leaderboard = await leaderboardService.getTopLeaderboard(10);
      io.to("leaderboard").emit("leaderboard:update", { leaderboard });
      socket.emit("score:updated", {
        ok: true,
        levelId: parsed.data.levelId,
        score: parsed.data.score,
      });
    } catch {
      socket.emit("score:updated", { ok: false });
    }
  });
}

module.exports = { registerLeaderboardSocket };
