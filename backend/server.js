const http = require("http");
const env = require("./config/environment");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const { createApp } = require("./app");
const { initSocketServer } = require("./sockets");

async function startServer() {
  await connectDatabase(env.MONGODB_URI);

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = initSocketServer(httpServer);
  app.set("io", io);

  httpServer.listen(env.PORT, () => {
    console.log(
      `[KEY CHAIN API] Listening on port ${env.PORT} (${env.NODE_ENV})`,
    );
  });

  const shutdown = async (signal) => {
    console.log(`[KEY CHAIN API] Received ${signal}, shutting down cleanly...`);
    io.close();
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((err) => {
  console.error("[KEY CHAIN API] Startup failed:", err);
  process.exit(1);
});
