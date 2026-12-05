import assert from "node:assert/strict";
import { LevelManager } from "../../frontend/js/levels/LevelManager.js";
import { DependencyEngine } from "../../frontend/js/mechanics/DependencyEngine.js";
import { KeyManager } from "../../frontend/js/mechanics/KeyManager.js";
import { LockManager } from "../../frontend/js/mechanics/LockManager.js";
import { DoorManager } from "../../frontend/js/mechanics/DoorManager.js";
import { HazardManager } from "../../frontend/js/mechanics/HazardManager.js";
import { InventoryManager } from "../../frontend/js/mechanics/InventoryManager.js";
import { ScoreManager } from "../../frontend/js/mechanics/ScoreManager.js";
import { CollisionSystem } from "../../frontend/js/game/CollisionSystem.js";
import { Player } from "../../frontend/js/game/Player.js";
import { GameState } from "../../frontend/js/game/GameState.js";
import { GAME_STATES, NODE_STATES } from "../../frontend/js/utils/constants.js";

const levels = new LevelManager();

// 1. Test GameState transitions
const state = new GameState();
state.setStatus(GAME_STATES.PLAYING);
assert.equal(state.status, GAME_STATES.PLAYING);
state.setStatus(GAME_STATES.PAUSED);
assert.equal(state.status, GAME_STATES.PAUSED);
state.setStatus(GAME_STATES.PLAYING);

// 2. Test Level 1 full gameplay sequence + wrong-order rejection
const lvl1 = levels.getLevel(1);
const dep = new DependencyEngine(lvl1.dependencies);
const keys = new KeyManager(lvl1.keys);
const locks = new LockManager(lvl1.locks);
const doors = new DoorManager(lvl1.doors, lvl1.bridges, lvl1.exit);
const inventory = new InventoryManager();
const scoreMgr = new ScoreManager();
const collision = new CollisionSystem(450, 800, 18);
const player = new Player(lvl1.spawn.x, lvl1.spawn.y);

// Move player with sprint and verify velocity & bounds clamping
for (let i = 0; i < 15; i++) {
  player.update(1 / 60, { x: -1, y: -0.5, sprinting: true });
  collision.resolveCircle(player, [...lvl1.walls, ...doors.getSolidRects()]);
}
assert.ok(player.x < lvl1.spawn.x, "Player should move left");
assert.equal(player.animState, "run", "Player should enter run animation when sprinting");

// Wrong-order test: attempt Key B before Lock A
assert.equal(dep.getNodeState("KEY_B"), NODE_STATES.LOCKED);
const wrongCheck = dep.canInteract("KEY_B", true);
assert.equal(wrongCheck.ok, false, "Key B must be blocked before Lock A");
assert.ok(wrongCheck.reason.includes("Lock A"));
scoreMgr.awardKey(); // 150
scoreMgr.applyWrongOrderPenalty(); // -50 -> 100
assert.equal(scoreMgr.score, 100);
assert.equal(dep.activeBlockerId, "LOCK_A");

// Reset scoreMgr and execute valid Level 1 dependency chain
scoreMgr.reset();
assert.equal(dep.complete("KEY_A").ok, true);
keys.markCollected("KEY_A");
inventory.addKey(keys.keys.find((k) => k.id === "KEY_A"));
scoreMgr.awardKey();
