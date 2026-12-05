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
