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

    for (const bridge of this.bridges) {
      const shouldActivate = bridge.activatedBy
        ? dependencyEngine.isCompleted(bridge.activatedBy)
        : false;
      if (shouldActivate && !bridge.active) {
        bridge.active = true;
        newlyOpened.push({ type: "bridge", item: bridge });
      }
    }

    if (this.exit) {
      const ready = dependencyEngine.arePrerequisitesMet(this.exit.id);
      if (ready && !this.exit.open) {
        this.exit.open = true;
        newlyOpened.push({ type: "exit", item: this.exit });
      }
    }

    return newlyOpened;
  }

  update(dt) {
    for (const door of this.doors) {
      if (door.open && door.openProgress < 1) {
        door.openProgress = Math.min(1, door.openProgress + dt * 2.5);
      }
    }

    for (const bridge of this.bridges) {
      if (bridge.active && bridge.activationProgress < 1) {
        bridge.activationProgress = Math.min(1, bridge.activationProgress + dt * 2.8);
      }
    }

    if (this.exit) {
      this.exit.pulse += dt * 3.0;
      if (this.exit.open && this.exit.openAnim < 1) {
        this.exit.openAnim = Math.min(1, this.exit.openAnim + dt * 2.0);
      }
    }
  }

  getSolidRects() {
    const solids = [];
    for (const door of this.doors) {
      if (!door.open || door.openProgress < 0.72) {
        solids.push(door);
      }
    }
    // Inactive energy bridges act as impassable chasm barriers until activated
    for (const bridge of this.bridges) {
      if (!bridge.active || bridge.activationProgress < 0.7) {
        solids.push(bridge);
      }
    }
    return solids;
  }

  isPlayerAtExit(player) {
    if (!this.exit) return false;
    return distance(player.x, player.y, this.exit.x, this.exit.y) <=
      player.radius + this.exit.radius - 2;
  }
}
