const GRID_SIZE = 16;
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const firebaseConfig = {
  apiKey: "AIzaSyBIcKIW_yRVDZ17i_94QPWOVAyFnH3hCRA",
  authDomain: "coc-game-beta.firebaseapp.com",
  projectId: "coc-game-beta",
  storageBucket: "coc-game-beta.firebasestorage.app",
  messagingSenderId: "602225555960",
  appId: "1:602225555960:web:2790f02130bdf798f7be0d"
};

let firestoreSetDoc = null;
let userId = null;
let selectedBuildingType = null;
let selectedDeployType = "barbarian";
let raidMode = false;
let hoverTile = null;

const BUILDING_INFO = {
  town_hall:        { name: "Town Hall", cost: 0,   maxHp: 700 },
  army_camp:        { name: "Army Camp", cost: 150, maxHp: 250 },
  barracks:         { name: "Barak",     cost: 150, maxHp: 280 },
  gold_mine:        { name: "Tambang",   cost: 100, maxHp: 220 },
  elixir_collector: { name: "Elixir",    cost: 100, maxHp: 220 },
  cannon:           { name: "Cannon",    cost: 200, maxHp: 350 },
  wall:             { name: "Tembok",    cost: 25,  maxHp: 200 }
};

let state = {
  gold: 800,
  elixir: 600,
  army: { barbarian: 4, archer: 2 },
  buildings: [
    { type: "town_hall", gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0 },
    { type: "army_camp", gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0 },
    { type: "barracks",  gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0 }
  ]
};

let troops = [];
let projectiles = [];
let particles = [];
let smokePuffs = [];
let troopIdCounter = 1;
let builder = { x: 7.5, y: 8.5, tx: 7.5, ty: 8.5, facing: 1 };

// Pohon tepi hutan isometrik
const BORDER_TREES = [
  { gx: -0.7, gy: 1 }, { gx: -0.7, gy: 6 }, { gx: -0.7, gy: 12 },
  { gx: 16.4, gy: 2 }, { gx: 16.4, gy: 8 }, { gx: 16.4, gy: 14 },
  { gx: 3, gy: -0.7 }, { gx: 10, gy: -0.7 },
  { gx: 4, gy: 16.4 }, { gx: 11, gy: 16.4 }
];

// ==========================================
// SISTEM KOORDINAT 3D ISOMETRIK (2:1)
// ==========================================
let isoMetrics = { tw: 40, th: 20, originX: 400, originY: 60 };

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const usableW = canvas.width * 0.92;
  const usableH = (canvas.height - 95) * 0.88;
  const twFromW = usableW / GRID_SIZE;
  const twFromH = (usableH * 2) / GRID_SIZE;
  const tw = Math.max(22, Math.min(twFromW, twFromH));
  const th = tw * 0.5;

  isoMetrics.tw = tw;
  isoMetrics.th = th;
  isoMetrics.originX = canvas.width / 2;
  isoMetrics.originY = (canvas.height - GRID_SIZE * th) / 2 + 12;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function gridToScreen(gx, gy) {
  return {
    x: isoMetrics.originX + (gx - gy) * (isoMetrics.tw / 2),
    y: isoMetrics.originY + (gx + gy) * (isoMetrics.th / 2)
  };
}

function screenToGrid(sx, sy) {
  const dx = sx - isoMetrics.originX;
  const dy = sy - isoMetrics.originY;
  const gx = Math.floor((dx / (isoMetrics.tw / 2) + dy / (isoMetrics.th / 2)) / 2);
  const gy = Math.floor((dy / (isoMetrics.th / 2) - dx / (isoMetrics.tw / 2)) / 2);
  return { gx, gy };
}

// ==========================================
// KONEKSI FIREBASE FIRESTORE
// ==========================================
async function initFirebase() {
  const statusEl = document.getElementById("status-db");
  try {
    statusEl.textContent = "Menghubungkan...";
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js");
    const { getAuth, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
    const { getFirestore, doc, getDoc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    firestoreSetDoc = (uid, data) => setDoc(doc(db, "players", uid), data);

    const userCred = await signInAnonymously(auth);
    userId = userCred.user.uid;
    statusEl.textContent = "🟢 Online";
    statusEl.style.color = "#90ee90";

    const snap = await getDoc(doc(db, "players", userId));
    if (snap.exists()) {
      const loaded = snap.data();
      if (loaded && Array.isArray(loaded.buildings)) {
        loaded.buildings.forEach(b => { if (typeof b.angle !== "number") b.angle = 0; });
        if (!loaded.army) loaded.army = { barbarian: 4, archer: 2 };
        state = loaded;
      }
    } else {
      await saveGame();
    }
    updateHUD();
  } catch (err) {
    statusEl.textContent = "🟠 Lokal";
    statusEl.style.color = "#ffd700";
  }
}

async function saveGame() {
  updateHUD();
  if (!firestoreSetDoc || !userId) return;
  try {
    await firestoreSetDoc(userId, state);
  } catch (e) {
    console.error(e);
  }
}

function getMaxCampCapacity() {
  const camps = state.buildings.filter(b => b.type === "army_camp" && b.hp > 0).length;
  return 10 + camps * 15;
}

function getCurrentArmyCount() {
  return (state.army.barbarian || 0) + (state.army.archer || 0);
}

function updateHUD() {
  document.getElementById("gold-val").textContent = state.gold;
  document.getElementById("elixir-val").textContent = state.elixir;
  document.getElementById("camp-count").textContent = `${getCurrentArmyCount()}/${getMaxCampCapacity()}`;
  document.getElementById("avail-barb").textContent = state.army.barbarian || 0;
  document.getElementById("avail-arch").textContent = state.army.archer || 0;
  document.getElementById("modal-barb").textContent = state.army.barbarian || 0;
  document.getElementById("modal-arch").textContent = state.army.archer || 0;
}

// ==========================================
// KONTROL BANGUNAN, BARAK & SERANGAN
// ==========================================
window.selectBuild = function (type) {
  selectedBuildingType = selectedBuildingType === type ? null : type;
  document.querySelectorAll("#build-panel button").forEach(b => b.classList.remove("active"));
  const mapBtn = {
    army_camp: "btn-camp",
    barracks: "btn-barracks",
    gold_mine: "btn-mine",
    elixir_collector: "btn-collector",
    cannon: "btn-cannon",
    wall: "btn-wall"
  };
  if (selectedBuildingType && mapBtn[selectedBuildingType]) {
    document.getElementById(mapBtn[selectedBuildingType]).classList.add("active");
  }
};

window.openBarracks = function () {
  const hasBarracks = state.buildings.some(b => b.type === "barracks" && b.hp > 0);
  const msgEl = document.getElementById("barracks-msg");
  if (!hasBarracks) {
    msgEl.textContent = "⚠️ Bangun 🏰 Barak terlebih dahulu di desamu untuk melatih pasukan!";
    msgEl.style.color = "#ff8a80";
  } else {
    msgEl.textContent = `Kapasitas Army Camp: ${getCurrentArmyCount()} / ${getMaxCampCapacity()} pasukan.`;
    msgEl.style.color = "#90ee90";
  }
  updateHUD();
  document.getElementById("barracks-modal").classList.remove("hidden");
};

window.closeBarracks = function () {
  document.getElementById("barracks-modal").classList.add("hidden");
};

window.trainTroop = function (type) {
  const hasBarracks = state.buildings.some(b => b.type === "barracks" && b.hp > 0);
  const msgEl = document.getElementById("barracks-msg");
  if (!hasBarracks) {
    msgEl.textContent = "⚠️ Kamu belum punya bangunan Barak!";
    msgEl.style.color = "#ff8a80";
    return;
  }
  if (getCurrentArmyCount() >= getMaxCampCapacity()) {
    msgEl.textContent = "⚠️ Army Camp penuh! Bangun Army Camp baru untuk menambah kapasitas.";
    msgEl.style.color = "#ffd700";
    return;
  }
  const cost = type === "barbarian" ? 20 : 25;
  if (state.elixir < cost) {
    msgEl.textContent = "⚠️ Elixir tidak cukup! Panen Kolektor Elixir dulu.";
    msgEl.style.color = "#ff8a80";
    return;
  }

  state.elixir -= cost;
  state.army[type] = (state.army[type] || 0) + 1;
  msgEl.textContent = `✅ 1 ${type.toUpperCase()} selesai dilatih dan masuk ke Army Camp!`;
  msgEl.style.color = "#90ee90";
  saveGame();
};

window.selectDeployTroop = function (type) {
  selectedDeployType = type;
  document.querySelectorAll("#troop-panel .btn-troop").forEach(b => b.classList.remove("active"));
  if (type === "barbarian") document.getElementById("btn-deploy-barb").classList.add("active");
  if (type === "archer") document.getElementById("btn-deploy-arch").classList.add("active");
};

window.deployAllPeleton = function () {
  if (!raidMode) return;
  let idx = 0;
  while ((state.army.barbarian || 0) > 0 && idx < 6) {
    state.army.barbarian--;
    spawnBattleTroop("barbarian", 1.2 + (idx % 3) * 0.6, 1.2 + Math.floor(idx / 3) * 0.6);
    idx++;
  }
  while ((state.army.archer || 0) > 0 && idx < 10) {
    state.army.archer--;
    spawnBattleTroop("archer", 0.8 + (idx % 3) * 0.6, 2.0 + Math.floor(idx / 3) * 0.6);
    idx++;
  }
  saveGame();
};

window.collectResources = function () {
  let g = 0, e = 0;
  state.buildings.forEach(b => {
    if (b.type === "gold_mine" && b.hp > 0) { g += 75; spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ffd700", 6); }
    if (b.type === "elixir_collector" && b.hp > 0) { e += 75; spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ea80fc", 6); }
  });
  state.gold += g;
  state.elixir += e;
  saveGame();
};

window.toggleRaidMode = function () {
  raidMode = !raidMode;
  selectedBuildingType = null;
  document.querySelectorAll("#build-panel button").forEach(b => b.classList.remove("active"));

  const btn = document.getElementById("btn-raid");
  const buildPanel = document.getElementById("build-panel");
  const troopPanel = document.getElementById("troop-panel");
  const villageActions = document.getElementById("village-actions");

  if (raidMode) {
    btn.textContent = "🏡 PULANG KE DESA";
    btn.classList.add("on");
    buildPanel.classList.add("hidden");
    villageActions.classList.add("hidden");
    troopPanel.classList.remove("hidden");
  } else {
    btn.textContent = "⚔️ SERANG";
    btn.classList.remove("on");
    buildPanel.classList.remove("hidden");
    villageActions.classList.remove("hidden");
    troopPanel.classList.add("hidden");
    troops = [];
    projectiles = [];
    state.buildings.forEach(b => b.hp = b.maxHp);
    saveGame();
  }
};

window.resetVillage = function () {
  if (raidMode) toggleRaidMode();
  troops = [];
  projectiles = [];
  state = {
    gold: 800,
    elixir: 600,
    army: { barbarian: 4, archer: 2 },
    buildings: [
      { type: "town_hall", gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0 },
      { type: "army_camp", gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0 },
      { type: "barracks",  gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0 }
    ]
  };
  saveGame();
};

function spawnBattleTroop(type, gx, gy) {
  const cx = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gx));
  const cy = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gy));
  if (type === "barbarian") {
    troops.push({ id: troopIdCounter++, type: "barbarian", x: cx, y: cy, hp: 120, maxHp: 120, speed: 0.036, range: 0.7, damage: 20, cooldown: 0, attackAnim: 0, facing: 1 });
  } else {
    troops.push({ id: troopIdCounter++, type: "archer", x: cx, y: cy, hp: 70, maxHp: 70, speed: 0.042, range: 3.5, damage: 15, cooldown: 0, attackAnim: 0, facing: 1 });
  }
}

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const pos = screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
  if (pos.gx >= 0 && pos.gy >= 0 && pos.gx < GRID_SIZE && pos.gy < GRID_SIZE) {
    hoverTile = pos;
  } else {
    hoverTile = null;
  }
});

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const { gx, gy } = screenToGrid(sx, sy);

  if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return;

  if (raidMode) {
    if ((state.army[selectedDeployType] || 0) > 0) {
      state.army[selectedDeployType]--;
      spawnBattleTroop(selectedDeployType, gx + 0.5, gy + 0.5);
      saveGame();
    }
    return;
  }

  // Jika tidak sedang memilih bangunan baru, ketuk Barak/Army Camp membuka menu Barak
  if (!selectedBuildingType) {
    const tapped = state.buildings.find(b => b.gx === gx && b.gy === gy);
    if (tapped && (tapped.type === "barracks" || tapped.type === "army_camp")) {
      openBarracks();
    }
    return;
  }

  // Pasang bangunan baru
  const occupied = state.buildings.some(b => b.gx === gx && b.gy === gy);
  const info = BUILDING_INFO[selectedBuildingType];
  if (!occupied && state.gold >= info.cost) {
    state.gold -= info.cost;
    state.buildings.push({
      type: selectedBuildingType,
      gx,
      gy,
      hp: info.maxHp,
      maxHp: info.maxHp,
      angle: 0
    });
    builder.tx = gx + 0.5;
    builder.ty = gy + 0.5;
    spawnParticles(gx + 0.5, gy + 0.5, "#ffffff", 8);
    saveGame();
  }
});

function spawnParticles(gx, gy, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.02 + Math.random() * 0.04;
    particles.push({ x: gx, y: gy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 20 });
  }
}

// ==========================================
// RENDERER 3D ISOMETRIK & ANIMASI BANGUNAN
// ==========================================
function drawIsoDiamond(gx, gy, fill, stroke) {
  const { tw, th } = isoMetrics;
  const top = gridToScreen(gx, gy);
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(top.x + tw / 2, top.y + th / 2);
  ctx.lineTo(top.x, top.y + th);
  ctx.lineTo(top.x - tw / 2, top.y + th / 2);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

// Balok 3D Isometrik (Atap, Dinding Kiri, Dinding Kanan)
function drawIsoPrism(gx, gy, scaleW, heightPx, colTop, colLeft, colRight) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(gx + 0.5, gy + 0.5);
  const hw = (tw / 2) * scaleW;
  const hh = (th / 2) * scaleW;

  // Dinding Kiri
  ctx.fillStyle = colLeft;
  ctx.beginPath();
  ctx.moveTo(center.x - hw, center.y - heightPx);
  ctx.lineTo(center.x, center.y + hh - heightPx);
  ctx.lineTo(center.x, center.y + hh);
  ctx.lineTo(center.x - hw, center.y);
  ctx.closePath();
  ctx.fill();

  // Dinding Kanan
  ctx.fillStyle = colRight;
  ctx.beginPath();
  ctx.moveTo(center.x + hw, center.y - heightPx);
  ctx.lineTo(center.x, center.y + hh - heightPx);
  ctx.lineTo(center.x, center.y + hh);
  ctx.lineTo(center.x + hw, center.y);
  ctx.closePath();
  ctx.fill();

  // Permukaan Atas
  ctx.fillStyle = colTop;
  ctx.beginPath();
  ctx.moveTo(center.x, center.y - hh - heightPx);
  ctx.lineTo(center.x + hw, center.y - heightPx);
  ctx.lineTo(center.x, center.y + hh - heightPx);
  ctx.lineTo(center.x - hw, center.y - heightPx);
  ctx.closePath();
  ctx.fill();

  return { center, hw, hh };
}

function drawTerrain() {
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const isEven = (x + y) % 2 === 0;
      drawIsoDiamond(x, y, isEven ? "#63a83b" : "#599b34", "rgba(255,255,255,0.08)");
    }
  }

  // Highlight petak saat memilih tempat bangunan
  if (hoverTile && selectedBuildingType && !raidMode) {
    const occupied = state.buildings.some(b => b.gx === hoverTile.gx && b.gy === hoverTile.gy);
    drawIsoDiamond(hoverTile.gx, hoverTile.gy, occupied ? "rgba(255,0,0,0.4)" : "rgba(255,255,0,0.35)", "#fff");
  }
}

function drawBuilding3D(b, frameCount) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(b.gx + 0.5, b.gy + 0.5);

  if (b.hp <= 0) {
    drawIsoDiamond(b.gx, b.gy, "#4a4036", "#2b241e");
    return;
  }

  // Bayangan 3D jatuh ke samping
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(center.x + 3, center.y + 3, tw * 0.42, th * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  if (b.type === "town_hall") {
    // Pondasi batu 3D + badan kayu 3D
    drawIsoPrism(b.gx, b.gy, 0.86, th * 0.35, "#90a4ae", "#607d8b", "#455a64");
    const body = drawIsoPrism(b.gx, b.gy, 0.78, th * 1.15, "#d7a16b", "#b87d46", "#8d5b2c");

    // Atap Piramida Merah 3D
    const apexY = body.center.y - th * 2.05;
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.moveTo(body.center.x, apexY);
    ctx.lineTo(body.center.x - body.hw * 1.1, body.center.y - th * 1.1);
    ctx.lineTo(body.center.x, body.center.y + body.hh * 1.1 - th * 1.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#8e1515";
    ctx.beginPath();
    ctx.moveTo(body.center.x, apexY);
    ctx.lineTo(body.center.x + body.hw * 1.1, body.center.y - th * 1.1);
    ctx.lineTo(body.center.x, body.center.y + body.hh * 1.1 - th * 1.1);
    ctx.closePath();
    ctx.fill();

    // Cerobong asap beranimasi
    if (frameCount % 28 === 0) {
      smokePuffs.push({ x: body.center.x + tw * 0.14, y: apexY + 4, r: 2.5, life: 45 });
    }

  } else if (b.type === "army_camp") {
    // Lantai kayu Army Camp
    drawIsoPrism(b.gx, b.gy, 0.88, th * 0.18, "#8d6e63", "#5d4037", "#3e2723");

    // Api unggun beranimasi di tengah Army Camp
    const flicker = Math.sin(frameCount * 0.35) * 2.5;
    ctx.fillStyle = "#ff5722";
    ctx.beginPath();
    ctx.arc(center.x, center.y - 4, th * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffeb3b";
    ctx.beginPath();
    ctx.arc(center.x, center.y - 6 - flicker * 0.4, th * 0.16, 0, Math.PI * 2);
    ctx.fill();

  } else if (b.type === "barracks") {
    // Bangunan Barak 3D dengan atap tenda militer bergaris
    const base = drawIsoPrism(b.gx, b.gy, 0.82, th * 0.9, "#a1887f", "#6d4c41", "#4e342e");
    // Atap miring Barak
    ctx.fillStyle = "#d84315";
    ctx.beginPath();
    ctx.moveTo(base.center.x, base.center.y - th * 1.55);
    ctx.lineTo(base.center.x - base.hw, base.center.y - th * 0.9);
    ctx.lineTo(base.center.x, base.center.y + base.hh - th * 0.9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#bf360c";
    ctx.beginPath();
    ctx.moveTo(base.center.x, base.center.y - th * 1.55);
    ctx.lineTo(base.center.x + base.hw, base.center.y - th * 0.9);
    ctx.lineTo(base.center.x, base.center.y + base.hh - th * 0.9);
    ctx.closePath();
    ctx.fill();

    // Panji bendera Barak berkibar
    const wave = Math.sin(frameCount * 0.18) * 3;
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(base.center.x, base.center.y - th * 1.55);
    ctx.lineTo(base.center.x, base.center.y - th * 2.1);
    ctx.stroke();
    ctx.fillStyle = "#ffca28";
    ctx.beginPath();
    ctx.moveTo(base.center.x, base.center.y - th * 2.1);
    ctx.lineTo(base.center.x + 10, base.center.y - th * 1.95 + wave);
    ctx.lineTo(base.center.x, base.center.y - th * 1.8);
    ctx.fill();

  } else if (b.type === "gold_mine") {
    // Tambang Emas 3D + Roda kincir berputar
    drawIsoPrism(b.gx, b.gy, 0.8, th * 0.75, "#8d6e63", "#5d4037", "#3e2723");
    // Tumpukan emas berkilau
    const shine = Math.abs(Math.sin(frameCount * 0.08));
    ctx.fillStyle = shine > 0.7 ? "#fff59d" : "#ffd700";
    ctx.beginPath();
    ctx.arc(center.x, center.y - th * 0.55, th * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Kincir berputar di sisi kanan tambang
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
    // Kolektor Elixir 3D + tabung kaca bergelembung & piston naik-turun
    drawIsoPrism(b.gx, b.gy, 0.76, th * 0.3, "#78909c", "#546e7a", "#37474f");
    const liquidH = th * (0.65 + Math.sin(frameCount * 0.1) * 0.12);
    drawIsoPrism(b.gx, b.gy, 0.52, liquidH, "#ea80fc", "#ab47bc", "#7b1fa2");
    // Piston atas bergerak naik-turun
    const pistonY = center.y - liquidH - 4 + Math.sin(frameCount * 0.15) * 2.5;
    ctx.fillStyle = "#ffb300";
    ctx.fillRect(center.x - tw * 0.16, pistonY, tw * 0.32, 4);

  } else if (b.type === "cannon") {
    // Dudukan meriam 3D + laras besi berputar
    drawIsoPrism(b.gx, b.gy, 0.72, th * 0.4, "#8d6e63", "#5d4037", "#3e2723");
    ctx.save();
    ctx.translate(center.x, center.y - th * 0.45);
    ctx.rotate(b.angle || 0);
    ctx.fillStyle = "#263238";
    ctx.fillRect(-tw * 0.1, -th * 0.22, tw * 0.42, th * 0.44);
    ctx.fillStyle = "#546e7a";
    ctx.fillRect(tw * 0.24, -th * 0.26, tw * 0.1, th * 0.52);
    ctx.restore();

  } else if (b.type === "wall") {
    drawIsoPrism(b.gx, b.gy, 0.85, th * 0.85, "#cfd8dc", "#90a4ae", "#607d8b");
  }

  // Bar HP saat diserang
  if (b.hp < b.maxHp) {
    const bw = tw * 0.75;
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.9, bw, 4);
    ctx.fillStyle = "#2ecc71";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.9, bw * (b.hp / b.maxHp), 4);
  }
}

function drawTree3D(gx, gy) {
  const { th } = isoMetrics;
  const pos = gridToScreen(gx + 0.5, gy + 0.5);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(pos.x + 2, pos.y + 2, th * 0.55, th * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#5d4037";
  ctx.fillRect(pos.x - 2, pos.y - th * 0.6, 4, th * 0.6);

  ctx.fillStyle = "#1b5e20";
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - th * 0.85, th * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#388e3c";
  ctx.beginPath();
  ctx.arc(pos.x - 2, pos.y - th * 1.05, th * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function drawHumanSprite(gx, gy, type, facing, isMoving, attackAnim, id, frameCount, hpRatio) {
  const pos = gridToScreen(gx, gy);
  const scale = isoMetrics.tw / 42;
  const swing = isMoving ? Math.sin(frameCount * 0.25 + id) * 3 : 0;
  const bob = isMoving ? Math.abs(Math.sin(frameCount * 0.25 + id)) * -2 : 0;

  ctx.save();
  ctx.translate(pos.x, pos.y);

  // Bayangan
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 6 * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facing * scale, scale);
  ctx.translate(0, bob);

  // Kaki
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(-3.5 + swing * 0.4, -3, 2.8, 5);
  ctx.fillRect(0.8 - swing * 0.4, -3, 2.8, 5);

  if (type === "barbarian") {
    ctx.fillStyle = "#f4b982";
    ctx.fillRect(-4.5, -10, 9, 7.5);
    ctx.fillStyle = "#f8c794";
    ctx.beginPath();
    ctx.arc(0, -13.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fdd835";
    ctx.beginPath();
    ctx.moveTo(-5, -14.5); ctx.lineTo(0, -19.5); ctx.lineTo(5, -14.5);
    ctx.fill();

    // Pedang
    ctx.save();
    ctx.translate(2, -8);
    ctx.rotate(attackAnim > 0 ? Math.sin(attackAnim * 0.6) * 1.3 : -0.35);
    ctx.fillStyle = "#eceff1";
    ctx.fillRect(2, -1.5, 10, 3);
    ctx.restore();
  } else {
    // Archer
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(-4, -10, 8, 8);
    ctx.fillStyle = "#f8c794";
    ctx.beginPath();
    ctx.arc(0, -13.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ec407a";
    ctx.beginPath();
    ctx.arc(-1, -14, 4.3, Math.PI * 0.7, Math.PI * 2.1);
    ctx.fill();
    ctx.strokeStyle = "#8d6e63";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(3.5, -8, 5, -1.3, 1.3);
    ctx.stroke();
  }
  ctx.restore();

  if (hpRatio < 1) {
    const bw = 15 * scale;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(pos.x - bw / 2, pos.y - 22 * scale, bw, 2.5);
    ctx.fillStyle = "#4fc3f7";
    ctx.fillRect(pos.x - bw / 2, pos.y - 22 * scale, bw * hpRatio, 2.5);
  }
}

// Menampilkan pasukan terlatih berkumpul mengelilingi Army Camp di mode desa
function drawCampTroops(frameCount) {
  if (raidMode) return;
  const camps = state.buildings.filter(b => b.type === "army_camp" && b.hp > 0);
  if (camps.length === 0) return;

  let slot = 0;
  const list = [];
  for (let i = 0; i < Math.min(state.army.barbarian || 0, 12); i++) list.push("barbarian");
  for (let i = 0; i < Math.min(state.army.archer || 0, 12); i++) list.push("archer");

  list.forEach((type, idx) => {
    const camp = camps[idx % camps.length];
    const ang = (idx * 1.1) + Math.sin(frameCount * 0.02 + idx) * 0.35;
    const gx = camp.gx + 0.5 + Math.cos(ang) * 0.38;
    const gy = camp.gy + 0.5 + Math.sin(ang) * 0.38;
    drawHumanSprite(gx, gy, type, Math.cos(ang) >= 0 ? 1 : -1, false, 0, idx, frameCount, 1);
    slot++;
  });
}

// ==========================================
// LOOP ANIMASI & PERTARUNGAN UTAMA
// ==========================================
let frameCount = 0;

function updateLoop() {
  frameCount++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawTerrain();

  // Urutkan bangunan berdasarkan kedalaman 3D (gx + gy) agar tumpukan rapi
  const sortedBuildings = [...state.buildings].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));

  sortedBuildings.forEach(b => {
    if (b.hp > 0 && b.type === "cannon" && raidMode && troops.length > 0) {
      let nearest = null;
      let bestDist = 5.0;
      troops.forEach(t => {
        const d = Math.hypot(t.x - (b.gx + 0.5), t.y - (b.gy + 0.5));
        if (d < bestDist) { bestDist = d; nearest = t; }
      });

      if (nearest) {
        const cPos = gridToScreen(b.gx + 0.5, b.gy + 0.5);
        const tPos = gridToScreen(nearest.x, nearest.y);
        b.angle = Math.atan2(tPos.y - cPos.y, tPos.x - cPos.x);

        if (frameCount % 42 === 0) {
          projectiles.push({
            type: "cannonball",
            x: b.gx + 0.5, y: b.gy + 0.5,
            tx: nearest.x, ty: nearest.y,
            targetTroop: nearest, speed: 0.16, damage: 30
          });
        }
      }
    }
    drawBuilding3D(b, frameCount);
  });

  // Pohon tepi hutan
  BORDER_TREES.forEach(t => drawTree3D(t.gx, t.gy));

  // Pasukan berkumpul di Army Camp (Mode Desa)
  drawCampTroops(frameCount);

  // Builder berjalan santai di desa
  if (!raidMode) {
    const dx = builder.tx - builder.x;
    const dy = builder.ty - builder.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.1) {
      builder.x += (dx / dist) * 0.02;
      builder.y += (dy / dist) * 0.02;
      builder.facing = dx >= 0 ? 1 : -1;
    } else if (frameCount % 150 === 0) {
      builder.tx = 4 + Math.random() * 8;
      builder.ty = 4 + Math.random() * 8;
    }
    drawHumanSprite(builder.x, builder.y, "barbarian", builder.facing, dist > 0.1, 0, 999, frameCount, 1);
  }

  // Update & Gambar Pasukan Menyerang (Mode Serang)
  troops = troops.filter(t => t.hp > 0);
  troops.forEach(t => {
    if (t.cooldown > 0) t.cooldown--;
    if (t.attackAnim > 0) t.attackAnim--;

    let target = null;
    let minDist = Infinity;
    state.buildings.forEach(b => {
      if (b.hp <= 0) return;
      const dist = Math.hypot((b.gx + 0.5) - t.x, (b.gy + 0.5) - t.y);
      if (dist < minDist) { minDist = dist; target = b; }
    });

    const isMoving = target && minDist > t.range;
    if (target) {
      const dx = (target.gx + 0.5) - t.x;
      const dy = (target.gy + 0.5) - t.y;
      if (Math.abs(dx) > 0.01) t.facing = dx >= 0 ? 1 : -1;

      if (isMoving) {
        t.x += (dx / minDist) * t.speed;
        t.y += (dy / minDist) * t.speed;
      } else if (t.cooldown <= 0) {
        t.cooldown = 34;
        t.attackAnim = 14;
        if (t.type === "barbarian") {
          target.hp -= t.damage;
          spawnParticles(target.gx + 0.5, target.gy + 0.5, "#ffeb3b", 3);
        } else {
          projectiles.push({
            type: "arrow", x: t.x, y: t.y,
            tx: target.gx + 0.5, ty: target.gy + 0.5,
            targetBuilding: target, speed: 0.22, damage: t.damage
          });
        }
      }
    }

    drawHumanSprite(t.x, t.y, t.type, t.facing, isMoving, t.attackAnim, t.id, frameCount, t.hp / t.maxHp);
  });

  // Proyektil Peluru & Anak Panah
  projectiles = projectiles.filter(p => {
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= p.speed) {
      if (p.targetTroop && p.targetTroop.hp > 0) { p.targetTroop.hp -= p.damage; spawnParticles(p.tx, p.ty, "#ff5722", 6); }
      if (p.targetBuilding && p.targetBuilding.hp > 0) { p.targetBuilding.hp -= p.damage; spawnParticles(p.tx, p.ty, "#ea80fc", 4); }
      return false;
    }
    p.x += (dx / dist) * p.speed;
    p.y += (dy / dist) * p.speed;
    const scr = gridToScreen(p.x, p.y);
    ctx.fillStyle = p.type === "cannonball" ? "#111" : "#fff59d";
    ctx.beginPath();
    ctx.arc(scr.x, scr.y - 6, p.type === "cannonball" ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    return true;
  });

  // Asap Cerobong Town Hall
  smokePuffs = smokePuffs.filter(s => {
    s.y -= 0.35;
    s.x += Math.sin(frameCount * 0.05) * 0.2;
    s.r += 0.05;
    s.life--;
    ctx.fillStyle = `rgba(240, 240, 240, ${Math.max(0, s.life / 55)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    return s.life > 0;
  });

  // Partikel
  particles = particles.filter(pt => {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life--;
    const scr = gridToScreen(pt.x, pt.y);
    ctx.fillStyle = pt.color;
    ctx.fillRect(scr.x - 2, scr.y - 6, 4, 4);
    return pt.life > 0;
  });

  requestAnimationFrame(updateLoop);
}

updateHUD();
updateLoop();
initFirebase();
