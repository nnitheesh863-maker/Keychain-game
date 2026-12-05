// ============================================================
// G0015 - KEY CHAIN | High-Craft 2.5D Vault & Character Renderer
// ============================================================

import { NODE_STATES, PALETTE } from "../utils/constants.js";

export class Renderer {
  constructor(canvas, worldWidth = 450, worldHeight = 800) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.worldWidth * dpr);
    this.canvas.height = Math.round(this.worldHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(scene) {
    const ctx = this.ctx;
    const {
      level,
      player,
      keyManager,
      lockManager,
      doorManager,
      hazardManager,
      dependencyEngine,
      particles,
      animations,
      camera,
      timeElapsed,
    } = scene;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.worldWidth, this.worldHeight);
    ctx.translate(camera.offsetX, camera.offsetY);

    this._drawBackdrop(ctx, level, timeElapsed);
    this._drawChasmsAndBridges(ctx, doorManager, timeElapsed);
    this._drawDependencyTraces(ctx, level, keyManager, lockManager, doorManager, dependencyEngine, timeElapsed);
    this._drawCollapsingTiles(ctx, hazardManager);
    this._drawWalls(ctx, level.walls);
    this._drawDoors(ctx, doorManager);
    this._drawExit(ctx, doorManager.exit, dependencyEngine, timeElapsed);
    this._drawLocks(ctx, lockManager, dependencyEngine, timeElapsed);
    this._drawKeys(ctx, keyManager, dependencyEngine, timeElapsed);
    this._drawHazards(ctx, hazardManager, timeElapsed);
    this._drawKeykeeper(ctx, player, timeElapsed);
    animations.renderRings(ctx);
    particles.render(ctx);
    this._drawVaultVignette(ctx);

    ctx.restore();
  }

  _drawBackdrop(ctx, level, time) {
    const theme = level.theme || {};
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.worldHeight);
    bgGrad.addColorStop(0, theme.topColor || "#070D24");
    bgGrad.addColorStop(0.5, theme.midColor || "#111836");
    bgGrad.addColorStop(1, theme.bottomColor || "#060A18");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Subtle parallax energy rings in background depth
    ctx.save();
    ctx.strokeStyle = theme.accent || PALETTE.CYAN;
    ctx.globalAlpha = 0.06;
    ctx.lineWidth = 1.5;
    const cx = this.worldWidth * 0.5;
    const cy = this.worldHeight * 0.45;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 90 * i + Math.sin(time * 0.6 + i) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Metallic floor panel grid
    ctx.save();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.055)";
    ctx.lineWidth = 1;
    const step = 45;
    for (let x = step; x < this.worldWidth; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, this.worldHeight - 18);
      ctx.stroke();
    }
    for (let y = step; y < this.worldHeight; y += step) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(this.worldWidth - 18, y);
      ctx.stroke();
    }
    ctx.restore();

    // Outer vault perimeter frame
    ctx.save();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.32)";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, this.worldWidth - 28, this.worldHeight - 28);
    ctx.restore();
  }

  _drawDependencyTraces(ctx, level, keyManager, lockManager, doorManager, dep, time) {
    const posMap = new Map();
    for (const k of keyManager.keys) posMap.set(k.id, { x: k.x, y: k.y });
    for (const l of lockManager.locks) posMap.set(l.id, { x: l.x, y: l.y });
    if (doorManager.exit) posMap.set(doorManager.exit.id, { x: doorManager.exit.x, y: doorManager.exit.y });

    for (const node of dep.nodes.values()) {
      const to = posMap.get(node.id);
      if (!to || dep.getNodeState(node.id) === NODE_STATES.HIDDEN) continue;

      for (const reqId of node.requires) {
        const from = posMap.get(reqId);
        if (!from) continue;
        const reqDone = dep.isCompleted(reqId);
        const nodeDone = dep.isCompleted(node.id);

        ctx.save();
        ctx.lineWidth = reqDone ? 2.4 : 1.5;
        ctx.strokeStyle = nodeDone
          ? "rgba(0, 230, 118, 0.42)"
          : reqDone
            ? "rgba(0, 229, 255, 0.5)"
            : "rgba(224, 64, 251, 0.24)";
        ctx.setLineDash(reqDone ? [] : [6, 6]);
        ctx.lineDashOffset = -time * 22;

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        const midY = (from.y + to.y) * 0.5;
        ctx.lineTo(from.x, midY);
        ctx.lineTo(to.x, midY);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawChasmsAndBridges(ctx, doorManager, time) {
    for (const b of doorManager.bridges) {
      // Dark chasm floor trench
      ctx.save();
      ctx.fillStyle = "#03050E";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.active
        ? "rgba(0, 229, 255, 0.7)"
        : "rgba(224, 64, 251, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      if (b.active) {
        const p = b.activationProgress;
        const bridgeW = b.w * p;
        const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
        grad.addColorStop(0, "rgba(0, 229, 255, 0.35)");
        grad.addColorStop(0.5, "rgba(0, 230, 118, 0.45)");
        grad.addColorStop(1, "rgba(0, 229, 255, 0.35)");
        ctx.fillStyle = grad;
        ctx.fillRect(b.x + (b.w - bridgeW) * 0.5, b.y + 3, bridgeW, b.h - 6);

        // Energy rails
        ctx.strokeStyle = PALETTE.CYAN;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 2, b.y + 4);
        ctx.lineTo(b.x + b.w - 2, b.y + 4);
        ctx.moveTo(b.x + 2, b.y + b.h - 4);
        ctx.lineTo(b.x + b.w - 2, b.y + b.h - 4);
        ctx.stroke();
      } else {
        // Inactive chasm warning stripes
        ctx.fillStyle = `rgba(224, 64, 251, ${0.12 + Math.sin(time * 3) * 0.04})`;
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        ctx.fillStyle = "#E7B4FF";
        ctx.font = "600 10px 'Space Grotesk', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ENERGY BRIDGE OFFLINE", b.x + b.w / 2, b.y + b.h / 2 + 3);
      }
      ctx.restore();
    }
  }

  _drawCollapsingTiles(ctx, hazardManager) {
    for (const h of hazardManager.hazards) {
      if (h.type !== "collapsing_tile") continue;
      ctx.save();
      if (h.tileState === "solid") {
        ctx.fillStyle = "rgba(38, 52, 102, 0.72)";
        ctx.strokeStyle = "rgba(0, 229, 255, 0.4)";
        ctx.lineWidth = 1.5;
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeRect(h.x, h.y, h.w, h.h);
      } else if (h.tileState === "cracking") {
        const shake = Math.sin(h.stateTimer * 42) * 1.8;
        ctx.fillStyle = "rgba(255, 179, 0, 0.28)";
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 2;
        ctx.fillRect(h.x + shake, h.y, h.w, h.h);
        ctx.strokeRect(h.x + shake, h.y, h.w, h.h);
        // Crack lines
        ctx.beginPath();
        ctx.moveTo(h.x + 4, h.y + 4);
        ctx.lineTo(h.x + h.w * 0.55, h.y + h.h * 0.5);
        ctx.lineTo(h.x + h.w - 5, h.y + h.h - 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#03050C";
        ctx.strokeStyle = "rgba(255, 77, 109, 0.55)";
        ctx.setLineDash([4, 4]);
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeRect(h.x, h.y, h.w, h.h);
      }
      ctx.restore();
    }
  }

  _drawWalls(ctx, walls = []) {
    for (const w of walls) {
      ctx.save();
      // 2.5D Drop shadow
      ctx.fillStyle = "rgba(2, 4, 12, 0.58)";
      ctx.fillRect(w.x + 3, w.y + 5, w.w, w.h);

      const grad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      grad.addColorStop(0, "#243263");
      grad.addColorStop(1, "#121A3B");
      ctx.fillStyle = grad;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Top bevel highlight
      ctx.fillStyle = "rgba(130, 175, 255, 0.16)";
      ctx.fillRect(w.x, w.y, w.w, Math.min(4, w.h));

      ctx.strokeStyle = "rgba(0, 229, 255, 0.34)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      ctx.restore();
    }
  }

  _drawDoors(ctx, doorManager) {
    for (const d of doorManager.doors) {
      const slide = d.openProgress;
      if (slide >= 0.99) continue;

      ctx.save();
      const horizontal = d.w >= d.h;
      const alpha = 1 - slide * 0.85;
      ctx.globalAlpha = alpha;

      if (horizontal) {
        const half = (d.w / 2) * (1 - slide);
        ctx.fillStyle = d.isHiddenWall ? "#1C254D" : "#25174B";
        ctx.strokeStyle = d.open ? PALETTE.EMERALD : PALETTE.MAGENTA;
        ctx.lineWidth = 2;
        ctx.fillRect(d.x, d.y, half, d.h);
        ctx.strokeRect(d.x, d.y, half, d.h);
        ctx.fillRect(d.x + d.w - half, d.y, half, d.h);
        ctx.strokeRect(d.x + d.w - half, d.y, half, d.h);
      } else {
        const half = (d.h / 2) * (1 - slide);
        ctx.fillStyle = d.isHiddenWall ? "#1C254D" : "#25174B";
        ctx.strokeStyle = d.open ? PALETTE.EMERALD : PALETTE.MAGENTA;
        ctx.lineWidth = 2;
        ctx.fillRect(d.x, d.y, d.w, half);
        ctx.strokeRect(d.x, d.y, d.w, half);
        ctx.fillRect(d.x, d.y + d.h - half, d.w, half);
        ctx.strokeRect(d.x, d.y + d.h - half, d.w, half);
      }
      ctx.restore();
    }
  }

  _drawExit(ctx, exit, dep, time) {
    if (!exit) return;
    const state = dep.getNodeState(exit.id);
    const unlocked = state === NODE_STATES.AVAILABLE || state === NODE_STATES.COMPLETED;
    const color = unlocked ? PALETTE.EMERALD : PALETTE.MAGENTA;

    ctx.save();
    ctx.translate(exit.x, exit.y);

    // Outer glow aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, exit.radius + 16);
    aura.addColorStop(0, unlocked ? "rgba(0, 230, 118, 0.42)" : "rgba(224, 64, 251, 0.22)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius + 16, 0, Math.PI * 2);
    ctx.fill();

    // Rotating portal ring
    ctx.rotate(time * (unlocked ? 1.6 : 0.4));
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Core pad
    ctx.rotate(-time * (unlocked ? 1.6 : 0.4));
    ctx.fillStyle = unlocked ? "rgba(0, 230, 118, 0.22)" : "rgba(29, 21, 74, 0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius - 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.WHITE;
    ctx.font = "700 10px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(unlocked ? "EXIT" : "SEALED", 0, 3.5);
    ctx.restore();
  }

  _drawLocks(ctx, lockManager, dep, time) {
    for (const lock of lockManager.locks) {
      const state = dep.getNodeState(lock.id);
      if (state === NODE_STATES.HIDDEN) continue;

      const isAvailable = state === NODE_STATES.AVAILABLE;
      const isDone = state === NODE_STATES.COMPLETED;
      const isWrong = lock.wrongFlash > 0;
      const color = isWrong
        ? PALETTE.CORAL
        : isDone
          ? PALETTE.EMERALD
          : isAvailable
            ? PALETTE.CYAN
            : PALETTE.MAGENTA;

      ctx.save();
      ctx.translate(lock.x, lock.y);

      // Base glow
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, lock.radius + 12);
      glow.addColorStop(0, `${color}44`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, lock.radius + 12, 0, Math.PI * 2);
      ctx.fill();

      // Shape based on mechanism kind
      ctx.fillStyle = "#101736";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;

      if (lock.kind === "power_node" || lock.kind === "energy_core") {
        // Octagonal power node
        ctx.rotate(time * (isAvailable ? 1.1 : 0.3));
        ctx.beginPath();
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const a = (Math.PI * 2 * i) / sides;
          const px = Math.cos(a) * lock.radius;
          const py = Math.sin(a) * lock.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Rounded padlock / security terminal housing
        const r = lock.radius;
        ctx.beginPath();
        ctx.roundRect(-r * 0.85, -r * 0.72, r * 1.7, r * 1.5, 6);
        ctx.fill();
        ctx.stroke();

        // Shackle
        ctx.beginPath();
        const lift = isDone ? -5 : 0;
        ctx.arc(0, -r * 0.7 + lift, r * 0.45, Math.PI, 0);
        ctx.stroke();
      }

      // Label below
      ctx.rotate(0);
      ctx.fillStyle = PALETTE.WHITE;
      ctx.font = "700 9px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lock.label, 0, lock.radius + 13);

      if (lock.nearby && !isDone) {
        ctx.strokeStyle = PALETTE.WHITE;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, lock.radius + 6 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _drawKeys(ctx, keyManager, dep, time) {
    for (const key of keyManager.keys) {
      if (key.collected) continue;
      const state = dep.getNodeState(key.id);
      if (state === NODE_STATES.HIDDEN) continue;

      const available = state === NODE_STATES.AVAILABLE;
      const wrong = key.wrongFlash > 0;
      const bob = Math.sin(key.phase) * 3.2;

      // Metallic palette per dependency state
      const palette = wrong
        ? {
            dark: "#6A1024",
            mid: "#FF4D6D",
            bright: "#FFC2CE",
            spec: "#FFF2F5",
            aura: "rgba(255, 77, 109, 0.55)",
            spark: "#FF8DA1",
          }
        : available
          ? {
              dark: "#734205",
              mid: "#E29B1A",
              bright: "#FFD966",
              spec: "#FFF8D6",
              aura: "rgba(255, 190, 55, 0.52)",
              spark: "#FFE799",
            }
          : {
              dark: "#3B1052",
              mid: "#A632C9",
              bright: "#EB8CFF",
              spec: "#FAD9FF",
              aura: "rgba(224, 64, 251, 0.34)",
              spark: "#E040FB",
            };

      ctx.save();
      ctx.translate(key.x, key.y + bob);

      // Deep volumetric halo behind key
      const glow = ctx.createRadialGradient(0, -2, 2, 0, -2, 28);
      glow.addColorStop(0, palette.aura);
      glow.addColorStop(0.55, available ? "rgba(0, 229, 255, 0.14)" : "rgba(0, 0, 0, 0)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -2, 28, 0, Math.PI * 2);
      ctx.fill();

      // Swirling golden stardust ribbons & twinkling motes for available keys
      if (available && !wrong) {
        ctx.save();
        for (let r = 0; r < 2; r++) {
          const rot = time * (r === 0 ? 1.15 : -0.85) + r * 1.9 + key.phase;
          ctx.save();
          ctx.rotate(rot * 0.25);
          ctx.strokeStyle = r === 0 ? "rgba(255, 224, 130, 0.58)" : "rgba(0, 229, 255, 0.45)";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(0, 0, 19, 9, r === 0 ? 0.55 : -0.55, 0.2, Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
        }

        // Orbiting stardust motes
        for (let s = 0; s < 5; s++) {
          const a = time * 1.9 + s * ((Math.PI * 2) / 5) + key.phase;
          const sx = Math.cos(a) * 18;
          const sy = Math.sin(a * 1.2) * 11 - 1;
          const twinkle = 0.45 + 0.55 * Math.sin(time * 6 + s * 1.7);
          ctx.globalAlpha = twinkle;
          ctx.fillStyle = s % 2 === 0 ? palette.spec : PALETTE.CYAN;
          ctx.beginPath();
          ctx.arc(sx, sy, s % 2 === 0 ? 1.5 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle sway while keeping silhouette crisp
      ctx.save();
      ctx.rotate(Math.sin(key.phase * 0.45) * 0.06);

      // 3D Cylindrical metallic gradient for vertical shaft & bow
      const metalGrad = ctx.createLinearGradient(-11, -18, 11, 16);
      metalGrad.addColorStop(0, palette.dark);
      metalGrad.addColorStop(0.28, palette.mid);
      metalGrad.addColorStop(0.5, palette.spec);
      metalGrad.addColorStop(0.75, palette.bright);
      metalGrad.addColorStop(1, palette.dark);

      const shaftGrad = ctx.createLinearGradient(-3, 0, 3.5, 0);
      shaftGrad.addColorStop(0, palette.dark);
      shaftGrad.addColorStop(0.32, palette.bright);
      shaftGrad.addColorStop(0.55, palette.spec);
      shaftGrad.addColorStop(0.82, palette.mid);
      shaftGrad.addColorStop(1, palette.dark);

      // Soft drop shadow for 2.5D depth
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;

      // 1. Ornate Heart-Filigree Bow (Top)
      ctx.strokeStyle = metalGrad;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Outer heart-scroll frame
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.bezierCurveTo(-11.5, -6, -13, -16.5, -5.5, -17.5);
      ctx.bezierCurveTo(-2, -18, -0.5, -15.5, 0, -13.8);
      ctx.bezierCurveTo(0.5, -15.5, 2, -18, 5.5, -17.5);
      ctx.bezierCurveTo(13, -16.5, 11.5, -6, 0, -4.5);
      ctx.stroke();

      // Top finial crown tip
      ctx.fillStyle = metalGrad;
      ctx.beginPath();
      ctx.moveTo(0, -21.5);
      ctx.lineTo(2.4, -17.5);
      ctx.lineTo(0, -15.2);
      ctx.lineTo(-2.4, -17.5);
      ctx.closePath();
      ctx.fill();

      // Inner fleur-de-lis filigree curls
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.bezierCurveTo(-5.5, -7.2, -6.2, -13.2, -2.5, -12.8);
      ctx.moveTo(0, -6.2);
      ctx.bezierCurveTo(5.5, -7.2, 6.2, -13.2, 2.5, -12.8);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, -12.5);
      ctx.stroke();

      // 2. Sculpted Collar Rings
      ctx.fillStyle = shaftGrad;
      ctx.strokeStyle = palette.dark;
      ctx.lineWidth = 0.7;
      for (const cy of [-4.2, -1.9]) {
        ctx.beginPath();
        ctx.roundRect(-4.2, cy - 1, 8.4, 2.1, 1);
        ctx.fill();
        ctx.stroke();
      }

      // 3. Cylindrical Shaft
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.roundRect(-2.3, -1, 4.6, 17, 2);
      ctx.fill();

      // Bottom pommel finial tip
      ctx.beginPath();
      ctx.roundRect(-3.4, 14.5, 6.8, 2.3, 1.1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 17.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 4. Warded E-shaped Key Bit (bottom right)
      ctx.fillStyle = metalGrad;
      ctx.strokeStyle = palette.dark;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(2, 6.8);
      ctx.lineTo(9.2, 6.8);
      ctx.lineTo(9.2, 9.1);
      ctx.lineTo(5.2, 9.1);
      ctx.lineTo(5.2, 10.2);
      ctx.lineTo(8.2, 10.2);
      ctx.lineTo(8.2, 12.1);
      ctx.lineTo(5.2, 12.1);
      ctx.lineTo(5.2, 13.1);
      ctx.lineTo(9.2, 13.1);
      ctx.lineTo(9.2, 15.2);
      ctx.lineTo(2, 15.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Clear shadow before bright additive starburst
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // 5. Radiant Starburst Core in Bow Center
      const starPulse = 0.8 + 0.25 * Math.sin(time * 5 + key.phase);
      const starR = (available ? 5.2 : 3.4) * starPulse;
      ctx.fillStyle = palette.spec;
      ctx.beginPath();
      ctx.moveTo(0, -10.5 - starR);
      ctx.lineTo(1.2, -10.5 - 1.2);
      ctx.lineTo(starR, -10.5);
      ctx.lineTo(1.2, -10.5 + 1.2);
      ctx.lineTo(0, -10.5 + starR);
      ctx.lineTo(-1.2, -10.5 + 1.2);
      ctx.lineTo(-starR, -10.5);
      ctx.lineTo(-1.2, -10.5 - 1.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Label badge cleanly below key
      ctx.fillStyle = PALETTE.WHITE;
      ctx.font = "700 9.5px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(key.label, 0, 29 - bob);

      if (key.nearby) {
        ctx.strokeStyle = available ? PALETTE.EMERALD : PALETTE.CORAL;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -bob, 23, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _drawHazards(ctx, hazardManager, time) {
    for (const h of hazardManager.hazards) {
      if (h.type === "moving_laser") {
        ctx.save();
        // Outer beam glow
        ctx.strokeStyle = "rgba(255, 77, 109, 0.35)";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(h.curX1, h.curY1);
        ctx.lineTo(h.curX2, h.curY2);
        ctx.stroke();

        // Core laser
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.curX1, h.curY1);
        ctx.lineTo(h.curX2, h.curY2);
        ctx.stroke();

        // Emitter nodes
        ctx.fillStyle = "#24305E";
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 2;
        for (const [ex, ey] of [
          [h.curX1, h.curY1],
          [h.curX2, h.curY2],
        ]) {
          ctx.beginPath();
          ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.type === "rotating_beam") {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 77, 109, 0.32)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(h.cx, h.cy);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();

        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.cx, h.cy);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();

        ctx.fillStyle = "#1D154A";
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(h.cx, h.cy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (h.type === "timed_barrier") {
        ctx.save();
        if (h.state === "active") {
          ctx.fillStyle = "rgba(255, 77, 109, 0.34)";
          ctx.strokeStyle = PALETTE.CORAL;
          ctx.lineWidth = 2;
          ctx.fillRect(h.x, h.y, h.w, h.h);
          ctx.strokeRect(h.x, h.y, h.w, h.h);
        } else if (h.state === "warning") {
          const blink = Math.sin(time * 24) > 0 ? 0.55 : 0.2;
          ctx.fillStyle = `rgba(255, 179, 0, ${blink * 0.45})`;
          ctx.strokeStyle = PALETTE.AMBER;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.fillRect(h.x, h.y, h.w, h.h);
          ctx.strokeRect(h.x, h.y, h.w, h.h);
        } else {
          ctx.strokeStyle = "rgba(0, 229, 255, 0.22)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.strokeRect(h.x, h.y, h.w, h.h);
        }
        ctx.restore();
      } else if (h.type === "sentinel") {
        ctx.save();
        ctx.translate(h.x, h.y);
        const r = h.radius || 14;
        const color = h.aiState === "ALERT" ? PALETTE.CORAL : "#FF8A65";

        // Shadow
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.ellipse(0, r + 2, r * 0.85, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Drone chassis
        ctx.rotate(h.facing);
        ctx.fillStyle = "#1A183B";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Eye visor
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(r * 0.45, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.type === "scanner") {
        ctx.save();
        const range = h.range || 90;
        const half = h.coneHalfAngle || 0.32;
        ctx.fillStyle = "rgba(255, 77, 109, 0.18)";
        ctx.strokeStyle = "rgba(255, 77, 109, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(h.cx, h.cy);
        ctx.arc(h.cx, h.cy, range, h.angle - half, h.angle + half);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#1A2248";
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.beginPath();
        ctx.arc(h.cx, h.cy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawKeykeeper(ctx, player, time) {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Blink during invulnerability frames
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const state = player.animState;
    const t = player.animTime;
    const facingRight = player.facingX >= -0.05;
    const dir = facingRight ? 1 : -1;

    // Animation kinematics
    let bobY = Math.sin(time * 3.4) * 1.3;
    let stride = 0;
    let armSwing = 0;
    let bodyTilt = 0;
    let scaleY = 1;
    let jetFlame = 0.55 + Math.sin(time * 22) * 0.2;
    let eyeColor = "#14B8FF";
    let mood = "happy"; // happy | focus | shock | off

    if (state === "walk") {
      stride = Math.sin(t * 14) * 5.2;
      armSwing = Math.cos(t * 14) * 4.2;
      bobY = Math.abs(Math.sin(t * 14)) * -2.2;
      jetFlame = 0.75 + Math.sin(time * 26) * 0.2;
    } else if (state === "run") {
      stride = Math.sin(t * 21) * 7.5;
      armSwing = Math.cos(t * 21) * 6;
      bobY = Math.abs(Math.sin(t * 21)) * -3.5;
      bodyTilt = dir * 0.09;
      jetFlame = 1.25 + Math.sin(time * 34) * 0.25;
      mood = "focus";
    } else if (state === "collect") {
      bobY = -Math.sin(Math.min(1, t / 0.4) * Math.PI) * 8.5;
      armSwing = -8;
      jetFlame = 1.15;
      eyeColor = PALETTE.GOLD;
    } else if (state === "unlock") {
      armSwing = -6;
      eyeColor = PALETTE.EMERALD;
    } else if (state === "wrongKey") {
      bodyTilt = Math.sin(t * 36) * 0.16;
      eyeColor = PALETTE.MAGENTA;
      mood = "shock";
    } else if (state === "damage") {
      bodyTilt = -dir * 0.22;
      eyeColor = PALETTE.CORAL;
      mood = "shock";
      jetFlame = 0.2;
    } else if (state === "victory") {
      bobY = -Math.abs(Math.sin(t * 7)) * 9;
      armSwing = -9;
      jetFlame = 1.35 + Math.sin(time * 30) * 0.25;
      eyeColor = "#2DE0FF";
    } else if (state === "defeat") {
      scaleY = 0.86;
      bobY = 4;
      eyeColor = PALETTE.CORAL;
      mood = "off";
      jetFlame = 0;
    }

    // Ground glow shadow
    ctx.fillStyle = "rgba(0, 229, 255, 0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 18, 14, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bobY);
    ctx.rotate(bodyTilt);
    ctx.scale(1, scaleY);

    // 1. Twin Orange/White Rocket Jetpack Boosters (behind torso)
    for (const side of [-1, 1]) {
      const jx = side * 9.5;
      // Thruster flame
      if (jetFlame > 0.05) {
        const flameH = 7 * jetFlame;
        const flameGrad = ctx.createLinearGradient(jx, 5, jx, 5 + flameH);
        flameGrad.addColorStop(0, "#FFF5B8");
        flameGrad.addColorStop(0.5, "#FF9100");
        flameGrad.addColorStop(1, "rgba(255, 77, 0, 0)");
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(jx - 2.6, 5);
        ctx.quadraticCurveTo(jx, 5 + flameH + 2, jx + 2.6, 5);
        ctx.closePath();
        ctx.fill();
      }

      // Booster body
      ctx.fillStyle = "#EBF3FF";
      ctx.strokeStyle = "#1B2748";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(jx - 3, -7, 6, 12, 3);
      ctx.fill();
      ctx.stroke();

      // Orange nosecone & fin trim
      ctx.fillStyle = "#FF6E1A";
      ctx.beginPath();
      ctx.arc(jx, -7, 3, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(jx - 3, 1.5, 6, 3);
    }

    // 2. Articulated Legs & Glossy Blue/White Boots with Knee Guards
    for (const [idx, side] of [
      [0, -1],
      [1, 1],
    ]) {
      const legY = idx === 0 ? stride * 0.42 : -stride * 0.42;
      const lx = side * 4.8;

      // Dark slate joint thigh
      ctx.fillStyle = "#2A354D";
      ctx.strokeStyle = "#101626";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(lx - 2.6, 5 + legY * 0.5, 5.2, 6, 2);
      ctx.fill();
      ctx.stroke();

      // Blue/white boot
      const bootGrad = ctx.createLinearGradient(lx - 4, 9, lx + 4, 17);
      bootGrad.addColorStop(0, "#38B6FF");
      bootGrad.addColorStop(1, "#0B5ED7");
      ctx.fillStyle = bootGrad;
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(lx - 3.8, 9 + legY * 0.65, 7.6, 7.5, 3.2);
      ctx.fill();
      ctx.stroke();

      // White knee plate
      ctx.fillStyle = "#F4F8FF";
      ctx.beginPath();
      ctx.roundRect(lx - 2.2, 7.5 + legY * 0.6, 4.4, 3.2, 1.2);
      ctx.fill();

      // Dark boot sole
      ctx.fillStyle = "#1B2336";
      ctx.fillRect(lx - 3.6, 14.8 + legY * 0.65, 7.2, 2.2);
    }

    // 3. Glossy Cobalt-Blue & White Armored Torso + Orange Core
    const torsoGrad = ctx.createLinearGradient(-9, -6, 9, 9);
    torsoGrad.addColorStop(0, "#43B9FF");
    torsoGrad.addColorStop(0.55, "#1572E8");
    torsoGrad.addColorStop(1, "#0C429C");
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = "#0E162B";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-8.5, -5.5, 17, 14.5, 5.5);
    ctx.fill();
    ctx.stroke();

    // White chest collar trim
    ctx.fillStyle = "#F2F7FF";
    ctx.beginPath();
    ctx.roundRect(-6.5, -5.2, 13, 3.5, 2);
    ctx.fill();

    // Glowing Orange Energy Core Badge
    ctx.fillStyle = "#FFF4D1";
    ctx.beginPath();
    ctx.arc(0, 1.4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FF7A00";
    ctx.beginPath();
    ctx.arc(0, 1.4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(-0.8, 0.6, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // 4. Articulated Arms & Blue/White Gauntlet Hands
    for (const [idx, side] of [
      [0, -1],
      [1, 1],
    ]) {
      const aY = idx === 0 ? armSwing : -armSwing;
      const ax = side * 10.5;
      // Shoulder pad
      ctx.fillStyle = "#1E88F5";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ax, -2.5 + aY * 0.4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gauntlet forearm & hand
      ctx.fillStyle = "#29344D";
      ctx.beginPath();
      ctx.arc(ax + side * 0.5, 3 + aY, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Twin Antennas + Side Ear Pods
    for (const side of [-1, 1]) {
      // Antenna stalk
      ctx.strokeStyle = "#3A4664";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 10.5, -15);
      ctx.lineTo(side * 12.2, -23.5);
      ctx.stroke();

      // Glowing orange antenna tip
      ctx.fillStyle = "#FF7A00";
      ctx.strokeStyle = "#1B2338";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(side * 12.2, -24, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Side ear pod (blue outer, orange cap)
      ctx.fillStyle = "#157CEB";
      ctx.beginPath();
      ctx.roundRect(side * 10.2 - 2.2, -16.5, 4.4, 7.5, 2.2);
      ctx.fill();
      ctx.fillStyle = "#FF7A00";
      ctx.beginPath();
      ctx.arc(side * 12, -12.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Rounded Glossy White & Sky-Blue Helmet
    const helmGrad = ctx.createLinearGradient(0, -23, 0, -4);
    helmGrad.addColorStop(0, "#FFFFFF");
    helmGrad.addColorStop(0.6, "#E4EEFF");
    helmGrad.addColorStop(1, "#B8CCE8");
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = "#121B33";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-12, -22.5, 24, 18, 9);
    ctx.fill();
    ctx.stroke();

    // Blue helmet crown accents
    ctx.fillStyle = "#1E88F5";
    ctx.beginPath();
    ctx.roundRect(-7.5, -22.2, 4.5, 3.2, 1.5);
    ctx.roundRect(3, -22.2, 4.5, 3.2, 1.5);
    ctx.fill();

    // Dark Curved Visor Screen
    ctx.fillStyle = "#081022";
    ctx.beginPath();
    ctx.roundRect(-9.2 + dir * 0.8, -18.2, 18.4, 10.2, 5.2);
    ctx.fill();

    // Expressive Glowing Cyan/Blue Eyes inside Visor
    const blink = mood === "happy" && Math.sin(time * 1.8) > 0.96;
    const eyeY = -13.6;
    const exL = -3.8 + dir * 1.1;
    const exR = 3.8 + dir * 1.1;

    if (mood === "off" || blink) {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(exL - 2.2, eyeY);
      ctx.lineTo(exL + 2.2, eyeY);
      ctx.moveTo(exR - 2.2, eyeY);
      ctx.lineTo(exR + 2.2, eyeY);
      ctx.stroke();
    } else {
      for (const ex of [exL, exR]) {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 2.6, 3.1, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#050B18";
        ctx.beginPath();
        ctx.arc(ex + dir * 0.4, eyeY, 1.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.7, eyeY - 1.1, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Friendly Mouth Expression on Lower White Chin Plate
    if (mood === "happy" || mood === "focus") {
      ctx.fillStyle = "#0C152B";
      ctx.beginPath();
      ctx.arc(dir * 0.8, -7.8, 2.3, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#FF5C77";
      ctx.beginPath();
      ctx.arc(dir * 0.8, -7.2, 1.2, 0, Math.PI);
      ctx.fill();
    } else if (mood === "shock") {
      ctx.fillStyle = "#0C152B";
      ctx.beginPath();
      ctx.arc(dir * 0.8, -7.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawVaultVignette(ctx) {
    const grad = ctx.createRadialGradient(
      this.worldWidth / 2,
      this.worldHeight / 2,
      this.worldWidth * 0.35,
      this.worldWidth / 2,
      this.worldHeight / 2,
      this.worldHeight * 0.68,
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(3, 5, 14, 0.42)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);
  }
}
