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
    this.staticCanvas = null;
    this.cachedLevelKey = null;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.worldWidth * dpr);
    this.canvas.height = Math.round(this.worldHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cachedLevelKey = null;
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

    this._ensureStaticCache(level);

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.worldWidth, this.worldHeight);
    ctx.translate(camera.offsetX, camera.offsetY);

    if (this.staticCanvas) {
      ctx.drawImage(this.staticCanvas, 0, 0, this.worldWidth, this.worldHeight);
    } else {
      this._drawBackdrop(ctx, level, timeElapsed);
    }

    this._drawVolumetricLightShafts(ctx, level, timeElapsed);
    this._drawChasmsAndBridges(ctx, level, keyManager, lockManager, doorManager, dependencyEngine, timeElapsed);
    this._drawDependencyTraces(ctx, level, keyManager, lockManager, doorManager, dependencyEngine, timeElapsed);
    this._drawCollapsingTiles(ctx, hazardManager);
    if (!this.staticCanvas) {
      this._drawWalls(ctx, level.walls);
    }
    this._drawDoors(ctx, doorManager, keyManager, lockManager, dependencyEngine, timeElapsed);
    this._drawExit(ctx, doorManager.exit, dependencyEngine, timeElapsed);
    this._drawLocks(ctx, lockManager, doorManager, dependencyEngine, timeElapsed);
    this._drawKeys(ctx, keyManager, dependencyEngine, timeElapsed);
    this._drawHazards(ctx, hazardManager, timeElapsed);
    this._drawKeykeeper(ctx, player, timeElapsed);
    animations.renderRings(ctx);
    particles.render(ctx);
    this._drawVaultVignette(ctx);

    ctx.restore();
  }

  _ensureStaticCache(level) {
    if (typeof document === "undefined" || !level) return;
    const key = `${level.id}_${this.dpr}`;
    if (this.cachedLevelKey === key && this.staticCanvas) return;

    const off = document.createElement("canvas");
    off.width = Math.round(this.worldWidth * this.dpr);
    off.height = Math.round(this.worldHeight * this.dpr);
    const octx = off.getContext("2d");
    octx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._drawBackdrop(octx, level, 0);
    this._drawWalls(octx, level.walls);

    this.staticCanvas = off;
    this.cachedLevelKey = key;
  }

  _drawBackdrop(ctx, level, time) {
    const theme = level.theme || {};
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.worldHeight);
    bgGrad.addColorStop(0, theme.topColor || "#050B1D");
    bgGrad.addColorStop(0.45, theme.midColor || "#0F1D40");
    bgGrad.addColorStop(1, theme.bottomColor || "#060A18");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Distant cosmic nebula glow bands
    const nebula = ctx.createRadialGradient(225, 290, 20, 225, 320, 320);
    nebula.addColorStop(0, "rgba(72, 130, 230, 0.22)");
    nebula.addColorStop(0.55, "rgba(29, 21, 74, 0.18)");
    nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // 3 Layers of faceted geometric vault monolith spires (low-poly mountain aesthetic)
    const spireLayers = [
      {
        leftColor: "#142447",
        rightColor: "#0B152D",
        rimColor: "rgba(140, 185, 255, 0.16)",
        peaks: [
          [10, 420, 75, 135, 148, 420],
          [125, 430, 205, 110, 290, 430],
          [265, 425, 355, 140, 445, 425],
        ],
      },
      {
        leftColor: "#253D6E",
        rightColor: "#132244",
        rimColor: "rgba(180, 220, 255, 0.24)",
        peaks: [
          [-20, 560, 58, 225, 140, 560],
          [98, 575, 185, 195, 272, 575],
          [225, 565, 315, 235, 405, 565],
          [345, 575, 420, 255, 475, 575],
        ],
      },
      {
        leftColor: "#334F87",
        rightColor: "#192B52",
        rimColor: "rgba(210, 236, 255, 0.28)",
        peaks: [
          [25, 760, 105, 445, 190, 760],
          [185, 770, 275, 465, 365, 770],
          [310, 775, 395, 485, 468, 775],
        ],
      },
    ];

    for (const layer of spireLayers) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (const [x1, y1, px, py, x2, y2] of layer.peaks) {
        // Left lit facet
        ctx.fillStyle = layer.leftColor;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(px, py);
        ctx.lineTo(px, y1);
        ctx.closePath();
        ctx.fill();

        // Right shadowed facet
        ctx.fillStyle = layer.rightColor;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x2, y2);
        ctx.lineTo(px, y2);
        ctx.closePath();
        ctx.fill();

        // Crisp ridge highlight
        ctx.strokeStyle = layer.rimColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle concentric vault energy rings
    ctx.save();
    ctx.strokeStyle = theme.accent || PALETTE.CYAN;
    ctx.globalAlpha = 0.075;
    ctx.lineWidth = 1.4;
    const cx = this.worldWidth * 0.5;
    const cy = this.worldHeight * 0.45;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 78 * i + Math.sin(time * 0.6 + i) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Metallic floor deck plates & corner rivets
    ctx.save();
    const step = 45;
    ctx.strokeStyle = "rgba(0, 229, 255, 0.065)";
    ctx.lineWidth = 1;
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
    ctx.fillStyle = "rgba(180, 225, 255, 0.14)";
    for (let x = step; x < this.worldWidth; x += step) {
      for (let y = step * 2; y < this.worldHeight - 20; y += step) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    ctx.restore();

    // Outer vault perimeter frame
    ctx.save();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.36)";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, this.worldWidth - 28, this.worldHeight - 28);
    ctx.restore();
  }

  _drawVolumetricLightShafts(ctx, level, time) {
    ctx.save();
    const shafts = [
      { topX: 85, botX: 25, topW: 55, botW: 135, alpha: 0.08 + Math.sin(time * 0.9) * 0.02 },
      { topX: 245, botX: 195, topW: 70, botW: 165, alpha: 0.095 + Math.cos(time * 0.7) * 0.02 },
      { topX: 375, botX: 330, topW: 50, botW: 125, alpha: 0.075 + Math.sin(time * 1.1 + 1.4) * 0.02 },
    ];

    for (const s of shafts) {
      const grad = ctx.createLinearGradient(s.topX, 80, s.botX, this.worldHeight);
      grad.addColorStop(0, `rgba(185, 225, 255, ${s.alpha * 1.3})`);
      grad.addColorStop(0.55, `rgba(0, 229, 255, ${s.alpha * 0.65})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(s.topX - s.topW * 0.5, 70);
      ctx.lineTo(s.topX + s.topW * 0.5, 70);
      ctx.lineTo(s.botX + s.botW * 0.5, this.worldHeight);
      ctx.lineTo(s.botX - s.botW * 0.5, this.worldHeight);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawPathCreatorWheel(ctx, x, y, radius, angle, stateColor, active, label = null) {
    ctx.save();
    ctx.translate(x, y);

    // Outer volumetric wheel glow
    const halo = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius + 12);
    halo.addColorStop(0, `${stateColor}55`);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(angle);

    // Gear teeth around perimeter
    const teeth = Math.max(8, Math.round(radius * 0.65));
    ctx.fillStyle = "#16213E";
    ctx.strokeStyle = stateColor;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < teeth; i++) {
      const a = (Math.PI * 2 * i) / teeth;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-2.1, -radius - 3.2, 4.2, 4.2);
      ctx.strokeRect(-2.1, -radius - 3.2, 4.2, 4.2);
      ctx.restore();
    }

    // Main outer rim
    ctx.strokeStyle = stateColor;
    ctx.lineWidth = Math.max(2.6, radius * 0.22);
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bevel ring
    ctx.strokeStyle = active ? "#F4F7FF" : "rgba(220, 200, 255, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 3.8, 0, Math.PI * 2);
    ctx.stroke();

    // 4 sculpted spokes
    ctx.strokeStyle = stateColor;
    ctx.lineWidth = Math.max(2, radius * 0.16);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
      ctx.stroke();
    }

    // Metallic bronze/gold center axle hub
    const hubGrad = ctx.createRadialGradient(-1, -1, 1, 0, 0, radius * 0.34);
    hubGrad.addColorStop(0, "#FFE89E");
    hubGrad.addColorStop(0.6, "#B98838");
    hubGrad.addColorStop(1, "#3B2B14");
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, radius * 0.32), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0A1024";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();

    if (label) {
      ctx.save();
      ctx.fillStyle = "#E8F1FF";
      ctx.font = "700 8.5px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x, y + radius + 12);
      ctx.restore();
    }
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
        ctx.lineWidth = reqDone ? 2.6 : 1.6;
        ctx.strokeStyle = nodeDone
          ? "rgba(0, 230, 118, 0.48)"
          : reqDone
            ? "rgba(0, 229, 255, 0.56)"
            : "rgba(210, 150, 255, 0.28)";
        ctx.setLineDash(reqDone ? [] : [6, 6]);
        ctx.lineDashOffset = -time * 24;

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

  _drawChasmsAndBridges(ctx, level, keyManager, lockManager, doorManager, dep, time) {
    const posMap = new Map();
    for (const k of keyManager.keys) posMap.set(k.id, { x: k.x, y: k.y });
    for (const l of lockManager.locks) posMap.set(l.id, { x: l.x, y: l.y });

    for (const b of doorManager.bridges) {
      const stateColor = b.active ? PALETTE.CYAN : "#C89BFF";
      const wheelSpin = b.active ? time * 2.1 : time * 0.35;

      ctx.save();
      // Deep abyssal chasm trench with inner rim shadows
      const abyssGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      abyssGrad.addColorStop(0, "#02040B");
      abyssGrad.addColorStop(0.5, "#071024");
      abyssGrad.addColorStop(1, "#02040B");
      ctx.fillStyle = abyssGrad;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.active ? "rgba(0, 229, 255, 0.72)" : "rgba(200, 155, 255, 0.5)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Dual catenary suspension cables spanning across pylons
      const leftPylonX = b.x - 4;
      const rightPylonX = b.x + b.w + 4;
      const sag = b.active ? 2 : 11;
      ctx.strokeStyle = b.active ? PALETTE.CYAN : "rgba(180, 195, 225, 0.55)";
      ctx.lineWidth = b.active ? 2.2 : 1.5;
      for (const cableOffset of [6, b.h - 6]) {
        const cy = b.y + cableOffset;
        ctx.beginPath();
        ctx.moveTo(leftPylonX, cy);
        ctx.quadraticCurveTo(b.x + b.w * 0.5, cy + sag, rightPylonX, cy);
        ctx.stroke();
      }

      if (b.active) {
        const p = b.activationProgress;
        const bridgeW = b.w * p;
        const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
        grad.addColorStop(0, "rgba(0, 229, 255, 0.42)");
        grad.addColorStop(0.5, "rgba(0, 230, 118, 0.52)");
        grad.addColorStop(1, "rgba(0, 229, 255, 0.42)");
        ctx.fillStyle = grad;
        ctx.fillRect(b.x + (b.w - bridgeW) * 0.5, b.y + 3, bridgeW, b.h - 6);

        // Energy deck slats
        ctx.strokeStyle = "rgba(244, 247, 255, 0.35)";
        ctx.lineWidth = 1.2;
        for (let sx = b.x + 8; sx < b.x + bridgeW - 4; sx += 10) {
          ctx.beginPath();
          ctx.moveTo(sx, b.y + 5);
          ctx.lineTo(sx, b.y + b.h - 5);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = `rgba(200, 155, 255, ${0.11 + Math.sin(time * 3) * 0.04})`;
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
      }

      // Twin stone-titanium bridge pylons with glowing white-cyan beacons
      for (const px of [leftPylonX - 6, rightPylonX - 6]) {
        ctx.fillStyle = "#162242";
        ctx.strokeStyle = "#5B78AD";
        ctx.lineWidth = 1.4;
        ctx.fillRect(px, b.y - 6, 12, b.h + 12);
        ctx.strokeRect(px, b.y - 6, 12, b.h + 12);

        // Glowing orb beacon atop pylon
        ctx.fillStyle = b.active ? "#C4FAFF" : "#DDE8FF";
        ctx.beginPath();
        ctx.arc(px + 6, b.y - 8, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Visible Path Creator Winch Wheel + Overhead Drive Gear linked by tension cable
      const wheelX = Math.max(42, b.x - 24);
      const wheelY = b.y + b.h * 0.5;
      const macroGearX = Math.min(this.worldWidth - 44, b.x + b.w + 26);
      const macroGearY = Math.max(108, b.y - 24);

      // Drive belt linking Path Creator Winch Wheel to Macro Gear
      ctx.strokeStyle = b.active ? "rgba(0, 229, 255, 0.72)" : "rgba(200, 155, 255, 0.5)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wheelX, wheelY);
      ctx.lineTo(macroGearX, macroGearY);
      ctx.stroke();

      // Link cable from activating key/lock to Path Creator Winch Wheel
      if (b.activatedBy && posMap.has(b.activatedBy)) {
        const src = posMap.get(b.activatedBy);
        ctx.save();
        ctx.strokeStyle = b.active ? "rgba(0, 230, 118, 0.65)" : "rgba(200, 155, 255, 0.38)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -time * 20;
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(wheelX, wheelY);
        ctx.stroke();
        ctx.restore();
      }

      // Large 2.5D Dark-Titanium Drive Gear Wheel
      this._drawPathCreatorWheel(ctx, macroGearX, macroGearY, 22, -wheelSpin * 0.65, b.active ? PALETTE.CYAN : "#6D85B8", b.active);
      // Glowing Primary Path Creator Wheel on left pylon
      this._drawPathCreatorWheel(ctx, wheelX, wheelY, 15, wheelSpin, stateColor, b.active, b.active ? "PATH ON" : "WHEEL");

      ctx.restore();
    }
  }

  _drawCollapsingTiles(ctx, hazardManager) {
    for (const h of hazardManager.hazards) {
      if (h.type !== "collapsing_tile") continue;
      ctx.save();
      if (h.tileState === "solid") {
        ctx.fillStyle = "rgba(42, 62, 118, 0.8)";
        ctx.strokeStyle = "rgba(155, 205, 255, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeRect(h.x, h.y, h.w, h.h);
        ctx.fillStyle = "rgba(220, 240, 255, 0.2)";
        ctx.fillRect(h.x + 2, h.y + 2, h.w - 4, 4);
      } else if (h.tileState === "cracking") {
        const shake = Math.sin(h.stateTimer * 42) * 1.8;
        ctx.fillStyle = "rgba(255, 179, 0, 0.34)";
        ctx.strokeStyle = PALETTE.CORAL;
        ctx.lineWidth = 2;
        ctx.fillRect(h.x + shake, h.y, h.w, h.h);
        ctx.strokeRect(h.x + shake, h.y, h.w, h.h);
        ctx.beginPath();
        ctx.moveTo(h.x + 4, h.y + 4);
        ctx.lineTo(h.x + h.w * 0.55, h.y + h.h * 0.5);
        ctx.lineTo(h.x + h.w - 5, h.y + h.h - 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#03050C";
        ctx.strokeStyle = "rgba(255, 77, 109, 0.65)";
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
      // Deep 2.5D cast shadow
      ctx.fillStyle = "rgba(2, 4, 12, 0.68)";
      ctx.fillRect(w.x + 4, w.y + 6, w.w, w.h);

      // Base obsidian-slate masonry fill
      const grad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      grad.addColorStop(0, "#23335E");
      grad.addColorStop(1, "#0E1733");
      ctx.fillStyle = grad;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Staggered stone-titanium masonry brick courses clipped inside wall rect
      ctx.save();
      ctx.beginPath();
      ctx.rect(w.x, w.y, w.w, w.h);
      ctx.clip();

      const brickH = 9;
      const brickW = 22;
      let row = 0;
      for (let by = w.y; by < w.y + w.h; by += brickH) {
        const offset = (row % 2) * (brickW * 0.5);
        for (let bx = w.x - offset; bx < w.x + w.w; bx += brickW) {
          const shade = ((row * 7 + Math.round(bx)) % 3);
          ctx.fillStyle =
            shade === 0
              ? "rgba(255, 255, 255, 0.05)"
              : shade === 1
                ? "rgba(0, 0, 0, 0.16)"
                : "rgba(90, 140, 220, 0.07)";
          ctx.fillRect(bx + 1, by + 1, brickW - 2, brickH - 2);
        }
        row++;
      }
      ctx.restore();

      // Frosty brushed-titanium top ledge cap (matching screenshot platform caps)
      const capH = Math.min(5, Math.max(3, w.h * 0.25));
      const capGrad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + capH);
      capGrad.addColorStop(0, "#DCEBFF");
      capGrad.addColorStop(1, "#7296C4");
      ctx.fillStyle = capGrad;
      ctx.fillRect(w.x, w.y, w.w, capH);

      ctx.strokeStyle = "rgba(0, 229, 255, 0.36)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      ctx.restore();
    }
  }

  _drawDoors(ctx, doorManager, keyManager, lockManager, dep, time) {
    for (const d of doorManager.doors) {
      const slide = d.openProgress;
      const color = d.open ? PALETTE.EMERALD : "#D396FF";

      // Always render visible Door Path Creator Wheel anchored at door hinge
      const wheelX = d.x + d.w + 14 <= this.worldWidth - 22 ? d.x + d.w + 14 : Math.max(28, d.x - 14);
      const wheelY = d.y + d.h * 0.5;
      const spin = d.open ? time * 2.8 : time * 0.4;
      this._drawPathCreatorWheel(ctx, wheelX, wheelY, 11, spin, color, d.open);

      if (slide >= 0.99) continue;

      ctx.save();
      const horizontal = d.w >= d.h;
      const alpha = 1 - slide * 0.85;
      ctx.globalAlpha = alpha;

      if (horizontal) {
        const half = (d.w / 2) * (1 - slide);
        ctx.fillStyle = d.isHiddenWall ? "#1D2A4F" : "#27184E";
        ctx.strokeStyle = d.open ? PALETTE.EMERALD : PALETTE.MAGENTA;
        ctx.lineWidth = 2;
        ctx.fillRect(d.x, d.y, half, d.h);
        ctx.strokeRect(d.x, d.y, half, d.h);
        ctx.fillRect(d.x + d.w - half, d.y, half, d.h);
        ctx.strokeRect(d.x + d.w - half, d.y, half, d.h);
      } else {
        const half = (d.h / 2) * (1 - slide);
        ctx.fillStyle = d.isHiddenWall ? "#1D2A4F" : "#27184E";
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
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, exit.radius + 20);
    aura.addColorStop(0, unlocked ? "rgba(0, 230, 118, 0.48)" : "rgba(224, 64, 251, 0.24)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius + 20, 0, Math.PI * 2);
    ctx.fill();

    // Rotating portal ring
    ctx.rotate(time * (unlocked ? 1.8 : 0.45));
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Core pad
    ctx.rotate(-time * (unlocked ? 1.8 : 0.45));
    ctx.fillStyle = unlocked ? "rgba(0, 230, 118, 0.25)" : "rgba(29, 21, 74, 0.88)";
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius - 6, 0, Math.PI * 2);
    ctx.fill();

    // Floating golden-emerald Diamond Beacon above portal
    const diamondY = -exit.radius - 10 + Math.sin(time * 3) * 2.5;
    ctx.fillStyle = unlocked ? PALETTE.GOLD : "#B985FF";
    ctx.beginPath();
    ctx.moveTo(0, diamondY - 7);
    ctx.lineTo(5.5, diamondY);
    ctx.lineTo(0, diamondY + 7);
    ctx.lineTo(-5.5, diamondY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.WHITE;
    ctx.font = "700 10px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(unlocked ? "EXIT" : "SEALED", 0, 3.5);
    ctx.restore();
  }

  _drawLocks(ctx, lockManager, doorManager, dep, time) {
    for (const lock of lockManager.locks) {
      const state = dep.getNodeState(lock.id);
      const isHidden = state === NODE_STATES.HIDDEN;
      const isAvailable = state === NODE_STATES.AVAILABLE;
      const isDone = state === NODE_STATES.COMPLETED;
      const isWrong = lock.wrongFlash > 0;
      const color = isWrong
        ? PALETTE.CORAL
        : isDone
          ? PALETTE.EMERALD
          : isAvailable
            ? PALETTE.CYAN
            : isHidden
              ? "#7E6BA8"
              : "#D48CFF";

      // Always render the Path Creator Wheel behind every lock/power node so every solve's wheel is visible!
      const wheelSpin = isDone ? time * 2.4 : isAvailable ? time * 1.15 : time * 0.3;
      this._drawPathCreatorWheel(ctx, lock.x, lock.y, lock.radius + 7, wheelSpin, color, isDone || isAvailable);

      ctx.save();
      ctx.translate(lock.x, lock.y);

      // Shape based on mechanism kind
      ctx.fillStyle = "#0F1736";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;

      if (lock.kind === "power_node" || lock.kind === "energy_core") {
        ctx.rotate(time * (isAvailable ? 1.1 : 0.3));
        ctx.beginPath();
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const a = (Math.PI * 2 * i) / sides;
          const px = Math.cos(a) * (lock.radius - 2);
          const py = Math.sin(a) * (lock.radius - 2);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const r = lock.radius - 2;
        ctx.beginPath();
        ctx.roundRect(-r * 0.85, -r * 0.72, r * 1.7, r * 1.5, 6);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        const lift = isDone ? -5 : 0;
        ctx.arc(0, -r * 0.7 + lift, r * 0.45, Math.PI, 0);
        ctx.stroke();
      }

      ctx.rotate(0);
      ctx.fillStyle = PALETTE.WHITE;
      ctx.font = "700 9px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lock.label, 0, lock.radius + 17);

      if (lock.nearby && !isDone) {
        ctx.strokeStyle = PALETTE.WHITE;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, lock.radius + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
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
