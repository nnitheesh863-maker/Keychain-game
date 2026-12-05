const assert = require("assert");
const http = require("http");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { io: ioClient } = require("socket.io-client");

const { connectDatabase, disconnectDatabase } = require("../config/database");
const { createApp } = require("../app");
const { initSocketServer } = require("../sockets");

async function runTests() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();

  await connectDatabase(uri);
  const app = createApp();
  const httpServer = http.createServer(app);
  const io = initSocketServer(httpServer);
  app.set("io", io);

  await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const { port } = httpServer.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    const health = await request(app).get("/api/health").expect(200);
    assert.strictEqual(health.body.status, "ok");
    assert.strictEqual(health.body.database, "connected");
    console.log("PASS: GET /api/health");

    // 2. Levels catalog
    const levelsRes = await request(app).get("/api/levels").expect(200);
    assert.strictEqual(levelsRes.body.data.levels.length, 5);
    const lvl5Res = await request(app).get("/api/levels/5").expect(200);
    assert.strictEqual(lvl5Res.body.data.level.difficulty, "Hard");
    await request(app).get("/api/levels/99").expect(404);
    console.log("PASS: GET /api/levels & /api/levels/:levelId");

    // 3. Auth register, duplicate rejection, login, me
    const reg = await request(app)
      .post("/api/auth/register")
      .send({
        username: "NovaKeeper",
        email: "nova@vault.io",
        password: "Password123!",
      })
      .expect(201);

    const token = reg.body.data.token;
    assert.ok(token);
    assert.strictEqual(reg.body.data.player.username, "NovaKeeper");
    assert.strictEqual(reg.body.data.player.passwordHash, undefined);

    // Duplicate email rejected
    await request(app)
      .post("/api/auth/register")
      .send({
        username: "AnotherUser",
        email: "nova@vault.io",
        password: "Password123!",
      })
      .expect(409);

    // Invalid registration rejected
    await request(app)
      .post("/api/auth/register")
      .send({ username: "x", email: "bad", password: "1" })
      .expect(400);

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "nova@vault.io", password: "Password123!" })
      .expect(200);
    assert.ok(loginRes.body.data.token);

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    assert.strictEqual(meRes.body.data.player.email, "nova@vault.io");
    console.log("PASS: Auth register/login/me + duplicate & validation checks");

    // 4. Player profile GET & PUT
    const profRes = await request(app)
      .put("/api/player/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ username: "PrimeKeeper" })
      .expect(200);
    assert.strictEqual(profRes.body.data.player.username, "PrimeKeeper");
    console.log("PASS: Player profile GET & PUT");

    // 5. Progress GET & PUT
    const progGet = await request(app)
      .get("/api/progress")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    assert.deepStrictEqual(progGet.body.data.progress.unlockedLevels, [1]);

    const progPut = await request(app)
      .put("/api/progress")
      .set("Authorization", `Bearer ${token}`)
      .send({
        unlockedLevels: [1, 2],
        completedLevels: [1],
        highestLevel: 2,
      })
      .expect(200);
    assert.strictEqual(progPut.body.data.progress.highestLevel, 2);
    console.log("PASS: Progress GET & PUT");

    // 6. Results submission + server-side anti-tamper rejection
    await request(app)
