const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const env = require("./config/environment");
const { getDatabaseStatus } = require("./config/database");
const { apiLimiter } = require("./middleware/rateLimit.middleware");
const { notFoundHandler, errorHandler } = require("./middleware/error.middleware");

const authRoutes = require("./routes/auth.routes");
const playerRoutes = require("./routes/player.routes");
const progressRoutes = require("./routes/progress.routes");
const levelsRoutes = require("./routes/levels.routes");
const resultsRoutes = require("./routes/results.routes");
const leaderboardRoutes = require("./routes/leaderboard.routes");

function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      game: "G0015 - KEY CHAIN",
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth", authRoutes);
  app.use("/api/player", playerRoutes);
  app.use("/api/progress", progressRoutes);
  app.use("/api/levels", levelsRoutes);
  app.use("/api/results", resultsRoutes);
  app.use("/api/leaderboard", leaderboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
