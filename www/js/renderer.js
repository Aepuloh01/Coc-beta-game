import { GRID_SIZE, TOWNHALL_LEVELS, BORDER_TREES, game } from "./config.js";
import { ANIM_DIRS, VILLAGE_BG_IMG, TOWNHALL_SPRITES, ARCHER_LPC_ANIMS, SPRITE_SCALE, getReadySprite } from "./sprites.js";

export const canvas = document.getElementById("gameCanvas");
export const ctx = canvas.getContext("2d");
export const isoMetrics = { tw: 52, th: 26, originX: 400, originY: 60 };

// Kalibrasi koordinat padang rumput tengah pada gambar village_bg.jpg
const BG_CALIBRATION = {
  topU: 0.405,    // Posisi sudut atas petak (0,0) di padang rumput
  topV: 0.435,
  spanU: 0.545    // Lebar diagonal 16 petak di dalam padang rumput
};

let bgDrawBounds = null;

export function updateIsoMetrics() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const baseDim = Math.max(canvas.width, canvas.height * 0.85);
  const tw = Math.max(30, (baseDim / GRID_SIZE) * game.camera.zoom);
  const th = tw * 0.5;

  isoMetrics.tw = tw;
  isoMetrics.th = th;
  isoMetrics.originX = canvas.width / 2 + game.camera.offsetX;
  isoMetrics.originY = (canvas.height - GRID_SIZE * th) / 2 + 10 + game.camera.offsetY;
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

// ==========================================
// ALAS BAYANGAN LEMBUT AGAR BANGUNAN MENYATU DENGAN RUMPUT
// ==========================================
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

// ==========================================
// LATAR GAMBAR AIR TERJUN & PADANG RUMPUT + ANIMASI HIDUP
// ==========================================
function drawAnimatedEnvironment(frameCount) {
  const { tw, th } = isoMetrics;

  // Warna dasar hutan gelap di luar batas jika di-zoom sangat jauh
  ctx.fillStyle = "#193818";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (VILLAGE_BG_IMG && VILLAGE_BG_IMG.complete && VILLAGE_BG_IMG.naturalWidth > 0) {
    const img = VILLAGE_BG_IMG;
    const topCorner = gridToScreen(0, 0);

    // Hitung skala gambar latar agar 16 petak pas berada di tengah hamparan rumput
    const drawW = (GRID_SIZE * tw) / BG_CALIBRATION.spanU;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    const drawX = topCorner.x - BG_CALIBRATION.topU * drawW;
    const drawY = topCorner.y - BG_CALIBRATION.topV * drawH;

    bgDrawBounds = { x: drawX, y: drawY, w: drawW, h: drawH };
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // 1. Efek animasi percikan kabut & riak kolam air terjun
    const splashPos = bgNormToScreen(0.665, 0.375);
    const splashPulse = Math.sin(frameCount * 0.14) * 3;
    const mistGrad = ctx.createRadialGradient(
      splashPos.x, splashPos.y, 2,
      splashPos.x, splashPos.y, tw * 0.72 + splashPulse
    );
    mistGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    mistGrad.addColorStop(0.5, "rgba(224, 247, 250, 0.25)");
    mistGrad.addColorStop(1, "rgba(224, 247, 250, 0)");
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(splashPos.x, splashPos.y, tw * 0.75 + splashPulse, th * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Buih lingkaran air terjun berdenyut
    const ringT = (frameCount % 45) / 45;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - ringT) * 0.45})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(splashPos.x, splashPos.y + 3, tw * (0.2 + ringT * 0.55), th * (0.15 + ringT * 0.38), 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Kilau arus sungai mengalir di sisi kanan-bawah
    const riverPoints = [
      { u: 0.715, v: 0.495 },
      { u: 0.765, v: 0.575 },
      { u: 0.855, v: 0.640 },
      { u: 0.935, v: 0.705 }
    ];
    riverPoints.forEach((rp, idx) => {
      const shift = ((frameCount * 0.0004 + idx * 0.25) % 0.03);
      const p = bgNormToScreen(rp.u + shift, rp.v + shift * 0.6);
      const alpha = 0.25 + Math.abs(Math.sin(frameCount * 0.08 + idx)) * 0.35;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y - 3);
      ctx.lineTo(p.x + 8, p.y + 3);
      ctx.stroke();
    });

    // 3. Helai rumput halus bergoyang di padang rumput tengah
    const windSway = Math.sin(frameCount * 0.05) * (tw * 0.04);
    for (let y = 1; y < GRID_SIZE - 1; y += 2) {
      for (let x = 1; x < GRID_SIZE - 1; x += 2) {
        if ((x * 7 + y * 13) % 5 === 0) {
          const c = gridToScreen(x + 0.5, y + 0.5);
          ctx.strokeStyle = "rgba(62, 118, 28, 0.55)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(c.x - 2, c.y + 1);
          ctx.lineTo(c.x - 3 + windSway, c.y - 3);
          ctx.moveTo(c.x + 2, c.y);
          ctx.lineTo(c.x + 3 + windSway, c.y - 3.5);
          ctx.stroke();
        }
      }
    }
  } else {
    // Fallback jika gambar village_bg.jpg belum dimuat
    bgDrawBounds = null;
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        drawIsoDiamond(x, y, (x + y) % 2 === 0 ? "#68b03e" : "#5ea336", "rgba(255,255,255,0.08)");
      }
    }
  }

  // Tampilkan garis petak halus HANYA saat pemain sedang memilih posisi bangunan baru
  const showGrid = Boolean(game.selectedBuildingType && !game.raidMode);
  if (showGrid) {
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        drawIsoDiamond(x, y, null, "rgba(255, 255, 255, 0.24)", 0.9);
      }
    }
    if (game.hoverTile) {
      const occupied = game.buildings.some(b => b.gx === game.hoverTile.gx && b.gy === game.hoverTile.gy);
      drawIsoDiamond(
        game.hoverTile.gx,
        game.hoverTile.gy,
        occupied ? "rgba(239, 83, 80, 0.45)" : "rgba(255, 238, 88, 0.42)",
        "#ffffff",
        1.6
      );
    }
  }
}

function drawSunlightAndMotes(frameCount) {
  // Serbuk cahaya & kelopak bunga putih melayang lembut tertiup angin
  for (let i = 0; i < 14; i++) {
    const px = ((i * 113 + frameCount * 0.28) % canvas.width);
    const py = ((i * 71 + Math.sin(frameCount * 0.02 + i) * 26 + frameCount * 0.14) % canvas.height);
    const alpha = 0.25 + Math.abs(Math.sin(frameCount * 0.04 + i)) * 0.45;
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${alpha})` : `rgba(255, 248, 190, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, i % 3 === 0 ? 1.6 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloudShadows(frameCount) {
  const { tw, th } = isoMetrics;
  ctx.save();
  ctx.fillStyle = "rgba(10, 32, 8, 0.07)";
  for (let i = 0; i < 2; i++) {
    const progress = ((frameCount * 0.006) + i * 9.5) % 24 - 4;
    const pos = gridToScreen(progress, 4 + i * 5.5);
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, tw * 2.8, th * 1.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawButterflies(frameCount) {
  for (let i = 0; i < 5; i++) {
    const gx = 2 + i * 2.8 + Math.sin(frameCount * 0.022 + i * 2) * 2.0;
    const gy = 2 + ((i * 2.9) % 11) + Math.cos(frameCount * 0.026 + i) * 2.0;
    const pos = gridToScreen(gx, gy);
    const wing = Math.abs(Math.sin(frameCount * 0.36 + i)) * 3.5 + 1;
    const floatY = Math.sin(frameCount * 0.1 + i) * 4;

    ctx.fillStyle = i % 2 === 0 ? "#fff59d" : "#ffffff";
    ctx.beginPath();
    ctx.ellipse(pos.x - 1.5, pos.y - 12 + floatY, wing, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(pos.x + 1.5, pos.y - 12 + floatY, wing, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// TOWN HALL (GAMBAR EVOLUSI LEVEL 1-8 + EFEK HIDUP)
// ==========================================
function drawTownHall3D(b, frameCount, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  const lvl = Math.max(1, Math.min(8, b.level || 1));
  const lvlInfo = TOWNHALL_LEVELS[lvl - 1];
  const spriteCanvas = TOWNHALL_SPRITES[lvl - 1];

  if (spriteCanvas) {
    const drawW = tw * (lvlInfo ? lvlInfo.scale : 1.55);
    const drawH = drawW * (spriteCanvas.height / spriteCanvas.width);
    const drawX = center.x - drawW * 0.5;
    const drawY = center.y + th * 0.52 - drawH;

    // Bayangan kontak lembut menyatu dengan rumput
    const shGrad = ctx.createRadialGradient(center.x, center.y + th * 0.22, 4, center.x, center.y + th * 0.24, drawW * 0.46);
    shGrad.addColorStop(0, "rgba(18, 42, 10, 0.38)");
    shGrad.addColorStop(1, "rgba(18, 42, 10, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + th * 0.24, drawW * 0.46, th * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (flash) ctx.filter = "brightness(1.8)";
    ctx.drawImage(spriteCanvas, drawX, drawY, drawW, drawH);
    ctx.filter = "none";
    ctx.restore();

    if (lvl >= 4) {
      const torchPulse = 0.22 + Math.sin(frameCount * 0.25) * 0.08;
      const torchX = center.x + drawW * 0.14;
      const torchY = center.y + th * 0.16;
      const glow = ctx.createRadialGradient(torchX, torchY, 1, torchX, torchY, tw * 0.22);
      glow.addColorStop(0, `rgba(255, 213, 79, ${torchPulse})`);
      glow.addColorStop(1, "rgba(255, 160, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(torchX, torchY, tw * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    if (lvl >= 2 && frameCount % 18 === 0) {
      game.smokePuffs.push({ x: center.x - tw * 0.14, y: drawY + drawH * 0.18, r: 2.2, life: 48 });
    }

    if (!game.raidMode) {
      const badgeY = center.y + th * 0.56;
      ctx.fillStyle = "rgba(28, 16, 6, 0.88)";
      ctx.beginPath();
      ctx.roundRect(center.x - 17, badgeY - 7, 34, 14, 5);
      ctx.fill();
      ctx.strokeStyle = "#ffd700";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#ffe082";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Lv.${lvl}`, center.x, badgeY + 3);
    }
    return;
  }

  drawBuildingFootprint(b.gx, b.gy, 1.05);
  drawIsoPrism(b.gx, b.gy, 0.92, th * 0.28, "#b0bec5", "#78909c", "#546e7a", shakeX, "#263238");
  const body = drawIsoPrism(
    b.gx, b.gy, 0.80, th * 1.15,
    flash ? "#fff" : "#ffe0b2",
    flash ? "#ffe082" : "#e6b88a",
    flash ? "#ffd54f" : "#c4905e",
    shakeX, "#4e342e"
  );
  const apex = { x: body.center.x, y: body.tTop.y - th * 0.8 };
  drawQuad(body.tLeft, body.tBot, apex, apex, flash ? "#ff8a80" : "#c62828", "#4a0000");
  drawQuad(body.tBot, body.tRight, apex, apex, flash ? "#ff5252" : "#8e0000", "#3a0000");
}

// ==========================================
// BARAK, ARMY CAMP, TAMBANG, ELIXIR, CANNON, TEMBOK
// ==========================================
function drawBarracks3D(b, frameCount, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  drawBuildingFootprint(b.gx, b.gy, 1.0);

  drawIsoPrism(b.gx, b.gy, 0.88, th * 0.22, "#90a4ae", "#607d8b", "#455a64", shakeX, "#263238");
  const base = drawIsoPrism(
    b.gx, b.gy, 0.80, th * 0.92,
    flash ? "#fff" : "#bcaaa4",
    flash ? "#ffe082" : "#8d6e63",
    flash ? "#ffd54f" : "#5d4037",
    shakeX, "#3e2723"
  );

  const doorX = (base.bBot.x + base.bLeft.x) * 0.5;
  const doorY = (base.bBot.y + base.bLeft.y) * 0.5;
  ctx.fillStyle = "#ff8a65";
  ctx.fillRect(doorX - tw * 0.075, doorY - th * 0.54, tw * 0.15, th * 0.54);
  ctx.strokeStyle = "#3e2723";
  ctx.lineWidth = 2;
  ctx.strokeRect(doorX - tw * 0.075, doorY - th * 0.54, tw * 0.15, th * 0.54);

  const crateX = (base.bBot.x + base.bRight.x) * 0.5;
  const crateY = (base.bBot.y + base.bRight.y) * 0.5;
  ctx.fillStyle = "#a1887f";
  ctx.fillRect(crateX - 4, crateY - 7, 8, 7);
  ctx.strokeStyle = "#3e2723";
  ctx.lineWidth = 1;
  ctx.strokeRect(crateX - 4, crateY - 7, 8, 7);

  const apex = { x: base.center.x, y: base.center.y - th * 1.65 };
  const eaveOver = 1.1;
  const eLeft = { x: base.center.x - base.hw * eaveOver, y: base.tLeft.y + 2 };
  const eBot = { x: base.center.x, y: base.tBot.y + 3 };
  const eRight = { x: base.center.x + base.hw * eaveOver, y: base.tRight.y + 2 };

  drawQuad(eLeft, eBot, apex, apex, flash ? "#ffab91" : "#d84315", "#4e342e", 1.2);
  drawQuad(eBot, eRight, apex, apex, flash ? "#ff8a65" : "#bf360c", "#3e2723", 1.2);

  const badgeX = base.center.x - tw * 0.08;
  const badgeY = base.center.y - th * 0.96;
  ctx.strokeStyle = "#eceff1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(badgeX - 6, badgeY - 6); ctx.lineTo(badgeX + 6, badgeY + 6);
  ctx.moveTo(badgeX + 6, badgeY - 6); ctx.lineTo(badgeX - 6, badgeY + 6);
  ctx.stroke();

  ctx.fillStyle = "#c62828";
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, Math.max(3, tw * 0.065), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const wave = Math.sin(frameCount * 0.18) * 3.2;
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(apex.x, apex.y - th * 0.68);
  ctx.stroke();

  ctx.fillStyle = "#ffca28";
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y - th * 0.68);
  ctx.quadraticCurveTo(apex.x + 6, apex.y - th * 0.64 + wave, apex.x + 13, apex.y - th * 0.54 + wave);
  ctx.lineTo(apex.x, apex.y - th * 0.42);
  ctx.closePath();
  ctx.fill();

  const dummyPos = gridToScreen(b.gx + 0.92, b.gy + 0.35);
  const wobble = Math.sin(frameCount * 0.09) * 1.4;
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(dummyPos.x, dummyPos.y);
  ctx.lineTo(dummyPos.x + wobble, dummyPos.y - th * 0.5);
  ctx.moveTo(dummyPos.x - 4.5 + wobble, dummyPos.y - th * 0.34);
  ctx.lineTo(dummyPos.x + 4.5 + wobble, dummyPos.y - th * 0.34);
  ctx.stroke();
  ctx.fillStyle = "#e6b88a";
  ctx.beginPath();
  ctx.arc(dummyPos.x + wobble, dummyPos.y - th * 0.54, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawArmyCamp3D(b, frameCount, center, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 1.05);

  ctx.strokeStyle = "#78909c";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, tw * 0.42, th * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(center.x - 7, center.y + 2); ctx.lineTo(center.x + 7, center.y - 3);
  ctx.moveTo(center.x - 6, center.y - 3); ctx.lineTo(center.x + 6, center.y + 2);
  ctx.stroke();

  const flicker = Math.sin(frameCount * 0.35) * 2.5;
  ctx.fillStyle = flash ? "#fff" : "#e64a19";
  ctx.beginPath();
  ctx.arc(center.x, center.y - 4, th * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ff9800";
  ctx.beginPath();
  ctx.arc(center.x, center.y - 6 - flicker * 0.3, th * 0.21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff59d";
  ctx.beginPath();
  ctx.arc(center.x, center.y - 7 - flicker * 0.5, th * 0.12, 0, Math.PI * 2);
  ctx.fill();

  const rack = gridToScreen(b.gx + 0.18, b.gy + 0.25);
  ctx.strokeStyle = "#5d4037";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rack.x - 2, rack.y); ctx.lineTo(rack.x - 4, rack.y - th * 0.55);
  ctx.moveTo(rack.x + 2, rack.y); ctx.lineTo(rack.x + 4, rack.y - th * 0.55);
  ctx.stroke();
  ctx.fillStyle = "#b71c1c";
  ctx.beginPath();
  ctx.arc(rack.x, rack.y - th * 0.25, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldMine3D(b, frameCount, center, shakeX, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.98);

  drawIsoPrism(b.gx, b.gy, 0.84, th * 0.82, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX, "#261815");

  const tunnelX = center.x - tw * 0.16;
  const tunnelY = center.y + th * 0.08;
  ctx.fillStyle = "#1c1411";
  ctx.fillRect(tunnelX - tw * 0.09, tunnelY - th * 0.45, tw * 0.18, th * 0.45);
  ctx.strokeStyle = "#a1887f";
  ctx.lineWidth = 2;
  ctx.strokeRect(tunnelX - tw * 0.09, tunnelY - th * 0.45, tw * 0.18, th * 0.45);

  const cartX = tunnelX - tw * 0.06;
  const cartY = tunnelY + th * 0.12;
  ctx.fillStyle = "#455a64";
  ctx.fillRect(cartX - 6, cartY - 5, 12, 5);

  const shine = Math.abs(Math.sin(frameCount * 0.09));
  ctx.fillStyle = shine > 0.65 ? "#fff9c4" : "#ffd700";
  ctx.beginPath();
  ctx.arc(cartX - 2, cartY - 6, 3, 0, Math.PI * 2);
  ctx.arc(cartX + 2, cartY - 6, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(center.x + tw * 0.22, center.y - th * 0.38);
  ctx.rotate(frameCount * 0.06);
  ctx.strokeStyle = "#d7ccc8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.moveTo(-5.5, 0); ctx.lineTo(5.5, 0);
  ctx.moveTo(0, -5.5); ctx.lineTo(0, 5.5);
  ctx.stroke();
  ctx.restore();
}

function drawElixirCollector3D(b, frameCount, center, shakeX, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.96);

  drawIsoPrism(b.gx, b.gy, 0.78, th * 0.28, flash ? "#fff" : "#90a4ae", "#607d8b", "#37474f", shakeX, "#263238");

  const tankW = tw * 0.36;
  const tankH = th * 1.15;
  const tankX = center.x - tankW * 0.5;
  const tankY = center.y - th * 0.22 - tankH;

  ctx.fillStyle = "rgba(225, 190, 231, 0.32)";
  ctx.fillRect(tankX, tankY, tankW, tankH);

  const fillRatio = 0.68 + Math.sin(frameCount * 0.08) * 0.1;
  const liqH = tankH * fillRatio;
  const liqGrad = ctx.createLinearGradient(tankX, tankY + tankH - liqH, tankX + tankW, tankY + tankH);
  liqGrad.addColorStop(0, "#f3e5f5");
  liqGrad.addColorStop(0.3, "#e040fb");
  liqGrad.addColorStop(1, "#7b1fa2");
  ctx.fillStyle = liqGrad;
  ctx.fillRect(tankX + 1.5, tankY + tankH - liqH, tankW - 3, liqH - 1);

  const bubY = tankY + tankH - ((frameCount * 0.45) % Math.max(8, liqH - 4));
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.beginPath();
  ctx.arc(center.x - 2, bubY, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#cfd8dc";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(tankX, tankY, tankW, tankH);

  const pistonOffset = Math.sin(frameCount * 0.16) * 2.5;
  ctx.fillStyle = "#ffb300";
  ctx.fillRect(tankX - 2, tankY - 4 + pistonOffset, tankW + 4, 4.5);
  ctx.strokeStyle = "#5d4037";
  ctx.lineWidth = 1;
  ctx.strokeRect(tankX - 2, tankY - 4 + pistonOffset, tankW + 4, 4.5);
}

function drawCannon3D(b, center, shakeX, flash) {
  const { tw, th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.94);

  drawIsoPrism(b.gx, b.gy, 0.72, th * 0.36, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX, "#261815");

  const pile = gridToScreen(b.gx + 0.85, b.gy + 0.75);
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(pile.x - 2, pile.y, 2.3, 0, Math.PI * 2);
  ctx.arc(pile.x + 2, pile.y, 2.3, 0, Math.PI * 2);
  ctx.arc(pile.x, pile.y - 3, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(center.x, center.y - th * 0.44);
  ctx.rotate(b.angle || 0);
  const rec = -(b.recoil || 0);

  const barrelGrad = ctx.createLinearGradient(0, -th * 0.24, 0, th * 0.24);
  barrelGrad.addColorStop(0, "#78909c");
  barrelGrad.addColorStop(0.35, "#37474f");
  barrelGrad.addColorStop(1, "#102027");

  ctx.fillStyle = barrelGrad;
  ctx.fillRect(-tw * 0.12 + rec, -th * 0.22, tw * 0.46, th * 0.44);

  ctx.fillStyle = "#ffca28";
  ctx.fillRect(tw * 0.28 + rec, -th * 0.25, tw * 0.08, th * 0.50);
  ctx.restore();
}

function drawWall3D(b, shakeX, flash) {
  const { th } = isoMetrics;
  drawBuildingFootprint(b.gx, b.gy, 0.82);
  drawIsoPrism(
    b.gx, b.gy, 0.86, th * 0.88,
    flash ? "#fff" : "#eceff1",
    flash ? "#ffe082" : "#b0bec5",
    flash ? "#ffd54f" : "#78909c",
    shakeX, "#37474f"
  );
}

function drawConstructionScaffolding(b, progress) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  const h = th * 1.15;
  const w = tw * 0.38;

  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 2.2;
  [
    { x: center.x - w, y: center.y },
    { x: center.x + w, y: center.y },
    { x: center.x, y: center.y - th * 0.35 },
    { x: center.x, y: center.y + th * 0.35 }
  ].forEach(p => {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - h);
    ctx.stroke();
  });

  ctx.strokeStyle = "#d7a16b";
  ctx.lineWidth = 1.8;
  for (let lvl = 0.35; lvl <= 0.95; lvl += 0.3) {
    const yOff = h * lvl;
    ctx.beginPath();
    ctx.moveTo(center.x - w, center.y - yOff);
    ctx.lineTo(center.x, center.y + th * 0.35 - yOff);
    ctx.lineTo(center.x + w, center.y - yOff);
    ctx.stroke();
  }

  const barW = tw * 0.72;
  const barY = center.y - h - 10;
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
    const riseOffset = (1 - buildProg) * th * 0.55;
    ctx.translate(0, riseOffset);
    ctx.globalAlpha = 0.72 + buildProg * 0.28;
  }

  if (b.type === "town_hall") {
    drawTownHall3D(b, frameCount, shakeX, flash);
  } else if (b.type === "barracks") {
    drawBarracks3D(b, frameCount, shakeX, flash);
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

  if (buildProg < 1) {
    drawConstructionScaffolding(b, buildProg);
  }

  if (b.hp < b.maxHp) {
    const bw = tw * 0.78;
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.95, bw, 4.5);
    ctx.fillStyle = "#2ecc71";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.95, bw * (b.hp / b.maxHp), 4.5);
  }
}

function drawTree3D(t, frameCount) {
  const { th } = isoMetrics;
  const pos = gridToScreen(t.gx + 0.5, t.gy + 0.5);
  const sway = Math.sin(frameCount * 0.035 + t.gx * 2 + t.gy) * 2.2;

  ctx.fillStyle = "rgba(10, 26, 8, 0.36)";
  ctx.beginPath();
  ctx.ellipse(pos.x + 3, pos.y + 3, th * 0.68, th * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#4e342e";
  ctx.fillRect(pos.x - 2.6, pos.y - th * 0.68, 5.2, th * 0.68);

  ctx.fillStyle = "#1b5e20";
  ctx.beginPath();
  ctx.arc(pos.x + sway * 0.5, pos.y - th * 0.88, th * 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#388e3c";
  ctx.beginPath();
  ctx.arc(pos.x - 2 + sway, pos.y - th * 1.12, th * 0.48, 0, Math.PI * 2);
  ctx.fill();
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
      if (frameCount % 8 === 0) {
        game.particles.push({
          x: gx - facing * 0.12, y: gy,
          vx: -facing * 0.015, vy: -0.01,
          color: "rgba(235, 225, 195, 0.75)", life: 13
        });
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

    if (isMoving && frameCount % 8 === 0) {
      game.particles.push({
        x: gx - facing * 0.12, y: gy,
        vx: -facing * 0.015, vy: -0.01,
        color: "rgba(235, 225, 195, 0.75)", life: 13
      });
    }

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
      ctx.fillStyle = "#90a4ae";
      ctx.beginPath();
      ctx.arc(scr.x - 1.2, scr.y - 7.2, 1.4, 0, Math.PI * 2);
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

      ctx.fillStyle = "#eceff1";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(5, -2.5);
      ctx.lineTo(5, 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fff59d";
      ctx.fillRect(-9, -2, 3, 4);
      ctx.restore();
    }
  });
}

export function renderScene(frameCount) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawAnimatedEnvironment(frameCount);

  const targetedBuildings = new Set();
  game.troops.forEach(t => { if (t.targetRef && t.targetRef.hp > 0) targetedBuildings.add(t.targetRef); });

  const sortedBuildings = [...game.buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  sortedBuildings.forEach(b => drawBuilding3D(b, frameCount, targetedBuildings.has(b)));

  // Gambar pohon bawaan hanya jika gambar latar belum dimuat
  if (!VILLAGE_BG_IMG) {
    BORDER_TREES.forEach(t => drawTree3D(t, frameCount));
  }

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
    ctx.translate(scr.x, scr.y - isoMetrics.th * 0.6);
    ctx.scale(s.facing, 1);

    ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.0, 0.9);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, -0.85, 0.75);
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
  drawCloudShadows(frameCount);
  drawSunlightAndMotes(frameCount);
}
