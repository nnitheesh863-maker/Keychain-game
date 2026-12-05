// ============================================================
// G0015 - KEY CHAIN | Hazard & AI Sentinel Manager
// ============================================================

import {
  circleRectIntersects,
  distance,
  pointToSegmentDistance,
} from "../utils/helpers.js";

export class HazardManager {
  constructor(hazards = []) {
    this.hazards = [];
    this.reset(hazards);
  }

  reset(hazards = []) {
    this.hazards = hazards.map((h) => {
      if (h.type === "moving_laser") {
        return {
          ...h,
          t: h.phase || 0,
          x: h.x1,
          y: h.y1,
          active: true,
        };
      }
      if (h.type === "rotating_beam") {
        return {
          ...h,
          angle: h.startAngle || 0,
          active: true,
        };
      }
      if (h.type === "timed_barrier") {
        return {
          ...h,
          timer: h.offset || 0,
          state: "off", // 'off' | 'warning' | 'active'
          active: false,
        };
      }
      if (h.type === "sentinel") {
        return {
          ...h,
          x: h.waypoints[0].x,
          y: h.waypoints[0].y,
          wpIndex: 1 % h.waypoints.length,
          aiState: "PATROL", // FSM: PATROL -> ALERT -> RETURN
          vx: 0,
          vy: 0,
          facing: 0,
          alertTimer: 0,
          active: true,
        };
      }
      if (h.type === "collapsing_tile") {
        return {
          ...h,
          tileState: "solid", // 'solid' | 'cracking' | 'collapsed'
          stateTimer: 0,
          crackDuration: h.crackDuration || 0.85,
          respawnDuration: h.respawnDuration || 3.0,
          active: false,
        };
      }
      if (h.type === "scanner") {
        return {
          ...h,
          angle: h.startAngle || 0,
          active: true,
        };
      }
      return { ...h, active: true };
    });
  }

  update(dt, player) {
    let hitHazard = null;

    for (const h of this.hazards) {
      if (h.type === "moving_laser") {
        h.t += dt * (h.speed || 1.2);
        const wave = (Math.sin(h.t) + 1) * 0.5;
        h.curX1 = h.x1 + (h.dx || 0) * wave;
        h.curY1 = h.y1 + (h.dy || 0) * wave;
        h.curX2 = h.x2 + (h.dx || 0) * wave;
        h.curY2 = h.y2 + (h.dy || 0) * wave;

        if (
          pointToSegmentDistance(
            player.x,
            player.y,
            h.curX1,
            h.curY1,
            h.curX2,
            h.curY2,
          ) <=
          player.radius + 4
        ) {
          hitHazard = h;
        }
      } else if (h.type === "rotating_beam") {
        h.angle += dt * (h.angularSpeed || 1.1);
        const endX = h.cx + Math.cos(h.angle) * h.length;
        const endY = h.cy + Math.sin(h.angle) * h.length;
        h.endX = endX;
        h.endY = endY;

        if (
          pointToSegmentDistance(player.x, player.y, h.cx, h.cy, endX, endY) <=
          player.radius + 4
        ) {
          hitHazard = h;
        }
      } else if (h.type === "timed_barrier") {
        const period = h.period || 4.0;
        const activeDur = h.activeDuration || 1.6;
        const warnDur = 0.7;
        h.timer = (h.timer + dt) % period;

        if (h.timer < activeDur) {
          h.state = "active";
          h.active = true;
          if (circleRectIntersects(player.x, player.y, player.radius - 2, h)) {
            hitHazard = h;
          }
        } else if (h.timer >= period - warnDur) {
          h.state = "warning";
          h.active = false;
        } else {
          h.state = "off";
          h.active = false;
        }
      } else if (h.type === "sentinel") {
        this._updateSentinelFSM(h, dt, player);
        if (distance(player.x, player.y, h.x, h.y) <= player.radius + (h.radius || 14)) {
          hitHazard = h;
        }
      } else if (h.type === "collapsing_tile") {
        const onTile = circleRectIntersects(
          player.x,
          player.y,
          player.radius * 0.65,
          h,
        );

        if (h.tileState === "solid") {
          h.active = false;
          if (onTile) {
            h.tileState = "cracking";
            h.stateTimer = h.crackDuration;
          }
        } else if (h.tileState === "cracking") {
          h.stateTimer -= dt;
          if (h.stateTimer <= 0) {
            h.tileState = "collapsed";
            h.stateTimer = h.respawnDuration;
            h.active = true;
          }
        } else if (h.tileState === "collapsed") {
          h.stateTimer -= dt;
          if (onTile) {
            hitHazard = h;
          }
          if (h.stateTimer <= 0) {
            h.tileState = "solid";
            h.active = false;
          }
        }
      } else if (h.type === "scanner") {
        h.angle += dt * (h.angularSpeed || 1.0);
        const dist = distance(player.x, player.y, h.cx, h.cy);
        if (dist <= (h.range || 90) && dist > 10) {
          const angleToPlayer = Math.atan2(player.y - h.cy, player.x - h.cx);
          let diff = Math.atan2(
            Math.sin(angleToPlayer - h.angle),
            Math.cos(angleToPlayer - h.angle),
          );
          if (Math.abs(diff) <= (h.coneHalfAngle || 0.32)) {
            hitHazard = h;
          }
        }
      }
    }

    return hitHazard;
  }

  // Layered Perceive -> Decide -> Steer FSM for mechanical sentinels (per game-ai skill)
  _updateSentinelFSM(s, dt, player) {
    const waypoints = s.waypoints;
    if (!waypoints || waypoints.length === 0) return;

    const sightRadius = s.detectRadius || 95;
    const giveUpRadius = sightRadius * 1.45;
    const distToPlayer = distance(s.x, s.y, player.x, player.y);

    // Perceive + Decide with hysteresis
    if (s.aiState === "PATROL" && distToPlayer <= sightRadius) {
      s.aiState = "ALERT";
      s.alertTimer = 0.25; // Fair reaction delay before surge
    } else if (s.aiState === "ALERT" && distToPlayer > giveUpRadius) {
      s.aiState = "RETURN";
    }

    let targetX = waypoints[s.wpIndex].x;
    let targetY = waypoints[s.wpIndex].y;
    let moveSpeed = s.speed || 78;

    if (s.aiState === "ALERT") {
      if (s.alertTimer > 0) {
        s.alertTimer -= dt;
        moveSpeed *= 0.35;
      } else {
        moveSpeed *= 1.15;
      }
      // Clamp chase inside patrol bounding zone so sentinel never camps spawn/exit
      const minX = Math.min(...waypoints.map((w) => w.x)) - 22;
      const maxX = Math.max(...waypoints.map((w) => w.x)) + 22;
      const minY = Math.min(...waypoints.map((w) => w.y)) - 22;
      const maxY = Math.max(...waypoints.map((w) => w.y)) + 22;
      targetX = Math.max(minX, Math.min(maxX, player.x));
      targetY = Math.max(minY, Math.min(maxY, player.y));
    } else {
      const distWp = distance(s.x, s.y, targetX, targetY);
      if (distWp <= Math.max(6, moveSpeed * dt)) {
        s.wpIndex = (s.wpIndex + 1) % waypoints.length;
        if (s.aiState === "RETURN") {
          s.aiState = "PATROL";
        }
        targetX = waypoints[s.wpIndex].x;
        targetY = waypoints[s.wpIndex].y;
      }
    }

    const dx = targetX - s.x;
    const dy = targetY - s.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.5) {
      s.vx = (dx / len) * moveSpeed;
      s.vy = (dy / len) * moveSpeed;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.facing = Math.atan2(dy, dx);
    }
  }
}
