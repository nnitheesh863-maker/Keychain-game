// ============================================================
// G0015 - KEY CHAIN | Circle-vs-AABB Sliding Collision System
// ============================================================

import { clamp } from "../utils/helpers.js";

export class CollisionSystem {
  constructor(worldWidth, worldHeight, margin = 18) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.margin = margin;
  }

  /**
   * Resolves circle position against world bounds and solid wall/door rectangles
   * with smooth wall-sliding so the player never snags on corners.
   */
  resolveCircle(entity, solids = []) {
    const r = entity.radius;
    entity.x = clamp(entity.x, this.margin + r, this.worldWidth - this.margin - r);
    entity.y = clamp(entity.y, this.margin + r, this.worldHeight - this.margin - r);

    // Two passes eliminate corner jitter when touching perpendicular walls
    for (let pass = 0; pass < 2; pass++) {
      for (const rect of solids) {
        const closestX = clamp(entity.x, rect.x, rect.x + rect.w);
        const closestY = clamp(entity.y, rect.y, rect.y + rect.h);
        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < r * r) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = r - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            // Center is inside rect; push out along shortest axis
            const leftPen = entity.x - rect.x;
            const rightPen = rect.x + rect.w - entity.x;
            const topPen = entity.y - rect.y;
            const bottomPen = rect.y + rect.h - entity.y;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) entity.x = rect.x - r;
            else if (minPen === rightPen) entity.x = rect.x + rect.w + r;
            else if (minPen === topPen) entity.y = rect.y - r;
            else entity.y = rect.y + rect.h + r;
          }
        }
      }
    }

    entity.x = clamp(entity.x, this.margin + r, this.worldWidth - this.margin - r);
    entity.y = clamp(entity.y, this.margin + r, this.worldHeight - this.margin - r);
  }
}
