import { GRID_SIZE, TOWNHALL_LEVELS, BUILDING_INFO, game } from "./config.js";
import {
  ANIM_DIRS,
  VILLAGE_BG_IMG,
  ASSETS_READY,
  TOWNHALL_SPRITES,
  BUILDING_LEVEL_SPRITES,
  CUSTOM_TROOP_SHEETS,
  SPRITE_SCALE,
  getReadySpriteAuto,
  getStripFrameCount,
  getIsoDirection4,
  getIsoDirection8
} from "./sprites.js";

export const canvas = document.getElementById("gameCanvas");
export const ctx = canvas.getContext("2d");
export const isoMetrics = { tw: 52, th: 42, originX: 400, originY: 60 };

const BG_CALIBRATION = {
  topU: 0.500,
  topV: 0.088,
  spanU: 0.576,
  spanV: 0.830
};

// Sakelar darurat: ubah ke true HANYA jika gambar sumber tertentu terbalik kiri/kanan.
// Untuk sistem 5 arah, membalik "ne"/"e"/"se" otomatis memperbaiki pasangan cerminnya ("nw"/"w"/"sw").
const STRIP_FLIP_FIX = {
  archer: {
    idle:    { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    run:     { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    attack1: { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    attack2: { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    die:     { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false }
  },
  barbarian: {
    idle:    { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    run:     { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    attack1: { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    attack2: { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false },
    die:     { n: false, ne: false, e: false, se: false, s: false, sw: false, w: false, nw: false, down: false, left: false, right: false, up: false }
  }
};

let bgDrawBounds = null;
const campUnitStates = new Map();
const troopAnimStates = new WeakMap();

let lastAnimNow = 0;
let animTime = 0;
let animDt = 1 / 60;

export function getTownHallLevel() {
  const th = game.buildings.find(b => b.type === "town_hall");
  return Math.max(1, Math.min(8, (th && th.level) || 1));
}

export function updateIsoMetrics() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const hasBg = Boolean(VILLAGE_BG_IMG && VILLAGE_BG_IMG.naturalWidth > 0);
  const aspect = hasBg
    ? (VILLAGE_BG_IMG.naturalHeight / VILLAGE_BG_IMG.naturalWidth)
    : 0.5625;

  const tileRatio = hasBg ? ((BG_CALIBRATION.spanV * aspect) / BG_CALIBRATION.spanU) : 0.65;

  const minTwForWidth = (canvas.width * BG_CALIBRATION.spanU) / GRID_SIZE;
  const minTwForHeight = (canvas.height * BG_CALIBRATION.spanU) / (GRID_SIZE * aspect);
  const hardMinTw = Math.max(18, minTwForWidth, minTwForHeight);

  const baseDim = Math.max(canvas.width, canvas.height);
  const minZoom = (hardMinTw * GRID_SIZE) / baseDim;
  const maxZoom = minZoom * 3.2;

  if (!game.camera.initializedDrone) {
    game.camera.zoom = minZoom * 1.12;
    game.camera.initializedDrone = true;
  }

  game.camera.zoom = Math.max(minZoom, Math.min(maxZoom, game.camera.zoom));

  const tw = Math.max(hardMinTw, (baseDim / GRID_SIZE) * game.camera.zoom);
  const th = tw * tileRatio;

  const drawW = (GRID_SIZE * tw) / BG_CALIBRATION.spanU;
  const drawH = drawW * aspect;

  const maxOffsetX = BG_CALIBRATION.topU * drawW - canvas.width / 2;
  const minOffsetX = canvas.width / 2 - (1 - BG_CALIBRATION.topU) * drawW;
  if (minOffsetX <= maxOffsetX) {
    game.camera.offsetX = Math.max(minOffsetX, Math.min(maxOffsetX, game.camera.offsetX));
  } else {
    game.camera.offsetX = 0;
  }

  const baseOriginY = (canvas.height - GRID_SIZE * th) / 2;
  const maxOffsetY = BG_CALIBRATION.topV * drawH - baseOriginY;
  const minOffsetY = canvas.height - (1 - BG_CALIBRATION.topV) * drawH - baseOriginY;
  if (minOffsetY <= maxOffsetY) {
    game.camera.offsetY = Math.max(minOffsetY, Math.min(maxOffsetY, game.camera.offsetY));
  } else {
    game.camera.offsetY = 0;
  }

  isoMetrics.tw = tw;
  isoMetrics.th = th;
  isoMetrics.originX = canvas.width / 2 + game.camera.offsetX;
  isoMetrics.originY = baseOriginY + game.camera.offsetY;
}

window.addEventListener("resize", updateIsoMetrics);

export function gridToScreen(gx, gy) {
  return {
    x: isoMetrics.originX + (gx - gy) * (isoMetrics.tw / 2),
    y: isoMetrics.originY + (gx + gy) * (isoMetrics.th / 2)
  };
}

export function screenToGrid(sx, sy) {
  const dx = sx - isoMetrics.originX;
  const dy = sy - isoMetrics.originY;
  const gx = Math.floor((dx / (isoMetrics.tw / 2) + dy / (isoMetrics.th / 2)) / 2);
  const gy = Math.floor((dy / (isoMetrics.th / 2) - dx / (isoMetrics.tw / 2)) / 2);
  return { gx, gy };
}

function bgNormToScreen(u, v) {
  if (!bgDrawBounds) return { x: 0, y: 0 };
  return {
    x: bgDrawBounds.x + u * bgDrawBounds.w,
    y: bgDrawBounds.y + v * bgDrawBounds.h
  };
}

export function spawnParticles(gx, gy, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.02 + Math.random() * 0.045;
    game.particles.push({ x: gx, y: gy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 22 });
  }
}

export function spawnFloatingText(gx, gy, text, color) {
  game.floatingTexts.push({ x: gx, y: gy, text, color, life: 32 });
}

function drawQuad(p1, p2, p3, p4, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawIsoDiamond(gx, gy, fill, stroke, lineWidth = 1) {
  const { tw, th } = isoMetrics;
  const top = gridToScreen(gx, gy);
  drawQuad(
    top,
    { x: top.x + tw / 2, y: top.y + th / 2 },
    { x: top.x, y: top.y + th },
    { x: top.x - tw / 2, y: top.y + th / 2 },
    fill, stroke, lineWidth
  );
}

function drawIsoPrism(gx, gy, scaleW, heightPx, colTop, colLeft, colRight, shakeX = 0, strokeCol = null) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(gx + 0.5, gy + 0.5);
  center.x += shakeX;
  const hw = (tw / 2) * scaleW;
  const hh = (th / 2) * scaleW;

  const tTop = { x: center.x, y: center.y - hh - heightPx };
  const tRight = { x: center.x + hw, y: center.y - heightPx };
  const tBot = { x: center.x, y: center.y + hh - heightPx };
  const tLeft = { x: center.x - hw, y: center.y - heightPx };

  const bRight = { x: center.x + hw, y: center.y };
  const bBot = { x: center.x, y: center.y + hh };
  const bLeft = { x: center.x - hw, y: center.y };

  drawQuad(tLeft, tBot, bBot, bLeft, colLeft, strokeCol, 0.8);
  drawQuad(tBot, tRight, bRight, bBot, colRight, strokeCol, 0.8);
  drawQuad(tTop, tRight, tBot, tLeft, colTop, strokeCol, 0.8);

  return { center, hw, hh, tTop, tRight, tBot, tLeft, bRight, bBot, bLeft };
}

function drawBuildingFootprint(gx, gy, scale = 0.95) {
  const { tw, th } = isoMetrics;
  const c = gridToScreen(gx + 0.5, gy + 0.5);

  const shadowGrad = ctx.createRadialGradient(c.x, c.y + 1, tw * 0.06, c.x, c.y + 2, tw * 0.48 * scale);
  shadowGrad.addColorStop(0, "rgba(22, 48, 12, 0.44)");
  shadowGrad.addColorStop(0.65, "rgba(32, 68, 16, 0.24)");
  shadowGrad.addColorStop(1, "rgba(45, 95, 22, 0)");

  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 2, tw * 0.48 * scale, th * 0.48 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLeveledSpriteBuilding(b, spriteCanvas, scaleMult, yAnchorOffset, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  const drawW = tw * scaleMult;
  const drawH = drawW * (spriteCanvas.height / spriteCanvas.width);
  const drawX = center.x - drawW * 0.5;
  const drawY = center.y + th * yAnchorOffset - drawH;

  const shGrad = ctx.createRadialGradient(center.x, center.y + th * 0.12, 3, center.x, center.y + th * 0.14, drawW * 0.44);
  shGrad.addColorStop(0, "rgba(18, 42, 10, 0.42)");
  shGrad.addColorStop(1, "rgba(18, 42, 10, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + th * 0.14, drawW * 0.44, th * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (flash) ctx.filter = "brightness(1.8)";
  ctx.drawImage(spriteCanvas, drawX, drawY, drawW, drawH);
  ctx.filter = "none";
  ctx.restore();

  return { center, drawX, drawY, drawW, drawH };
}

function drawAnimatedEnvironment(frameCount) {
  const { tw, th } = isoMetrics;

  if (VILLAGE_BG_IMG && VILLAGE_BG_IMG.complete && VILLAGE_BG_IMG.naturalWidth > 0) {
    const img = VILLAGE_BG_IMG;
    const topCorner = gridToScreen(0, 0);

    const drawW = (GRID_SIZE * tw) / BG_CALIBRATION.spanU;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    const drawX = topCorner.x - BG_CALIBRATION.topU * drawW;
    const drawY = topCorner.y - BG_CALIBRATION.topV * drawH;

    bgDrawBounds = { x: drawX, y: drawY, w: drawW, h: drawH };
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const splashPos = bgNormToScreen(0.218, 0.180);
    const splashPulse = Math.sin(frameCount * 0.14) * 3;
    const mistGrad = ctx.createRadialGradient(
      splashPos.x, splashPos.y, 2,
      splashPos.x, splashPos.y, tw * 0.85 + splashPulse
    );
    mistGrad.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    mistGrad.addColorStop(0.5, "rgba(224, 247, 250, 0.22)");
    mistGrad.addColorStop(1, "rgba(224, 247, 250, 0)");
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(splashPos.x, splashPos.y, tw * 0.9 + splashPulse, th * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    const riverPoints = [
      { u: 0.155, v: 0.295 },
      { u: 0.115, v: 0.460 },
      { u: 0.135, v: 0.655 },
      { u: 0.285, v: 0.835 },
      { u: 0.865, v: 0.725 },
      { u: 0.755, v: 0.855 }
    ];
    riverPoints.forEach((rp, idx) => {
      const shift = ((frameCount * 0.0003 + idx * 0.22) % 0.025);
      const p = bgNormToScreen(rp.u + shift, rp.v + shift * 0.5);
      const alpha = 0.22 + Math.abs(Math.sin(frameCount * 0.08 + idx)) * 0.32;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y - 2);
      ctx.lineTo(p.x + 7, p.y + 2);
      ctx.stroke();
    });
  } else {
    bgDrawBounds = null;
    ctx.fillStyle = "#2b4d24";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const showGrid = Boolean((game.selectedBuildingType || game.movingBuilding) && !game.raidMode);
  if (showGrid) {
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        drawIsoDiamond(x, y, null, "rgba(255, 255, 255, 0.28)", 0.9);
      }
    }
    if (game.hoverTile) {
      const occupied = game.buildings.some(
        b => b !== game.movingBuilding && b.gx === game.hoverTile.gx && b.gy === game.hoverTile.gy
      );
      drawIsoDiamond(
        game.hoverTile.gx,
        game.hoverTile.gy,
        occupied ? "rgba(239, 83, 80, 0.45)" : "rgba(255, 238, 88, 0.45)",
        "#ffffff",
        1.6
      );
    }
  }
}

function drawSunlightAndMotes(frameCount) {
  for (let i = 0; i < 12; i++) {
    const px = ((i * 113 + frameCount * 0.25) % canvas.width);
    const py = ((i * 71 + Math.sin(frameCount * 0.02 + i) * 24 + frameCount * 0.12) % canvas.height);
    const alpha = 0.22 + Math.abs(Math.sin(frameCount * 0.04 + i)) * 0.4;
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${alpha})` : `rgba(255, 248, 190, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawButterflies(frameCount) {
  for (let i = 0; i < 4; i++) {
    const gx = 2 + i * 3.1 + Math.sin(frameCount * 0.022 + i * 2) * 2.0;
    const gy = 2 + ((i * 2.9) % 11) + Math.cos(frameCount * 0.026 + i) * 2.0;
    const pos = gridToScreen(gx, gy);
    const wing = Math.abs(Math.sin(frameCount * 0.36 + i)) * 3.2 + 1;
    const floatY = Math.sin(frameCount * 0.1 + i) * 4;

    ctx.fillStyle = i % 2 === 0 ? "#fff59d" : "#ffffff";
    ctx.beginPath();
    ctx.ellipse(pos.x - 1.5, pos.y - 10 + floatY, wing, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(pos.x + 1.5, pos.y - 10 + floatY, wing, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// TOWN HALL & BANGUNAN EVOLUSI (1 - 8)
// ==========================================
function drawTownHall3D(b, frameCount, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  const lvl = getTownHallLevel();
  const lvlInfo = TOWNHALL_LEVELS[lvl - 1];
  const spriteCanvas = TOWNHALL_SPRITES[lvl - 1];

  if (spriteCanvas) {
    const info = drawLeveledSpriteBuilding(b, spriteCanvas, lvlInfo ? lvlInfo.scale : 1.55, 0.45, shakeX, flash);

    if (lvl >= 2 && frameCount % 18 === 0) {
      game.smokePuffs.push({ x: center.x - tw * 0.14, y: info.drawY + info.drawH * 0.18, r: 2.2, life: 48 });
    }
    return;
  }

  drawBuildingFootprint(b.gx, b.gy, 1.05);
  drawIsoPrism(b.gx, b.gy, 0.92, th * 0.28, "#b0bec5", "#78909c", "#546e7a", shakeX, "#263238");
  const body = drawIsoPrism(b.gx, b.gy, 0.80, th * 0.95, flash ? "#fff" : "#ffe0b2", "#e6b88a", "#c4905e", shakeX, "#4e342e");
  const apex = { x: body.center.x, y: body.tTop.y - th * 0.65 };
  drawQuad(body.tLeft, body.tBot, apex, apex, flash ? "#ff8a80" : "#c62828", "#4a0000");
  drawQuad(body.tBot, body.tRight, apex, apex, flash ? "#ff5252" : "#8e0000", "#3a0000");
}

function drawBarracks3D(b, frameCount, shakeX, flash) {
  const thIdx = getTownHallLevel() - 1;
  const sprite = BUILDING_LEVEL_SPRITES.barracks[thIdx];
  if (sprite) {
    const scales = [1.22, 1.26, 1.38, 1.36, 1.42, 1.44, 1.48, 1.54];
    drawLeveledSpriteBuilding(b, sprite, scales[thIdx] || 1.35, 0.38, shakeX, flash);
  }
}

function drawStorage3D(b, kind, frameCount, shakeX, flash) {
  const thIdx = getTownHallLevel() - 1;
  const sprite = BUILDING_LEVEL_SPRITES[kind] && BUILDING_LEVEL_SPRITES[kind][thIdx];
  if (sprite) {
    const scales = [0.95, 1.02, 1.06, 1.14, 1.22, 1.28, 1.34, 1.40];
    drawLeveledSpriteBuilding(b, sprite, scales[thIdx] || 1.15, 0.35, shakeX, flash);
  }
}

function drawArcherTower3D(b, frameCount, shakeX, flash) {
  const thIdx = getTownHallLevel() - 1;
  const sprite = BUILDING_LEVEL_SPRITES.archer_tower[thIdx];
  if (sprite) {
    const scales = [0.92, 0.96, 1.04, 1.08, 1.14, 1.18, 1.26, 1.34];
    drawLeveledSpriteBuilding(b, sprite, scales[thIdx] || 1.12, 0.35, shakeX, flash);
  }
}

function drawDragonTower3D(b, frameCount, shakeX, flash) {
  const thIdx = getTownHallLevel() - 1;
  const sprite = BUILDING_LEVEL_SPRITES.dragon_tower[thIdx];
  if (sprite) {
    const scales = [0.98, 1.04, 1.14, 1.18, 1.22, 1.28, 1.44, 1.54];
    drawLeveledSpriteBuilding(b, sprite, scales[thIdx] || 1.20, 0.36, shakeX, flash);
  }
}

function drawCannon3D(b, center, shakeX, flash) {
  const thIdx = getTownHallLevel() - 1;
  const sprite = BUILDING_LEVEL_SPRITES.cannon[thIdx];
  if (sprite) {
    const scales = [1.02, 1.05, 1.08, 1.10, 1.12, 1.16, 1.24, 1.28];
    const recX = -(b.recoil || 0) * 0.45;
    drawLeveledSpriteBuilding(b, sprite, scales[thIdx] || 1.12, 0.35, shakeX + recX, flash);
  }
}

function drawArmyCamp3D(b, frameCount, center, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 1.05);

  ctx.strokeStyle = "#78909c";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, tw * 0.42, th * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(center.x - 6, center.y + 2); ctx.lineTo(center.x + 6, center.y - 2);
  ctx.moveTo(center.x - 5, center.y - 2); ctx.lineTo(center.x + 5, center.y + 2);
  ctx.stroke();

  const flicker = Math.sin(frameCount * 0.35) * 2;
  ctx.fillStyle = flash ? "#fff" : "#e64a19";
  ctx.beginPath();
  ctx.arc(center.x, center.y - 3, th * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ff9800";
  ctx.beginPath();
  ctx.arc(center.x, center.y - 5 - flicker * 0.3, th * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldMine3D(b, frameCount, center, shakeX, flash) {
  const { th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.98);
  drawIsoPrism(b.gx, b.gy, 0.84, th * 0.65, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX, "#261815");
  ctx.fillStyle = "#ffd700";
  ctx.beginPath();
  ctx.arc(center.x - 3, center.y + 2, 3.2, 0, Math.PI * 2);
  ctx.arc(center.x + 3, center.y + 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawElixirCollector3D(b, frameCount, center, shakeX, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.96);
  drawIsoPrism(b.gx, b.gy, 0.78, th * 0.25, flash ? "#fff" : "#90a4ae", "#607d8b", "#37474f", shakeX, "#263238");

  const tankW = tw * 0.36;
  const tankH = th * 0.85;
  const tankX = center.x - tankW * 0.5;
  const tankY = center.y - th * 0.18 - tankH;

  ctx.fillStyle = "rgba(225, 190, 231, 0.35)";
  ctx.fillRect(tankX, tankY, tankW, tankH);
  ctx.fillStyle = "#e040fb";
  ctx.fillRect(tankX + 1.5, tankY + tankH * 0.3, tankW - 3, tankH * 0.68);
  ctx.strokeStyle = "#cfd8dc";
  ctx.strokeRect(tankX, tankY, tankW, tankH);
}

function drawWall3D(b, shakeX, flash) {
  const { th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.82);
  drawIsoPrism(
    b.gx, b.gy, 0.86, th * 0.68,
    flash ? "#fff" : "#eceff1",
    flash ? "#ffe082" : "#b0bec5",
    flash ? "#ffd54f" : "#78909c",
    shakeX, "#37474f"
  );
}

function drawConstructionScaffolding(b, progress) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  const h = th * 0.95;
  const w = tw * 0.38;

  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 2;
  [
    { x: center.x - w, y: center.y },
    { x: center.x + w, y: center.y }
  ].forEach(p => {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - h);
    ctx.stroke();
  });

  const barW = tw * 0.72;
  const barY = center.y - h - 8;
  ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
  ctx.fillRect(center.x - barW / 2, barY, barW, 5);
  ctx.fillStyle = "#ffca28";
  ctx.fillRect(center.x - barW / 2, barY, barW * progress, 5);
}

function drawBuilding3D(b, frameCount, isTargeted) {
  const { tw, th } = isoMetrics;
  if (b.hitFlash > 0) b.hitFlash--;
  if (b.shake > 0) b.shake--;
  if (b.recoil > 0) b.recoil *= 0.8;

  const shakeX = b.shake > 0 ? Math.sin(b.shake * 1.8) * 3.5 : 0;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  if (b.hp <= 0) {
    drawIsoDiamond(b.gx, b.gy, "rgba(62, 52, 42, 0.85)", "#2b241e");
    return;
  }

  const isSelected = !game.raidMode && game.selectedVillageBuilding === b;
  if (isSelected) {
    const pulse = 1 + Math.sin(frameCount * 0.16) * 0.06;
    drawIsoDiamond(b.gx, b.gy, "rgba(255, 255, 255, 0.22)", "#fff59d", 2.2);
    ctx.strokeStyle = "rgba(255, 238, 88, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, tw * 0.54 * pulse, th * 0.54 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isTargeted && game.raidMode) {
    const pulse = 1 + Math.sin(frameCount * 0.25) * 0.08;
    ctx.strokeStyle = "rgba(255, 82, 82, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, Math.max(1, tw * 0.48 * pulse), Math.max(1, th * 0.48 * pulse), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const flash = b.hitFlash > 0;
  const buildProg = b.buildProgress === undefined ? 1 : b.buildProgress;

  ctx.save();
  if (buildProg < 1) {
    const riseOffset = (1 - buildProg) * th * 0.45;
    ctx.translate(0, riseOffset);
    ctx.globalAlpha = 0.72 + buildProg * 0.28;
  }

  if (b.type === "town_hall") {
    drawTownHall3D(b, frameCount, shakeX, flash);
  } else if (b.type === "barracks") {
    drawBarracks3D(b, frameCount, shakeX, flash);
  } else if (b.type === "gold_storage" || b.type === "elixir_storage" || b.type === "dark_storage") {
    drawStorage3D(b, b.type, frameCount, shakeX, flash);
  } else if (b.type === "archer_tower") {
    drawArcherTower3D(b, frameCount, shakeX, flash);
  } else if (b.type === "dragon_tower") {
    drawDragonTower3D(b, frameCount, shakeX, flash);
  } else if (b.type === "army_camp") {
    drawArmyCamp3D(b, frameCount, center, flash);
  } else if (b.type === "gold_mine") {
    drawGoldMine3D(b, frameCount, center, shakeX, flash);
  } else if (b.type === "elixir_collector") {
    drawElixirCollector3D(b, frameCount, center, shakeX, flash);
  } else if (b.type === "cannon") {
    drawCannon3D(b, center, shakeX, flash);
  } else if (b.type === "wall") {
    drawWall3D(b, shakeX, flash);
  }

  ctx.restore();

  if (isSelected) {
    const info = BUILDING_INFO[b.type];
    const title = `${info ? info.name : b.type} (Lv.${b.level || 1})`;
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    const textW = ctx.measureText(title).width + 14;
    const labelY = center.y - th * 1.15;

    ctx.fillStyle = "rgba(20, 14, 10, 0.85)";
    ctx.beginPath();
    ctx.roundRect(center.x - textW / 2, labelY - 12, textW, 18, 6);
    ctx.fill();
    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.fillText(title, center.x, labelY + 1);
  }

  if (buildProg < 1) {
    drawConstructionScaffolding(b, buildProg);
  }

  if (b.hp < b.maxHp) {
    const bw = tw * 0.78;
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.55, bw, 4.5);
    ctx.fillStyle = "#2ecc71";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.55, bw * (b.hp / b.maxHp), 4.5);
  }
}

// ==========================================
// BUILDER 3D & KARAKTER (DUAL-MODE: 4 ARAH & 5-8 ARAH)
// ==========================================
function drawBuilder3D(b, frameCount) {
  const pos = gridToScreen(b.x, b.y);
  const scale = isoMetrics.tw / 38;
  const isMoving = Math.hypot(b.tx - b.x, b.ty - b.y) > 0.1;
  const isWorking = b.isWorking;

  const stridePhase = frameCount * 0.24;
  const legAngle = isMoving ? Math.sin(stridePhase) * 0.75 : 0.05;
  const bobY = isMoving ? Math.abs(Math.sin(stridePhase)) * -2.4 : (isWorking ? Math.abs(Math.sin(frameCount * 0.36)) * -1.4 : Math.sin(frameCount * 0.08) * 0.4);
  const hammerSwing = isWorking ? Math.sin(frameCount * 0.36) * 1.35 - 0.3 : (isMoving ? -Math.sin(stridePhase) * 0.4 : 0.1);

  ctx.fillStyle = "rgba(15, 36, 8, 0.45)";
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 1.5 * scale, 7 * scale, 3.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pos.x, pos.y + bobY * scale);
  ctx.scale(b.facing * scale, scale);

  ctx.save();
  ctx.translate(-1.2, -7);
  ctx.rotate(-legAngle);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-2, 0, 4, 4.5);
  ctx.fillStyle = "#3e2723";
  ctx.fillRect(-2.2, 4.2, 4.8, 3.5);
  ctx.restore();

  ctx.save();
  ctx.translate(0, -7.5);
  ctx.rotate(isWorking ? 0.22 : (isMoving ? 0.15 : 0));
  ctx.fillStyle = "#1976d2";
  ctx.fillRect(-4.6, -9.8, 9.2, 9.8);
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(-3.4, -8.5, 6.8, 8.5);
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(-4.6, -2.5, 9.2, 2.2);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(0.5, -2.5, 2.2, 2.2);

  ctx.save();
  ctx.translate(0.5, -13.5);
  ctx.fillStyle = "#f8c794";
  ctx.beginPath();
  ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#6d4c41";
  ctx.beginPath();
  ctx.arc(0, -1.2, 5.1, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-5.2, -2, 10.6, 2.2);
  ctx.fillRect(-5.2, -1, 2.4, 3.8);

  ctx.fillStyle = "#111";
  ctx.fillRect(2.3, -1.2, 1.5, 1.5);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(1.5, 1.2, 3.2, 1.3);
  ctx.restore();

  ctx.save();
  ctx.translate(1.2, -8.2);
  ctx.rotate(hammerSwing);
  ctx.fillStyle = "#f4b982";
  ctx.fillRect(-1.2, -1.2, 5.5, 2.6);
  ctx.fillStyle = "#a1887f";
  ctx.fillRect(4, -7, 2.2, 10);
  ctx.fillStyle = "#455a64";
  ctx.fillRect(1.5, -9, 7.2, 3.8);
  ctx.restore();

  ctx.restore();

  ctx.save();
  ctx.translate(1.2, -7);
  ctx.rotate(legAngle);
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(-2, 0, 4, 4.5);
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(-2.2, 4.2, 4.8, 3.5);
  ctx.restore();

  ctx.restore();
}

function drawGroundShadow(px, py, rx, ry, alphaMult = 1) {
  const safeRx = Math.max(1, rx);
  const safeRy = Math.max(1, ry);
  const grad = ctx.createRadialGradient(px, py, safeRx * 0.15, px, py, safeRx);
  grad.addColorStop(0, `rgba(10, 26, 6, ${0.62 * alphaMult})`);
  grad.addColorStop(0.65, `rgba(15, 36, 8, ${0.34 * alphaMult})`);
  grad.addColorStop(1, "rgba(15, 36, 8, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(px, py, safeRx, safeRy, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawUnitHealthBar(px, topY, hpRatio, scale) {
  const safeRatio = Math.max(0, Math.min(1, hpRatio));
  if (safeRatio >= 1) return;
  const bw = 15 * scale;
  ctx.fillStyle = "rgba(0,0,0,0.82)";
  ctx.fillRect(px - bw / 2, topY, bw, 3);
  ctx.fillStyle = safeRatio > 0.45 ? "#4fc3f7" : (safeRatio > 0.2 ? "#ffca28" : "#ff5252");
  ctx.fillRect(px - bw / 2, topY, bw * safeRatio, 3);
}

// Efek gerak prosedural (idle napas, bobbing lari, 3 fase serang mengikuti vektor target, tumbang/fade mati)
function computeProceduralMotion({
  isMoving,
  isAttacking,
  isDying,
  isSinglePose,
  hasRealDieFrames,
  facing,
  safeId,
  scale,
  attackProgress,
  hitFlash,
  deathRatio,
  aimTilt,
  aimDirX,
  aimDirY
}) {
  const speedVar = 0.93 + ((Math.abs(Math.floor(safeId) * 17) % 15) / 100);
  const phase = safeId * 1.37;
  const dirSign = facing >= 0 ? 1 : -1;
  const ax = Number.isFinite(aimDirX) ? aimDirX : dirSign;
  const ay = Number.isFinite(aimDirY) ? aimDirY : 0;

  let bobY = 0;
  let lungeX = 0;
  let lungeY = 0;
  let tilt = 0;
  let scaleX = 1;
  let scaleY = 1;
  let alpha = 1;

  if (isDying) {
    const dieProg = 1 - deathRatio;
    if (hasRealDieFrames) {
      alpha = deathRatio < 0.35 ? deathRatio / 0.35 : 1;
    } else {
      const fall = Math.min(1, dieProg * 1.85);
      tilt = dirSign * fall * 1.35;
      bobY = fall * 3.0 * scale;
      scaleY = 1 - fall * 0.14;
      alpha = Math.max(0, Math.min(1, deathRatio * 1.25));
    }
    return { bobY, lungeX, lungeY, tilt, scaleX, scaleY, alpha, shadowScale: Math.max(0.25, alpha) };
  }

  if (isAttacking) {
    const p = attackProgress;
    const fxMult = isSinglePose ? 1.0 : 0.45;
    let push = 0;

    if (p < 0.30) {
      const k = p / 0.30;
      push = -2.8 * k * scale * fxMult;
      tilt = -ax * 0.13 * k * fxMult;
      scaleY = 1 - 0.065 * k * fxMult;
      scaleX = 1 + 0.055 * k * fxMult;
    } else if (p < 0.52) {
      const k = (p - 0.30) / 0.22;
      push = (-2.8 + 8.6 * k) * scale * fxMult;
      tilt = ax * (-0.13 + 0.31 * k) * fxMult;
      bobY = -Math.sin(k * Math.PI) * 2.2 * scale * fxMult;
      scaleX = 1 + 0.08 * fxMult;
      scaleY = 1 - 0.055 * fxMult;
    } else {
      const e = 1 - (p - 0.52) / 0.48;
      push = 5.8 * e * scale * fxMult;
      tilt = ax * 0.18 * e * fxMult;
      scaleX = 1 + 0.05 * e * fxMult;
      scaleY = 1 - 0.035 * e * fxMult;
    }

    lungeX = ax * push;
    lungeY = ay * push * 0.65;
    tilt += Math.max(-0.18, Math.min(0.18, aimTilt || 0)) * 0.25;
  } else if (isMoving) {
    const stride = animTime * (isSinglePose ? 13.5 : 11.0) * speedVar + phase;
    const s = Math.sin(stride);
    const absS = Math.abs(s);

    const bounceAmp = isSinglePose ? 4.2 : 1.7;
    const tiltAmp = isSinglePose ? 0.085 : 0.032;
    const sqAmp = isSinglePose ? 0.065 : 0.025;

    bobY = -absS * bounceAmp * scale;
    tilt = s * tiltAmp + (isSinglePose ? dirSign * 0.045 : 0);
    scaleY = 1 + (absS - 0.45) * sqAmp;
    scaleX = 1 - (absS - 0.45) * (sqAmp * 0.75);
  } else {
    const breath = Math.sin(animTime * 3.4 * speedVar + phase);
    scaleY = 1 + breath * 0.026;
    scaleX = 1 - breath * 0.016;
  }

  if (hitFlash > 0) {
    scaleX *= 1.07;
    scaleY *= 0.92;
  }

  const shadowScale = Math.max(0.72, 1 + bobY / Math.max(8, 16 * scale));
  return { bobY, lungeX, lungeY, tilt, scaleX, scaleY, alpha, shadowScale };
}

function getTroopRenderState(t) {
  let st = troopAnimStates.get(t);
  if (!st) {
    st = {
      lastX: t.x,
      lastY: t.y,
      moveHoldSec: 0,
      seenAttackMax: t.attackMax || 0,
      age: 0,
      facing: t.facing < 0 ? -1 : 1,
      dir4: t.dir || "down",
      dir8: t.dir8 || "S",
      aimDirX: t.facing < 0 ? -1 : 1,
      aimDirY: 0,
      hasScreenDir: false
    };
    troopAnimStates.set(t, st);
  }

  const disp = Math.hypot(t.x - st.lastX, t.y - st.lastY);
  if (disp > 0.0009) {
    st.moveHoldSec = 0.14;
    const pPrev = gridToScreen(st.lastX, st.lastY);
    const pCurr = gridToScreen(t.x, t.y);
    const mdx = pCurr.x - pPrev.x;
    const mdy = pCurr.y - pPrev.y;
    const mLen = Math.hypot(mdx, mdy);

    if (mLen > 0.08) {
      st.dir4 = getIsoDirection4(mdx, mdy);
      st.dir8 = getIsoDirection8(mdx, mdy);
      if (Math.abs(mdx) > 0.04) st.facing = mdx >= 0 ? 1 : -1;
      st.aimDirX = mdx / mLen;
      st.aimDirY = mdy / mLen;
      st.hasScreenDir = true;
    }
  } else {
    st.moveHoldSec = Math.max(0, st.moveHoldSec - animDt);
  }

  st.lastX = t.x;
  st.lastY = t.y;
  st.age += animDt;

  if (t.attackAnim > 0) {
    st.seenAttackMax = Math.max(st.seenAttackMax, t.attackMax || 0, t.attackAnim);
  } else {
    st.seenAttackMax = t.attackMax || 0;
  }

  const tgtX = t.targetRef
    ? (Number.isFinite(t.targetRef.gx) ? (t.targetRef.gx + 0.5) : t.targetRef.x)
    : NaN;
  const tgtY = t.targetRef
    ? (Number.isFinite(t.targetRef.gy) ? (t.targetRef.gy + 0.5) : t.targetRef.y)
    : NaN;
  const hasTarget = Boolean(t.targetRef && Number.isFinite(tgtX) && Number.isFinite(tgtY));
  const aliveTarget = hasTarget && (t.targetRef.hp || 0) > 0;

  const distFallback = st.age < 0.12 && t.hp > 0 && aliveTarget
    ? Math.hypot(tgtX - t.x, tgtY - t.y) > t.range
    : false;

  const isAttacking = t.hp > 0 && (t.attackAnim || 0) > 0;
  const isMoving = t.hp > 0 && !isAttacking && (st.moveHoldSec > 0 || distFallback);
  const attackMax = t.attackMax || st.seenAttackMax || 32;

  if (hasTarget && (isAttacking || (!isMoving && aliveTarget) || (!st.hasScreenDir && aliveTarget))) {
    const pSelf = gridToScreen(t.x, t.y);
    const pTarget = gridToScreen(tgtX, tgtY);
    const tdx = pTarget.x - pSelf.x;
    const tdy = pTarget.y - pSelf.y;
    const tLen = Math.hypot(tdx, tdy);

    if (tLen > 0.5) {
      st.dir4 = getIsoDirection4(tdx, tdy);
      st.dir8 = getIsoDirection8(tdx, tdy);
      if (Math.abs(tdx) > 0.25) st.facing = tdx >= 0 ? 1 : -1;
      st.aimDirX = tdx / tLen;
      st.aimDirY = tdy / tLen;
      st.hasScreenDir = true;
    }
  } else if (!st.hasScreenDir) {
    st.facing = t.facing < 0 ? -1 : 1;
    st.dir4 = t.dir || "down";
    st.dir8 = t.dir8 || "S";
    st.aimDirX = st.facing;
    st.aimDirY = 0;
  }

  return {
    isMoving,
    attackMax,
    facing: st.facing,
    dir4: st.dir4,
    dir8: st.dir8,
    aimDirX: st.aimDirX,
    aimDirY: st.aimDirY
  };
}

function spawnFootDust(px, py, facing, widthPx, frameCount, safeId) {
  if (game.smokePuffs.length > 160) return;
  if ((frameCount + Math.floor(Math.abs(safeId) * 3)) % 10 === 0) {
    game.smokePuffs.push({
      x: px - (facing >= 0 ? 1 : -1) * (widthPx * 0.12),
      y: py + 1,
      r: 1.5,
      life: 14
    });
  }
}

function drawHumanSprite(
  gx, gy, type, facing, dir4, isMoving, attackAnim, attackMax,
  id, frameCount, hpRatio, hitFlash = 0, deathTimer = 0, deathMax = 48,
  aimTilt = 0, dir8 = "S", currentAttackAnim = "attack1", forceDying = false,
  aimDirX = null, aimDirY = null
) {
  const pos = gridToScreen(gx, gy);
  const scale = isoMetrics.tw / 36;
  const safeId = Number.isFinite(id) ? id : 0;
  const safeFacing = facing < 0 ? -1 : 1;
  const isDying = forceDying || deathTimer > 0;
  const isAttacking = !isDying && attackAnim > 0;
  const dirKey = dir4 || "down";
  const dir8Key = String(dir8 || "S").toUpperCase();

  const maxAtk = Math.max(1, attackMax || 32);
  const attackProgress = isAttacking ? Math.min(0.999, Math.max(0, 1 - (attackAnim / maxAtk))) : 0;
  const safeDeathMax = Math.max(1, deathMax || 48);
  const deathRatio = isDying ? Math.max(0, Math.min(1, deathTimer / safeDeathMax)) : 1;

  if (isDying && deathRatio <= 0.01) return;

  // 1. PRIORITAS UTAMA: Dual-Mode Sprite Engine (4 arah & 5-8 arah otomatis per unit/aksi)
  const spriteOpts = { dir4: dirKey, dir8: dir8Key };
  const diePick = isDying ? getReadySpriteAuto(type, "die", aimDirX ?? safeFacing, aimDirY ?? 0, spriteOpts) : null;
  const animStateName = isDying
    ? (diePick ? "die" : "idle")
    : (isAttacking ? (currentAttackAnim || "attack1") : (isMoving ? "run" : "idle"));
  const spritePick = isDying
    ? (diePick || getReadySpriteAuto(type, "idle", aimDirX ?? safeFacing, aimDirY ?? 0, spriteOpts))
    : getReadySpriteAuto(type, animStateName, aimDirX ?? safeFacing, aimDirY ?? 0, spriteOpts);
  const stripImg = spritePick ? spritePick.img : null;

  if (stripImg) {
    const rawW = stripImg.naturalWidth || stripImg.width || 0;
    const rawH = stripImg.naturalHeight || stripImg.height || 0;
    if (rawW > 0 && rawH > 0) {
      const totalFrames = spritePick.frameCount || getStripFrameCount(stripImg);
      const frameW = rawW / totalFrames;
      const frameH = rawH;
      const speedVar = 0.93 + ((Math.abs(Math.floor(safeId) * 17) % 15) / 100);

      let frameIdx = 0;
      if (isDying) {
        frameIdx = diePick
          ? Math.floor(Math.min(0.999, 1 - deathRatio) * totalFrames)
          : 0;
      } else if (isAttacking) {
        frameIdx = Math.floor(attackProgress * totalFrames);
      } else if (isMoving) {
        frameIdx = Math.floor((animTime * 11.5 * speedVar + safeId * 1.3) % totalFrames);
      } else {
        frameIdx = Math.floor((animTime * 5.0 * speedVar + safeId * 1.3) % totalFrames);
      }

      // Skala & titik kaki otomatis mengikuti preset (4 arah: 50%/72% atau 56%/76%, 5-8 arah: 58%/78%, lama: 88%/92.5%)
      const mult = type === "archer" ? SPRITE_SCALE.archerLpc : SPRITE_SCALE.barbarian;
      const bodyH = isoMetrics.tw * mult * (spritePick.scale ?? 1.0);
      const charFill = Math.max(0.25, Math.min(1.0, spritePick.charFill ?? 0.56));
      const footAnchorY = Math.max(0.4, Math.min(1.0, spritePick.footAnchorY ?? 0.76));
      const drawH = bodyH * (0.88 / charFill);
      const drawW = drawH * (frameW / frameH);

      const motion = computeProceduralMotion({
        isMoving,
        isAttacking,
        isDying,
        isSinglePose: totalFrames <= 1,
        hasRealDieFrames: Boolean(diePick && totalFrames > 1),
        facing: safeFacing,
        safeId,
        scale,
        attackProgress,
        hitFlash,
        deathRatio,
        aimTilt,
        aimDirX,
        aimDirY
      });

      if (isMoving && !isDying && !isAttacking) {
        spawnFootDust(pos.x, pos.y, safeFacing, drawW, frameCount, safeId);
      }

      drawGroundShadow(
        pos.x + motion.lungeX * 0.4,
        pos.y + 1 + motion.lungeY * 0.4,
        isoMetrics.tw * 0.22 * motion.shadowScale,
        isoMetrics.th * 0.22 * motion.shadowScale,
        motion.alpha
      );

      const flipStateKey = spritePick.animKey || animStateName;
      const flipDirKey = spritePick.srcDir || dirKey;
      const manualFlip = Boolean(
        STRIP_FLIP_FIX[type] &&
        STRIP_FLIP_FIX[type][flipStateKey] &&
        STRIP_FLIP_FIX[type][flipStateKey][flipDirKey]
      );
      const flipH = Boolean(spritePick.flipX) !== manualFlip;

      ctx.save();
      ctx.globalAlpha = motion.alpha;
      ctx.imageSmoothingEnabled = spritePick.smooth !== false;
      if (spritePick.smooth !== false) ctx.imageSmoothingQuality = "high";
      ctx.translate(pos.x + motion.lungeX, pos.y + motion.bobY + motion.lungeY);
      ctx.rotate(motion.tilt);
      ctx.scale(motion.scaleX, motion.scaleY);
      if (flipH) ctx.scale(-1, 1);
      if (hitFlash > 0 && !isDying) ctx.filter = "brightness(1.75)";

      ctx.drawImage(
        stripImg,
        frameIdx * frameW, 0, frameW, frameH,
        -drawW * 0.5, -drawH * footAnchorY, drawW, drawH
      );
      ctx.filter = "none";
      ctx.restore();

      if (!isDying) {
        drawUnitHealthBar(pos.x, pos.y - bodyH * 0.96, hpRatio, scale);
      }
      return;
    }
  }

  // 2. CADANGAN KEDUA: Sprite sheet utuh (archer_sheet.png / barbarian_sheet.png)
  const customSheet = CUSTOM_TROOP_SHEETS[type];
  if (customSheet) {
    const mult = type === "archer" ? SPRITE_SCALE.archerLpc : SPRITE_SCALE.barbarian;
    const drawSize = isoMetrics.tw * mult;
    const speedVar = 0.93 + ((Math.abs(Math.floor(safeId) * 17) % 15) / 100);
    let cell = null;
    let isSinglePose = false;
    let hasRealDieFrames = false;

    if (customSheet.is8Dir) {
      if (isDying && Array.isArray(customSheet.die) && customSheet.die.length > 0) {
        hasRealDieFrames = customSheet.die.length > 1;
        const dieIdx = Math.floor(Math.min(0.999, 1 - deathRatio) * customSheet.die.length);
        cell = customSheet.die[dieIdx];
      } else if (isAttacking && customSheet.attack) {
        isSinglePose = true;
        cell = customSheet.attack[dir8Key] || customSheet.attack.S;
      } else if (isMoving && customSheet.run) {
        isSinglePose = true;
        cell = customSheet.run[dir8Key] || customSheet.run.S;
      } else if (customSheet.idle) {
        isSinglePose = true;
        cell = customSheet.idle[dir8Key] || customSheet.idle.S;
      }
    } else {
      let frames = Array.isArray(customSheet.idle) ? customSheet.idle : [];
      let frameIdx = frames.length > 0 ? Math.floor((animTime * 5.2 * speedVar + safeId * 1.3) % frames.length) : 0;

      if (isDying && Array.isArray(customSheet.die) && customSheet.die.length > 0) {
        frames = customSheet.die;
        hasRealDieFrames = frames.length > 1;
        frameIdx = Math.floor(Math.min(0.999, 1 - deathRatio) * frames.length);
      } else if (isAttacking && Array.isArray(customSheet.attack) && customSheet.attack.length > 0) {
        frames = customSheet.attack;
        frameIdx = Math.floor(attackProgress * frames.length);
      } else if (isMoving && Array.isArray(customSheet.run) && customSheet.run.length > 0) {
        frames = customSheet.run;
        frameIdx = Math.floor((animTime * 12.0 * speedVar + safeId * 1.3) % frames.length);
      }

      isSinglePose = frames.length <= 1;
      cell = frames.length > 0 ? frames[frameIdx % frames.length] : null;
    }

    if (type === "archer" && isMoving && !isAttacking && !isDying) {
      isSinglePose = true;
    }

    if (cell) {
      const motion = computeProceduralMotion({
        isMoving,
        isAttacking,
        isDying,
        isSinglePose,
        hasRealDieFrames,
        facing: safeFacing,
        safeId,
        scale,
        attackProgress,
        hitFlash,
        deathRatio,
        aimTilt,
        aimDirX,
        aimDirY
      });

      if (isMoving && !isDying && !isAttacking) {
        spawnFootDust(pos.x, pos.y, safeFacing, drawSize, frameCount, safeId);
      }

      drawGroundShadow(
        pos.x + motion.lungeX * 0.4,
        pos.y + 1 + motion.lungeY * 0.4,
        isoMetrics.tw * 0.22 * motion.shadowScale,
        isoMetrics.th * 0.22 * motion.shadowScale,
        motion.alpha
      );

      ctx.save();
      ctx.globalAlpha = motion.alpha;
      ctx.translate(pos.x + motion.lungeX, pos.y + motion.bobY + motion.lungeY);
      ctx.rotate(motion.tilt);
      ctx.scale(motion.scaleX, motion.scaleY);
      if (!customSheet.is8Dir && safeFacing < 0) ctx.scale(-1, 1);
      if (hitFlash > 0 && !isDying) ctx.filter = "brightness(1.75)";
      ctx.drawImage(cell, -drawSize * 0.5, -drawSize * 0.925, drawSize, drawSize);
      ctx.filter = "none";
      ctx.restore();

      if (!isDying) {
        drawUnitHealthBar(pos.x, pos.y - drawSize * 0.94, hpRatio, scale);
      }
      return;
    }
  }

  // 3. CADANGAN PASTI TAMPIL (JIKA FILE PNG BELUM ADA DI FOLDER ASSETS)
  const stridePhase = animTime * 12.5 + safeId * 1.4;
  const legAngle = isMoving ? Math.sin(stridePhase) * 0.72 : 0.04;
  const motion = computeProceduralMotion({
    isMoving,
    isAttacking,
    isDying,
    isSinglePose: false,
    hasRealDieFrames: false,
    facing: safeFacing,
    safeId,
    scale,
    attackProgress,
    hitFlash,
    deathRatio,
    aimTilt,
    aimDirX,
    aimDirY
  });

  drawGroundShadow(
    pos.x + motion.lungeX * 0.4,
    pos.y + 1 + motion.lungeY * 0.4,
    6.2 * scale * motion.shadowScale,
    3.0 * scale * motion.shadowScale,
    motion.alpha
  );

  ctx.save();
  ctx.globalAlpha = motion.alpha;
  ctx.translate(pos.x + motion.lungeX, pos.y + motion.bobY + motion.lungeY);
  ctx.rotate(motion.tilt);
  ctx.scale(safeFacing * scale * motion.scaleX, scale * motion.scaleY);
  if (hitFlash > 0 && !isDying) ctx.filter = "brightness(1.8)";

  ctx.save();
  ctx.translate(-1, -6.5);
  ctx.rotate(-legAngle);
  ctx.fillStyle = type === "barbarian" ? "#5d4037" : "#2e7d32";
  ctx.fillRect(-1.8, 0, 3.6, 6.5);
  ctx.restore();

  ctx.fillStyle = type === "barbarian" ? "#f4b982" : "#43a047";
  ctx.fillRect(-4.2, -16, 8.4, 9.5);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-4.4, -8.5, 8.8, 2.5);

  ctx.fillStyle = "#f8c794";
  ctx.beginPath();
  ctx.arc(0.4, -19.5, 4.3, 0, Math.PI * 2);
  ctx.fill();

  if (type === "barbarian") {
    ctx.fillStyle = "#ffca28";
    ctx.fillRect(-4, -24, 8.5, 3);
    ctx.fillRect(1, -18.5, 4, 2);
  } else {
    ctx.fillStyle = "#2e7d32";
    ctx.beginPath();
    ctx.arc(0.2, -20.2, 4.7, Math.PI * 0.85, Math.PI * 0.15);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(2, -12.5);
  const swing = isAttacking ? Math.sin(attackProgress * Math.PI) * 1.6 - 0.5 : 0.1;
  ctx.rotate(swing);
  if (type === "barbarian") {
    ctx.fillStyle = "#cfd8dc";
    ctx.fillRect(2, -10, 2.5, 11);
    ctx.fillStyle = "#ffb300";
    ctx.fillRect(0.5, -1, 5.5, 2);
  } else {
    ctx.strokeStyle = "#8d6e63";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(3, 0, 5.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(1, -6.5);
  ctx.rotate(legAngle);
  ctx.fillStyle = type === "barbarian" ? "#6d4c41" : "#388e3c";
  ctx.fillRect(-1.8, 0, 3.6, 6.5);
  ctx.restore();

  ctx.filter = "none";
  ctx.restore();

  if (!isDying) {
    drawUnitHealthBar(pos.x, pos.y - 28 * scale, hpRatio, scale);
  }
}

// ==========================================
// PASUKAN DI ARMY CAMP (MENGHADAP API UNGGUN & PATROLI HALUS)
// ==========================================
function getCampTroopsForRender(frameCount) {
  if (game.raidMode) return [];
  const camps = game.buildings.filter(b => b.type === "army_camp" && b.hp > 0);
  if (camps.length === 0) return [];

  const list = [];
  for (let i = 0; i < Math.min(game.army.barbarian || 0, 18); i++) list.push("barbarian");
  for (let i = 0; i < Math.min(game.army.archer || 0, 18); i++) list.push("archer");

  if (campUnitStates.size > list.length + 12) {
    campUnitStates.clear();
  }

  const result = [];

  list.forEach((type, idx) => {
    const camp = camps[idx % camps.length];
    const slotInCamp = Math.floor(idx / camps.length);
    const ring = Math.floor(slotInCamp / 6);
    const radius = 0.36 + ring * 0.18;
    const baseAng = (slotInCamp % 6) * (Math.PI / 3) + ring * 0.45;

    const homeX = camp.gx + 0.5 + Math.cos(baseAng) * radius;
    const homeY = camp.gy + 0.5 + Math.sin(baseAng) * radius;

    let st = campUnitStates.get(idx);
    if (!st || st.campRef !== camp) {
      st = {
        campRef: camp,
        x: homeX,
        y: homeY,
        tx: homeX,
        ty: homeY,
        facing: 1,
        dir4: ANIM_DIRS[idx % 4],
        dir8: "S",
        waitTimer: 80 + (idx * 37) % 160
      };
      campUnitStates.set(idx, st);
    }

    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    let isMoving = false;

    if (dist > 0.025) {
      isMoving = true;
      const p1 = gridToScreen(st.x, st.y);
      const p2 = gridToScreen(st.tx, st.ty);
      const sdx = p2.x - p1.x;
      const sdy = p2.y - p1.y;

      const step = Math.min(dist, 0.72 * animDt);
      st.x += (dx / dist) * step;
      st.y += (dy / dist) * step;

      if (Math.hypot(sdx, sdy) > 0.35) {
        if (Math.abs(sdx) > 0.25) st.facing = sdx >= 0 ? 1 : -1;
        st.dir4 = getIsoDirection4(sdx, sdy);
        st.dir8 = getIsoDirection8(sdx, sdy);
      }
    } else {
      st.x = st.tx;
      st.y = st.ty;
      const pSelf = gridToScreen(st.x, st.y);
      const pFire = gridToScreen(camp.gx + 0.5, camp.gy + 0.5);
      const fdx = pFire.x - pSelf.x;
      const fdy = pFire.y - pSelf.y;

      if (Math.hypot(fdx, fdy) > 0.5) {
        if (Math.abs(fdx) > 0.5) st.facing = fdx >= 0 ? 1 : -1;
        st.dir4 = getIsoDirection4(fdx, fdy);
        st.dir8 = getIsoDirection8(fdx, fdy);
      }

      st.waitTimer--;
      if (st.waitTimer <= 0) {
        const nextAng = baseAng + ((Math.random() - 0.5) * 1.4);
        st.tx = camp.gx + 0.5 + Math.cos(nextAng) * radius;
        st.ty = camp.gy + 0.5 + Math.sin(nextAng) * radius;
        st.waitTimer = 180 + Math.floor(Math.random() * 220);
      }
    }

    result.push({
      gx: st.x,
      gy: st.y,
      type,
      facing: st.facing,
      dir4: st.dir4,
      dir8: st.dir8,
      isMoving,
      id: idx
    });
  });

  return result;
}

function drawProjectiles() {
  game.projectiles.forEach(p => {
    const scr = gridToScreen(p.x, p.y);
    const dst = gridToScreen(p.tx, p.ty);
    const ang = Math.atan2(dst.y - scr.y, dst.x - scr.x);

    if (p.type === "cannonball") {
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(scr.x, scr.y - 6, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "dragonfire") {
      const fireGrad = ctx.createRadialGradient(scr.x, scr.y - 8, 1, scr.x, scr.y - 8, 7);
      fireGrad.addColorStop(0, "#fff59d");
      fireGrad.addColorStop(0.5, "#ff6d00");
      fireGrad.addColorStop(1, "rgba(213, 0, 0, 0)");
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(scr.x, scr.y - 8, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(scr.x, scr.y - 10);
      ctx.rotate(ang);
      ctx.strokeStyle = "#fff59d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.restore();
    }
  });
}

export function renderScene(frameCount) {
  const now = performance.now();
  animDt = lastAnimNow > 0 ? Math.min(0.05, Math.max(0.001, (now - lastAnimNow) / 1000)) : 1 / 60;
  lastAnimNow = now;
  animTime += animDt;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!ASSETS_READY) {
    ctx.fillStyle = "#233d1d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffd700";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏰 Menyiapkan Desa...", canvas.width / 2, canvas.height / 2);
    return;
  }

  drawAnimatedEnvironment(frameCount);

  const targetedBuildings = new Set();
  game.troops.forEach(t => { if (t.hp > 0 && t.targetRef && t.targetRef.hp > 0) targetedBuildings.add(t.targetRef); });

  const sortedBuildings = [...game.buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  sortedBuildings.forEach(b => drawBuilding3D(b, frameCount, targetedBuildings.has(b)));

  game.deployRings = game.deployRings.filter(r => {
    r.radius += 0.03;
    r.life--;
    const scr = gridToScreen(r.x, r.y);
    ctx.strokeStyle = `rgba(255, 235, 59, ${Math.max(0, r.life / 22)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(scr.x, scr.y, isoMetrics.tw * r.radius * 0.7, isoMetrics.th * r.radius * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
    return r.life > 0;
  });

  const campUnits = getCampTroopsForRender(frameCount).sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  campUnits.forEach(u => {
    drawHumanSprite(
      u.gx, u.gy, u.type, u.facing, u.dir4, u.isMoving,
      0, 32, u.id, frameCount, 1, 0, 0, 48, 0, u.dir8, "attack1", false
    );
  });

  if (!game.raidMode) {
    drawBuilder3D(game.builder, frameCount);
  }

  const sortedTroops = [...game.troops].sort((a, b) => {
    const aAlive = a.hp > 0 ? 1 : 0;
    const bAlive = b.hp > 0 ? 1 : 0;
    if (aAlive !== bAlive) return aAlive - bAlive;
    return (a.x + a.y) - (b.x + b.y);
  });

  sortedTroops.forEach(t => {
    const { isMoving, attackMax, facing, dir4, dir8, aimDirX, aimDirY } = getTroopRenderState(t);
    const forceDying = t.hp <= 0;
    drawHumanSprite(
      t.x, t.y, t.type, facing, dir4, isMoving,
      t.attackAnim || 0, attackMax, t.id, frameCount,
      t.hp / Math.max(1, t.maxHp || 1), t.hitFlash || 0,
      t.deathTimer || 0, t.deathMax || 48,
      t.aimTilt || 0, dir8, t.currentAttackAnim || "attack1",
      forceDying, aimDirX, aimDirY
    );
  });

  drawProjectiles();

  game.smokePuffs = game.smokePuffs.filter(s => {
    s.y -= 0.35;
    s.x += Math.sin(frameCount * 0.05) * 0.22;
    s.r += 0.06;
    s.life--;
    ctx.fillStyle = `rgba(245, 245, 245, ${Math.max(0, s.life / 58)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    return s.life > 0;
  });

  game.particles = game.particles.filter(pt => {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life--;
    const scr = gridToScreen(pt.x, pt.y);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(scr.x, scr.y - 4, 2.0, 0, Math.PI * 2);
    ctx.fill();
    return pt.life > 0;
  });

  game.floatingTexts = game.floatingTexts.filter(ft => {
    ft.y -= 0.025;
    ft.life--;
    const scr = gridToScreen(ft.x, ft.y);
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillText(ft.text, scr.x + 1, scr.y - 14);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, scr.x, scr.y - 15);
    return ft.life > 0;
  });

  drawButterflies(frameCount);
  drawSunlightAndMotes(frameCount);
}
