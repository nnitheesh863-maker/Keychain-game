# Keychain-game

# G0015 – KEY CHAIN

> **Every Key Has a Secret. Every Lock Has an Order.**

A futuristic 2D dependency-puzzle adventure built with **HTML5 Canvas + Vanilla ES Modules** (mobile-first `9:16` gameplay stage) and a **Node.js + Express + Socket.IO + MongoDB** backend for explorer profiles, cloud-synced progress, and live leaderboards.

---

## Game Concept

In **KEY CHAIN**, collecting keys in arbitrary order fails. Every key, lock, power node, energy bridge, security terminal, and exit forms a directed dependency graph:

- **Follow the Sequence:** Keys glow **amber-gold** with an active **cyan** orbit when their prerequisites are met.
- **Wrong-Order Consequences:** Touching a **magenta** dependency-locked key or mechanism triggers a security feedback pulse, knockback, `-50` score penalty, and highlights the missing prerequisite in the live **Dependency Chain Visualizer**.
- **5 Handcrafted Vaults:** Progress from Easy tutorial corridors to Hard multi-branch master protocols with moving lasers, rotating energy beams, timed electric barriers, collapsing floor tiles, rotating security scanners, and FSM-driven AI sentinels.

---

## Five Playable Levels

| Level | Title | Difficulty | Environment | Core Dependency & Hazard Focus |
| --- | --- | --- | --- | --- |
| **01** | The First Key | Easy | Ancient Beginner Vault | Linear chain (`Key A → Lock A → Key B → Bridge → Key C → Exit`) with interactive tutorial |
| **02** | The Moving Vault | Easy | Neon Mechanical Vault | Moving laser barriers, rotating energy beam, timed corridor dashes |
| **03** | The Hidden Connection | Medium | Underground Energy Lab | Hidden wall compartment (`Lock A → Key B`), Power Node bridge, branching `Key C + Key D → Final Gate` |
| **04** | The Collapsing Chain | Medium | High-Security Unstable Vault | Dual parallel chains, collapsing floor tiles, timed electric barriers, AI Patrol/Alert Sentinel |
| **05** | The Master Key Protocol | Hard | Grand Master Vault | Full multi-lock protocol (`Key A→Lock A→Key B`, `Key C→Energy Core`, `Key B+Core→Key D→Terminal`, `Terminal+Key E→Master Lock→Exit`) |

---

## Controls

- **Desktop:** `WASD` or `Arrow Keys` to move, hold `Shift` to sprint, `Esc` or `P` to pause.
- **Mobile / Touch:** On-screen virtual joystick (left) + `SPRINT` button (right), plus expandable `Chain Map` drawer in the top HUD.

---

## Tech Stack

- **Frontend:** HTML5, CSS3 (Glassmorphism, responsive `9:16` portrait stage, safe-area insets, `prefers-reduced-motion`), Vanilla ES6 Modules, HTML5 Canvas 2D (`requestAnimationFrame` + delta-time + DPR scaling), Web Audio API synth SFX & music, Socket.IO Client.
- **Backend:** Node.js, Express.js, Socket.IO, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `zod` validation, `helmet`, `cors`, `express-rate-limit`.

---

## Project Folder Structure

```text
key-chain/
├── frontend/
│   ├── index.html
│   ├── pages/
│   │   ├── game.html
│   │   ├── leaderboard.html
│   │   └── profile.html
│   ├── css/
│   │   ├── main.css
│   │   ├── menu.css
│   │   ├── game.css
│   │   ├── hud.css
│   │   ├── animations.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── app.js
│   │   ├── config.js
│   │   ├── game/          (GameEngine, GameLoop, GameState, Player, InputManager, CollisionSystem, Camera, ParticleSystem, AnimationManager, AudioManager, Renderer)
│   │   ├── mechanics/     (DependencyEngine, KeyManager, LockManager, DoorManager, HazardManager, InventoryManager, ScoreManager)
│   │   ├── levels/        (LevelManager, Level1..Level5)
│   │   ├── ui/            (MainMenu, GameHUD, DependencyPanel, PauseMenu, VictoryScreen, GameOverScreen, MobileControls)
│   │   ├── services/      (api, socket, auth, progress)
│   │   └── utils/         (constants, helpers, storage)
│   └── assets/            (asset-manifest.json, icons/, sprites/, backgrounds/)
├── backend/
│   ├── package.json
│   ├── server.js
│   ├── app.js
│   ├── config/            (database.js, environment.js)
│   ├── models/            (Player.js, GameProgress.js, LevelResult.js, Leaderboard.js)
│   ├── routes/            (auth, player, progress, levels, results, leaderboard)
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── sockets/           (index.js, leaderboard.socket.js)
│   ├── validators/        (schemas.js)
│   ├── utils/             (errors.js, levelCatalog.js)
│   └── tests/             (api.test.js, levels.test.mjs)
├── README.md
├── vercel.json
├── .gitignore
└── .env.example
```

---

## Local Development Setup

### 1. Environment Variables
Copy `.env.example` into `backend/.env` and update values:
```bash
cp .env.example backend/.env
```
Key variables in `backend/.env`:
- `PORT=5000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/key_chain_db` (or your MongoDB Atlas SRV string)
- `JWT_SECRET=<random-64-char-secret>`
- `CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`

### 2. Backend Setup & Run
```bash
cd backend
npm install
npm run dev
```
The API and Socket.IO server listen on `http://localhost:5000` (`GET /api/health`).

### 3. Frontend Setup & Run
Serve `frontend/` over any static server on port `3000`:
```bash
npx serve frontend -l 3000
```
Open `http://localhost:3000`.
> **Offline / Guest Mode:** If the backend is stopped or unreachable, the game seamlessly runs in **Offline Guest Mode** using `localStorage` for progress, scores, and settings.

---

## Testing

Run the backend API + Socket.IO + MongoDB integration suite (uses `mongodb-memory-server`) and the 5-level graph + flood-fill solvability suite:

```bash
cd backend
npm test
node tests/levels.test.mjs
```

---

## Production Deployment

### Architecture Note
- **Frontend (`frontend/`)** is deployed on **Vercel** as a static HTML/CSS/JS site.
- **Backend (`backend/`)** runs on a persistent Node.js host (**Render** or **Railway**) because Vercel serverless functions do not support long-lived stateful **Socket.IO** WebSocket servers.

### Deploy Backend (Render or Railway)
1. Create a new Web Service pointing to the `backend` root directory.
2. Build command: `npm install`
3. Start command: `npm start`
4. Configure environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/key_chain_db?retryWrites=true&w=majority`
   - `JWT_SECRET=<strong-production-secret>`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`

### Deploy Frontend (Vercel)
1. Import the repository in Vercel and set **Root Directory** to `frontend` (or keep root with `vercel.json` clean URLs & headers).
2. Update `frontend/js/config.js` (or inject `window.__KEYCHAIN_CONFIG__`) with your Render/Railway backend URL:
   - `API_BASE_URL`: `https://your-backend.onrender.com/api`
   - `SOCKET_URL`: `https://your-backend.onrender.com`
3. Deploy!

---

## Future Improvements
- Daily seeded vault challenge mode with shared global seed.
- Custom vault level editor & shareable dependency graphs.
- WebGL bloom pass toggle for high-end devices.
