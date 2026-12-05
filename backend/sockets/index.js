const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("../config/environment");
const { registerLeaderboardSocket } = require("./leaderboard.socket");

function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGINS,
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  const onlinePlayers = new Map();

  // Optional JWT handshake verification
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const payload = jwt.verify(token, env.JWT_SECRET);
        socket.user = {
          playerId: payload.playerId,
          username: payload.username,
        };
      } catch {
        socket.user = null;
      }
    }
    next();
  });

  io.on("connection", (socket) => {
    onlinePlayers.set(socket.id, {
      username: socket.user?.username || "Guest Explorer",
      levelId: 1,
      joinedAt: Date.now(),
    });

    io.emit("player:online", {
      count: onlinePlayers.size,
      players: Array.from(onlinePlayers.values()).slice(0, 20),
    });

    registerLeaderboardSocket(io, socket, onlinePlayers);

    socket.on("disconnect", () => {
      onlinePlayers.delete(socket.id);
      io.emit("player:online", {
        count: onlinePlayers.size,
        players: Array.from(onlinePlayers.values()).slice(0, 20),
      });
    });
  });

  return io;
}

module.exports = { initSocketServer };
