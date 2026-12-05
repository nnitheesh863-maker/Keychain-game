// Automated Solvability & Reachability Verifier for Levels 1-5
import assert from "node:assert/strict";
import { LevelManager } from "../../frontend/js/levels/LevelManager.js";
import { DependencyEngine } from "../../frontend/js/mechanics/DependencyEngine.js";
import { CollisionSystem } from "../../frontend/js/game/CollisionSystem.js";
import { DoorManager } from "../../frontend/js/mechanics/DoorManager.js";

const CELL = 10;
const COLS = 45;
const ROWS = 80;
const PLAYER_R = 13;

function isWalkable(cx, cy, collision, solids) {
  const probe = { x: cx, y: cy, radius: PLAYER_R };
  const beforeX = probe.x;
  const beforeY = probe.y;
  collision.resolveCircle(probe, solids);
  return Math.hypot(probe.x - beforeX, probe.y - beforeY) < 4.5;
}

function findReachableCells(startX, startY, collision, solids) {
  const startC = Math.round(startX / CELL);
  const startR = Math.round(startY / CELL);
  const visited = new Set([`${startC},${startR}`]);
  const queue = [[startC, startR]];

  while (queue.length > 0) {
    const [c, r] = queue.shift();
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 2 || nc >= COLS - 2 || nr < 2 || nr >= ROWS - 2) continue;
      const key = `${nc},${nr}`;
      if (visited.has(key)) continue;
      if (isWalkable(nc * CELL, nr * CELL, collision, solids)) {
        visited.add(key);
        queue.push([nc, nr]);
      }
    }
  }
  return visited;
}

function canReachPoint(visited, x, y) {
  const c = Math.round(x / CELL);
  const r = Math.round(y / CELL);
  for (let dc = -2; dc <= 2; dc++) {
    for (let dr = -2; dr <= 2; dr++) {
      if (visited.has(`${c + dc},${r + dr}`)) return true;
    }
  }
  return false;
}

const manager = new LevelManager();
assert.equal(manager.count(), 5, "Must have exactly 5 levels");

for (const level of manager.getAll()) {
  const dep = new DependencyEngine(level.dependencies);
  assert.ok(dep.validateGraph(), `Level ${level.id} dependency graph invalid`);

  const doorMgr = new DoorManager(level.doors, level.bridges, level.exit);
  const collision = new CollisionSystem(450, 800, 18);

  const posMap = new Map();
  for (const k of level.keys) posMap.set(k.id, { x: k.x, y: k.y });
  for (const l of level.locks) posMap.set(l.id, { x: l.x, y: l.y });
  posMap.set(level.exit.id, { x: level.exit.x, y: level.exit.y });

  let safety = 0;
  while (!dep.isCompleted(level.exit.id) && safety < 30) {
    safety += 1;
    doorMgr.syncWithDependencies(dep);
    for (const d of doorMgr.doors) if (d.open) d.openProgress = 1;
    for (const b of doorMgr.bridges) if (b.active) b.activationProgress = 1;

    const solids = [...level.walls, ...doorMgr.getSolidRects()];
    const visited = findReachableCells(level.spawn.x, level.spawn.y, collision, solids);

    const available = dep.getAvailableNodes();
    const reachableAvail = available.find((n) => {
      const p = posMap.get(n.id);
      return p && canReachPoint(visited, p.x, p.y);
    });

    assert.ok(
      reachableAvail,
      `Level ${level.id} stalled! Available=${available.map((a) => a.id).join(",")} completed=${Array.from(dep.completed).join(",")}`,
    );

    const res = dep.complete(reachableAvail.id);
    assert.ok(res.ok, `Failed completing ${reachableAvail.id} in Level ${level.id}`);
  }

  assert.ok(
    dep.isCompleted(level.exit.id),
    `Level ${level.id} did not reach EXIT`,
  );
  console.log(`PASS: Level ${level.id} (${level.name}) verified solvable & reachable`);
}

console.log("ALL 5 LEVELS SOLVABILITY VERIFIED");
