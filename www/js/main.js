import { GRID_SIZE, TOWNHALL_LEVELS, BUILDING_INFO, TROOP_STATS, createInitialBuildings, game } from "./config.js";
import { SoundFX } from "./audio.js";
import { TOWNHALL_SPRITES, BUILDING_LEVEL_SPRITES, getReadySprite, getIsoDirection4 } from "./sprites.js";
import { getMaxCampCapacity, getCurrentArmyCount, updateHUD, saveGame, initFirebase } from "./firebase.js";
import { canvas, updateIsoMetrics, gridToScreen, screenToGrid, spawnParticles, spawnFloatingText, renderScene } from "./renderer.js";

let troopIdCounter = 1;

// Pelacak sentuhan multi-jari (1 jari geser, 2 jari pinch-zoom)
const activePointers = new Map();
let gestureState = {
  mode: "none",
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  dragged: false,
  initialPinchDist: 0,
  initialZoom: 1.18
};

// ==========================================
// 1. BANGUN ULANG HUD GAYA CLASH OF CLANS
// ==========================================
(function setupClashOfClansUI() {
  // Sembunyikan bilah tombol lama agar bersih
  ["top-bar", "build-panel", "village-actions"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  if (document.getElementById("coc-hud-root")) return;

  const style = document.createElement("style");
  style.textContent = `
    #coc-hud-root {
      position: fixed; inset: 0; pointer-events: none;
      font-family: 'Segoe UI', Roboto, sans-serif; z-index: 500;
      user-select: none; -webkit-user-select: none;
    }
    .coc-interactive { pointer-events: auto; }

    /* Kiri Atas: Kapasitas Kamp & Status */
    #coc-top-left {
      position: absolute; top: 10px; left: 10px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .coc-pill-dark {
      background: rgba(24, 18, 12, 0.85);
      border: 2px solid #8d6e63; border-radius: 10px;
      padding: 5px 10px; color: #fff; font-size: 12px; font-weight: bold;
      display: flex; align-items: center; gap: 6px;
      box-shadow: 0 3px 8px rgba(0,0,0,0.45);
    }

    /* Kanan Atas: Gold, Elixir, Dark Elixir gaya CoC */
    #coc-top-right {
      position: absolute; top: 10px; right: 10px;
      display: flex; flex-direction: column; gap: 6px; width: 156px;
    }
    .coc-res-bar {
      position: relative; height: 22px;
      background: rgba(20, 16, 12, 0.88);
      border: 2px solid #5d4037; border-radius: 8px;
      overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,0.5);
    }
    .coc-res-fill {
      position: absolute; top: 0; right: 0; bottom: 0; width: 60%;
      transition: width 0.25s ease;
    }
    .coc-res-text {
      position: relative; z-index: 2;
      display: flex; align-items: center; justify-content: space-between;
      height: 100%; padding: 0 7px;
      color: #fff; font-size: 11px; font-weight: 800;
      text-shadow: 1px 1px 2px #000;
    }

    /* Kiri Bawah: Tombol Serang & Tombol Bangun */
    #coc-bottom-left {
      position: absolute; bottom: 14px; left: 14px;
      display: flex; align-items: flex-end; gap: 10px;
    }
    .coc-sq-btn {
      width: 64px; height: 64px; border-radius: 14px;
      border: 3px solid #fff; color: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-weight: 900; font-size: 11px; cursor: pointer;
      box-shadow: 0 5px 12px rgba(0,0,0,0.55);
      text-shadow: 1px 1px 2px rgba(0,0,0,0.85);
      transition: transform 0.1s;
    }
    .coc-sq-btn:active { transform: scale(0.93); }
    #coc-btn-raid { background: linear-gradient(180deg, #ff7043, #c62828); border-color: #ffcc80; }
    #coc-btn-raid.on { background: linear-gradient(180deg, #66bb6a, #2e7d32); }
    #coc-btn-shop { background: linear-gradient(180deg, #42a5f5, #1565c0); border-color: #bbdefb; position: relative; }
    #coc-shop-badge {
      position: absolute; top: -7px; right: -7px;
      background: #ff3d00; color: #fff; border: 2px solid #fff;
      border-radius: 99px; padding: 1px 6px; font-size: 10px; font-weight: 900;
    }

    /* Kanan Bawah: Panen & Reset */
    #coc-bottom-right {
      position: absolute; bottom: 14px; right: 14px;
      display: flex; gap: 8px; align-items: flex-end;
    }
    .coc-mini-btn {
      padding: 10px 12px; border-radius: 12px;
      border: 2px solid #ffe082; color: #fff;
      font-weight: 800; font-size: 12px; cursor: pointer;
      box-shadow: 0 4px 10px rgba(0,0,0,0.45);
      text-shadow: 1px 1px 2px #000;
    }

    /* Banner Penempatan Bangunan */
    #coc-place-banner {
      position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(24, 18, 12, 0.92); border: 2px solid #ffd700;
      border-radius: 12px; padding: 8px 14px; color: #fff;
      display: flex; align-items: center; gap: 10px;
      font-size: 12px; font-weight: bold; z-index: 600;
      box-shadow: 0 4px 14px rgba(0,0,0,0.6);
    }

    /* Modal Toko Bangunan & Barak gaya CoC */
    .coc-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.72);
      display: flex; align-items: center; justify-content: center;
      z-index: 9500; pointer-events: auto;
    }
    .coc-window {
      width: 92vw; max-width: 560px; max-height: 82vh;
      background: linear-gradient(180deg, #5d4037, #3e2723);
      border: 3px solid #ffd54f; border-radius: 18px;
      display: flex; flex-direction: column; overflow: hidden;
      box-shadow: 0 14px 34px rgba(0,0,0,0.8); color: #fff;
    }
    .coc-win-header {
      background: #2b1b17; padding: 10px 14px;
      display: flex; justify-content: space-between; align-items: center;
      border-bottom: 2px solid #8d6e63;
    }
    .coc-win-body {
      padding: 12px; overflow-y: auto; flex: 1;
    }
    .coc-shop-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
      gap: 10px;
    }
    .coc-card {
      background: linear-gradient(180deg, #6d4c41, #4e342e);
      border: 2px solid #a1887f; border-radius: 12px;
      padding: 8px; text-align: center; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
      transition: transform 0.1s;
    }
    .coc-card:active { transform: scale(0.95); }
    .coc-card.locked { opacity: 0.52; cursor: not-allowed; filter: grayscale(0.6); }
    .coc-close-btn {
      background: #d32f2f; color: #fff; border: 2px solid #ffcdd2;
      border-radius: 8px; width: 30px; height: 30px; font-weight: 900; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "coc-hud-root";
  root.innerHTML = `
    <!-- KIRI ATAS -->
    <div id="coc-top-left" class="coc-interactive">
      <div class="coc-pill-dark">
        <span>⛺ Kamp:</span>
        <span id="coc-camp-text" style="color:#ffd54f;">6 / 10</span>
      </div>
      <div class="coc-pill-dark" style="font-size:11px; padding:4px 9px;">
        <span id="coc-net-status">🟢 Online</span>
        <span style="color:#a1887f;">|</span>
        <span id="coc-th-badge" style="color:#ffe082;">TH Lv.1</span>
      </div>
    </div>

    <!-- KANAN ATAS: GOLD, ELIXIR, DARK ELIXIR -->
    <div id="coc-top-right" class="coc-interactive">
      <div class="coc-res-bar">
        <div id="coc-gold-fill" class="coc-res-fill" style="background: linear-gradient(90deg, #f57f17, #ffca28);"></div>
        <div class="coc-res-text">
          <span>🪙</span>
          <span id="coc-gold-val">900 / 2500</span>
        </div>
      </div>
      <div class="coc-res-bar">
        <div id="coc-elixir-fill" class="coc-res-fill" style="background: linear-gradient(90deg, #8e24aa, #e040fb);"></div>
        <div class="coc-res-text">
          <span>💧</span>
          <span id="coc-elixir-val">700 / 2500</span>
        </div>
      </div>
      <div class="coc-res-bar">
        <div id="coc-dark-fill" class="coc-res-fill" style="background: linear-gradient(90deg, #212121, #6a1b9a);"></div>
        <div class="coc-res-text">
          <span>🌑</span>
          <span id="coc-dark-val">150 / 750</span>
        </div>
      </div>
    </div>

    <!-- BANNER SAAT MEMILIH POSISI BANGUNAN -->
    <div id="coc-place-banner" class="coc-interactive hidden">
      <span id="coc-place-label">Ketuk tanah hijau untuk membangun</span>
      <button onclick="cancelBuildPlacement()" style="background:#d32f2f; color:#fff; border:none; border-radius:7px; padding:4px 8px; font-weight:bold; cursor:pointer;">✕ Batal</button>
    </div>

    <!-- KIRI BAWAH: SERANG & BANGUN -->
    <div id="coc-bottom-left" class="coc-interactive">
      <button id="coc-btn-raid" class="coc-sq-btn" onclick="toggleRaidMode()">
        <span style="font-size:22px;">⚔️</span>
        <span id="coc-raid-label">SERANG</span>
      </button>
      <button id="coc-btn-shop" class="coc-sq-btn" onclick="openBuildShop()">
        <span id="coc-shop-badge">0</span>
        <span style="font-size:22px;">🔨</span>
        <span>BANGUN</span>
      </button>
    </div>

    <!-- KANAN BAWAH: BARAK, PANEN, RESET -->
    <div id="coc-bottom-right" class="coc-interactive">
      <button class="coc-mini-btn" style="background:linear-gradient(180deg,#29b6f6,#0277bd);" onclick="openBarracks()">🏰 Barak</button>
      <button class="coc-mini-btn" style="background:linear-gradient(180deg,#ffa726,#ef6c00);" onclick="collectResources()">💰 Panen</button>
      <button class="coc-mini-btn" style="background:linear-gradient(180deg,#78909c,#455a64); padding:10px;" onclick="resetVillage()">↻</button>
    </div>
  `;
  document.body.appendChild(root);

  // ==========================================
  // MODAL TOKO BANGUNAN OTOMATIS
  // ==========================================
  const shopModal = document.createElement("div");
  shopModal.id = "coc-shop-modal";
  shopModal.className = "coc-overlay hidden";
  shopModal.innerHTML = `
    <div class="coc-window">
      <div class="coc-win-header">
        <div>
          <span style="font-weight:900; font-size:15px; color:#ffd54f;">🔨 TOKO BANGUNAN</span>
          <span id="coc-shop-th-info" style="font-size:11px; color:#ffe082; margin-left:8px;">Town Hall Lv. 1</span>
        </div>
        <button class="coc-close-btn" onclick="closeBuildShop()">✕</button>
      </div>
      <div style="display:flex; gap:6px; padding:8px 12px; background:#3e2723; border-bottom:1px solid #6d4c41;">
        <button class="coc-mini-btn" style="padding:6px 10px; font-size:11px; background:#6d4c41;" onclick="setShopFilter('all')">Semua</button>
        <button class="coc-mini-btn" style="padding:6px 10px; font-size:11px; background:#6d4c41;" onclick="setShopFilter('resource')">💰 Sumber Daya</button>
        <button class="coc-mini-btn" style="padding:6px 10px; font-size:11px; background:#6d4c41;" onclick="setShopFilter('pasukan')">⚔️ Pasukan</button>
        <button class="coc-mini-btn" style="padding:6px 10px; font-size:11px; background:#6d4c41;" onclick="setShopFilter('defense')">🛡️ Pertahanan</button>
      </div>
      <div class="coc-win-body">
        <div id="coc-shop-grid" class="coc-shop-grid"></div>
      </div>
    </div>
  `;
  document.body.appendChild(shopModal);

  // ==========================================
  // MODAL HALAMAN BARAK GAYA COC (KOMPOSISI PASUKAN)
  // ==========================================
  const oldBarracks = document.getElementById("barracks-modal");
  if (oldBarracks) oldBarracks.remove();

  const barrackModal = document.createElement("div");
  barrackModal.id = "barracks-modal";
  barrackModal.className = "coc-overlay hidden";
  barrackModal.innerHTML = `
    <div class="coc-window">
      <div class="coc-win-header">
        <span style="font-weight:900; font-size:15px; color:#ffd54f;">🏰 BARAK — KOMPOSISI PASUKAN</span>
        <button class="coc-close-btn" onclick="closeBarracks()">✕</button>
      </div>
      <div class="coc-win-body">
        <!-- Bilah Komposisi Pasukan Saat Ini -->
        <div style="background:rgba(0,0,0,0.35); border:2px solid #8d6e63; border-radius:12px; padding:10px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:12px; font-weight:bold; color:#ffe082;">Pasukan Siap Tempur di Kamp</span>
            <span id="coc-barrack-cap" style="font-size:12px; font-weight:900; color:#90ee90;">6 / 10</span>
          </div>
          <div id="coc-army-comp-row" style="display:flex; gap:10px; align-items:center; min-height:56px;"></div>
        </div>

        <div id="barracks-msg" style="font-size:12px; font-weight:bold; margin-bottom:10px; text-align:center; color:#90ee90;">
          Ketuk kartu pasukan untuk melatih komposisi serangan
        </div>

        <!-- Daftar Kartu Pelatihan Pasukan -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="coc-card" onclick="trainTroop('barbarian')">
            <div style="font-weight:900; font-size:13px; color:#ffd54f;">⚔️ BARBARIAN</div>
            <canvas id="prev-troop-barb" width="68" height="68" style="margin:4px 0;"></canvas>
            <div style="font-size:11px; color:#d7ccc8;">HP 130 • Serangan Dekat</div>
            <div style="margin-top:6px; background:#6a1b9a; border:1px solid #ea80fc; border-radius:8px; padding:4px 12px; font-weight:900; font-size:12px;">
              + Latih (20 💧)
            </div>
          </div>

          <div class="coc-card" onclick="trainTroop('archer')">
            <div style="font-weight:900; font-size:13px; color:#ff80ab;">🏹 ARCHER</div>
            <canvas id="prev-troop-arch" width="68" height="68" style="margin:4px 0;"></canvas>
            <div style="font-size:11px; color:#d7ccc8;">HP 75 • Serangan Jauh</div>
            <div style="margin-top:6px; background:#6a1b9a; border:1px solid #ea80fc; border-radius:8px; padding:4px 12px; font-weight:900; font-size:12px;">
              + Latih (25 💧)
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(barrackModal);
})();

// ==========================================
// 2. LOGIKA TOKO BANGUNAN OTOMATIS (DETEKSI SUDAH / BELUM DIBANGUN)
// ==========================================
let currentShopFilter = "all";

function getBuildingSpritePreview(type, thLvl) {
  const idx = Math.max(0, Math.min(7, thLvl - 1));
  if (BUILDING_LEVEL_SPRITES[type] && BUILDING_LEVEL_SPRITES[type][idx]) {
    return BUILDING_LEVEL_SPRITES[type][idx];
  }
  return null;
}

window.setShopFilter = function (filter) {
  currentShopFilter = filter;
  renderBuildShopItems();
};

window.openBuildShop = function () {
  SoundFX.init();
  renderBuildShopItems();
  document.getElementById("coc-shop-modal").classList.remove("hidden");
};

window.closeBuildShop = function () {
  document.getElementById("coc-shop-modal").classList.add("hidden");
};

window.cancelBuildPlacement = function () {
  game.selectedBuildingType = null;
  const banner = document.getElementById("coc-place-banner");
  if (banner) banner.classList.add("hidden");
};

function renderBuildShopItems() {
  const grid = document.getElementById("coc-shop-grid");
  if (!grid) return;

  const th = game.buildings.find(b => b.type === "town_hall");
  const thLvl = (th && th.level) || 1;
  const thIdx = Math.max(0, Math.min(7, thLvl - 1));

  const thInfoEl = document.getElementById("coc-shop-th-info");
  if (thInfoEl) thInfoEl.textContent = `Town Hall Lv. ${thLvl}`;

  const types = [
    "gold_mine", "elixir_collector", "gold_storage", "elixir_storage", "dark_storage",
    "army_camp", "barracks", "cannon", "archer_tower", "dragon_tower", "wall"
  ];

  grid.innerHTML = "";
  let totalRemaining = 0;

  types.forEach(type => {
    const info = BUILDING_INFO[type];
    const maxAllowed = info.maxPerTh ? info.maxPerTh[thIdx] : 1;
    const builtCount = game.buildings.filter(b => b.type === type).length;
    const remaining = Math.max(0, maxAllowed - builtCount);
    totalRemaining += remaining;

    if (currentShopFilter !== "all" && info.category !== currentShopFilter) return;

    const isFull = remaining <= 0;
    const notUnlocked = maxAllowed <= 0;
    const canAfford = game.gold >= info.cost;

    const card = document.createElement("div");
    card.className = `coc-card ${(isFull || notUnlocked) ? "locked" : ""}`;

    const statusBadge = notUnlocked
      ? `<span style="background:#424242; padding:2px 6px; border-radius:6px; font-size:10px;">Butuh TH Lv.2</span>`
      : (isFull
        ? `<span style="background:#2e7d32; padding:2px 6px; border-radius:6px; font-size:10px;">✅ Sudah Dibangun (${builtCount}/${maxAllowed})</span>`
        : `<span style="background:#ef6c00; padding:2px 6px; border-radius:6px; font-size:10px;">Tersisa ${remaining} (${builtCount}/${maxAllowed})</span>`);

    const iconFallback = {
      army_camp: "⛺", barracks: "🏰", gold_mine: "⛏️", elixir_collector: "🧪",
      gold_storage: "🪙", elixir_storage: "💧", dark_storage: "🌑",
      cannon: "💣", archer_tower: "🏹", dragon_tower: "🐉", wall: "🧱"
    }[type] || "🏗️";

    card.innerHTML = `
      <div style="font-weight:800; font-size:12px; color:#ffe082;">${info.name}</div>
      <div class="coc-card-preview" style="height:56px; display:flex; align-items:center; justify-content:center; margin:4px 0;">
        <span style="font-size:30px;">${iconFallback}</span>
      </div>
      ${statusBadge}
      <div style="margin-top:6px; width:100%; padding:4px 0; border-radius:7px; font-weight:900; font-size:11px; background:${isFull ? "#37474f" : (canAfford ? "#f57f17" : "#b71c1c")};">
        ${isFull ? "MAKSIMAL" : `${info.cost} 🪙 Gold`}
      </div>
    `;

    // Render pratinjau gambar asli bangunan ke dalam kartu jika tersedia
    const spriteCanvas = getBuildingSpritePreview(type, thLvl);
    if (spriteCanvas) {
      const box = card.querySelector(".coc-card-preview");
      box.innerHTML = "";
      const c = document.createElement("canvas");
      c.width = 56;
      c.height = 56;
      const r = Math.min(52 / spriteCanvas.width, 52 / spriteCanvas.height);
      const dw = spriteCanvas.width * r;
      const dh = spriteCanvas.height * r;
      c.getContext("2d").drawImage(spriteCanvas, (56 - dw) / 2, (56 - dh) / 2, dw, dh);
      box.appendChild(c);
    }

    if (!isFull && !notUnlocked) {
      card.onclick = () => {
        if (game.gold < info.cost) {
          alert(`Gold belum cukup! Butuh ${info.cost} Gold.`);
          return;
        }
        game.selectedBuildingType = type;
        window.closeBuildShop();
        const banner = document.getElementById("coc-place-banner");
        const label = document.getElementById("coc-place-label");
        if (label) label.textContent = `Ketuk tanah rumput untuk pasang ${info.name} (${info.cost} 🪙)`;
        if (banner) banner.classList.remove("hidden");
      };
    }

    grid.appendChild(card);
  });

  const badge = document.getElementById("coc-shop-badge");
  if (badge) {
    badge.textContent = totalRemaining;
    badge.style.display = totalRemaining > 0 ? "block" : "none";
  }
}

// ==========================================
// 3. HALAMAN BARAK & KOMPOSISI PASUKAN GAYA COC
// ==========================================
function renderBarracksComposition() {
  const capEl = document.getElementById("coc-barrack-cap");
  if (capEl) capEl.textContent = `${getCurrentArmyCount()} / ${getMaxCampCapacity()}`;

  // Gambar pratinjau sprite Barbarian & Archer di kartu
  const barbPrev = document.getElementById("prev-troop-barb");
  if (barbPrev) {
    const bctx = barbPrev.getContext("2d");
    bctx.clearRect(0, 0, 68, 68);
    const img = getReadySprite("barbarian", "idle", "down");
    if (img) {
      const totalFrames = (img.naturalWidth === 768 && img.naturalHeight === 80) ? 8 : Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
      const fw = img.naturalWidth / totalFrames;
      bctx.imageSmoothingEnabled = false;
      bctx.drawImage(img, 0, 0, fw, img.naturalHeight, 6, 4, 56, 56);
    }
  }

  const row = document.getElementById("coc-army-comp-row");
  if (!row) return;
  row.innerHTML = "";

  const armyTypes = [
    { key: "barbarian", label: "Barbarian", icon: "⚔️", color: "#ffca28" },
    { key: "archer",    label: "Archer",    icon: "🏹", color: "#f48fb1" }
  ];

  let hasAny = false;
  armyTypes.forEach(item => {
    const count = game.army[item.key] || 0;
    if (count > 0) hasAny = true;

    const slot = document.createElement("div");
    slot.style.cssText = `
      background: #4e342e; border: 2px solid ${item.color}; border-radius: 10px;
      padding: 6px 10px; display: flex; align-items: center; gap: 8px;
    `;
    slot.innerHTML = `
      <span style="font-size:20px;">${item.icon}</span>
      <div>
        <div style="font-size:11px; font-weight:bold; color:${item.color};">${item.label}</div>
        <div style="font-size:13px; font-weight:900;">x${count}</div>
      </div>
      <button onclick="removeTroop('${item.key}')" style="
        margin-left:4px; background:#c62828; color:#fff; border:none;
        border-radius:6px; width:22px; height:22px; font-weight:900; cursor:pointer;
      ">−</button>
    `;
    row.appendChild(slot);
  });

  if (!hasAny) {
    row.innerHTML = `<span style="font-size:12px; color:#bcaaa4;">Kamp masih kosong. Pilih pasukan di bawah untuk melatih.</span>`;
  }
}

window.removeTroop = function (type) {
  if ((game.army[type] || 0) <= 0) return;
  game.army[type]--;
  game.elixir += Math.floor(TROOP_STATS[type].cost * 0.8);
  saveGame();
};

window.refreshCocPanels = function () {
  const th = game.buildings.find(b => b.type === "town_hall");
  const thLvl = (th && th.level) || 1;
  const thBadge = document.getElementById("coc-th-badge");
  if (thBadge) thBadge.textContent = `TH Lv.${thLvl}`;

  // Hitung badge sisa bangunan yang belum dibangun
  const thIdx = Math.max(0, Math.min(7, thLvl - 1));
  let totalRemaining = 0;
  Object.keys(BUILDING_INFO).forEach(type => {
    if (type === "town_hall") return;
    const maxA = BUILDING_INFO[type].maxPerTh ? BUILDING_INFO[type].maxPerTh[thIdx] : 1;
    const built = game.buildings.filter(b => b.type === type).length;
    totalRemaining += Math.max(0, maxA - built);
  });
  const badge = document.getElementById("coc-shop-badge");
  if (badge) {
    badge.textContent = totalRemaining;
    badge.style.display = totalRemaining > 0 ? "block" : "none";
  }

  const shopModal = document.getElementById("coc-shop-modal");
  if (shopModal && !shopModal.classList.contains("hidden")) {
    renderBuildShopItems();
  }
  const barrackModal = document.getElementById("barracks-modal");
  if (barrackModal && !barrackModal.classList.contains("hidden")) {
    renderBarracksComposition();
  }
};

// ==========================================
// 4. MODAL UPGRADE TOWN HALL
// ==========================================
(function injectTownHallModal() {
  if (document.getElementById("townhall-modal")) return;
  const modal = document.createElement("div");
  modal.id = "townhall-modal";
  modal.className = "coc-overlay hidden";
  modal.innerHTML = `
    <div style="
      background: linear-gradient(180deg, #4e342e, #3e2723);
      border: 3px solid #ffd700; border-radius: 16px;
      padding: 16px; width: 290px; color: #fff; text-align: center;
      box-shadow: 0 10px 28px rgba(0,0,0,0.75); font-family: sans-serif;
    ">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span id="th-modal-title" style="font-weight:bold; font-size:15px; color:#ffd700;">🏛️ Town Hall Lv. 1</span>
        <button class="coc-close-btn" onclick="closeTownHall()">✕</button>
      </div>
      <div style="background:rgba(0,0,0,0.35); border-radius:12px; padding:10px; margin-bottom:10px;">
        <canvas id="th-preview-canvas" width="110" height="110" style="display:block; margin:0 auto;"></canvas>
        <div id="th-next-name" style="font-size:13px; font-weight:bold; color:#ffe082; margin-top:4px;"></div>
        <div id="th-hp-info" style="font-size:12px; color:#90ee90; margin-top:3px;"></div>
      </div>
      <div id="th-modal-msg" style="font-size:12px; min-height:18px; margin-bottom:10px; color:#ffd54f;"></div>
      <button id="btn-upgrade-th" onclick="upgradeTownHall()" style="
        width:100%; padding:10px; border:none; border-radius:10px;
        background: linear-gradient(180deg, #ffca28, #f57f17);
        color:#211400; font-weight:bold; font-size:14px; cursor:pointer;
      ">⬆️ UPGRADE</button>
    </div>
  `;
  document.body.appendChild(modal);
})();

window.openTownHall = function () {
  SoundFX.init();
  const th = game.buildings.find(b => b.type === "town_hall");
  if (!th) return;

  const curLvl = Math.max(1, Math.min(8, th.level || 1));
  const curInfo = TOWNHALL_LEVELS[curLvl - 1];
  const nextInfo = TOWNHALL_LEVELS[curLvl] || null;

  document.getElementById("th-modal-title").textContent = `🏛️ Town Hall Lv. ${curLvl}`;
  const msgEl = document.getElementById("th-modal-msg");
  const btn = document.getElementById("btn-upgrade-th");
  const prevCanvas = document.getElementById("th-preview-canvas");
  const pctx = prevCanvas.getContext("2d");
  pctx.clearRect(0, 0, prevCanvas.width, prevCanvas.height);

  const previewIdx = nextInfo ? curLvl : curLvl - 1;
  const sprite = TOWNHALL_SPRITES[previewIdx];
  if (sprite) {
    const ratio = Math.min(96 / sprite.width, 96 / sprite.height);
    const dw = sprite.width * ratio;
    const dh = sprite.height * ratio;
    pctx.drawImage(sprite, (110 - dw) / 2, (110 - dh) / 2, dw, dh);
  }

  if (!nextInfo) {
    document.getElementById("th-next-name").textContent = curInfo.name;
    document.getElementById("th-hp-info").textContent = `❤️ HP Maksimal: ${curInfo.maxHp}`;
    msgEl.textContent = "👑 Town Hall sudah mencapai Level Maksimal!";
    btn.disabled = true;
    btn.style.opacity = "0.55";
    btn.textContent = "LEVEL MAKSIMAL";
  } else {
    document.getElementById("th-next-name").textContent = `Berikutnya: ${nextInfo.name}`;
    document.getElementById("th-hp-info").textContent = `❤️ HP: ${curInfo.maxHp} ➔ ${nextInfo.maxHp}`;
    btn.disabled = false;
    btn.style.opacity = "1";
    btn.textContent = `⬆️ UPGRADE (${curInfo.upgradeCost} 🪙 Gold)`;

    if (th.buildProgress !== undefined && th.buildProgress < 1) {
      msgEl.textContent = "🔨 Builder sedang menyelesaikan upgrade...";
      btn.disabled = true;
      btn.style.opacity = "0.6";
    } else if (game.gold < curInfo.upgradeCost) {
      msgEl.textContent = "⚠️ Gold belum cukup! Panen Tambang Emas dulu.";
      msgEl.style.color = "#ff8a80";
    } else {
      msgEl.textContent = "Membuka kapasitas bangunan & evolusi baru!";
      msgEl.style.color = "#90ee90";
    }
  }

  document.getElementById("townhall-modal").classList.remove("hidden");
};

window.closeTownHall = function () {
  const modal = document.getElementById("townhall-modal");
  if (modal) modal.classList.add("hidden");
};

window.upgradeTownHall = function () {
  const th = game.buildings.find(b => b.type === "town_hall");
  if (!th) return;

  const curLvl = Math.max(1, Math.min(8, th.level || 1));
  if (curLvl >= 8) return;
  if (th.buildProgress !== undefined && th.buildProgress < 1) return;

  const curInfo = TOWNHALL_LEVELS[curLvl - 1];
  const nextInfo = TOWNHALL_LEVELS[curLvl];
  const msgEl = document.getElementById("th-modal-msg");

  if (game.gold < curInfo.upgradeCost) {
    msgEl.textContent = "⚠️ Gold tidak cukup untuk upgrade Town Hall!";
    msgEl.style.color = "#ff8a80";
    return;
  }

  game.gold -= curInfo.upgradeCost;
  th.level = curLvl + 1;
  th.maxHp = nextInfo.maxHp;
  th.hp = nextInfo.maxHp;
  th.buildProgress = 0.08;

  game.buildings.forEach(b => {
    if (b.type !== "town_hall") {
      b.level = th.level;
      const baseHp = (BUILDING_INFO[b.type] && BUILDING_INFO[b.type].maxHp) || b.maxHp;
      b.maxHp = Math.round(baseHp * (1 + (th.level - 1) * 0.25));
      b.hp = b.maxHp;
    }
  });

  game.builder.tx = th.gx + 0.95;
  game.builder.ty = th.gy + 0.95;

  SoundFX.play("build");
  game.deployRings.push({ x: th.gx + 0.5, y: th.gy + 0.5, radius: 0.15, life: 26 });
  spawnParticles(th.gx + 0.5, th.gy + 0.5, "#ffd700", 16);
  spawnFloatingText(th.gx + 0.5, th.gy + 0.5, `⬆️ TH Lv.${th.level}!`, "#ffd700");

  saveGame();
  window.closeTownHall();
};

// ==========================================
// 5. KONTROL BARAK, PANEN, SERANG, RESET
// ==========================================
window.openBarracks = function () {
  SoundFX.init();
  const readyBarracks = game.buildings.some(
    b => b.type === "barracks" && b.hp > 0 && (b.buildProgress === undefined || b.buildProgress >= 1)
  );
  const buildingBarracks = game.buildings.some(
    b => b.type === "barracks" && b.hp > 0 && b.buildProgress < 1
  );
  const msgEl = document.getElementById("barracks-msg");

  if (!readyBarracks && buildingBarracks) {
    msgEl.textContent = "🔨 Builder sedang menyelesaikan pembangunan Barak...";
    msgEl.style.color = "#ffd700";
  } else if (!readyBarracks) {
    msgEl.textContent = "⚠️ Bangun Barak terlebih dahulu lewat tombol 🔨 BANGUN!";
    msgEl.style.color = "#ff8a80";
  } else {
    msgEl.textContent = `Ketuk kartu pasukan untuk mengatur komposisi serangan`;
    msgEl.style.color = "#90ee90";
  }

  renderBarracksComposition();
  document.getElementById("barracks-modal").classList.remove("hidden");
};

window.closeBarracks = function () {
  document.getElementById("barracks-modal").classList.add("hidden");
};

window.trainTroop = function (type) {
  const readyBarracks = game.buildings.some(
    b => b.type === "barracks" && b.hp > 0 && (b.buildProgress === undefined || b.buildProgress >= 1)
  );
  const msgEl = document.getElementById("barracks-msg");
  if (!readyBarracks) {
    msgEl.textContent = "⚠️ Tunggu Barak selesai dibangun terlebih dahulu!";
    msgEl.style.color = "#ff8a80";
    return;
  }
  if (getCurrentArmyCount() >= getMaxCampCapacity()) {
    msgEl.textContent = "⚠️ Army Camp penuh! Bangun Army Camp baru di toko.";
    msgEl.style.color = "#ffd700";
    return;
  }
  const cost = TROOP_STATS[type].cost;
  if (game.elixir < cost) {
    msgEl.textContent = "⚠️ Elixir tidak cukup! Panen Pompa Elixir dulu.";
    msgEl.style.color = "#ff8a80";
    return;
  }

  game.elixir -= cost;
  game.army[type] = (game.army[type] || 0) + 1;
  SoundFX.play("train");
  msgEl.textContent = `✅ +1 ${TROOP_STATS[type].name} ditambahkan ke komposisi pasukan!`;
  msgEl.style.color = "#90ee90";
  saveGame();
};

window.selectDeployTroop = function (type) {
  SoundFX.init();
  game.selectedDeployType = type;
  document.querySelectorAll("#troop-panel .btn-troop").forEach(b => b.classList.remove("active"));
  if (type === "barbarian") document.getElementById("btn-deploy-barb").classList.add("active");
  if (type === "archer") document.getElementById("btn-deploy-arch").classList.add("active");
};

window.deployAllPeleton = function () {
  if (!game.raidMode) return;
  let idx = 0;
  while ((game.army.barbarian || 0) > 0 && idx < 6) {
    game.army.barbarian--;
    spawnBattleTroop("barbarian", 1.2 + (idx % 3) * 0.65, 1.2 + Math.floor(idx / 3) * 0.65);
    idx++;
  }
  while ((game.army.archer || 0) > 0 && idx < 10) {
    game.army.archer--;
    spawnBattleTroop("archer", 0.8 + (idx % 3) * 0.65, 2.2 + Math.floor(idx / 3) * 0.65);
    idx++;
  }
  saveGame();
};

window.collectResources = function () {
  let g = 0, e = 0, d = 0;
  game.buildings.forEach(b => {
    const done = b.buildProgress === undefined || b.buildProgress >= 1;
    if (b.type === "gold_mine" && b.hp > 0 && done) {
      g += 75;
      spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ffd700", 8);
      spawnFloatingText(b.gx + 0.5, b.gy + 0.5, "+75 🪙", "#ffd700");
    }
    if (b.type === "elixir_collector" && b.hp > 0 && done) {
      e += 75;
      spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ea80fc", 8);
      spawnFloatingText(b.gx + 0.5, b.gy + 0.5, "+75 💧", "#ea80fc");
    }
    if (b.type === "dark_storage" && b.hp > 0 && done) {
      d += 35;
      spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ce93d8", 8);
      spawnFloatingText(b.gx + 0.5, b.gy + 0.5, "+35 🌑", "#ce93d8");
    }
  });
  if (g > 0 || e > 0 || d > 0) SoundFX.play("collect");
  game.gold += g;
  game.elixir += e;
  game.darkElixir = (game.darkElixir || 0) + d;
  saveGame();
};

window.toggleRaidMode = function () {
  SoundFX.init();
  game.raidMode = !game.raidMode;
  window.cancelBuildPlacement();

  const btn = document.getElementById("coc-btn-raid");
  const label = document.getElementById("coc-raid-label");
  const shopBtn = document.getElementById("coc-btn-shop");
  const bottomRight = document.getElementById("coc-bottom-right");
  const troopPanel = document.getElementById("troop-panel");

  if (game.raidMode) {
    SoundFX.play("deploy");
    if (label) label.textContent = "PULANG";
    if (btn) btn.classList.add("on");
    if (shopBtn) shopBtn.style.display = "none";
    if (bottomRight) bottomRight.style.display = "none";
    if (troopPanel) troopPanel.classList.remove("hidden");
  } else {
    if (label) label.textContent = "SERANG";
    if (btn) btn.classList.remove("on");
    if (shopBtn) shopBtn.style.display = "flex";
    if (bottomRight) bottomRight.style.display = "flex";
    if (troopPanel) troopPanel.classList.add("hidden");
    game.troops = [];
    game.projectiles = [];
    game.slashEffects = [];
    game.buildings.forEach(b => {
      b.hp = b.maxHp;
      b.hitFlash = 0;
      b.shake = 0;
      b.destroyed = false;
      b.buildProgress = 1;
    });
    saveGame();
  }
};

window.resetVillage = function () {
  if (game.raidMode) window.toggleRaidMode();
  game.troops = [];
  game.projectiles = [];
  game.slashEffects = [];
  game.camera = { zoom: 1.18, offsetX: 0, offsetY: -25 };
  updateIsoMetrics();
  game.gold = 900;
  game.elixir = 700;
  game.darkElixir = 150;
  game.army = { barbarian: 4, archer: 2 };
  game.buildings = createInitialBuildings();
  saveGame();
};

// ==========================================
// 6. SIMULASI PERTARUNGAN & BUILDER
// ==========================================
function spawnBattleTroop(type, gx, gy) {
  const cx = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gx));
  const cy = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gy));
  game.deployRings.push({ x: cx, y: cy, radius: 0.1, life: 22 });
  spawnParticles(cx, cy, "#fff59d", 8);
  SoundFX.play("deploy");

  const st = TROOP_STATS[type];
  game.troops.push({
    id: troopIdCounter++, type, x: cx, y: cy,
    hp: st.hp, maxHp: st.hp, speed: st.speed, range: st.range, damage: st.damage,
    cooldown: 0, attackAnim: 0, attackCombo: 1, hitFlash: 0,
    facing: 1, dir: "down", targetRef: null, pendingShot: null
  });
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
    game.deployRings.push({ x: b.gx + 0.5, y: b.gy + 0.5, radius: 0.15, life: 24 });
  }
}

function updateSimulation(frameCount) {
  updateIsoMetrics();

  if (!game.raidMode) {
    game.buildings.forEach(b => {
      if (b.destroyed || b.hp <= 0 || b.hp < b.maxHp) {
        b.hp = b.maxHp;
        b.destroyed = false;
      }
    });
  }

  const defenseTypes = {
    cannon:       { range: 5.0, rate: 42, proj: "cannonball", speed: 0.16, damage: 30, fx: "cannon" },
    archer_tower: { range: 6.2, rate: 32, proj: "arrow",      speed: 0.24, damage: 20, fx: "arrow" },
    dragon_tower: { range: 5.5, rate: 46, proj: "dragonfire", speed: 0.18, damage: 38, fx: "cannon" }
  };

  game.buildings.forEach(b => {
    const def = defenseTypes[b.type];
    if (b.hp > 0 && def && game.raidMode && game.troops.length > 0) {
      let nearest = null;
      let bestDist = def.range;
      game.troops.forEach(t => {
        const d = Math.hypot(t.x - (b.gx + 0.5), t.y - (b.gy + 0.5));
        if (d < bestDist) { bestDist = d; nearest = t; }
      });

      if (nearest) {
        const cPos = gridToScreen(b.gx + 0.5, b.gy + 0.5);
        const tPos = gridToScreen(nearest.x, nearest.y);
        b.angle = Math.atan2(tPos.y - cPos.y, tPos.x - cPos.x);

        if (frameCount % def.rate === 0) {
          b.recoil = 6;
          SoundFX.play(def.fx);
          spawnParticles(b.gx + 0.5, b.gy + 0.5, "#ffab40", 5);
          game.projectiles.push({
            type: def.proj,
            x: b.gx + 0.5, y: b.gy + 0.5,
            tx: nearest.x, ty: nearest.y,
            targetTroop: nearest, speed: def.speed, damage: def.damage
          });
        }
      }
    }
  });

  if (!game.raidMode) {
    const bld = game.builder;
    const underConstruction = game.buildings.find(
      b => b.hp > 0 && b.buildProgress !== undefined && b.buildProgress < 1
    );

    if (underConstruction) {
      bld.tx = underConstruction.gx + 0.95;
      bld.ty = underConstruction.gy + 0.95;
      const dx = bld.tx - bld.x;
      const dy = bld.ty - bld.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.18) {
        bld.isWorking = false;
        bld.x += (dx / dist) * 0.045;
        bld.y += (dy / dist) * 0.045;
        const p1 = gridToScreen(bld.x, bld.y);
        const p2 = gridToScreen(bld.tx, bld.ty);
        bld.facing = (p2.x - p1.x) >= 0 ? 1 : -1;
      } else {
        bld.isWorking = true;
        bld.facing = -1;
        underConstruction.buildProgress = Math.min(1, underConstruction.buildProgress + 0.006);

        if (frameCount % 16 === 0) spawnParticles(underConstruction.gx + 0.5, underConstruction.gy + 0.5, "#ffd54f", 4);
        if (frameCount % 34 === 0) SoundFX.play("build");
        if (underConstruction.buildProgress >= 1) {
          bld.isWorking = false;
          spawnParticles(underConstruction.gx + 0.5, underConstruction.gy + 0.5, "#90ee90", 14);
          spawnFloatingText(underConstruction.gx + 0.5, underConstruction.gy + 0.5, "✨ Selesai!", "#90ee90");
          saveGame();
        }
      }
    } else {
      bld.isWorking = false;
      const dx = bld.tx - bld.x;
      const dy = bld.ty - bld.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.1) {
        bld.x += (dx / dist) * 0.022;
        bld.y += (dy / dist) * 0.022;
        const p1 = gridToScreen(bld.x, bld.y);
        const p2 = gridToScreen(bld.tx, bld.ty);
        bld.facing = (p2.x - p1.x) >= 0 ? 1 : -1;
        bld.dir = getIsoDirection4(p2.x - p1.x, p2.y - p1.y);
      } else if (frameCount % 140 === 0) {
        bld.tx = 5 + Math.random() * 6;
        bld.ty = 5 + Math.random() * 6;
      }
    }
  }

  game.troops.forEach(t => {
    if (t.hp <= 0) {
      SoundFX.play("troop_die");
      spawnParticles(t.x, t.y, "#e0e0e0", 12);
      spawnFloatingText(t.x, t.y, "💀", "#ffffff");
      const scr = gridToScreen(t.x, t.y);
      game.smokePuffs.push({ x: scr.x, y: scr.y - 8, r: 5, life: 40 });
    }
  });
  game.troops = game.troops.filter(t => t.hp > 0);
  game.troops.sort((a, b) => (a.x + a.y) - (b.x + b.y));

  game.troops.forEach(t => {
    if (t.cooldown > 0) t.cooldown--;
    if (t.attackAnim > 0) {
      t.attackAnim--;
      if (t.type === "archer" && t.attackAnim === 8 && t.pendingShot) {
        SoundFX.play("arrow");
        game.projectiles.push(t.pendingShot);
        t.pendingShot = null;
      }
    }
    if (t.hitFlash > 0) t.hitFlash--;

    let target = null;
    let minDist = Infinity;
    game.buildings.forEach(b => {
      if (b.hp <= 0) return;
      const dist = Math.hypot((b.gx + 0.5) - t.x, (b.gy + 0.5) - t.y);
      if (dist < minDist) { minDist = dist; target = b; }
    });
    t.targetRef = target;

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

      if (minDist > t.range) {
        t.x += (dx / minDist) * t.speed;
        t.y += (dy / minDist) * t.speed;
      } else if (t.cooldown <= 0) {
        t.cooldown = 38;
        t.attackAnim = t.type === "archer" ? 26 : 18;
        t.attackCombo = t.attackCombo === 1 ? 2 : 1;

        if (t.type === "barbarian") {
          SoundFX.play("sword");
          applyDamageToBuilding(target, t.damage, "#ffeb3b");
          game.slashEffects.push({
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
  });

  game.projectiles = game.projectiles.filter(p => {
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= p.speed) {
      if (p.targetTroop && p.targetTroop.hp > 0) {
        p.targetTroop.hp -= p.damage;
        p.targetTroop.hitFlash = 6;
        SoundFX.play("explosion_small");
        spawnParticles(p.tx, p.ty, "#ff5722", 10);
        game.deployRings.push({ x: p.tx, y: p.ty, radius: 0.08, life: 12 });
      }
      if (p.targetBuilding && p.targetBuilding.hp > 0) {
        SoundFX.play("hit");
        applyDamageToBuilding(p.targetBuilding, p.damage, "#ea80fc");
      }
      return false;
    }
    p.x += (dx / dist) * p.speed;
    p.y += (dy / dist) * p.speed;
    return true;
  });
}

// ==========================================
// 7. KONTROL SENTUHAN: 1 JARI GESER & 2 JARI PINCH-ZOOM
// ==========================================
canvas.style.touchAction = "none";

function getTwoPointerInfo() {
  const pts = Array.from(activePointers.values());
  const dx = pts[1].x - pts[0].x;
  const dy = pts[1].y - pts[0].y;
  return {
    dist: Math.hypot(dx, dy),
    midX: (pts[0].x + pts[1].x) * 0.5,
    midY: (pts[0].y + pts[1].y) * 0.5
  };
}

canvas.addEventListener("pointerdown", (e) => {
  SoundFX.init();
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  activePointers.set(e.pointerId, { x: sx, y: sy });

  if (activePointers.size === 1) {
    gestureState = {
      mode: "pan",
      startX: sx,
      startY: sy,
      lastX: sx,
      lastY: sy,
      dragged: false,
      initialPinchDist: 0,
      initialZoom: game.camera.zoom
    };
  } else if (activePointers.size === 2) {
    const info = getTwoPointerInfo();
    gestureState.mode = "pinch";
    gestureState.dragged = true;
    gestureState.initialPinchDist = Math.max(10, info.dist);
    gestureState.initialZoom = game.camera.zoom;
    gestureState.lastX = info.midX;
    gestureState.lastY = info.midY;
  }
});

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: sx, y: sy });
  }

  // Gesture 2 Jari: Pinch-to-Zoom + Geser Halus
  if (activePointers.size === 2 && gestureState.mode === "pinch") {
    const info = getTwoPointerInfo();
    const scaleFactor = info.dist / gestureState.initialPinchDist;
    game.camera.zoom = gestureState.initialZoom * scaleFactor;
    game.camera.offsetX += info.midX - gestureState.lastX;
    game.camera.offsetY += info.midY - gestureState.lastY;
    gestureState.lastX = info.midX;
    gestureState.lastY = info.midY;
    updateIsoMetrics();
    return;
  }

  // Gesture 1 Jari: Geser Peta
  if (activePointers.size === 1 && gestureState.mode === "pan") {
    if (Math.hypot(sx - gestureState.startX, sy - gestureState.startY) > 10) {
      gestureState.dragged = true;
      game.camera.offsetX += sx - gestureState.lastX;
      game.camera.offsetY += sy - gestureState.lastY;
      updateIsoMetrics();
    }
    gestureState.lastX = sx;
    gestureState.lastY = sy;
    return;
  }

  const pos = screenToGrid(sx, sy);
  game.hoverTile = (pos.gx >= 0 && pos.gy >= 0 && pos.gx < GRID_SIZE && pos.gy < GRID_SIZE) ? pos : null;
});

function handlePointerEnd(e) {
  const wasDragged = gestureState.dragged;
  const wasPanMode = gestureState.mode === "pan";
  activePointers.delete(e.pointerId);

  if (activePointers.size === 1) {
    const rem = Array.from(activePointers.values())[0];
    gestureState.mode = "pan";
    gestureState.lastX = rem.x;
    gestureState.lastY = rem.y;
    gestureState.dragged = true;
    return;
  }

  if (activePointers.size === 0) {
    gestureState.mode = "none";
  }

  if (!wasPanMode || wasDragged || e.type === "pointercancel") return;

  const rect = canvas.getBoundingClientRect();
  const { gx, gy } = screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
  if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return;

  if (game.raidMode) {
    if ((game.army[game.selectedDeployType] || 0) > 0) {
      game.army[game.selectedDeployType]--;
      spawnBattleTroop(game.selectedDeployType, gx + 0.5, gy + 0.5);
      saveGame();
    }
    return;
  }

  // Ketuk bangunan di desa jika tidak sedang memasang bangunan baru
  if (!game.selectedBuildingType) {
    const tapped = game.buildings.find(b => b.gx === gx && b.gy === gy);
    if (tapped) {
      game.builder.tx = tapped.gx + 0.85;
      game.builder.ty = tapped.gy + 0.85;
      if (tapped.type === "town_hall") {
        window.openTownHall();
      } else if (tapped.type === "barracks" || tapped.type === "army_camp") {
        window.openBarracks();
      }
    }
    return;
  }

  // Pasang bangunan yang dipilih dari Toko Bangunan
  const occupied = game.buildings.some(b => b.gx === gx && b.gy === gy);
  const info = BUILDING_INFO[game.selectedBuildingType];
  const th = game.buildings.find(b => b.type === "town_hall");
  const curThLvl = (th && th.level) || 1;

  if (!occupied && info && game.gold >= info.cost) {
    game.gold -= info.cost;
    const scaledHp = Math.round(info.maxHp * (1 + (curThLvl - 1) * 0.25));
    game.buildings.push({
      type: game.selectedBuildingType,
      level: curThLvl,
      gx, gy,
      hp: scaledHp,
      maxHp: scaledHp,
      angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false,
      buildProgress: 0.05
    });
    game.builder.tx = gx + 0.95;
    game.builder.ty = gy + 0.95;
    SoundFX.play("build");
    game.deployRings.push({ x: gx + 0.5, y: gy + 0.5, radius: 0.1, life: 20 });
    spawnParticles(gx + 0.5, gy + 0.5, "#ffffff", 10);

    // Otomatis tutup mode penempatan jika kuota bangunan jenis ini sudah penuh
    const maxAllowed = info.maxPerTh ? info.maxPerTh[Math.min(7, curThLvl - 1)] : 1;
    const builtNow = game.buildings.filter(b => b.type === game.selectedBuildingType).length;
    if (builtNow >= maxAllowed || game.gold < info.cost) {
      window.cancelBuildPlacement();
    }
    saveGame();
  }
}

canvas.addEventListener("pointerup", handlePointerEnd);
canvas.addEventListener("pointercancel", handlePointerEnd);

// ==========================================
// 8. MULAI GAME
// ==========================================
let frameCount = 0;
function loop() {
  frameCount++;
  updateSimulation(frameCount);
  renderScene(frameCount);
  requestAnimationFrame(loop);
}

updateIsoMetrics();
updateHUD();
initFirebase();
loop();
