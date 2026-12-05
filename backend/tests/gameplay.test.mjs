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
assert.equal(inventory.hasKey("KEY_A"), true);

assert.equal(dep.complete("LOCK_A").ok, true);
locks.unlock("LOCK_A");
scoreMgr.awardLock();
const opened1 = doors.syncWithDependencies(dep);
assert.ok(opened1.some((o) => o.type === "door" && o.item.id === "DOOR_1"));

assert.equal(dep.complete("KEY_B").ok, true);
keys.markCollected("KEY_B");
scoreMgr.awardKey();
const opened2 = doors.syncWithDependencies(dep);
assert.ok(opened2.some((o) => o.type === "bridge" && o.item.id === "BRIDGE_1"));

assert.equal(dep.complete("KEY_C").ok, true);
keys.markCollected("KEY_C");
scoreMgr.awardKey();
const opened3 = doors.syncWithDependencies(dep);
assert.ok(opened3.some((o) => o.type === "exit"));

assert.equal(dep.complete("EXIT").ok, true);
const summary = scoreMgr.finalizeLevel(62, lvl1.timeLimit);
assert.equal(summary.stars, 3, "Clean fast clear should earn 3 stars");
assert.ok(summary.score > 1000, "Score should include keys, lock, time & clean bonuses");
console.log("PASS: Level 1 gameplay mechanics, wrong-order rejection, doors/bridges & scoring");

// 3. Test HazardManager (lasers, rotating beams, timed barriers, sentinels, collapsing tiles, scanners)
const lvl5 = levels.getLevel(5);
const hazards = new HazardManager(lvl5.hazards);
const p5 = new Player(lvl5.spawn.x, lvl5.spawn.y);
for (let i = 0; i < 60; i++) {
  hazards.update(1 / 30, p5);
}
const sentinel = hazards.hazards.find((h) => h.type === "sentinel");
assert.ok(sentinel, "Level 5 must have an AI sentinel");
assert.ok(["PATROL", "ALERT", "RETURN"].includes(sentinel.aiState));

// Test player damage & invulnerability frames
const damaged1 = p5.takeDamage(p5.x + 20, p5.y);
assert.equal(damaged1, true);
assert.equal(p5.health, 2);
assert.equal(p5.animState, "damage");
const damagedDuringIframes = p5.takeDamage(p5.x + 20, p5.y);
assert.equal(damagedDuringIframes, false, "Invulnerability frames should prevent double-hit");

// Test collapsing tile state progression
const tile = hazards.hazards.find((h) => h.type === "collapsing_tile");
assert.ok(tile);
const tilePlayer = new Player(tile.x + tile.w / 2, tile.y + tile.h / 2);
hazards.update(0.05, tilePlayer);
assert.equal(tile.tileState, "cracking");
hazards.update(1.0, tilePlayer);
assert.equal(tile.tileState, "collapsed");
const hitCollapsed = hazards.update(0.05, tilePlayer);
assert.ok(hitCollapsed, "Standing on collapsed tile should trigger hazard hit");
console.log("PASS: Hazard systems, sentinel FSM, collapsing tiles, and player damage/i-frames");

console.log("ALL GAMEPLAY SIMULATION TESTS PASSED");
