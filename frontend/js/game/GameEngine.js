// ============================================================
// G0015 - KEY CHAIN | Core Game Engine
// ============================================================

import { CONFIG } from "../config.js";
import { GAME_STATES, PALETTE } from "../utils/constants.js";
import { GameState } from "./GameState.js";
import { InputManager } from "./InputManager.js";
import { CollisionSystem } from "./CollisionSystem.js";
import { Camera } from "./Camera.js";
import { ParticleSystem } from "./ParticleSystem.js";
import { AnimationManager } from "./AnimationManager.js";
import { sharedAudio } from "./AudioManager.js";
import { Player } from "./Player.js";
import { Renderer } from "./Renderer.js";
import { GameLoop } from "./GameLoop.js";
import { DependencyEngine } from "../mechanics/DependencyEngine.js";
import { KeyManager } from "../mechanics/KeyManager.js";
import { LockManager } from "../mechanics/LockManager.js";
import { DoorManager } from "../mechanics/DoorManager.js";
import { HazardManager } from "../mechanics/HazardManager.js";
import { InventoryManager } from "../mechanics/InventoryManager.js";
import { ScoreManager } from "../mechanics/ScoreManager.js";

export class GameEngine {
  constructor(canvas, levelManager, callbacks = {}) {
    this.canvas = canvas;
    this.levelManager = levelManager;
    this.callbacks = callbacks;

    this.state = new GameState();
    this.input = new InputManager();
    this.collision = new CollisionSystem(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
    this.camera = new Camera();
    this.particles = new ParticleSystem(220, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
    this.animations = new AnimationManager();
    this.player = new Player();
    this.renderer = new Renderer(canvas, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
    this.inventory = new InventoryManager();
    this.scoreManager = new ScoreManager();

    this.dependencyEngine = new DependencyEngine();
    this.keyManager = new KeyManager();
    this.lockManager = new LockManager();
    this.doorManager = new DoorManager();
    this.hazardManager = new HazardManager();

    this.currentLevel = null;
    this.timeElapsed = 0;
    this.levelElapsed = 0;
    this.tutorialStep = 0;
    this.endDelayTimer = 0;
    this.pendingEndResult = null;

    this.input.onPause(() => {
      if (this.state.status === GAME_STATES.PLAYING) {
        this.pause();
      } else if (this.state.status === GAME_STATES.PAUSED) {
        this.resume();
      }
    });

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render(),
    );
  }

  loadLevel(levelId) {
    this.state.setStatus(GAME_STATES.LOADING);
    const level = this.levelManager.getLevel(levelId);
    this.currentLevel = level;
    this.state.levelId = level.id;
    this.levelElapsed = 0;
    this.tutorialStep = 0;
    this.endDelayTimer = 0;
    this.pendingEndResult = null;

    this.inventory.reset();
    this.scoreManager.reset();
    this.player.reset(level.spawn.x, level.spawn.y, 3);
    this.dependencyEngine = new DependencyEngine(level.dependencies);
    this.dependencyEngine.validateGraph();
    this.keyManager.reset(level.keys);
    this.lockManager.reset(level.locks);
    this.doorManager.reset(level.doors, level.bridges, level.exit);
    this.hazardManager.reset(level.hazards);

    this.state.setScore(0);
    this.state.setHealth(this.player.health, this.player.maxHealth);
    this.state.setTime(level.timeLimit, level.timeLimit);

    this._notifyDependencyChange();
    this._notifyTutorial();

    this.state.setStatus(GAME_STATES.PLAYING);
    this.loop.start();
    if (sharedAudio.musicEnabled) {
      sharedAudio.startMusic();
    }
  }

  pause() {
    if (this.state.status !== GAME_STATES.PLAYING) return;
    this.state.setStatus(GAME_STATES.PAUSED);
  }

  resume() {
    if (this.state.status !== GAME_STATES.PAUSED) return;
    this.state.setStatus(GAME_STATES.PLAYING);
  }

  restart() {
    if (this.currentLevel) {
      this.loadLevel(this.currentLevel.id);
    }
  }

  update(dt) {
    this.timeElapsed += dt;
    this.camera.update(dt);
    this.particles.update(dt);
    this.animations.update(dt);

    if (
      this.state.status === GAME_STATES.LEVEL_COMPLETED ||
      this.state.status === GAME_STATES.GAME_OVER ||
      this.state.status === GAME_STATES.GAME_COMPLETED
    ) {
      return;
    }

    if (this.state.status !== GAME_STATES.PLAYING) {
      return;
    }

    // Countdown timer
    this.levelElapsed += dt;
    const remaining = Math.max(0, this.currentLevel.timeLimit - this.levelElapsed);
    this.state.setTime(remaining, this.currentLevel.timeLimit);
    if (remaining <= 0) {
      this._triggerDefeat("Vault lockdown timer expired.");
      return;
    }

    // Player movement + solid collision
    const move = this.input.getMovement();
    this.player.update(dt, move);
    const solids = [
      ...this.currentLevel.walls,
      ...this.doorManager.getSolidRects(),
    ];
    this.collision.resolveCircle(this.player, solids);

    // Update systems
    this.dependencyEngine.update(dt);
    this.doorManager.update(dt);

    // Key interaction check
    const touchingKey = this.keyManager.update(dt, this.player, this.dependencyEngine);
    if (touchingKey) {
      this._handleKeyTouch(touchingKey);
    }

    // Lock / Mechanism interaction check
    const touchingLock = this.lockManager.update(dt, this.player);
    if (touchingLock) {
      this._handleLockTouch(touchingLock);
    }

    // Hazard collision check
    const hitHazard = this.hazardManager.update(dt, this.player);
    if (hitHazard) {
      this._handleHazardHit(hitHazard);
    }

    // Exit portal check
    if (this.doorManager.isPlayerAtExit(this.player)) {
      this._handleExitTouch();
    }
  }

  _handleKeyTouch(key) {
    const check = this.dependencyEngine.canInteract(key.id, true);
    if (!check.ok) {
      if (this.player.triggerWrongKey(key.x, key.y)) {
        this.keyManager.triggerWrongFeedback(key.id);
        this.scoreManager.applyWrongOrderPenalty();
        this.state.setScore(this.scoreManager.score);
        this.camera.shake(4, 0.18);
        this.particles.burst(key.x, key.y, PALETTE.CORAL, 12, 110);
        this.animations.spawnRing(key.x, key.y, PALETTE.CORAL, 36, 0.35);
        sharedAudio.playWrongKey();
        this._toast(check.reason, "warn");
        this._notifyDependencyChange();
      }
      return;
    }

    this.dependencyEngine.complete(key.id);
    this.keyManager.markCollected(key.id);
