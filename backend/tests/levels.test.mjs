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
