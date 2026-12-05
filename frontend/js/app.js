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
