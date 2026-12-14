import { GRID_SIZE, BORDER_TREES, game } from "./config.js";
import { ANIM_DIRS, ARCHER_LPC_ANIMS, SPRITE_SCALE, getReadySprite } from "./sprites.js";

export const canvas = document.getElementById("gameCanvas");
export const ctx = canvas.getContext("2d");
export const isoMetrics = { tw: 52, th: 26, originX: 400, originY: 60 };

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

function drawIsoDiamond(gx, gy, fill, stroke) {
  const { tw, th } = isoMetrics;
  const top = gridToScreen(gx, gy);
  drawQuad(
    top,
    { x: top.x + tw / 2, y: top.y + th / 2 },
    { x: top.x, y: top.y + th },
    { x: top.x - tw / 2, y: top.y + th / 2 },
    fill, stroke, 1
  );
}

function drawIsoPrism(gx, gy, scaleW, heightPx, colTop, colLeft, colRight, shakeX = 0) {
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

  drawQuad(tLeft, tBot, bBot, bLeft, colLeft);
  drawQuad(tBot, tRight, bRight, bBot, colRight);
  drawQuad(tTop, tRight, tBot, tLeft, colTop);

  return { center, hw, hh, tTop, tRight, tBot, tLeft, bRight, bBot, bLeft };
}

// ==========================================
// LATAR ALAM & SUNGAI BERANIMASI ALA COC
// ==========================================
function drawAnimatedEnvironment(frameCount) {
  const { tw, th } = isoMetrics;

  // 1. Latar hutan gelap di kejauhan
  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, "#173d19");
  bgGrad.addColorStop(1, "#0f2911");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Sungai animasi mengalir di sisi bawah-kanan desa
  const rTopLeft = gridToScreen(-3.2, 16.7);
  const rTopRight = gridToScreen(19.2, 16.7);
  const rBotRight = gridToScreen(19.2, 19.6);
  const rBotLeft = gridToScreen(-3.2, 19.6);

  // Tebing tepi sungai
  drawQuad(
    rTopLeft, rTopRight,
    { x: rTopRight.x, y: rTopRight.y + th * 0.45 },
    { x: rTopLeft.x, y: rTopLeft.y + th * 0.45 },
    "#6d4c41"
  );
  // Permukaan air sungai biru jernih
  drawQuad(rTopLeft, rTopRight, rBotRight, rBotLeft, "#1e88e5");

  // Gelombang arus air & buih pantai bergerak
  const flow = (frameCount * 0.035) % 2;
  ctx.strokeStyle = "rgba(187, 222, 251, 0.55)";
  ctx.lineWidth = 2;
  for (let gx = -2.5 + flow; gx < 18.5; gx += 2.0) {
    const w1 = gridToScreen(gx, 17.5);
    const w2 = gridToScreen(gx + 0.9, 17.5);
    ctx.beginPath();
    ctx.moveTo(w1.x, w1.y);
    ctx.lineTo(w2.x, w2.y);
    ctx.stroke();

    const w3 = gridToScreen(gx + 0.4, 18.5);
    const w4 = gridToScreen(gx + 1.2, 18.5);
    ctx.beginPath();
    ctx.moveTo(w3.x, w3.y);
    ctx.lineTo(w4.x, w4.y);
    ctx.stroke();
  }

  // Buih ombak tepi sungai berdenyut
  const foamPulse = Math.sin(frameCount * 0.08) * 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(rTopLeft.x, rTopLeft.y + 3 + foamPulse * 0.4);
  ctx.lineTo(rTopRight.x, rTopRight.y + 3 + foamPulse * 0.4);
  ctx.stroke();

  // 3. Dataran tinggi hutan hijau di sekeliling arena 16x16
  const pN = gridToScreen(-2.6, -2.6);
  const pE = gridToScreen(18.6, -2.6);
  const pS = gridToScreen(18.6, 16.7);
  const pW = gridToScreen(-2.6, 16.7);
  const cliffH = th * 0.65;

  // Dinding tebing tanah 3D di pinggir pulau desa
  drawQuad(pW, pS, { x: pS.x, y: pS.y + cliffH }, { x: pW.x, y: pW.y + cliffH }, "#5d4037");
  drawQuad(pS, pE, { x: pE.x, y: pE.y + cliffH }, { x: pS.x, y: pS.y + cliffH }, "#4e342e");
  // Hamparan padang rumput luar
  drawQuad(pN, pE, pS, pW, "#3c7a26");

  // 4. Petak rumput 16x16 + rumput liar & bunga bergoyang tertiup angin
  const windSway = Math.sin(frameCount * 0.05) * (tw * 0.04);
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const isEven = (x + y) % 2 === 0;
      drawIsoDiamond(x, y, isEven ? "#68b03e" : "#5ea336", "rgba(255,255,255,0.07)");

      // Detail helai rumput & bunga kecil di beberapa petak
      const hash = (x * 17 + y * 31) % 11;
      if (hash === 0 || hash === 4) {
        const c = gridToScreen(x + 0.5, y + 0.5);
        ctx.strokeStyle = "#3f7d20";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(c.x - 3, c.y + 2);
        ctx.lineTo(c.x - 4 + windSway, c.y - 3);
        ctx.moveTo(c.x + 2, c.y + 1);
        ctx.lineTo(c.x + 3 + windSway, c.y - 4);
        ctx.stroke();

        if (hash === 4) {
          ctx.fillStyle = (x + y) % 3 === 0 ? "#fff59d" : "#ffffff";
          ctx.beginPath();
          ctx.arc(c.x + 3 + windSway, c.y - 4, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Highlight petak saat mode bangun
  if (game.hoverTile && game.selectedBuildingType && !game.raidMode) {
    const occupied = game.buildings.some(b => b.gx === game.hoverTile.gx && b.gy === game.hoverTile.gy);
    drawIsoDiamond(game.hoverTile.gx, game.hoverTile.gy, occupied ? "rgba(255,0,0,0.42)" : "rgba(255,255,0,0.38)", "#fff");
  }
}

function drawCloudShadows(frameCount) {
  const { tw, th } = isoMetrics;
  ctx.save();
  ctx.fillStyle = "rgba(10, 35, 10, 0.10)";
  for (let i = 0; i < 3; i++) {
    const progress = ((frameCount * 0.008) + i * 7.5) % 24 - 4;
    const pos = gridToScreen(progress, 3 + i * 4.5);
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, tw * 2.4, th * 1.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawButterflies(frameCount) {
  for (let i = 0; i < 4; i++) {
    const gx = 3 + i * 3.2 + Math.sin(frameCount * 0.02 + i * 2) * 1.8;
    const gy = 3 + ((i * 2.7) % 10) + Math.cos(frameCount * 0.025 + i) * 1.8;
    const pos = gridToScreen(gx, gy);
    const wing = Math.abs(Math.sin(frameCount * 0.35 + i)) * 3.5 + 1;
    const floatY = Math.sin(frameCount * 0.1 + i) * 4;

    ctx.fillStyle = i % 2 === 0 ? "#fff59d" : "#80deea";
    ctx.beginPath();
    ctx.ellipse(pos.x - 1.5, pos.y - 12 + floatY, wing, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(pos.x + 1.5, pos.y - 12 + floatY, wing, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// TOWN HALL 3D DETAIL ALA CLASH OF CLANS
// ==========================================
function drawTownHall3D(b, frameCount, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  // 1. Pondasi batu berundak
  drawIsoPrism(b.gx, b.gy, 0.92, th * 0.28, "#b0bec5", "#78909c", "#546e7a", shakeX);

  // 2. Dinding utama kayu & plester hangat
  const body = drawIsoPrism(
    b.gx, b.gy, 0.80, th * 1.15,
    flash ? "#fff" : "#ffe0b2",
    flash ? "#ffe082" : "#e6b88a",
    flash ? "#ffd54f" : "#c4905e",
    shakeX
  );

  // Pilar balok kayu gelap di sudut depan & samping
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = Math.max(2, tw * 0.045);
  ctx.beginPath();
  ctx.moveTo(body.tBot.x, body.tBot.y); ctx.lineTo(body.bBot.x, body.bBot.y);
  ctx.moveTo(body.tLeft.x, body.tLeft.y); ctx.lineTo(body.bLeft.x, body.bLeft.y);
  ctx.moveTo(body.tRight.x, body.tRight.y); ctx.lineTo(body.bRight.x, body.bRight.y);
  ctx.stroke();

  // 3. Pintu gerbang lengkung kayu + bingkai batu & perisai emas (sisi kanan-depan)
  const doorBaseX = (body.bBot.x + body.bRight.x) * 0.5;
  const doorBaseY = (body.bBot.y + body.bRight.y) * 0.5;
  const doorW = tw * 0.16;
  const doorH = th * 0.72;

  ctx.fillStyle = "#3e2723";
  ctx.beginPath();
  ctx.moveTo(doorBaseX - doorW * 0.5, doorBaseY);
  ctx.lineTo(doorBaseX - doorW * 0.5, doorBaseY - doorH * 0.65);
  ctx.arc(doorBaseX, doorBaseY - doorH * 0.65, doorW * 0.5, Math.PI, 0);
  ctx.lineTo(doorBaseX + doorW * 0.5, doorBaseY);
  ctx.closePath();
  ctx.fill();

  // Bingkai pintu batu & lambang perisai emas di atas pintu
  ctx.strokeStyle = "#cfd8dc";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = "#ffd700";
  ctx.beginPath();
  ctx.arc(doorBaseX, doorBaseY - doorH - 3, Math.max(2.5, tw * 0.055), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b71c1c";
  ctx.lineWidth = 1;
  ctx.stroke();

  // 4. Jendela hangat menyala di sisi kiri-depan
  const winX = (body.bBot.x + body.bLeft.x) * 0.5;
  const winY = (body.bBot.y + body.bLeft.y) * 0.5 - th * 0.52;
  ctx.fillStyle = "#ffca28";
  ctx.fillRect(winX - tw * 0.05, winY - th * 0.16, tw * 0.1, th * 0.24);
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(winX - tw * 0.05, winY - th * 0.16, tw * 0.1, th * 0.24);

  // 5. Cerobong asap batu 3D + asap mengepul kontinu
  const chimX = body.tTop.x + tw * 0.15;
  const chimY = body.tTop.y - th * 0.35;
  ctx.fillStyle = "#607d8b";
  ctx.fillRect(chimX - tw * 0.05, chimY - th * 0.45, tw * 0.1, th * 0.55);
  ctx.fillStyle = "#37474f";
  ctx.fillRect(chimX - tw * 0.06, chimY - th * 0.5, tw * 0.12, th * 0.1);

  if (frameCount % 16 === 0) {
    game.smokePuffs.push({ x: chimX, y: chimY - th * 0.52, r: 2.2, life: 52 });
  }

  // 6. Atap genteng merah bertingkat 3D dengan bubungan kayu emas
  const roofOverhang = 1.14;
  const rTop = { x: body.tTop.x, y: body.tTop.y + th * 0.05 };
  const rRight = { x: center.x + body.hw * roofOverhang, y: body.tRight.y + th * 0.06 };
  const rBot = { x: center.x, y: body.tBot.y + th * 0.08 };
  const rLeft = { x: center.x - body.hw * roofOverhang, y: body.tLeft.y + th * 0.06 };

  const ridge1 = { x: center.x - tw * 0.12, y: body.tTop.y - th * 0.85 };
  const ridge2 = { x: center.x + tw * 0.12, y: body.tTop.y - th * 0.72 };

  // Sisi atap kiri-depan (merah terang)
  drawQuad(rLeft, rBot, ridge2, ridge1, flash ? "#ff8a80" : "#d32f2f", "#7f0000", 1);
  // Sisi atap kanan-depan (merah gelap berbayang)
  drawQuad(rBot, rRight, ridge2, ridge2, flash ? "#ff5252" : "#9a0007", "#5c0000", 1);
  // Sisi atap belakang
  drawQuad(rTop, rLeft, ridge1, ridge1, "#b71c1c");
  drawQuad(rTop, rRight, ridge2, ridge1, "#8e0000");

  // Garis tekstur susunan genteng
  ctx.strokeStyle = "rgba(255, 205, 210, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo((rLeft.x + ridge1.x) * 0.5, (rLeft.y + ridge1.y) * 0.5);
  ctx.lineTo((rBot.x + ridge2.x) * 0.5, (rBot.y + ridge2.y) * 0.5);
  ctx.stroke();

  // Balok bubungan emas di puncak atap
  ctx.strokeStyle = "#ffca28";
  ctx.lineWidth = Math.max(2, tw * 0.045);
  ctx.beginPath();
  ctx.moveTo(ridge1.x, ridge1.y);
  ctx.lineTo(ridge2.x, ridge2.y);
  ctx.stroke();
}

// ==========================================
// BARAK 3D DETAIL + EMBLEM PEDANG & BENDERA
// ==========================================
function drawBarracks3D(b, frameCount, shakeX, flash) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  center.x += shakeX;

  // 1. Pondasi batu & dinding kayu log gelap
  drawIsoPrism(b.gx, b.gy, 0.88, th * 0.2, "#78909c", "#546e7a", "#37474f", shakeX);
  const base = drawIsoPrism(
    b.gx, b.gy, 0.82, th * 0.92,
    flash ? "#fff" : "#a1887f",
    flash ? "#ffe082" : "#795548",
    flash ? "#ffd54f" : "#4e342e",
    shakeX
  );

  // 2. Pintu masuk dengan cahaya hangat ruang latihan
  const doorX = (base.bBot.x + base.bLeft.x) * 0.5;
  const doorY = (base.bBot.y + base.bLeft.y) * 0.5;
  ctx.fillStyle = "#ff7043";
  ctx.fillRect(doorX - tw * 0.07, doorY - th * 0.52, tw * 0.14, th * 0.52);
  ctx.strokeStyle = "#3e2723";
  ctx.lineWidth = 2;
  ctx.strokeRect(doorX - tw * 0.07, doorY - th * 0.52, tw * 0.14, th * 0.52);

  // 3. Atap pelana cokelat-merah khas Barak CoC
  const apex = { x: base.center.x, y: base.center.y - th * 1.62 };
  const eaveOver = 1.08;
  const eLeft = { x: base.center.x - base.hw * eaveOver, y: base.tLeft.y + 2 };
  const eBot = { x: base.center.x, y: base.tBot.y + 3 };
  const eRight = { x: base.center.x + base.hw * eaveOver, y: base.tRight.y + 2 };

  drawQuad(eLeft, eBot, apex, apex, flash ? "#ffab91" : "#d84315", "#5d4037", 1);
  drawQuad(eBot, eRight, apex, apex, flash ? "#ff8a65" : "#bf360c", "#3e2723", 1);

  // 4. Emblem Perisai & Pedang Silang di depan atap
  const badgeX = base.center.x - tw * 0.08;
  const badgeY = base.center.y - th * 0.95;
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

  // 5. Tiang & Bendera Klan Berkibar di puncak atap
  const wave = Math.sin(frameCount * 0.18) * 3.2;
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(apex.x, apex.y - th * 0.65);
  ctx.stroke();

  ctx.fillStyle = "#ffca28";
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y - th * 0.65);
  ctx.quadraticCurveTo(apex.x + 6, apex.y - th * 0.62 + wave, apex.x + 13, apex.y - th * 0.52 + wave);
  ctx.lineTo(apex.x, apex.y - th * 0.40);
  ctx.closePath();
  ctx.fill();

  // 6. Boneka kayu latihan pedang kecil di samping Barak
  const dummyPos = gridToScreen(b.gx + 0.92, b.gy + 0.35);
  ctx.strokeStyle = "#5d4037";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dummyPos.x, dummyPos.y);
  ctx.lineTo(dummyPos.x, dummyPos.y - th * 0.48);
  ctx.moveTo(dummyPos.x - 4, dummyPos.y - th * 0.32);
  ctx.lineTo(dummyPos.x + 4, dummyPos.y - th * 0.32);
  ctx.stroke();
  ctx.fillStyle = "#d7a16b";
  ctx.beginPath();
  ctx.arc(dummyPos.x, dummyPos.y - th * 0.52, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

// ==========================================
// EFEK PERANCAH KAYU SAAT BANGUNAN DIBUAT
// ==========================================
function drawConstructionScaffolding(b, progress, frameCount) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);
  const h = th * 1.15;
  const w = tw * 0.38;

  // Tiang bambu/kayu vertikal di 4 sudut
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

  // Palang papan horizontal bertingkat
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

  // Bilah progres pembangunan di atas perancah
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
    drawIsoDiamond(b.gx, b.gy, "#4a4036", "#2b241e");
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

  // Bayangan bangunan di tanah
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(center.x + 3, center.y + 3, tw * 0.44, th * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = b.hitFlash > 0;
  const buildProg = b.buildProgress === undefined ? 1 : b.buildProgress;

  // Animasi bangunan muncul dari bawah saat sedang dibangun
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
    drawIsoPrism(b.gx, b.gy, 0.88, th * 0.18, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX);
    const flicker = Math.sin(frameCount * 0.35) * 2.5;
    ctx.fillStyle = "#ff5722";
    ctx.beginPath();
    ctx.arc(center.x, center.y - 4, th * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffeb3b";
    ctx.beginPath();
    ctx.arc(center.x, center.y - 6 - flicker * 0.4, th * 0.16, 0, Math.PI * 2);
    ctx.fill();

  } else if (b.type === "gold_mine") {
    drawIsoPrism(b.gx, b.gy, 0.8, th * 0.75, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX);
    const shine = Math.abs(Math.sin(frameCount * 0.08));
    ctx.fillStyle = shine > 0.7 ? "#fff59d" : "#ffd700";
    ctx.beginPath();
    ctx.arc(center.x, center.y - th * 0.55, th * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(center.x + tw * 0.22, center.y - th * 0.35);
    ctx.rotate(frameCount * 0.06);
    ctx.strokeStyle = "#d7ccc8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
    ctx.moveTo(0, -6); ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

  } else if (b.type === "elixir_collector") {
    drawIsoPrism(b.gx, b.gy, 0.76, th * 0.3, flash ? "#fff" : "#78909c", "#546e7a", "#37474f", shakeX);
    const liquidH = th * (0.65 + Math.sin(frameCount * 0.1) * 0.12);
    drawIsoPrism(b.gx, b.gy, 0.52, liquidH, "#ea80fc", "#ab47bc", "#7b1fa2", shakeX);
    const pistonY = center.y - liquidH - 4 + Math.sin(frameCount * 0.15) * 2.5;
    ctx.fillStyle = "#ffb300";
    ctx.fillRect(center.x - tw * 0.16, pistonY, tw * 0.32, 4);

  } else if (b.type === "cannon") {
    drawIsoPrism(b.gx, b.gy, 0.72, th * 0.4, flash ? "#fff" : "#8d6e63", "#5d4037", "#3e2723", shakeX);
    ctx.save();
    ctx.translate(center.x, center.y - th * 0.45);
    ctx.rotate(b.angle || 0);
    const rec = -(b.recoil || 0);
    ctx.fillStyle = "#263238";
    ctx.fillRect(-tw * 0.1 + rec, -th * 0.22, tw * 0.42, th * 0.44);
    ctx.fillStyle = "#546e7a";
    ctx.fillRect(tw * 0.24 + rec, -th * 0.26, tw * 0.1, th * 0.52);
    ctx.restore();

  } else if (b.type === "wall") {
    drawIsoPrism(b.gx, b.gy, 0.85, th * 0.85, flash ? "#fff" : "#cfd8dc", "#90a4ae", "#607d8b", shakeX);
  }

  ctx.restore();

  // Tampilkan perancah kayu jika bangunan masih dalam tahap konstruksi
  if (buildProg < 1) {
    drawConstructionScaffolding(b, buildProg, frameCount);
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

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(pos.x + 2, pos.y + 2, th * 0.62, th * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#4e342e";
  ctx.fillRect(pos.x - 2.5, pos.y - th * 0.65, 5, th * 0.65);

  if (t.kind === "pine") {
    // Pohon cemara berlapis khas tepi hutan CoC
    ctx.fillStyle = "#1b5e20";
    ctx.beginPath();
    ctx.moveTo(pos.x + sway * 0.4, pos.y - th * 1.25);
    ctx.lineTo(pos.x - th * 0.65, pos.y - th * 0.45);
    ctx.lineTo(pos.x + th * 0.65, pos.y - th * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2e7d32";
    ctx.beginPath();
    ctx.moveTo(pos.x + sway * 0.8, pos.y - th * 1.65);
    ctx.lineTo(pos.x - th * 0.5, pos.y - th * 0.85);
    ctx.lineTo(pos.x + th * 0.5, pos.y - th * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#43a047";
    ctx.beginPath();
    ctx.moveTo(pos.x + sway, pos.y - th * 2.0);
    ctx.lineTo(pos.x - th * 0.34, pos.y - th * 1.25);
    ctx.lineTo(pos.x + th * 0.34, pos.y - th * 1.25);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#1b5e20";
    ctx.beginPath();
    ctx.arc(pos.x + sway * 0.5, pos.y - th * 0.88, th * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#388e3c";
    ctx.beginPath();
    ctx.arc(pos.x - 2 + sway, pos.y - th * 1.12, th * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// BUILDER 3D ALA COC & PASUKAN SPRITE SHEET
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

  // Bayangan
  ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 2 * scale, 8 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pos.x, pos.y + bobY * scale);
  ctx.scale(b.facing * scale, scale);

  // Kaki belakang
  ctx.save();
  ctx.translate(-1.2, -7);
  ctx.rotate(-legAngle);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-2, 0, 4, 4.5);
  ctx.fillStyle = "#3e2723";
  ctx.fillRect(-2.2, 4.2, 4.8, 3.5);
  ctx.restore();

  // Badan + baju biru & celemek kulit tukang
  ctx.save();
  ctx.translate(0, -7.5);
  ctx.rotate(isWorking ? 0.22 : (isMoving ? 0.15 : 0));
  ctx.fillStyle = "#1976d2";
  ctx.fillRect(-4.6, -9.8, 9.2, 9.8);
  // Celemek kulit cokelat & sabuk
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(-3.4, -8.5, 6.8, 8.5);
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(-4.6, -2.5, 9.2, 2.2);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(0.5, -2.5, 2.2, 2.2);

  // Kepala & Topi Kulit Builder Khas CoC
  ctx.save();
  ctx.translate(0.5, -13.5);
  ctx.fillStyle = "#f8c794";
  ctx.beginPath();
  ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Topi kulit Builder
  ctx.fillStyle = "#6d4c41";
  ctx.beginPath();
  ctx.arc(0, -1.2, 5.1, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-5.2, -2, 10.6, 2.2);
  // Penutup telinga topi
  ctx.fillRect(-5.2, -1, 2.4, 3.8);

  // Mata & kumis
  ctx.fillStyle = "#111";
  ctx.fillRect(2.3, -1.2, 1.5, 1.5);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(1.5, 1.2, 3.2, 1.3);
  ctx.restore();

  // Lengan + Palu Kayu & Besi Builder
  ctx.save();
  ctx.translate(1.2, -8.2);
  ctx.rotate(hammerSwing);
  ctx.fillStyle = "#f4b982";
  ctx.fillRect(-1.2, -1.2, 5.5, 2.6);
  // Gagang palu
  ctx.fillStyle = "#a1887f";
  ctx.fillRect(4, -7, 2.2, 10);
  // Kepala palu besar
  ctx.fillStyle = "#455a64";
  ctx.fillRect(1.5, -9, 7.2, 3.8);
  ctx.restore();

  ctx.restore();

  // Kaki depan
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

  // 1. RENDER ARCHER LPC (UKURAN SUDAH SEJAJAR DENGAN BARBARIAN)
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

      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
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

  // 2. RENDER SPRITE SHEET 4-ARAH (BARBARIAN)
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

    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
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

export function renderScene(frameCount) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawAnimatedEnvironment(frameCount);

  const targetedBuildings = new Set();
  game.troops.forEach(t => { if (t.targetRef && t.targetRef.hp > 0) targetedBuildings.add(t.targetRef); });

  const sortedBuildings = [...game.buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  sortedBuildings.forEach(b => drawBuilding3D(b, frameCount, targetedBuildings.has(b)));

  BORDER_TREES.forEach(t => drawTree3D(t, frameCount));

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

  game.projectiles.forEach(p => {
    const scr = gridToScreen(p.x, p.y);
    ctx.fillStyle = p.type === "cannonball" ? "#111" : "#fff59d";
    ctx.beginPath();
    ctx.arc(scr.x, scr.y - 6, p.type === "cannonball" ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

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

  // Lapisan efek suasana di atas peta (kupu-kupu & bayangan awan bergerak)
  drawButterflies(frameCount);
  drawCloudShadows(frameCount);
}
