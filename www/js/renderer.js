import { GRID_SIZE, TOWNHALL_LEVELS, BUILDING_INFO, game } from "./config.js";
import {
  ANIM_DIRS,
  VILLAGE_BG_IMG,
  ASSETS_READY,
  TOWNHALL_SPRITES,
  BUILDING_LEVEL_SPRITES,
  ARCHER_LPC_ANIMS,
  SPRITE_SCALE,
  getReadySprite
} from "./sprites.js";

export const canvas = document.getElementById("gameCanvas");
export const ctx = canvas.getContext("2d");
export const isoMetrics = { tw: 52, th: 42, originX: 400, originY: 60 };

// Kalibrasi tepat pada 4 sudut lapangan rumput berlian di latar baru (drone view)
const BG_CALIBRATION = {
  topU: 0.500,
  topV: 0.088,
  spanU: 0.576,
  spanV: 0.830
};

let bgDrawBounds = null;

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

  // Rasio kemiringan isometrik menyesuaikan lapangan berlian pada gambar latar
  const tileRatio = hasBg ? ((BG_CALIBRATION.spanV * aspect) / BG_CALIBRATION.spanU) : 0.65;

  // Batas zoom-out minimum agar seluruh pemandangan luas (drone view) terlihat tanpa garis potong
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

  // Kunci batas geser agar pinggiran gambar latar tidak pernah keluar dari layar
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

// ==========================================
// LATAR PEMANDANGAN LUAS DRONE VIEW + ANIMASI AIR TERJUN PELANGI
// ==========================================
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

    // Kabut & riak air terjun pelangi di kiri atas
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

    // Kilau arus sungai kiri dan kanan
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

  // Tampilkan kotak grid saat memasang atau memindahkan bangunan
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
  const { tw, th } = isoMetrics;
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

  // Sorotan lingkaran putih/emas saat bangunan dipilih di desa (seperti Gambar 2)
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

  // Label nama & level di atas bangunan saat diketuk (gaya CoC)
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
// BUILDER 3D & PASUKAN SPRITE SHEET
// ==========================================
function drawBuilder3D(b, frameCount) {
  const pos = gridToScreen(b.x, b.y);
  const scale = isoMetrics.tw / 34;
  const isMoving = Math.hypot(b.tx - b.x, b.ty - b.y) > 0.1;
  const isWorking = b.isWorking;

  const stridePhase = frameCount * 0.3;
  const legAngle = isMoving ? Math.sin(stridePhase) * 0.75 : 0.05;
  const bobY = isMoving ? Math.abs(Math.sin(stridePhase)) * -2.8 : (isWorking ? Math.abs(Math.sin(frameCount * 0.42)) * -1.4 : Math.sin(frameCount * 0.08) * 0.5);
  const hammerSwing = isWorking ? Math.sin(frameCount * 0.42) * 1.35 - 0.3 : (isMoving ? -Math.sin(stridePhase) * 0.4 : 0.1);

  ctx.fillStyle = "rgba(15, 36, 8, 0.38)";
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 2 * scale, 8 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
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

function drawHumanSprite(gx, gy, type, facing, dir4, isMoving, attackAnim, attackCombo, id, frameCount, hpRatio, hitFlash = 0) {
  const pos = gridToScreen(gx, gy);
  const scale = isoMetrics.tw / 36;
  const isAttacking = attackAnim > 0;
  const dirKey = dir4 || "down";

  if (type === "archer" && ARCHER_LPC_ANIMS) {
    let frames = null;
    let frameIdx = 0;

    if (isAttacking) {
      frames = ARCHER_LPC_ANIMS.attack[dirKey] || ARCHER_LPC_ANIMS.attack.down;
      if (frames && frames.length > 0) {
        const progress = Math.min(0.999, Math.max(0, 1 - (attackAnim / 26)));
        frameIdx = Math.floor(progress * frames.length);
      }
    } else if (isMoving) {
      frames = ARCHER_LPC_ANIMS.run[dirKey] || ARCHER_LPC_ANIMS.run.down;
      if (frames && frames.length > 0) {
        frameIdx = Math.floor((frameCount * 0.25 + id) % frames.length);
      }
    } else {
      frames = ARCHER_LPC_ANIMS.idle[dirKey] || ARCHER_LPC_ANIMS.idle.down;
      frameIdx = 0;
    }

    if (frames && frames.length > 0) {
      const cellCanvas = frames[frameIdx % frames.length];
      const drawH = isoMetrics.tw * SPRITE_SCALE.archerLpc;
      const drawW = drawH;

      ctx.fillStyle = "rgba(15, 36, 8, 0.36)";
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 2, isoMetrics.tw * 0.28, isoMetrics.th * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (hitFlash > 0) ctx.filter = "brightness(1.8)";
      ctx.drawImage(cellCanvas, pos.x - drawW * 0.5, pos.y - drawH * 0.90, drawW, drawH);
      ctx.filter = "none";
      ctx.imageSmoothingEnabled = true;
      ctx.restore();

      if (hpRatio < 1) {
        const bw = 22 * scale;
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.95, bw, 3.5);
        ctx.fillStyle = "#4fc3f7";
        ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.95, bw * hpRatio, 3.5);
      }
      return;
    }
  }

  let animState = "idle";
  if (isAttacking) {
    animState = attackCombo === 2 ? "attack2" : "attack1";
  } else if (isMoving) {
    animState = "run";
  }

  const sheetImg = getReadySprite(type, animState, dirKey);

  if (sheetImg) {
    const imgW = sheetImg.naturalWidth;
    const imgH = sheetImg.naturalHeight;
    const totalFrames = (imgW === 768 && imgH === 80) ? 8 : Math.max(1, Math.round(imgW / imgH));
    const frameW = imgW / totalFrames;
    const frameH = imgH;

    let frameIdx = 0;
    if (isAttacking) {
      const progress = 1 - (attackAnim / 18);
      frameIdx = Math.min(totalFrames - 1, Math.floor(progress * totalFrames));
    } else if (isMoving) {
      frameIdx = Math.floor((frameCount * 0.25 + id) % totalFrames);
    } else {
      frameIdx = Math.floor((frameCount * 0.14 + id) % totalFrames);
    }

    const drawH = isoMetrics.tw * SPRITE_SCALE.barbarian;
    const drawW = drawH * (frameW / frameH);

    ctx.fillStyle = "rgba(15, 36, 8, 0.36)";
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 2, isoMetrics.tw * 0.32, isoMetrics.th * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (hitFlash > 0) ctx.filter = "brightness(1.8)";

    ctx.drawImage(
      sheetImg,
      frameIdx * frameW, 0, frameW, frameH,
      pos.x - drawW * 0.5, pos.y - drawH * 0.74, drawW, drawH
    );

    ctx.filter = "none";
    ctx.imageSmoothingEnabled = true;
    ctx.restore();

    if (hpRatio < 1) {
      const bw = 22 * scale;
      ctx.fillStyle = "rgba(0,0,0,0.8)";
      ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.62, bw, 3.5);
      ctx.fillStyle = "#4fc3f7";
      ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.62, bw * hpRatio, 3.5);
    }
  }
}

function drawCampTroops(frameCount) {
  if (game.raidMode) return;
  const camps = game.buildings.filter(b => b.type === "army_camp" && b.hp > 0);
  if (camps.length === 0) return;

  const list = [];
  for (let i = 0; i < Math.min(game.army.barbarian || 0, 12); i++) list.push("barbarian");
  for (let i = 0; i < Math.min(game.army.archer || 0, 12); i++) list.push("archer");

  list.forEach((type, idx) => {
    const camp = camps[idx % camps.length];
    const ang = (idx * 1.1) + Math.sin(frameCount * 0.02 + idx) * 0.35;
    const gx = camp.gx + 0.5 + Math.cos(ang) * 0.45;
    const gy = camp.gy + 0.5 + Math.sin(ang) * 0.45;
    const dir4 = ANIM_DIRS[idx % 4];
    drawHumanSprite(gx, gy, type, Math.cos(ang) >= 0 ? 1 : -1, dir4, false, 0, 1, idx, frameCount, 1);
  });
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
      ctx.translate(scr.x, scr.y - 8);
      ctx.rotate(ang);
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.restore();
    }
  });
}

export function renderScene(frameCount) {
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
  game.troops.forEach(t => { if (t.targetRef && t.targetRef.hp > 0) targetedBuildings.add(t.targetRef); });

  const sortedBuildings = [...game.buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  sortedBuildings.forEach(b => drawBuilding3D(b, frameCount, targetedBuildings.has(b)));

  game.deployRings = game.deployRings.filter(r => {
    r.radius += 0.04;
    r.life--;
    const scr = gridToScreen(r.x, r.y);
    ctx.strokeStyle = `rgba(255, 235, 59, ${Math.max(0, r.life / 22)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(scr.x, scr.y, isoMetrics.tw * r.radius, isoMetrics.th * r.radius, 0, 0, Math.PI * 2);
    ctx.stroke();
    return r.life > 0;
  });

  drawCampTroops(frameCount);

  if (!game.raidMode) {
    drawBuilder3D(game.builder, frameCount);
  }

  game.troops.forEach(t => {
    const isMoving = t.targetRef && Math.hypot((t.targetRef.gx + 0.5) - t.x, (t.targetRef.gy + 0.5) - t.y) > t.range;
    drawHumanSprite(t.x, t.y, t.type, t.facing, t.dir, isMoving, t.attackAnim, t.attackCombo, t.id, frameCount, t.hp / t.maxHp, t.hitFlash);
  });

  game.slashEffects = game.slashEffects.filter(s => {
    s.life--;
    const scr = gridToScreen(s.x, s.y);
    const r = isoMetrics.tw * 0.42;
    const alpha = s.life / 10;

    ctx.save();
    ctx.translate(scr.x, scr.y - isoMetrics.th * 0.5);
    ctx.scale(s.facing, 1);
    ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.0, 0.9);
    ctx.stroke();
    ctx.restore();
    return s.life > 0;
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
    ctx.arc(scr.x, scr.y - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return pt.life > 0;
  });

  game.floatingTexts = game.floatingTexts.filter(ft => {
    ft.y -= 0.025;
    ft.life--;
    const scr = gridToScreen(ft.x, ft.y);
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillText(ft.text, scr.x + 1, scr.y - 17);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, scr.x, scr.y - 18);
    return ft.life > 0;
  });

  drawButterflies(frameCount);
  drawSunlightAndMotes(frameCount);
}
