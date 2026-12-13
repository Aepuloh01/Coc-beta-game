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
let raidMode = false;

const BUILDING_INFO = {
  town_hall:        { name: "TH",     color: "#d9534f", cost: 0,   maxHp: 500 },
  gold_mine:        { name: "Gold",   color: "#f0ad4e", cost: 100, maxHp: 200 },
  elixir_collector: { name: "Elixir", color: "#9b59b6", cost: 100, maxHp: 200 },
  cannon:           { name: "Cannon", color: "#34495e", cost: 150, maxHp: 300 }
};

let state = {
  gold: 500,
  elixir: 500,
  buildings: [
    { type: "town_hall", gx: 7, gy: 7, hp: 500, maxHp: 500 }
  ]
};

let troops = [];
let cannonShots = [];

function resizeCanvas() {
  const wrap = document.getElementById("canvas-wrap");
  const w = wrap.clientWidth || window.innerWidth;
  const h = wrap.clientHeight || (window.innerHeight - 140);
  const size = Math.max(240, Math.min(w - 16, h - 16));
  canvas.width = size;
  canvas.height = size;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
setTimeout(resizeCanvas, 100);

async function initFirebase() {
  const statusEl = document.getElementById("status-db");
  try {
    statusEl.textContent = "Menghubungkan...";
    statusEl.style.color = "#ffd700";

    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js");
    const { getAuth, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
    const { getFirestore, doc, getDoc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    firestoreSetDoc = (uid, data) => setDoc(doc(db, "players", uid), data);

    const userCred = await signInAnonymously(auth);
    userId = userCred.user.uid;
    statusEl.textContent = "Firebase Online";
    statusEl.style.color = "#90ee90";

    const snap = await getDoc(doc(db, "players", userId));
    if (snap.exists()) {
      state = snap.data();
    } else {
      await saveGame();
    }
    updateHUD();
  } catch (err) {
    statusEl.textContent = "Err: " + (err.code || "Offline");
    statusEl.style.color = "#ff6b6b";
    console.error("Firebase Error:", err);
  }
}

async function saveGame() {
  updateHUD();
  if (!firestoreSetDoc || !userId) return;
  try {
    await firestoreSetDoc(userId, state);
  } catch (e) {
    console.error("Gagal menyimpan:", e);
  }
}

function updateHUD() {
  document.getElementById("gold-val").textContent = state.gold;
  document.getElementById("elixir-val").textContent = state.elixir;
}

window.selectBuild = function (type) {
  if (raidMode) toggleRaidMode();
  selectedBuildingType = selectedBuildingType === type ? null : type;
  document.querySelectorAll("#hud-bottom button").forEach(b => b.classList.remove("active"));
  if (selectedBuildingType === "gold_mine") document.getElementById("btn-mine").classList.add("active");
  if (selectedBuildingType === "elixir_collector") document.getElementById("btn-collector").classList.add("active");
  if (selectedBuildingType === "cannon") document.getElementById("btn-cannon").classList.add("active");
};

window.collectResources = function () {
  let addedGold = 0;
  let addedElixir = 0;
  state.buildings.forEach(b => {
    if (b.type === "gold_mine" && b.hp > 0) addedGold += 50;
    if (b.type === "elixir_collector" && b.hp > 0) addedElixir += 50;
  });
  state.gold += addedGold;
  state.elixir += addedElixir;
  saveGame();
};

window.toggleRaidMode = function () {
  raidMode = !raidMode;
  selectedBuildingType = null;
  document.querySelectorAll("#hud-bottom button").forEach(b => b.classList.remove("active"));
  const btn = document.getElementById("btn-raid");
  btn.textContent = raidMode ? "Mode Serang: ON" : "Mode Serang: OFF";
  if (!raidMode) {
    troops = [];
    cannonShots = [];
    state.buildings.forEach(b => b.hp = b.maxHp);
  }
};

window.resetVillage = function () {
  troops = [];
  cannonShots = [];
  state = {
    gold: 500,
    elixir: 500,
    buildings: [{ type: "town_hall", gx: 7, gy: 7, hp: 500, maxHp: 500 }]
  };
  saveGame();
};

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const cellSize = canvas.width / GRID_SIZE;
  const gx = Math.floor((e.clientX - rect.left) / cellSize);
  const gy = Math.floor((e.clientY - rect.top) / cellSize);

  if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return;

  if (raidMode) {
    if (state.elixir >= 20) {
      state.elixir -= 20;
      updateHUD();
      troops.push({ x: gx + 0.5, y: gy + 0.5, hp: 100, speed: 0.04, damage: 1.5 });
    }
    return;
  }

  if (selectedBuildingType) {
    const occupied = state.buildings.some(b => b.gx === gx && b.gy === gy);
    const info = BUILDING_INFO[selectedBuildingType];
    if (!occupied && state.gold >= info.cost) {
      state.gold -= info.cost;
      state.buildings.push({
        type: selectedBuildingType,
        gx,
        gy,
        hp: info.maxHp,
        maxHp: info.maxHp
      });
      saveGame();
    }
  }
});

let frameCount = 0;

function updateLoop() {
  frameCount++;
  const cellSize = canvas.width / GRID_SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Gambar Grid 16x16
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= GRID_SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cellSize, 0);
    ctx.lineTo(i * cellSize, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cellSize);
    ctx.lineTo(canvas.width, i * cellSize);
    ctx.stroke();
  }

  // Gambar Bangunan & Logika Cannon
  state.buildings.forEach(b => {
    if (b.hp <= 0) return;
    const info = BUILDING_INFO[b.type];
    const px = b.gx * cellSize;
    const py = b.gy * cellSize;

    ctx.fillStyle = info.color;
    ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);

    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.max(9, cellSize * 0.28)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(info.name, px + cellSize / 2, py + cellSize / 1.7);

    if (b.hp < b.maxHp) {
      ctx.fillStyle = "#000";
      ctx.fillRect(px + 2, py - 4, cellSize - 4, 4);
      ctx.fillStyle = "#2ecc71";
      ctx.fillRect(px + 2, py - 4, (cellSize - 4) * (b.hp / b.maxHp), 4);
    }

    // Cannon menembak pasukan dalam radius 4.5 kotak
    if (b.type === "cannon" && raidMode && frameCount % 30 === 0 && troops.length > 0) {
      const targetTroop = troops.find(t => Math.hypot(t.x - (b.gx + 0.5), t.y - (b.gy + 0.5)) <= 4.5);
      if (targetTroop) {
        targetTroop.hp -= 25;
        cannonShots.push({ x1: b.gx + 0.5, y1: b.gy + 0.5, x2: targetTroop.x, y2: targetTroop.y, life: 6 });
      }
    }
  });

  // Hapus pasukan yang gugur
  troops = troops.filter(t => t.hp > 0);

  // Update & Gambar Pasukan (Barbarian)
  troops.forEach(t => {
    let target = null;
    let minDist = Infinity;

    state.buildings.forEach(b => {
      if (b.hp <= 0) return;
      const dx = (b.gx + 0.5) - t.x;
      const dy = (b.gy + 0.5) - t.y;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) {
        minDist = dist;
        target = b;
      }
    });

    if (target) {
      const dx = (target.gx + 0.5) - t.x;
      const dy = (target.gy + 0.5) - t.y;
      if (minDist > 0.6) {
        t.x += (dx / minDist) * t.speed;
        t.y += (dy / minDist) * t.speed;
      } else {
        target.hp -= t.damage;
      }
    }

    ctx.beginPath();
    ctx.arc(t.x * cellSize, t.y * cellSize, cellSize * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#ffeb3b";
    ctx.fill();
    ctx.strokeStyle = "#b71c1c";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Gambar Efek Tembakan Cannon
  cannonShots = cannonShots.filter(s => s.life > 0);
  cannonShots.forEach(s => {
    ctx.beginPath();
    ctx.moveTo(s.x1 * cellSize, s.y1 * cellSize);
    ctx.lineTo(s.x2 * cellSize, s.y2 * cellSize);
    ctx.strokeStyle = "#ff5252";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    s.life--;
  });

  requestAnimationFrame(updateLoop);
}

updateHUD();
updateLoop();
initFirebase();
