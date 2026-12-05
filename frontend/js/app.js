// ============================================================
// G0015 - KEY CHAIN | Frontend Page Bootstrapper
// ============================================================

import { GAME_STATES } from "./utils/constants.js";
import { escapeHtml } from "./utils/helpers.js";
import { LevelManager } from "./levels/LevelManager.js";
import { GameEngine } from "./game/GameEngine.js";
import { sharedAudio } from "./game/AudioManager.js";
import { MainMenu } from "./ui/MainMenu.js";
import { GameHUD } from "./ui/GameHUD.js";
import { DependencyPanel } from "./ui/DependencyPanel.js";
import { PauseMenu } from "./ui/PauseMenu.js";
import { VictoryScreen } from "./ui/VictoryScreen.js";
import { GameOverScreen } from "./ui/GameOverScreen.js";
import { MobileControls } from "./ui/MobileControls.js";
import { progressService } from "./services/progress.js";
import { authService } from "./services/auth.js";
import { apiRequest, checkBackendHealth } from "./services/api.js";
import { socketService } from "./services/socket.js";

const page = document.body.dataset.page;

if (page === "menu") {
  const menu = new MainMenu();
  menu.init();
} else if (page === "game") {
  initGamePage();
} else if (page === "leaderboard") {
  initLeaderboardPage();
} else if (page === "profile") {
  initProfilePage();
}

function initGamePage() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;

  const params = new URLSearchParams(window.location.search);
  const requested = Number(params.get("level")) || progressService.getSelectedLevel() || 1;
  const localProg = progressService.getLocalProgress();
  const levelId = localProg.unlockedLevels.includes(requested) ? requested : 1;

  const levelManager = new LevelManager();
  const hud = new GameHUD({
    levelTitle: document.getElementById("hudLevelTitle"),
    difficulty: document.getElementById("hudDifficulty"),
    timer: document.getElementById("hudTimer"),
    score: document.getElementById("hudScore"),
    health: document.getElementById("hudHealth"),
    inventory: document.getElementById("hudInventory"),
    toast: document.getElementById("hudToast"),
    tutorial: document.getElementById("tutorialBanner"),
  });

  const depPanel = new DependencyPanel([
    document.getElementById("desktopDepPanel"),
    document.getElementById("mobileDepDrawer"),
  ]);

  const pauseMenu = new PauseMenu(document.getElementById("pauseOverlay"), {
    resume: document.getElementById("resumeBtn"),
    restart: document.getElementById("pauseRestartBtn"),
    sfx: document.getElementById("pauseSfxBtn"),
    music: document.getElementById("pauseMusicBtn"),
    menu: document.getElementById("pauseMenuBtn"),
  });

  const victoryScreen = new VictoryScreen(document.getElementById("victoryOverlay"), {
    title: document.getElementById("victoryTitle"),
    subtitle: document.getElementById("victorySubtitle"),
    stars: document.getElementById("victoryStars"),
    score: document.getElementById("victoryScore"),
    time: document.getElementById("victoryTime"),
    keys: document.getElementById("victoryKeys"),
    nextBtn: document.getElementById("victoryNextBtn"),
    replayBtn: document.getElementById("victoryReplayBtn"),
    menuBtn: document.getElementById("victoryMenuBtn"),
  });

  const gameOverScreen = new GameOverScreen(document.getElementById("gameOverOverlay"), {
    reason: document.getElementById("gameOverReason"),
    score: document.getElementById("gameOverScore"),
    restartBtn: document.getElementById("gameOverRestartBtn"),
    menuBtn: document.getElementById("gameOverMenuBtn"),
  });

  const player = authService.getCachedPlayer();
  socketService.connect({ username: player.username, levelId });

  const engine = new GameEngine(canvas, levelManager, {
    onDependencyUpdate: (nodes) => depPanel.render(nodes),
    onTutorialUpdate: (text) => hud.showTutorial(text),
    onToast: (msg, kind) => hud.showToast(msg, kind),
    onLevelComplete: async (result) => {
      await progressService.recordLevelCompletion(result);
      victoryScreen.show(result, result.levelId >= levelManager.count(), {
        onNextLevel: (nextId) => {
          progressService.setSelectedLevel(nextId);
          engine.loadLevel(nextId);
          hud.bind(engine);
        },
        onReplay: () => {
          engine.restart();
          hud.bind(engine);
        },
        onMenu: () => {
          window.location.href = "../index.html";
        },
        onLeaderboard: () => {
          window.location.href = "leaderboard.html";
        },
      });
    },
    onGameOver: (info) => {
      gameOverScreen.show(info, {
        onRestart: () => {
          engine.restart();
          hud.bind(engine);
        },
        onMenu: () => {
          window.location.href = "../index.html";
        },
      });
    },
  });

  new MobileControls(
    document.getElementById("joystickZone"),
    document.getElementById("joystickKnob"),
    document.getElementById("sprintBtn"),
    engine.input,
  );

  pauseMenu.bind(engine, () => {
    window.location.href = "../index.html";
  });

  engine.state.on("statusChanged", (status) => {
    if (status === GAME_STATES.PAUSED) {
      pauseMenu.show();
    } else if (status === GAME_STATES.PLAYING) {
      pauseMenu.hide();
      victoryScreen.hide();
      gameOverScreen.hide();
    }
  });

  document.getElementById("hudPauseBtn")?.addEventListener("click", () => {
    sharedAudio.unlock();
    sharedAudio.playButton();
    if (engine.state.status === GAME_STATES.PLAYING) engine.pause();
    else if (engine.state.status === GAME_STATES.PAUSED) engine.resume();
  });

  const depToggle = document.getElementById("depToggleBtn");
  const depDrawer = document.getElementById("mobileDepDrawer");
  depToggle?.addEventListener("click", () => {
    sharedAudio.playButton();
    const open = depDrawer.classList.toggle("open");
    depToggle.setAttribute("aria-expanded", String(open));
  });

  // Unlock WebAudio on first user gesture
  const unlockOnce = () => {
    sharedAudio.unlock();
    if (sharedAudio.musicEnabled) sharedAudio.startMusic();
    window.removeEventListener("pointerdown", unlockOnce);
    window.removeEventListener("keydown", unlockOnce);
  };
  window.addEventListener("pointerdown", unlockOnce);
  window.addEventListener("keydown", unlockOnce);

  window.addEventListener("resize", () => engine.renderer.resize());
  window.addEventListener("beforeunload", () => engine.destroy());

  engine.loadLevel(levelId);
  hud.bind(engine);
}

async function initLeaderboardPage() {
  const tbody = document.getElementById("leaderboardBody");
  const statusPill = document.getElementById("liveStatusPill");
  const onlineCountEl = document.getElementById("onlinePlayersCount");

  const renderRows = (rows) => {
    if (!tbody) return;
    if (!rows || rows.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="4" style="text-align:center;color:var(--text-secondary)">No vault records yet. Clear a level to claim #1!</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map(
        (row, idx) => `
      <tr>
        <td><span class="rank-pill ${idx < 3 ? `rank-${idx + 1}` : ""}">${idx + 1}</span></td>
        <td><strong>${escapeHtml(row.username)}</strong></td>
        <td>Vault 0${Number(row.highestLevel) || 1}</td>
        <td class="tabular" style="color:var(--gold-highlight);font-weight:700">${Number(row.totalScore) || 0}</td>
      </tr>
    `,
      )
      .join("");
  };

  const health = await checkBackendHealth();
  if (!health.online) {
    if (statusPill) {
      statusPill.className = "status-pill offline";
      statusPill.innerHTML = '<span class="dot"></span><span>Offline Snapshot</span>';
    }
    const local = progressService.getLocalProgress();
    const player = authService.getCachedPlayer();
    renderRows([
      {
        username: `${player.username} (Local)`,
        highestLevel: local.highestLevel,
        totalScore: local.totalScore,
      },
    ]);
    return;
  }

  try {
    const res = await apiRequest("/leaderboard/top");
    renderRows(res.data?.leaderboard || []);
  } catch {
    renderRows([]);
  }

  const player = authService.getCachedPlayer();
  socketService.connect({ username: player.username });
  socketService.on("connection", ({ connected }) => {
    if (statusPill) {
      statusPill.className = `status-pill ${connected ? "online" : "offline"}`;
      statusPill.innerHTML = `<span class="dot"></span><span>${connected ? "Live Socket.IO Sync" : "REST Sync"}</span>`;
    }
    if (connected) socketService.subscribeLeaderboard();
  });
  socketService.on("player:online", (data) => {
    if (onlineCountEl && typeof data?.count === "number") {
      onlineCountEl.textContent = `${data.count} Online`;
    }
  });
  socketService.on("leaderboard:update", (data) => {
    if (Array.isArray(data?.leaderboard)) {
      renderRows(data.leaderboard);
    }
  });
}

async function initProfilePage() {
  const authPanel = document.getElementById("authFormsPanel");
  const profilePanel = document.getElementById("signedInProfilePanel");
  const msgEl = document.getElementById("profileFeedback");
  const historyBody = document.getElementById("historyBody");

  const showMsg = (text, kind) => {
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.className = `feedback-msg show ${kind}`;
  };

  const renderHistory = (items) => {
    if (!historyBody) return;
    if (!items || items.length === 0) {
      historyBody.innerHTML =
        '<tr><td colspan="4" style="color:var(--text-secondary)">No completed vault runs recorded yet.</td></tr>';
      return;
    }
    historyBody.innerHTML = items
      .slice(0, 10)
      .map(
        (r) => `
      <tr>
        <td>Level ${r.levelId}</td>
        <td class="tabular">${r.score}</td>
        <td class="tabular">${Number(r.completionTime).toFixed(1)}s</td>
        <td style="color:var(--gold-highlight)">${"★".repeat(r.stars || 1)}</td>
      </tr>
    `,
      )
      .join("");
  };

  const refreshView = async () => {
    const authed = authService.isAuthenticated();
    if (!authed) {
      authPanel.style.display = "grid";
      profilePanel.style.display = "none";
      renderHistory(progressService.getLocalHistory());
      return;
    }

    const me = await authService.fetchMe();
    if (!me) {
      authPanel.style.display = "grid";
      profilePanel.style.display = "none";
      renderHistory(progressService.getLocalHistory());
      return;
    }

    authPanel.style.display = "none";
    profilePanel.style.display = "flex";
    document.getElementById("profileUsernameDisplay").textContent = me.username;
    document.getElementById("profileEmailDisplay").textContent = me.email;
    document.getElementById("editUsernameInput").value = me.username;

    try {
      const histRes = await apiRequest("/results/history");
      renderHistory(histRes.data?.results || []);
    } catch {
      renderHistory(progressService.getLocalHistory());
    }
  };

  document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      await authService.login({ email, password });
      await progressService.syncFromServer();
      showMsg("Signed in! Vault progress synced.", "success");
      await refreshView();
    } catch (err) {
      showMsg(err.message || "Sign-in failed.", "error");
    }
  });

  document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const username = document.getElementById("regUsername").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const password = document.getElementById("regPassword").value;
      await authService.register({ username, email, password });
      await progressService.syncFromServer();
      showMsg("Explorer profile created!", "success");
      await refreshView();
    } catch (err) {
      showMsg(err.message || "Registration failed.", "error");
    }
  });

  document.getElementById("updateProfileForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const username = document.getElementById("editUsernameInput").value.trim();
      await authService.updateProfile({ username });
      showMsg("Callsign updated.", "success");
      await refreshView();
    } catch (err) {
      showMsg(err.message || "Could not update profile.", "error");
    }
  });

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    authService.logout();
    showMsg("Signed out. Switched to local guest profile.", "success");
    refreshView();
  });

  await refreshView();
}
