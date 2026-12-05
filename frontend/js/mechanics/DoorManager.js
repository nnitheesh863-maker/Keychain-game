// ============================================================
// G0015 - KEY CHAIN | Vault Doors, Bridges & Exit Manager
// ============================================================

import { distance } from "../utils/helpers.js";

export class DoorManager {
  constructor(doors = [], bridges = [], exit = null) {
    this.doors = [];
    this.bridges = [];
    this.exit = null;
    this.reset(doors, bridges, exit);
  }

  reset(doors = [], bridges = [], exit = null) {
    this.doors = doors.map((d) => ({
      id: d.id,
      label: d.label || "Vault Door",
      x: d.x,
      y: d.y,
      w: d.w,
      h: d.h,
      unlockedBy: d.unlockedBy || null,
      open: false,
      openProgress: 0, // 0 = closed, 1 = open
      isHiddenWall: Boolean(d.isHiddenWall),
    }));

    this.bridges = bridges.map((b) => ({
      id: b.id,
      label: b.label || "Energy Bridge",
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      activatedBy: b.activatedBy || null,
      active: false,
      activationProgress: 0,
    }));

    this.exit = exit
      ? {
          id: exit.id || "EXIT",
          label: exit.label || "Vault Exit",
          x: exit.x,
          y: exit.y,
          radius: exit.radius || 24,
          open: false,
          openAnim: 0,
          pulse: 0,
        }
      : null;
  }

  syncWithDependencies(dependencyEngine) {
    const newlyOpened = [];
    for (const door of this.doors) {
      const shouldOpen = door.unlockedBy
        ? dependencyEngine.isCompleted(door.unlockedBy)
        : false;
      if (shouldOpen && !door.open) {
        door.open = true;
        newlyOpened.push({ type: "door", item: door });
      }
    }
