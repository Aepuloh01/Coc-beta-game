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

// ==========================================
// SISTEM EFEK SUARA (WEB AUDIO SYNTH + OPSIONAL MP3)
// ==========================================
const SoundFX = {
  ctx: null,
  muted: false,
  noiseBuffer: null,
  customFiles: {},

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const bufferSize = this.ctx.sampleRate * 1.0;
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },

  preloadCustom() {
    const names = ["sword", "arrow", "cannon", "troop_die", "building_destroy", "deploy", "collect", "build"];
    names.forEach(name => {
      const audio = new Audio(`assets/sounds/${name}.mp3`);
      audio.addEventListener("canplaythrough", () => {
        this.customFiles[name] = audio;
      }, { once: true });
    });
  },

  play(type) {
    if (this.muted) return;
    this.init();

    if (this.customFiles[type]) {
      const clone = this.customFiles[type].cloneNode();
      clone.volume = 0.65;
      clone.play().catch(() => {});
      return;
    }

    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    try {
      if (type === "sword") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2400, now);
        filter.frequency.exponentialRampToValueAtTime(550, now + 0.13);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.14);

        const osc = this.ctx.createOscillator();
        const oGain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(170, now + 0.03);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
        oGain.gain.setValueAtTime(0.28, now + 0.03);
        oGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(oGain);
        oGain.connect(this.ctx.destination);
        osc.start(now + 0.03);
        osc.stop(now + 0.15);

      } else if (type === "arrow") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.11);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);

      } else if (type === "hit") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.07);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);

      } else if (type === "cannon") {
        const osc = this.ctx.createOscillator();
        const oGain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.3);
        oGain.gain.setValueAtTime(0.42, now);
        oGain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
        osc.connect(oGain);
        oGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(950, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.28);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.3, now);
        nGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

      } else if (type === "explosion_small") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(750, now);
        filter.frequency.exponentialRampToValueAtTime(90, now + 0.22);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.24);

      } else if (type === "troop_die") {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(245, now);
        osc.frequency.linearRampToValueAtTime(190, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(82, now + 0.38);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(680, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);

      } else if (type === "building_destroy") {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(620, now);
        filter.frequency.exponentialRampToValueAtTime(65, now + 0.55);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.58);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.58);

        const sub = this.ctx.createOscillator();
        const sGain = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(100, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 0.48);
        sGain.gain.setValueAtTime(0.45, now);
        sGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        sub.connect(sGain);
        sGain.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + 0.5);

      } else if (type === "deploy") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);

      } else if (type === "collect" || type === "train") {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1320, now + 0.07);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);

      } else if (type === "build") {
        [0, 0.09].forEach(delay => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(190, now + delay);
          osc.frequency.exponentialRampToValueAtTime(75, now + delay + 0.07);
          gain.gain.setValueAtTime(0.24, now + delay);
          gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.08);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + delay);
          osc.stop(now + delay + 0.08);
        });
      }
    } catch (e) {}
  }
};

SoundFX.preloadCustom();

window.toggleSound = function () {
  SoundFX.muted = !SoundFX.muted;
  if (!SoundFX.muted) SoundFX.play("deploy");
  const btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = SoundFX.muted ? "🔇" : "🔊";
};

(function injectSoundButton() {
  const topLeft = document.querySelector("#hud-top .top-left");
  if (topLeft && !document.getElementById("btn-sound")) {
    const btn = document.createElement("button");
    btn.id = "btn-sound";
    btn.className = "btn-zoom";
    btn.textContent = "🔊";
    btn.onclick = window.toggleSound;
    topLeft.appendChild(btn);
  }
})();

// ==========================================
// PEMUAT SPRITE SHEET 4-ARAH (FORMAT FOLDER BARBARIAN)
// ==========================================
const UNIT_FOLDERS = ["barbarian", "archer"];
const ANIM_STATES = ["idle", "run", "attack1", "attack2"];
const ANIM_DIRS = ["down", "left", "right", "up"];

const UNIT_SPRITES = {};
UNIT_FOLDERS.forEach(unit => {
  UNIT_SPRITES[unit] = {};
  ANIM_STATES.forEach(anim => {
    UNIT_SPRITES[unit][anim] = {};
    ANIM_DIRS.forEach(dir => {
      const img = new Image();
      img.src = `assets/${unit}/${anim}_${dir}.png`;
      UNIT_SPRITES[unit][anim][dir] = img;
    });
  });
});

// ==========================================
// PEMBACA OTOMATIS UNIVERSAL LPC SPRITESHEET (64x64 PIXEL ART)
// ==========================================
let ARCHER_LPC_ANIMS = null; // Menyimpan animasi 4 arah hasil potong otomatis dari LPC

function buildLpcArcherAnimations(img) {
  try {
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return;

    // Deteksi apakah ini lembar Universal LPC (tinggi jauh lebih besar dari lebar)
    if (origH > origW * 1.25) {
      let cell = 64;
      if (origW % 64 !== 0) {
        const cols = (origH / origW > 2.0) ? 18 : 13;
        cell = origW / cols;
      }

      const sliceFrames = (row, startCol, count) => {
        const list = [];
        for (let i = 0; i < count; i++) {
          const sx = Math.round((startCol + i) * cell);
          const sy = Math.round(row * cell);
          const sw = Math.round(cell);
          const sh = Math.round(cell);
          if (sx + sw <= origW && sy + sh <= origH) {
            const c = document.createElement("canvas");
            c.width = 64;
            c.height = 64;
            const cctx = c.getContext("2d");
            cctx.imageSmoothingEnabled = false;
            cctx.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64);
            list.push(c);
          }
        }
        return list;
      };

      // Koordinat baku Universal LPC:
      // Baris 8, 9, 10, 11 = Walk/Run (Up, Left, Down, Right) -> Frame 0 = Idle, Frame 1..8 = Run
      // Baris 16, 17, 18, 19 = Shoot Bow (Up, Left, Down, Right) -> Frame 0..12 = Menarik & Melepas Panah
      ARCHER_LPC_ANIMS = {
        idle: {
          up:    sliceFrames(8, 0, 1),
          left:  sliceFrames(9, 0, 1),
          down:  sliceFrames(10, 0, 1),
          right: sliceFrames(11, 0, 1)
        },
        run: {
          up:    sliceFrames(8, 1, 8),
          left:  sliceFrames(9, 1, 8),
          down:  sliceFrames(10, 1, 8),
          right: sliceFrames(11, 1, 8)
        },
        attack: {
          up:    sliceFrames(16, 0, 13),
          left:  sliceFrames(17, 0, 13),
          down:  sliceFrames(18, 0, 13),
          right: sliceFrames(19, 0, 13)
        }
      };
    }
  } catch (e) {}
}

(function loadArcherLpcSheet() {
  const candidates = [
    "assets/archer/archer_sheet.png",
    "assets/barbarian/archer/archer_sheet.png",
    "assets/archer/archer.png",
    "assets/barbarian/archer/archer.png",
    "assets/archer_sheet.png",
    "assets/archer.png"
  ];

  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) {
        buildLpcArcherAnimations(img);
      } else {
        idx++;
        tryNext();
      }
    };
    img.onerror = () => {
      idx++;
      tryNext();
    };
    img.src = candidates[idx];
  }
  tryNext();
})();

function getReadySprite(unit, anim, dir) {
  const unitSet = UNIT_SPRITES[unit];
  if (!unitSet) return null;

  const fallbacks = [anim];
  if (anim === "attack2") fallbacks.push("attack1");
  if (anim === "idle") fallbacks.push("run");

  for (const stateName of fallbacks) {
    const img = unitSet[stateName] && unitSet[stateName][dir];
    if (img && img.complete && img.naturalWidth > 0) {
      return img;
    }
  }
  return null;
}

function getIsoDirection4(dxScreen, dyScreen) {
  if (Math.abs(dxScreen) >= Math.abs(dyScreen)) {
    return dxScreen >= 0 ? "right" : "left";
  }
  return dyScreen >= 0 ? "down" : "up";
}

let firestoreSetDoc = null;
let userId = null;
let selectedBuildingType = null;
let selectedDeployType = "barbarian";
let raidMode = false;
let hoverTile = null;

let camera = { zoom: 1.45, offsetX: 0, offsetY: 0 };
let pointerState = { down: false, startX: 0, startY: 0, lastX: 0, lastY: 0, dragged: false };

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
    { type: "town_hall", gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false },
    { type: "army_camp", gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false },
    { type: "barracks",  gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false }
  ]
};

let troops = [];
let projectiles = [];
let particles = [];
let smokePuffs = [];
let slashEffects = [];
let deployRings = [];
let floatingTexts = [];
let troopIdCounter = 1;
let builder = { x: 7.5, y: 8.5, tx: 7.5, ty: 8.5, facing: 1, dir: "down" };

const BORDER_TREES = [
  { gx: -0.7, gy: 1 }, { gx: -0.7, gy: 6 }, { gx: -0.7, gy: 12 },
  { gx: 16.4, gy: 2 }, { gx: 16.4, gy: 8 }, { gx: 16.4, gy: 14 },
  { gx: 3, gy: -0.7 }, { gx: 10, gy: -0.7 },
  { gx: 4, gy: 16.4 }, { gx: 11, gy: 16.4 }
];

// ==========================================
// SISTEM KOORDINAT 3D ISOMETRIK + ZOOM KAMERA
// ==========================================
let isoMetrics = { tw: 52, th: 26, originX: 400, originY: 60 };

function updateIsoMetrics() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const baseDim = Math.max(canvas.width, canvas.height * 0.85);
  const tw = Math.max(30, (baseDim / GRID_SIZE) * camera.zoom);
  const th = tw * 0.5;

  isoMetrics.tw = tw;
  isoMetrics.th = th;
  isoMetrics.originX = canvas.width / 2 + camera.offsetX;
  isoMetrics.originY = (canvas.height - GRID_SIZE * th) / 2 + 10 + camera.offsetY;
}
window.addEventListener("resize", updateIsoMetrics);
updateIsoMetrics();

window.changeZoom = function (delta) {
  SoundFX.init();
  camera.zoom = Math.max(0.85, Math.min(2.6, camera.zoom + delta));
  updateIsoMetrics();
};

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
        loaded.buildings.forEach(b => {
          if (typeof b.angle !== "number") b.angle = 0;
          b.hitFlash = 0;
          b.shake = 0;
          b.recoil = 0;
          b.destroyed = false;
        });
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
    const cleanBuildings = state.buildings.map(({ type, gx, gy, hp, maxHp, angle }) => ({
      type, gx, gy, hp, maxHp, angle: angle || 0
    }));
    await firestoreSetDoc(userId, { ...state, buildings: cleanBuildings });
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
  SoundFX.init();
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
  SoundFX.init();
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
  SoundFX.play("train");
  msgEl.textContent = `✅ 1 ${type.toUpperCase()} selesai dilatih dan masuk ke Army Camp!`;
  msgEl.style.color = "#90ee90";
  saveGame();
};

window.selectDeployTroop = function (type) {
  SoundFX.init();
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
    spawnBattleTroop("barbarian", 1.2 + (idx % 3) * 0.65, 1.2 + Math.floor(idx / 3) * 0.65);
    idx++;
  }
  while ((state.army.archer || 0) > 0 && idx < 10) {
    state.army.archer--;
    spawnBattleTroop("archer", 0.8 + (idx % 3) * 0.65, 2.2 + Math.floor(idx / 3) * 0.65);
    idx++;
  }
  saveGame();
};

window.collectResources = function () {
  let g = 0, e = 0;
  state.buildings.forEach(b => {
    if (b.type === "gold_mine" && b.hp > 0) {
      g += 75;
      spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ffd700", 8);
      spawnFloatingText(b.gx + 0.5, b.gy + 0.5, "+75 🪙", "#ffd700");
    }
    if (b.type === "elixir_collector" && b.hp > 0) {
      e += 75;
      spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ea80fc", 8);
      spawnFloatingText(b.gx + 0.5, b.gy + 0.5, "+75 💧", "#ea80fc");
    }
  });
  if (g > 0 || e > 0) SoundFX.play("collect");
  state.gold += g;
  state.elixir += e;
  saveGame();
};

window.toggleRaidMode = function () {
  SoundFX.init();
  raidMode = !raidMode;
  selectedBuildingType = null;
  document.querySelectorAll("#build-panel button").forEach(b => b.classList.remove("active"));

  const btn = document.getElementById("btn-raid");
  const buildPanel = document.getElementById("build-panel");
  const troopPanel = document.getElementById("troop-panel");
  const villageActions = document.getElementById("village-actions");

  if (raidMode) {
    SoundFX.play("deploy");
    btn.textContent = "🏡 PULANG";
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
    slashEffects = [];
    state.buildings.forEach(b => {
      b.hp = b.maxHp;
      b.hitFlash = 0;
      b.shake = 0;
      b.destroyed = false;
    });
    saveGame();
  }
};

window.resetVillage = function () {
  if (raidMode) toggleRaidMode();
  troops = [];
  projectiles = [];
  slashEffects = [];
  camera = { zoom: 1.45, offsetX: 0, offsetY: 0 };
  updateIsoMetrics();
  state = {
    gold: 800,
    elixir: 600,
    army: { barbarian: 4, archer: 2 },
    buildings: [
      { type: "town_hall", gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false },
      { type: "army_camp", gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false },
      { type: "barracks",  gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false }
    ]
  };
  saveGame();
};

function spawnBattleTroop(type, gx, gy) {
  const cx = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gx));
  const cy = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gy));
  deployRings.push({ x: cx, y: cy, radius: 0.1, life: 22 });
  spawnParticles(cx, cy, "#fff59d", 8);
  SoundFX.play("deploy");

  if (type === "barbarian") {
    troops.push({
      id: troopIdCounter++, type: "barbarian", x: cx, y: cy,
      hp: 130, maxHp: 130, speed: 0.036, range: 0.72, damage: 22,
      cooldown: 0, attackAnim: 0, attackCombo: 1, hitFlash: 0,
      facing: 1, dir: "down", targetRef: null, pendingShot: null
    });
  } else {
    troops.push({
      id: troopIdCounter++, type: "archer", x: cx, y: cy,
      hp: 75, maxHp: 75, speed: 0.042, range: 3.5, damage: 15,
      cooldown: 0, attackAnim: 0, attackCombo: 1, hitFlash: 0,
      facing: 1, dir: "down", targetRef: null, pendingShot: null
    });
  }
}

function applyDamageToBuilding(b, dmg, hitColor) {
  if (!b || b.hp <= 0) return;
  b.hp = Math.max(0, b.hp - dmg);
  b.hitFlash = 6;
  b.shake = 6;
  spawnParticles(b.gx + 0.5, b.gy + 0.5, hitColor, 6);
  spawnFloatingText(b.gx + 0.5, b.gy + 0.5, `-${dmg}`, hitColor);

  if (b.hp <= 0 && !b.destroyed) {
    b.destroyed = true;
    SoundFX.play("building_destroy");
    spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ff7043", 18);
    spawnParticles(b.gx + 0.5, b.gy + 0.5, "#bdbdbd", 14);
    deployRings.push({ x: b.gx + 0.5, y: b.gy + 0.5, radius: 0.15, life: 24 });
  }
}

// ==========================================
// INPUT SENTUH: GESER KAMERA & KETUK PETAK
// ==========================================
canvas.addEventListener("pointerdown", (e) => {
  SoundFX.init();
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  pointerState = { down: true, startX: sx, startY: sy, lastX: sx, lastY: sy, dragged: false };
});

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (pointerState.down) {
    const moveDist = Math.hypot(sx - pointerState.startX, sy - pointerState.startY);
    if (moveDist > 10) {
      pointerState.dragged = true;
      camera.offsetX += sx - pointerState.lastX;
      camera.offsetY += sy - pointerState.lastY;
      updateIsoMetrics();
    }
    pointerState.lastX = sx;
    pointerState.lastY = sy;
    return;
  }

  const pos = screenToGrid(sx, sy);
  hoverTile = (pos.gx >= 0 && pos.gy >= 0 && pos.gx < GRID_SIZE && pos.gy < GRID_SIZE) ? pos : null;
});

canvas.addEventListener("pointerup", (e) => {
  const wasDragged = pointerState.dragged;
  pointerState.down = false;
  if (wasDragged) return;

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

  if (!selectedBuildingType) {
    const tapped = state.buildings.find(b => b.gx === gx && b.gy === gy);
    if (tapped && (tapped.type === "barracks" || tapped.type === "army_camp")) {
      openBarracks();
    }
    return;
  }

  const occupied = state.buildings.some(b => b.gx === gx && b.gy === gy);
  const info = BUILDING_INFO[selectedBuildingType];
  if (!occupied && state.gold >= info.cost) {
    state.gold -= info.cost;
    state.buildings.push({
      type: selectedBuildingType,
      gx, gy,
      hp: info.maxHp,
      maxHp: info.maxHp,
      angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false
    });
    builder.tx = gx + 0.5;
    builder.ty = gy + 0.5;
    SoundFX.play("build");
    deployRings.push({ x: gx + 0.5, y: gy + 0.5, radius: 0.1, life: 20 });
    spawnParticles(gx + 0.5, gy + 0.5, "#ffffff", 10);
    saveGame();
  }
});

function spawnParticles(gx, gy, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.02 + Math.random() * 0.045;
    particles.push({ x: gx, y: gy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 22 });
  }
}

function spawnFloatingText(gx, gy, text, color) {
  floatingTexts.push({ x: gx, y: gy, text, color, life: 32 });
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

function drawIsoPrism(gx, gy, scaleW, heightPx, colTop, colLeft, colRight, shakeX = 0) {
  const { tw, th } = isoMetrics;
  const center = gridToScreen(gx + 0.5, gy + 0.5);
  center.x += shakeX;
  const hw = (tw / 2) * scaleW;
  const hh = (th / 2) * scaleW;

  ctx.fillStyle = colLeft;
  ctx.beginPath();
  ctx.moveTo(center.x - hw, center.y - heightPx);
  ctx.lineTo(center.x, center.y + hh - heightPx);
  ctx.lineTo(center.x, center.y + hh);
  ctx.lineTo(center.x - hw, center.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colRight;
  ctx.beginPath();
  ctx.moveTo(center.x + hw, center.y - heightPx);
  ctx.lineTo(center.x, center.y + hh - heightPx);
  ctx.lineTo(center.x, center.y + hh);
  ctx.lineTo(center.x + hw, center.y);
  ctx.closePath();
  ctx.fill();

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

  if (hoverTile && selectedBuildingType && !raidMode) {
    const occupied = state.buildings.some(b => b.gx === hoverTile.gx && b.gy === hoverTile.gy);
    drawIsoDiamond(hoverTile.gx, hoverTile.gy, occupied ? "rgba(255,0,0,0.4)" : "rgba(255,255,0,0.35)", "#fff");
  }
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

  if (isTargeted && raidMode) {
    const pulse = 1 + Math.sin(frameCount * 0.25) * 0.08;
    ctx.strokeStyle = "rgba(255, 82, 82, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, tw * 0.48 * pulse, th * 0.48 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(center.x + 3, center.y + 3, tw * 0.42, th * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = b.hitFlash > 0;

  if (b.type === "town_hall") {
    drawIsoPrism(b.gx, b.gy, 0.86, th * 0.35, "#90a4ae", "#607d8b", "#455a64", shakeX);
    const body = drawIsoPrism(b.gx, b.gy, 0.78, th * 1.15,
      flash ? "#fff" : "#d7a16b",
      flash ? "#ffe082" : "#b87d46",
      flash ? "#ffd54f" : "#8d5b2c", shakeX);

    const apexY = body.center.y - th * 2.05;
    ctx.fillStyle = flash ? "#ff8a80" : "#c62828";
    ctx.beginPath();
    ctx.moveTo(body.center.x, apexY);
    ctx.lineTo(body.center.x - body.hw * 1.1, body.center.y - th * 1.1);
    ctx.lineTo(body.center.x, body.center.y + body.hh * 1.1 - th * 1.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flash ? "#ff5252" : "#8e1515";
    ctx.beginPath();
    ctx.moveTo(body.center.x, apexY);
    ctx.lineTo(body.center.x + body.hw * 1.1, body.center.y - th * 1.1);
    ctx.lineTo(body.center.x, body.center.y + body.hh * 1.1 - th * 1.1);
    ctx.closePath();
    ctx.fill();

    if (frameCount % 28 === 0) {
      smokePuffs.push({ x: body.center.x + tw * 0.14, y: apexY + 4, r: 2.5, life: 45 });
    }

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

  } else if (b.type === "barracks") {
    const base = drawIsoPrism(b.gx, b.gy, 0.82, th * 0.9, flash ? "#fff" : "#a1887f", "#6d4c41", "#4e342e", shakeX);
    ctx.fillStyle = flash ? "#ffab91" : "#d84315";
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

  if (b.hp < b.maxHp) {
    const bw = tw * 0.78;
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.95, bw, 4.5);
    ctx.fillStyle = "#2ecc71";
    ctx.fillRect(center.x - bw / 2, center.y - th * 1.95, bw * (b.hp / b.maxHp), 4.5);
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

// ==========================================
// RENDERER KARAKTER (SPRITE SHEET 4-ARAH BARBARIAN & UNIVERSAL LPC ARCHER)
// ==========================================
function drawHumanSprite(gx, gy, type, facing, dir4, isMoving, attackAnim, attackCombo, id, frameCount, hpRatio, hitFlash = 0) {
  const pos = gridToScreen(gx, gy);
  const scale = isoMetrics.tw / 36;
  const isAttacking = attackAnim > 0;
  const dirKey = dir4 || "down";

  // 1. RENDER ARCHER DARI UNIVERSAL LPC SPRITESHEET (64x64 PIXEL ART 4-ARAH)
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
        particles.push({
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
      const drawH = isoMetrics.tw * 1.65;
      const drawW = drawH;

      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 2, isoMetrics.tw * 0.3, isoMetrics.th * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (hitFlash > 0) ctx.filter = "brightness(1.8)";
      ctx.drawImage(cellCanvas, pos.x - drawW * 0.5, pos.y - drawH * 0.86, drawW, drawH);
      ctx.filter = "none";
      ctx.imageSmoothingEnabled = true;
      ctx.restore();

      if (hpRatio < 1) {
        const bw = 22 * scale;
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.82, bw, 3.5);
        ctx.fillStyle = "#4fc3f7";
        ctx.fillRect(pos.x - bw / 2, pos.y - drawH * 0.82, bw * hpRatio, 3.5);
      }
      return;
    }
  }

  // 2. RENDER SPRITE SHEET 4-ARAH PER FILE (BARBARIAN)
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

    const drawH = isoMetrics.tw * 1.95;
    const drawW = drawH * (frameW / frameH);

    if (isMoving && frameCount % 8 === 0) {
      particles.push({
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
    return;
  }

  // 3. FALLBACK KERANGKA BERSENDI (Untuk Builder)
  const stridePhase = frameCount * 0.28 + id * 1.3;
  const legAngle = isMoving ? Math.sin(stridePhase) * 0.78 : 0.08;
  const bobY = isMoving ? Math.abs(Math.sin(stridePhase)) * -2.6 : Math.sin(frameCount * 0.08 + id) * 0.5;
  const torsoLean = isMoving ? 0.18 : 0.02;

  ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 2 * scale, 7.5 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pos.x, pos.y + bobY * scale);
  ctx.scale(facing * scale, scale);

  ctx.save();
  ctx.translate(-1, -7);
  ctx.rotate(-legAngle);
  ctx.fillStyle = "#d99b66";
  ctx.fillRect(-1.8, 0, 3.6, 4.5);
  ctx.translate(0, 4.2);
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(-2, 0, 4.4, 4.2);
  ctx.restore();

  ctx.save();
  ctx.translate(0, -7.5);
  ctx.rotate(torsoLean);
  ctx.fillStyle = "#1976d2";
  ctx.fillRect(-4.2, -9.5, 8.4, 9.5);

  ctx.save();
  ctx.translate(0.5, -13);
  ctx.fillStyle = "#f8c794";
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(-5, -4.5, 10, 3.5);
  ctx.fillStyle = "#111";
  ctx.fillRect(2.2, -1.2, 1.5, 1.5);
  ctx.restore();

  ctx.save();
  ctx.translate(0.5, -8);
  ctx.rotate(Math.sin(frameCount * 0.15) * 0.4);
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(0, -1, 7, 2);
  ctx.fillStyle = "#90a4ae";
  ctx.fillRect(5.5, -3, 3, 6);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.translate(1, -7);
  ctx.rotate(legAngle);
  ctx.fillStyle = "#f4b982";
  ctx.fillRect(-1.8, 0, 3.6, 4.5);
  ctx.translate(0, 4.2);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-2, 0, 4.4, 4.2);
  ctx.restore();

  ctx.restore();
}

function drawCampTroops(frameCount) {
  if (raidMode) return;
  const camps = state.buildings.filter(b => b.type === "army_camp" && b.hp > 0);
  if (camps.length === 0) return;

  const list = [];
  for (let i = 0; i < Math.min(state.army.barbarian || 0, 12); i++) list.push("barbarian");
  for (let i = 0; i < Math.min(state.army.archer || 0, 12); i++) list.push("archer");

  list.forEach((type, idx) => {
    const camp = camps[idx % camps.length];
    const ang = (idx * 1.1) + Math.sin(frameCount * 0.02 + idx) * 0.35;
    const gx = camp.gx + 0.5 + Math.cos(ang) * 0.45;
    const gy = camp.gy + 0.5 + Math.sin(ang) * 0.45;
    const dir4 = ANIM_DIRS[idx % 4];
    drawHumanSprite(gx, gy, type, Math.cos(ang) >= 0 ? 1 : -1, dir4, false, 0, 1, idx, frameCount, 1);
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

  const targetedBuildings = new Set();
  troops.forEach(t => { if (t.targetRef && t.targetRef.hp > 0) targetedBuildings.add(t.targetRef); });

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
          b.recoil = 6;
          SoundFX.play("cannon");
          spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ffab40", 5);
          projectiles.push({
            type: "cannonball",
            x: b.gx + 0.5, y: b.gy + 0.5,
            tx: nearest.x, ty: nearest.y,
            targetTroop: nearest, speed: 0.16, damage: 30
          });
        }
      }
    }
    drawBuilding3D(b, frameCount, targetedBuildings.has(b));
  });

  BORDER_TREES.forEach(t => drawTree3D(t.gx, t.gy));

  deployRings = deployRings.filter(r => {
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

  if (!raidMode) {
    const dx = builder.tx - builder.x;
    const dy = builder.ty - builder.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.1) {
      builder.x += (dx / dist) * 0.02;
      builder.y += (dy / dist) * 0.02;
      const p1 = gridToScreen(builder.x, builder.y);
      const p2 = gridToScreen(builder.tx, builder.ty);
      builder.facing = (p2.x - p1.x) >= 0 ? 1 : -1;
      builder.dir = getIsoDirection4(p2.x - p1.x, p2.y - p1.y);
    } else if (frameCount % 150 === 0) {
      builder.tx = 4 + Math.random() * 8;
      builder.ty = 4 + Math.random() * 8;
    }
    drawHumanSprite(builder.x, builder.y, "builder", builder.facing, builder.dir, dist > 0.1, 0, 1, 999, frameCount, 1);
  }

  troops.forEach(t => {
    if (t.hp <= 0) {
      SoundFX.play("troop_die");
      spawnParticles(t.x, t.y, "#e0e0e0", 12);
      spawnFloatingText(t.x, t.y, "💀", "#ffffff");
      const scr = gridToScreen(t.x, t.y);
      smokePuffs.push({ x: scr.x, y: scr.y - 8, r: 5, life: 40 });
    }
  });
  troops = troops.filter(t => t.hp > 0);
  troops.sort((a, b) => (a.x + a.y) - (b.x + b.y));

  troops.forEach(t => {
    if (t.cooldown > 0) t.cooldown--;
    if (t.attackAnim > 0) {
      t.attackAnim--;
      // Lepaskan anak panah tepat pada frame ke-9 saat tali busur dilepas
      if (t.type === "archer" && t.attackAnim === 8 && t.pendingShot) {
        SoundFX.play("arrow");
        projectiles.push(t.pendingShot);
        t.pendingShot = null;
      }
    }
    if (t.hitFlash > 0) t.hitFlash--;

    let target = null;
    let minDist = Infinity;
    state.buildings.forEach(b => {
      if (b.hp <= 0) return;
      const dist = Math.hypot((b.gx + 0.5) - t.x, (b.gy + 0.5) - t.y);
      if (dist < minDist) { minDist = dist; target = b; }
    });
    t.targetRef = target;

    const isMoving = target && minDist > t.range;
    if (target) {
      const dx = (target.gx + 0.5) - t.x;
      const dy = (target.gy + 0.5) - t.y;

      const p1 = gridToScreen(t.x, t.y);
      const p2 = gridToScreen(target.gx + 0.5, target.gy + 0.5);
      const sdx = p2.x - p1.x;
      const sdy = p2.y - p1.y;
      if (Math.hypot(sdx, sdy) > 0.5) {
        t.facing = sdx >= 0 ? 1 : -1;
        t.dir = getIsoDirection4(sdx, sdy);
      }

      if (isMoving) {
        t.x += (dx / minDist) * t.speed;
        t.y += (dy / minDist) * t.speed;
      } else if (t.cooldown <= 0) {
        t.cooldown = 38;
        t.attackAnim = t.type === "archer" ? 26 : 18;
        t.attackCombo = t.attackCombo === 1 ? 2 : 1;

        if (t.type === "barbarian") {
          SoundFX.play("sword");
          applyDamageToBuilding(target, t.damage, "#ffeb3b");
          slashEffects.push({
            x: (t.x + target.gx + 0.5) / 2,
            y: (t.y + target.gy + 0.5) / 2,
            facing: t.facing,
            life: 10
          });
        } else {
          t.pendingShot = {
            type: "arrow", x: t.x, y: t.y,
            tx: target.gx + 0.5, ty: target.gy + 0.5,
            targetBuilding: target, speed: 0.24, damage: t.damage
          };
        }
      }
    }

    drawHumanSprite(t.x, t.y, t.type, t.facing, t.dir, isMoving, t.attackAnim, t.attackCombo, t.id, frameCount, t.hp / t.maxHp, t.hitFlash);
  });

  slashEffects = slashEffects.filter(s => {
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

  projectiles = projectiles.filter(p => {
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= p.speed) {
      if (p.targetTroop && p.targetTroop.hp > 0) {
        p.targetTroop.hp -= p.damage;
        p.targetTroop.hitFlash = 6;
        SoundFX.play("explosion_small");
        spawnParticles(p.tx, p.ty, "#ff5722", 10);
        deployRings.push({ x: p.tx, y: p.ty, radius: 0.08, life: 12 });
      }
      if (p.targetBuilding && p.targetBuilding.hp > 0) {
        SoundFX.play("hit");
        applyDamageToBuilding(p.targetBuilding, p.damage, "#ea80fc");
      }
      return false;
    }
    p.x += (dx / dist) * p.speed;
    p.y += (dy / dist) * p.speed;
    const scr = gridToScreen(p.x, p.y);
    ctx.fillStyle = p.type === "cannonball" ? "#111" : "#fff59d";
    ctx.beginPath();
    ctx.arc(scr.x, scr.y - 6, p.type === "cannonball" ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    return true;
  });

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

  particles = particles.filter(pt => {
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

  floatingTexts = floatingTexts.filter(ft => {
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

  requestAnimationFrame(updateLoop);
}

updateHUD();
updateLoop();
initFirebase();
