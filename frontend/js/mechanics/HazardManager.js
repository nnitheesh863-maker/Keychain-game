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
