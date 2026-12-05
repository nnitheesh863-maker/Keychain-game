// ============================================================
// G0015 - KEY CHAIN | Level Registry & Graph Validator
// ============================================================

import { Level1 } from "./Level1.js";
import { Level2 } from "./Level2.js";
import { Level3 } from "./Level3.js";
import { Level4 } from "./Level4.js";
import { Level5 } from "./Level5.js";
import { DependencyEngine } from "../mechanics/DependencyEngine.js";

export class LevelManager {
  constructor() {
    this.levels = [Level1, Level2, Level3, Level4, Level5];
    for (const lvl of this.levels) {
      const engine = new DependencyEngine(lvl.dependencies);
      engine.validateGraph();
    }
  }

  count() {
    return this.levels.length;
  }

  getAll() {
    return this.levels;
  }

  getLevel(id) {
    const num = Number(id) || 1;
    return this.levels.find((l) => l.id === num) || this.levels[0];
  }
}
