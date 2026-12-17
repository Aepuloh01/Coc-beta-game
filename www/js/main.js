import { GRID_SIZE, TOWNHALL_LEVELS, BUILDING_INFO, TROOP_STATS, createInitialBuildings, game } from "./config.js";
import { SoundFX } from "./audio.js";
import {
  TOWNHALL_SPRITES,
  BUILDING_LEVEL_SPRITES,
  CUSTOM_TROOP_SHEETS,
  getReadySprite,
  getStripFrameCount,
  getIsoDirection4,
  getIsoDirection8
} from "./sprites.js";
import { getMaxCampCapacity, getCurrentArmyCount, updateHUD, saveGame, initFirebase } from "./firebase.js";
import { canvas, updateIsoMetrics, gridToScreen, screenToGrid, spawnParticles, spawnFloatingText, renderScene } from "./renderer.js";

let troopIdCounter = 1;
game.selectedVillageBuilding = null;
game.movingBuilding = null;
game.villageName = localStorage.getItem("coc_village_name") || "DESA SAYA";

const activePointers = new Map();
let gestureState = {
  mode: "none",
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  dragged: false,
  initialPinchDist: 0,
  initialZoom: 1.0
};

// ==========================================
// 1. TATA LETAK HUD GAYA CLASH OF CLANS
// ==========================================
(function setupClashOfClansUI() {
  if (document.getElementById("coc-hud-root")) return;

  const style = document.createElement("style");
  style.textContent = `
    #coc-hud-root {
      position: fixed; inset: 0; pointer-events: none;
      font-family: 'Segoe UI', Roboto, sans-serif; z-index: 500;
      user-select: none; -webkit-user-select: none;
    }
    .coc-interactive { pointer-events: auto; }

    #coc-top-left {
      position: absolute; top: 10px; left: 10px;
      display: flex; flex-direction: column; gap: 7px;
    }
    .coc-profile-box {
      display: flex; align-items: center; gap: 8px;
      background: rgba(20, 16, 12, 0.78);
      border: 2px solid #8d6e63; border-radius: 10px;
      padding: 4px 10px 4px 6px;
      box-shadow: 0 3px 8px rgba(0,0,0,0.5);
      cursor: pointer;
    }
    .coc-xp-shield {
      width: 28px; height: 28px; border-radius: 8px;
      background: linear-gradient(180deg, #4fc3f7, #0277bd);
      border: 2px solid #e1f5fe;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 13px; color: #fff;
      text-shadow: 1px 1px 2px #000;
    }
    .coc-side-icon-btn {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(180deg, #f5f5f5, #cfd8dc);
      border: 2.5px solid #5d4037;
      display: flex; align-items: center; justify-content: center;
      font-size: 20px; cursor: pointer;
      box-shadow: 0 3px 7px rgba(0,0,0,0.45);
    }

    #coc-top-right {
      position: absolute; top: 10px; right: 10px;
      display: flex; flex-direction: column; align-items: flex-end; gap: 5px;
    }
    .coc-res-row {
      display: flex; align-items: center; gap: 4px;
    }
    .coc-plus-btn {
      width: 20px; height: 20px; border-radius: 5px;
      background: linear-gradient(180deg, #8bc34a, #558b2f);
      border: 1.5px solid #fff; color: #fff;
      font-weight: 900; font-size: 13px; line-height: 16px;
      text-align: center; cursor: pointer;
      box-shadow: 0 2px 4px rgba(0,0,0,0.5);
    }
    .coc-res-bar {
      position: relative; width: 136px; height: 21px;
      background: rgba(18, 14, 10, 0.88);
      border: 2px solid #4e342e; border-radius: 7px;
      overflow: visible; box-shadow: 0 2px 5px rgba(0,0,0,0.5);
    }
    .coc-res-fill {
      position: absolute; top: 0; right: 0; bottom: 0; width: 65%;
      border-radius: 5px; transition: width 0.25s ease;
    }
    .coc-res-text {
      position: relative; z-index: 2;
      display: flex; align-items: center; justify-content: flex-end;
      height: 100%; padding-right: 24px;
      color: #fff; font-size: 11px; font-weight: 900;
      text-shadow: 1px 1px 2px #000, -1px -1px 1px #000;
    }
    .coc-res-orb {
      position: absolute; right: -4px; top: -3px; z-index: 3;
      width: 24px; height: 24px; border-radius: 50%;
      background: #2b1b17; border: 1.5px solid #ffd54f;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; box-shadow: 0 2px 4px rgba(0,0,0,0.6);
    }
    .coc-builder-pill {
      display: flex; align-items: center; gap: 6px;
      background: rgba(24, 18, 12, 0.88);
      border: 2px solid #ffd54f; border-radius: 10px;
      padding: 4px 10px; color: #fff; font-size: 11px; font-weight: 900;
      cursor: pointer; box-shadow: 0 3px 8px rgba(0,0,0,0.5);
      margin-top: 2px;
    }

    #coc-bottom-left {
      position: absolute; bottom: 12px; left: 12px;
      display: flex; align-items: flex-end; gap: 8px;
    }
    .coc-big-gold-btn {
      width: 72px; height: 74px; border-radius: 14px;
      background: linear-gradient(180deg, #ffca28, #f57f17);
      border: 3px solid #fff8e1; color: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-weight: 900; font-size: 11px; cursor: pointer;
      box-shadow: 0 5px 12px rgba(0,0,0,0.65);
      text-shadow: 1px 1px 2px #000, -1px -1px 1px #000;
      position: relative;
    }
    .coc-big-gold-btn:active { transform: scale(0.94); }
    .coc-big-gold-btn.on {
      background: linear-gradient(180deg, #66bb6a, #2e7d32);
    }
    .coc-sub-sq-btn {
      width: 48px; height: 48px; border-radius: 11px;
      background: linear-gradient(180deg, #f5f5f5, #cfd8dc);
      border: 2.5px solid #4e342e; color: #2b1b17;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-weight: 900; font-size: 10px; cursor: pointer;
      box-shadow: 0 4px 9px rgba(0,0,0,0.5);
    }

    #coc-bottom-right {
      position: absolute; bottom: 12px; right: 12px;
      display: flex; align-items: flex-end; gap: 8px;
    }
    #coc-shop-badge {
      position: absolute; top: -8px; right: -6px;
      background: #e53935; color: #fff; border: 2px solid #fff;
      border-radius: 8px; padding: 1px 6px; font-size: 10px; font-weight: 900;
    }
    .coc-builder-top-tag {
      position: absolute; top: -18px; left: 50%; transform: translateX(-50%);
      background: rgba(20, 14, 10, 0.88); border: 1.5px solid #ffd54f;
      border-radius: 7px; padding: 1px 7px; font-size: 10px; color: #fff;
      white-space: nowrap;
    }

    #coc-building-actions {
      position: absolute; bottom: 96px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 8px; align-items: center;
      background: rgba(24, 18, 12, 0.88);
      border: 2px solid #ffd54f; border-radius: 14px;
      padding: 6px 10px; z-index: 550;
      box-shadow: 0 6px 16px rgba(0,0,0,0.65);
    }
    .coc-act-pill {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-width: 56px; padding: 5px 8px; border-radius: 10px;
      background: linear-gradient(180deg, #6d4c41, #4e342e);
      border: 1.5px solid #d7ccc8; color: #fff;
      font-size: 10px; font-weight: 800; cursor: pointer;
    }
    .coc-act-pill.gold {
      background: linear-gradient(180deg, #ffca28, #f57f17);
      color: #211400; border-color: #fff;
    }

    #coc-right-drawer {
      position: fixed; top: 0; right: 0; bottom: 0;
      width: 315px; max-width: 82vw;
      background: linear-gradient(180deg, #5d4037, #3e2723);
      border-left: 3px solid #ffd54f;
      z-index: 9000; display: flex; flex-direction: column;
      box-shadow: -8px 0 24px rgba(0,0,0,0.75); color: #fff;
    }
    .coc-drawer-item {
      display: flex; align-items: center; justify-content: space-between;
      background: linear-gradient(180deg, #795548, #5d4037);
      border: 1.5px solid #a1887f; border-radius: 10px;
      padding: 7px 10px; margin-bottom: 7px; cursor: pointer;
    }
    .coc-drawer-item:active { transform: scale(0.97); }

    #coc-battle-drawer {
      position: fixed; top: 0; left: 0; bottom: 0;
      width: 350px; max-width: 90vw;
      background: linear-gradient(180deg, #5d4037, #3e2723);
      border-right: 3px solid #ffd54f;
      z-index: 9100; display: flex; flex-direction: column;
      box-shadow: 8px 0 26px rgba(0,0,0,0.8); color: #fff;
    }
    .coc-battle-tab {
      flex: 1; padding: 8px 4px; text-align: center;
      font-size: 11px; font-weight: 900; cursor: pointer;
      background: #3e2723; color: #bcaaa4; border-bottom: 2px solid #8d6e63;
    }
    .coc-battle-tab.active {
      background: #6d4c41; color: #ffd54f; border-bottom: 2px solid #ffd54f;
    }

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
      display: grid; grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
      gap: 10px;
    }
    .coc-card {
      background: linear-gradient(180deg, #6d4c41, #4e342e);
      border: 2px solid #a1887f; border-radius: 12px;
      padding: 8px; text-align: center; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    }
    .coc-card.locked { opacity: 0.52; cursor: not-allowed; filter: grayscale(0.6); }
    .coc-close-btn {
      background: #d32f2f; color: #fff; border: 2px solid #ffcdd2;
      border-radius: 8px; width: 28px; height: 28px; font-weight: 900; cursor: pointer;
    }
    #coc-place-banner {
      position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(24, 18, 12, 0.92); border: 2px solid #ffd700;
      border-radius: 12px; padding: 8px 14px; color: #fff;
      display: flex; align-items: center; gap: 10px;
      font-size: 12px; font-weight: bold; z-index: 600;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "coc-hud-root";
  root.innerHTML = `
    <div id="coc-top-left" class="coc-interactive">
      <div class="coc-profile-box" onclick="renameVillage()">
        <div class="coc-xp-shield" id="coc-th-badge">1</div>
        <div>
          <div id="coc-village-title" style="font-size:12px; font-weight:900; color:#fff; text-shadow:1px 1px 2px #000;">${game.villageName}</div>
          <div style="font-size:10px; color:#90ee90; font-weight:bold;" id="coc-net-status">🟢 Online</div>
        </div>
      </div>
      <div style="display:flex; gap:6px;">
        <button class="coc-side-icon-btn" onclick="openBattleMenu()" title="Peringkat & Liga">🏆</button>
        <button class="coc-side-icon-btn" onclick="openBarracks()" title="Pasukan & Klan">🛡️</button>
      </div>
    </div>

    <div id="coc-top-right" class="coc-interactive">
      <div class="coc-res-row">
        <div class="coc-plus-btn" onclick="collectResources()">+</div>
        <div class="coc-res-bar">
          <div id="coc-gold-fill" class="coc-res-fill" style="background:linear-gradient(90deg,#f57f17,#ffca28);"></div>
          <div class="coc-res-text"><span id="coc-gold-val">900 / 2500</span></div>
          <div class="coc-res-orb">🪙</div>
        </div>
      </div>
      <div class="coc-res-row">
        <div class="coc-plus-btn" onclick="collectResources()">+</div>
        <div class="coc-res-bar">
          <div id="coc-elixir-fill" class="coc-res-fill" style="background:linear-gradient(90deg,#8e24aa,#e040fb);"></div>
          <div class="coc-res-text"><span id="coc-elixir-val">700 / 2500</span></div>
          <div class="coc-res-orb">💧</div>
        </div>
      </div>
      <div class="coc-res-row">
        <div class="coc-plus-btn" onclick="collectResources()">+</div>
        <div class="coc-res-bar">
          <div id="coc-dark-fill" class="coc-res-fill" style="background:linear-gradient(90deg,#212121,#6a1b9a);"></div>
          <div class="coc-res-text"><span id="coc-dark-val">150 / 750</span></div>
          <div class="coc-res-orb">🌑</div>
        </div>
      </div>
      <div class="coc-res-row">
        <div class="coc-plus-btn" onclick="openBarracks()">+</div>
        <div class="coc-res-bar">
          <div id="coc-camp-fill" class="coc-res-fill" style="background:linear-gradient(90deg,#2e7d32,#66bb6a); width:60%;"></div>
          <div class="coc-res-text"><span id="coc-camp-text">6 / 10</span></div>
          <div class="coc-res-orb">⛺</div>
        </div>
      </div>
      <div class="coc-builder-pill" onclick="openUpgradeDrawer()">
        <span>👷 <span id="coc-builder-status">1/1</span></span>
        <span style="color:#ffd54f;">▼ Saran Peningkatan</span>
      </div>
    </div>

    <div id="coc-place-banner" class="coc-interactive hidden">
      <span id="coc-place-label">Ketuk rumput hijau untuk meletakkan bangunan</span>
      <button onclick="cancelBuildPlacement()" style="background:#d32f2f; color:#fff; border:none; border-radius:7px; padding:4px 8px; font-weight:bold; cursor:pointer;">✕ Batal</button>
    </div>

    <div id="coc-building-actions" class="coc-interactive hidden"></div>

    <div id="coc-bottom-left" class="coc-interactive">
      <button id="coc-btn-raid" class="coc-big-gold-btn" onclick="handleTempurButton()">
        <div style="font-size:9px; letter-spacing:1px; color:#fff59d; margin-bottom:1px;">⭐⭐⭐</div>
        <span style="font-size:24px;">⚔️</span>
        <span id="coc-raid-label">Tempur</span>
      </button>
      <button id="coc-btn-army" class="coc-sub-sq-btn" onclick="openBarracks()" title="Edit Tentara">
        <span style="font-size:20px;">🪖</span>
        <span>Pasukan</span>
      </button>
      <button id="coc-btn-reset" class="coc-sub-sq-btn" onclick="resetVillage()" title="Reset Desa">
        <span style="font-size:18px;">↻</span>
        <span>Reset</span>
      </button>
    </div>

    <div id="coc-bottom-right" class="coc-interactive">
      <button class="coc-sub-sq-btn" onclick="collectResources()" title="Panen Sumber Daya">
        <span style="font-size:20px;">💰</span>
        <span>Panen</span>
      </button>
      <button class="coc-sub-sq-btn" onclick="openUpgradeDrawer()" title="Saran Peningkatan">
        <span style="font-size:20px;">📋</span>
        <span>Daftar</span>
      </button>
      <button id="coc-btn-shop" class="coc-big-gold-btn" onclick="openBuildShop()">
        <div class="coc-builder-top-tag">👷 <span id="coc-builder-tag">1/1</span></div>
        <span id="coc-shop-badge">0</span>
        <span style="font-size:25px;">🔨</span>
        <span>Bangun</span>
      </button>
    </div>
  `;
  document.body.appendChild(root);

  const rightDrawer = document.createElement("div");
  rightDrawer.id = "coc-right-drawer";
  rightDrawer.className = "coc-interactive hidden";
  rightDrawer.innerHTML = `
    <div class="coc-win-header">
      <span style="font-weight:900; font-size:14px; color:#ffd54f;">👷 Bangunan dan Peningkatan</span>
      <button class="coc-close-btn" onclick="closeUpgradeDrawer()">✕</button>
    </div>
    <div class="coc-win-body" id="coc-upgrade-drawer-body"></div>
    <div style="background:#2b1b17; padding:8px 12px; border-top:2px solid #8d6e63; display:flex; justify-content:space-between; align-items:center;">
      <span style="font-size:12px; font-weight:bold; color:#ffe082;">👷 Tukang Tersedia: <strong id="drawer-builder-count">1/1</strong></span>
      <button onclick="openBuildShop(); closeUpgradeDrawer();" style="background:#f57f17; color:#fff; border:1.5px solid #ffd54f; border-radius:8px; padding:5px 10px; font-weight:bold; font-size:11px; cursor:pointer;">+ Toko</button>
    </div>
  `;
  document.body.appendChild(rightDrawer);

  const battleDrawer = document.createElement("div");
  battleDrawer.id = "coc-battle-drawer";
  battleDrawer.className = "coc-interactive hidden";
  battleDrawer.innerHTML = `
    <div style="display:flex; align-items:center; background:#2b1b17;">
      <div class="coc-battle-tab active" onclick="switchBattleTab(this, 'multi')">⚔️ Multipemain</div>
      <div class="coc-battle-tab" onclick="switchBattleTab(this, 'single')">👺 Pemain Tunggal</div>
      <div class="coc-battle-tab" onclick="switchBattleTab(this, 'practice')">🎯 Latihan</div>
      <button class="coc-close-btn" style="margin:4px 6px;" onclick="closeBattleMenu()">✕</button>
    </div>

    <div class="coc-win-body" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
      <div style="display:grid; grid-template-columns:1.35fr 0.85fr; gap:8px; flex:1;">
        <div style="
          background: linear-gradient(180deg, #1e88e5 0%, #2e7d32 68%, #1b5e20 100%);
          border: 2.5px solid #ffd54f; border-radius: 14px;
          padding: 12px; display: flex; flex-direction: column;
          align-items: center; justify-content: space-between; text-align: center;
          box-shadow: inset 0 0 24px rgba(0,0,0,0.45);
        ">
          <div style="align-self:flex-start; background:rgba(0,0,0,0.55); border:1px solid #ffd54f; border-radius:7px; padding:3px 7px; font-size:10px; font-weight:bold;">
            📜 Liga Perunggu
          </div>
          <div style="font-size:46px; margin:8px 0; filter:drop-shadow(0 4px 6px rgba(0,0,0,0.6));">⚔️🏹</div>
          <div>
            <div style="font-size:17px; font-weight:900; color:#fff; text-shadow:1px 2px 3px #000; margin-bottom:8px;">
              Pertempuran
            </div>
            <button onclick="startMatchmakingRaid()" style="
              width:100%; padding:10px 8px; border-radius:10px;
              background: linear-gradient(180deg, #ffca28, #f57f17);
              border: 2px solid #fff8e1; color: #211400;
              font-weight: 900; font-size: 12px; cursor: pointer;
              box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            ">
              Cari Lawan Tanding<br><span style="font-size:13px;">100 🪙</span>
            </button>
          </div>
        </div>

        <div style="
          background: linear-gradient(180deg, #455a64, #263238);
          border: 2px solid #78909c; border-radius: 14px;
          padding: 10px; display: flex; flex-direction: column;
          align-items: center; justify-content: center; text-align: center;
        ">
          <div style="font-size:32px; margin-bottom:8px;">🔒</div>
          <div style="font-size:11px; font-weight:800; color:#cfd8dc; line-height:1.35;">
            Pertempuran Mode Peringkat<br><br>
            <span style="color:#ffd54f;">Terbuka di Balai Kota level 7</span>
          </div>
        </div>
      </div>

      <div style="
        background:#2b1b17; border:2px solid #8d6e63; border-radius:12px;
        padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px;
      ">
        <button onclick="closeBattleMenu(); openBarracks();" style="
          background: linear-gradient(180deg, #66bb6a, #2e7d32);
          border: 2px solid #c8e6c9; border-radius: 9px;
          padding: 6px 10px; color: #fff; font-weight: 900; font-size: 11px; cursor: pointer;
        ">
          🪖 Edit Tentara
        </button>
        <div style="text-align:right;">
          <div style="font-size:10px; color:#4fc3f7; font-weight:bold;">4x Bonus Bintang!</div>
          <div style="font-size:14px; letter-spacing:2px;">⭐⭐⭐⭐☆</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(battleDrawer);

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
      <div style="display:flex; gap:6px; padding:8px 12px; background:#3e2723; border-bottom:1px solid #6d4c41; overflow-x:auto;">
        <button class="coc-act-pill" onclick="setShopFilter('all')">Semua</button>
        <button class="coc-act-pill" onclick="setShopFilter('resource')">💰 Sumber Daya</button>
        <button class="coc-act-pill" onclick="setShopFilter('pasukan')">⚔️ Pasukan</button>
        <button class="coc-act-pill" onclick="setShopFilter('defense')">🛡️ Pertahanan</button>
      </div>
      <div class="coc-win-body">
        <div id="coc-shop-grid" class="coc-shop-grid"></div>
      </div>
    </div>
  `;
  document.body.appendChild(shopModal);

  const oldBarracks = document.getElementById("barracks-modal");
  if (oldBarracks) oldBarracks.remove();

  const barrackModal = document.createElement("div");
  barrackModal.id = "barracks-modal";
  barrackModal.className = "coc-overlay hidden";
  barrackModal.innerHTML = `
    <div class="coc-window">
      <div class="coc-win-header">
        <span style="font-weight:900; font-size:15px; color:#ffd54f;">🏰 BARAK — KOMPOSISI TENTARA</span>
        <button class="coc-close-btn" onclick="closeBarracks()">✕</button>
      </div>
      <div class="coc-win-body">
        <div style="background:rgba(0,0,0,0.35); border:2px solid #8d6e63; border-radius:12px; padding:10px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:12px; font-weight:bold; color:#ffe082;">Komposisi Pasukan Siap Tempur</span>
            <span id="coc-barrack-cap" style="font-size:12px; font-weight:900; color:#90ee90;">6 / 10</span>
          </div>
          <div id="coc-army-comp-row" style="display:flex; gap:10px; align-items:center; min-height:54px;"></div>
        </div>

        <div id="barracks-msg" style="font-size:12px; font-weight:bold; margin-bottom:10px; text-align:center; color:#90ee90;">
          Ketuk kartu pasukan untuk melatih komposisi serangan
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="coc-card" onclick="trainTroop('barbarian')">
            <div style="font-weight:900; font-size:13px; color:#ffd54f;">⚔️ BARBARIAN</div>
            <canvas id="prev-troop-barb" width="76" height="76" style="margin:4px 0;"></canvas>
            <div style="font-size:11px; color:#d7ccc8;">HP 130 • Serangan Dekat</div>
            <div style="margin-top:6px; background:#6a1b9a; border:1px solid #ea80fc; border-radius:8px; padding:4px 12px; font-weight:900; font-size:12px;">
              + Latih (20 💧)
            </div>
          </div>

          <div class="coc-card" onclick="trainTroop('archer')">
            <div style="font-weight:900; font-size:13px; color:#ff80ab;">🏹 ARCHER</div>
            <canvas id="prev-troop-arch" width="76" height="76" style="margin:4px 0;"></canvas>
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
// 2. AKSI BANGUNAN SAAT DIKETUK DI PETA
// ==========================================
function selectBuildingOnMap(b) {
  game.selectedVillageBuilding = b;
  const bar = document.getElementById("coc-building-actions");
  if (!bar) return;

  if (!b || game.raidMode) {
    bar.classList.add("hidden");
    return;
  }

  let buttonsHtml = `
    <button class="coc-act-pill" onclick="showSelectedBuildingInfo()">
      <span style="font-size:16px;">ℹ️</span>
      <span>Info</span>
    </button>
    <button class="coc-act-pill" onclick="startMoveSelectedBuilding()">
      <span style="font-size:16px;">✥</span>
      <span>Pindah</span>
    </button>
  `;

  if (b.type === "town_hall") {
    const thLvl = Math.max(1, Math.min(8, b.level || 1));
    const cost = TOWNHALL_LEVELS[thLvl - 1]?.upgradeCost || 0;
    buttonsHtml += `
      <button class="coc-act-pill gold" onclick="openTownHall()">
        <span style="font-size:16px;">⬆️</span>
        <span>${thLvl < 8 ? `Tingkatkan (${cost}🪙)` : "Maksimal"}</span>
      </button>
    `;
  } else if (b.type === "barracks" || b.type === "army_camp") {
    buttonsHtml += `
      <button class="coc-act-pill gold" onclick="openBarracks()">
        <span style="font-size:16px;">⚔️</span>
        <span>Latih Pasukan</span>
      </button>
    `;
  } else if (b.type === "gold_mine" || b.type === "elixir_collector" || b.type === "dark_storage") {
    buttonsHtml += `
      <button class="coc-act-pill gold" onclick="collectResources()">
        <span style="font-size:16px;">💰</span>
        <span>Panen</span>
      </button>
    `;
  } else {
    buttonsHtml += `
      <button class="coc-act-pill gold" onclick="openUpgradeDrawer()">
        <span style="font-size:16px;">📋</span>
        <span>Peningkatan</span>
      </button>
    `;
  }

  buttonsHtml += `
    <button class="coc-act-pill" style="min-width:36px; background:#b71c1c;" onclick="deselectBuildingOnMap()">
      <span style="font-size:14px;">✕</span>
      <span>Tutup</span>
    </button>
  `;

  bar.innerHTML = buttonsHtml;
  bar.classList.remove("hidden");
}

window.deselectBuildingOnMap = function () {
  selectBuildingOnMap(null);
};

window.showSelectedBuildingInfo = function () {
  const b = game.selectedVillageBuilding;
  if (!b) return;
  spawnFloatingText(b.gx + 0.5, b.gy + 0.3, `❤️ HP ${b.hp}/${b.maxHp}`, "#90ee90");
};

window.startMoveSelectedBuilding = function () {
  const b = game.selectedVillageBuilding;
  if (!b) return;
  game.movingBuilding = b;
  const banner = document.getElementById("coc-place-banner");
  const label = document.getElementById("coc-place-label");
  const info = BUILDING_INFO[b.type] || { name: b.type };
  if (label) label.textContent = `Ketuk petak tanah kosong untuk memindahkan ${info.name}`;
  if (banner) banner.classList.remove("hidden");
};

window.renameVillage = function () {
  const next = prompt("Masukkan nama desamu:", game.villageName);
  if (next && next.trim()) {
    game.villageName = next.trim().slice(0, 18).toUpperCase();
    localStorage.setItem("coc_village_name", game.villageName);
    const el = document.getElementById("coc-village-title");
    if (el) el.textContent = game.villageName;
  }
};

// ==========================================
// 3. PANEL SAMPING KANAN: BANGUNAN DAN PENINGKATAN
// ==========================================
window.openUpgradeDrawer = function () {
  SoundFX.init();
  renderUpgradeDrawer();
  document.getElementById("coc-right-drawer").classList.remove("hidden");
};

window.closeUpgradeDrawer = function () {
  document.getElementById("coc-right-drawer").classList.add("hidden");
};

function renderUpgradeDrawer() {
  const body = document.getElementById("coc-upgrade-drawer-body");
  if (!body) return;

  const th = game.buildings.find(b => b.type === "town_hall");
  const thLvl = Math.max(1, Math.min(8, (th && th.level) || 1));
  const thIdx = thLvl - 1;
  const thInfo = TOWNHALL_LEVELS[thIdx];

  let html = `<div style="font-size:11px; font-weight:900; color:#ffd54f; margin-bottom:6px; text-transform:uppercase;">Saran Peningkatan</div>`;

  if (thLvl < 8) {
    html += `
      <div class="coc-drawer-item" onclick="closeUpgradeDrawer(); openTownHall();">
        <div>
          <div style="font-weight:900; font-size:12px; color:#fff;">🏛️ Balai Kota ➔ Lv.${thLvl + 1}</div>
          <div style="font-size:10px; color:#90ee90;">Buka evolusi & bangunan baru</div>
        </div>
        <div style="font-weight:900; font-size:12px; color:#ffd54f;">${thInfo.upgradeCost} 🪙</div>
      </div>
    `;
  }

  Object.keys(BUILDING_INFO).forEach(type => {
    if (type === "town_hall" || type === "wall") return;
    const info = BUILDING_INFO[type];
    const maxA = info.maxPerTh ? info.maxPerTh[thIdx] : 1;
    const built = game.buildings.filter(b => b.type === type).length;
    const rem = maxA - built;
    if (rem > 0) {
      html += `
        <div class="coc-drawer-item" onclick="closeUpgradeDrawer(); quickPickFromDrawer('${type}');">
          <div>
            <div style="font-weight:900; font-size:12px; color:#fff;">${info.name} x${rem}</div>
            <div style="font-size:10px; color:#80cbc4;">Bangunan Baru Tersedia</div>
          </div>
          <div style="font-weight:900; font-size:12px; color:#ffd54f;">${info.cost} 🪙</div>
        </div>
      `;
    }
  });

  html += `<div style="font-size:11px; font-weight:900; color:#ffe082; margin:10px 0 6px; text-transform:uppercase;">Bangunan Terpasang (${game.buildings.length})</div>`;

  game.buildings.forEach((b, idx) => {
    const info = BUILDING_INFO[b.type] || { name: b.type };
    html += `
      <div class="coc-drawer-item" onclick="focusBuildingOnMap(${idx})">
        <div>
          <div style="font-weight:800; font-size:12px;">${info.name}</div>
          <div style="font-size:10px; color:#d7ccc8;">Level ${b.level || 1} • HP ${b.hp}</div>
        </div>
        <span style="font-size:11px; color:#90ee90; font-weight:bold;">Pilih ➔</span>
      </div>
    `;
  });

  body.innerHTML = html;
}

window.quickPickFromDrawer = function (type) {
  const info = BUILDING_INFO[type];
  if (!info || game.gold < info.cost) {
    alert(`Gold belum cukup! Butuh ${info ? info.cost : 0} Gold.`);
    return;
  }
  game.selectedBuildingType = type;
  const banner = document.getElementById("coc-place-banner");
  const label = document.getElementById("coc-place-label");
  if (label) label.textContent = `Ketuk rumput hijau untuk pasang ${info.name} (${info.cost} 🪙)`;
  if (banner) banner.classList.remove("hidden");
};

window.focusBuildingOnMap = function (idx) {
  const b = game.buildings[idx];
  if (!b) return;
  closeUpgradeDrawer();
  selectBuildingOnMap(b);
};

// ==========================================
// 4. HALAMAN PERTEMPURAN / CARI LAWAN
// ==========================================
window.handleTempurButton = function () {
  if (game.raidMode) {
    window.toggleRaidMode();
  } else {
    window.openBattleMenu();
  }
};

window.openBattleMenu = function () {
  SoundFX.init();
  selectBuildingOnMap(null);
  document.getElementById("coc-battle-drawer").classList.remove("hidden");
};

window.closeBattleMenu = function () {
  document.getElementById("coc-battle-drawer").classList.add("hidden");
};

window.switchBattleTab = function (el) {
  document.querySelectorAll(".coc-battle-tab").forEach(t => t.classList.remove("active"));
  if (el) el.classList.add("active");
};

window.startMatchmakingRaid = function () {
  if (game.gold < 100) {
    alert("Butuh 100 Gold untuk mencari lawan tanding!");
    return;
  }
  game.gold -= 100;
  closeBattleMenu();
  window.toggleRaidMode();
  saveGame();
};

// ==========================================
// 5. TOKO BANGUNAN & BARAK KOMPOSISI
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
  selectBuildingOnMap(null);
  renderBuildShopItems();
  document.getElementById("coc-shop-modal").classList.remove("hidden");
};

window.closeBuildShop = function () {
  document.getElementById("coc-shop-modal").classList.add("hidden");
};

window.cancelBuildPlacement = function () {
  game.selectedBuildingType = null;
  game.movingBuilding = null;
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
        ? `<span style="background:#2e7d32; padding:2px 6px; border-radius:6px; font-size:10px;">✅ Terpasang (${builtCount}/${maxAllowed})</span>`
        : `<span style="background:#ef6c00; padding:2px 6px; border-radius:6px; font-size:10px;">Sisa ${remaining} (${builtCount}/${maxAllowed})</span>`);

    const iconFallback = {
      army_camp: "⛺", barracks: "🏰", gold_mine: "⛏️", elixir_collector: "🧪",
      gold_storage: "🪙", elixir_storage: "💧", dark_storage: "🌑",
      cannon: "💣", archer_tower: "🏹", dragon_tower: "🐉", wall: "🧱"
    }[type] || "🏗️";

    card.innerHTML = `
      <div style="font-weight:800; font-size:12px; color:#ffe082;">${info.name}</div>
      <div class="coc-card-preview" style="height:54px; display:flex; align-items:center; justify-content:center; margin:4px 0;">
        <span style="font-size:28px;">${iconFallback}</span>
      </div>
      ${statusBadge}
      <div style="margin-top:6px; width:100%; padding:4px 0; border-radius:7px; font-weight:900; font-size:11px; background:${isFull ? "#37474f" : (canAfford ? "#f57f17" : "#b71c1c")};">
        ${isFull ? "MAKSIMAL" : `${info.cost} 🪙 Gold`}
      </div>
    `;

    const spriteCanvas = getBuildingSpritePreview(type, thLvl);
    if (spriteCanvas) {
      const box = card.querySelector(".coc-card-preview");
      box.innerHTML = "";
      const c = document.createElement("canvas");
      c.width = 54;
      c.height = 54;
      const r = Math.min(50 / spriteCanvas.width, 50 / spriteCanvas.height);
      const dw = spriteCanvas.width * r;
      const dh = spriteCanvas.height * r;
      c.getContext("2d").drawImage(spriteCanvas, (54 - dw) / 2, (54 - dh) / 2, dw, dh);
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
        if (label) label.textContent = `Ketuk rumput hijau untuk pasang ${info.name} (${info.cost} 🪙)`;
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

function renderBarracksComposition() {
  const capEl = document.getElementById("coc-barrack-cap");
  if (capEl) capEl.textContent = `${getCurrentArmyCount()} / ${getMaxCampCapacity()}`;

  const barbPrev = document.getElementById("prev-troop-barb");
  if (barbPrev) {
    const bctx = barbPrev.getContext("2d");
    bctx.clearRect(0, 0, 76, 76);
    const barbSheet = CUSTOM_TROOP_SHEETS.barbarian;
    const previewCell = barbSheet
      ? (barbSheet.idle.S || barbSheet.idle.SE || (barbSheet.idleList && barbSheet.idleList[0]))
      : null;
    if (previewCell) {
      bctx.drawImage(previewCell, 2, 2, 72, 72);
    } else {
      const img = getReadySprite("barbarian", "idle", "down");
      if (img) {
        const fw = img.naturalWidth / getStripFrameCount(img);
        bctx.drawImage(img, 0, 0, fw, img.naturalHeight, 8, 6, 60, 60);
      }
    }
  }

  const archPrev = document.getElementById("prev-troop-arch");
  if (archPrev) {
    const actx = archPrev.getContext("2d");
    actx.clearRect(0, 0, 76, 76);
    if (CUSTOM_TROOP_SHEETS.archer && CUSTOM_TROOP_SHEETS.archer.idle[0]) {
      actx.drawImage(CUSTOM_TROOP_SHEETS.archer.idle[0], 2, 2, 72, 72);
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
  if (thBadge) thBadge.textContent = `${thLvl}`;

  const campFill = document.getElementById("coc-camp-fill");
  if (campFill) {
    campFill.style.width = `${Math.min(100, (getCurrentArmyCount() / Math.max(1, getMaxCampCapacity())) * 100)}%`;
  }

  const isBusy = game.buildings.some(b => b.buildProgress !== undefined && b.buildProgress < 1);
  const bText = isBusy ? "0/1" : "1/1";
  ["coc-builder-status", "coc-builder-tag", "drawer-builder-count"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = bText;
  });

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
  if (shopModal && !shopModal.classList.contains("hidden")) renderBuildShopItems();
  const barrackModal = document.getElementById("barracks-modal");
  if (barrackModal && !barrackModal.classList.contains("hidden")) renderBarracksComposition();
};

// ==========================================
// 6. MODAL UPGRADE TOWN HALL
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
// 7. KONTROL BARAK, PANEN, SERANG, RESET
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
    msgEl.textContent = "⚠️ Bangun Barak terlebih dahulu lewat tombol 🔨 Bangun!";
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
  selectBuildingOnMap(null);

  const btn = document.getElementById("coc-btn-raid");
  const label = document.getElementById("coc-raid-label");
  const armyBtn = document.getElementById("coc-btn-army");
  const resetBtn = document.getElementById("coc-btn-reset");
  const bottomRight = document.getElementById("coc-bottom-right");
  const troopPanel = document.getElementById("troop-panel");

  if (game.raidMode) {
    SoundFX.play("deploy");
    if (label) label.textContent = "Pulang";
    if (btn) btn.classList.add("on");
    if (armyBtn) armyBtn.style.display = "none";
    if (resetBtn) resetBtn.style.display = "none";
    if (bottomRight) bottomRight.style.display = "none";
    if (troopPanel) troopPanel.classList.remove("hidden");
  } else {
    if (label) label.textContent = "Tempur";
    if (btn) btn.classList.remove("on");
    if (armyBtn) armyBtn.style.display = "flex";
    if (resetBtn) resetBtn.style.display = "flex";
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
      b.fireCooldown = 0;
    });
    saveGame();
  }
};

window.resetVillage = function () {
  if (game.raidMode) window.toggleRaidMode();
  selectBuildingOnMap(null);
  game.troops = [];
  game.projectiles = [];
  game.slashEffects = [];
  game.camera = { zoom: 1.0, offsetX: 0, offsetY: 0, initializedDrone: false };
  updateIsoMetrics();
  game.gold = 900;
  game.elixir = 700;
  game.darkElixir = 150;
  game.army = { barbarian: 4, archer: 2 };
  game.buildings = createInitialBuildings();
  saveGame();
};

// ==========================================
// 8. SIMULASI PERTARUNGAN & SINKRONISASI 8 ARAH
// ==========================================
function spawnBattleTroop(type, gx, gy) {
  const cx = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gx));
  const cy = Math.max(0.3, Math.min(GRID_SIZE - 0.3, gy));
  game.deployRings.push({ x: cx, y: cy, radius: 0.1, life: 22 });
  spawnParticles(cx, cy, "#fff59d", 8);
  SoundFX.play("deploy");

  const st = TROOP_STATS[type];
  const speedVar = 0.94 + Math.random() * 0.12;
  const deathMax = type === "archer" ? 58 : 48;

  game.troops.push({
    id: troopIdCounter++,
    type,
    x: cx,
    y: cy,
    hp: st.hp,
    maxHp: st.hp,
    speed: st.speed * speedVar,
    range: st.range,
    damage: st.damage,
    cooldown: 0,
    attackAnim: 0,
    attackMax: type === "archer" ? 36 : 32,
    currentAttackAnim: "attack1",
    hitFlash: 0,
    deathTimer: 0,
    deathMax,
    deathStarted: false,
    facing: 1,
    dir: "down",
    dir8: "S",
    aimTilt: 0,
    targetRef: null,
    pendingHit: null,
    pendingShot: null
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

function updateSimulation(frameCount, dtScale = 1) {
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
    if (b.fireCooldown > 0) b.fireCooldown = Math.max(0, b.fireCooldown - dtScale);

    if (b.hp > 0 && def && game.raidMode && game.troops.length > 0) {
      let nearest = null;
      let bestDist = def.range;
      game.troops.forEach(t => {
        if (t.hp <= 0) return;
        const d = Math.hypot(t.x - (b.gx + 0.5), t.y - (b.gy + 0.5));
        if (d < bestDist) { bestDist = d; nearest = t; }
      });

      if (nearest) {
        const cPos = gridToScreen(b.gx + 0.5, b.gy + 0.5);
        const tPos = gridToScreen(nearest.x, nearest.y);
        b.angle = Math.atan2(tPos.y - cPos.y, tPos.x - cPos.x);

        if ((b.fireCooldown || 0) <= 0) {
          b.fireCooldown = def.rate;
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
        const step = Math.min(dist, 0.045 * dtScale);
        bld.x += (dx / dist) * step;
        bld.y += (dy / dist) * step;
        const p1 = gridToScreen(bld.x, bld.y);
        const p2 = gridToScreen(bld.tx, bld.ty);
        if (Math.abs(p2.x - p1.x) > 0.5) bld.facing = (p2.x - p1.x) >= 0 ? 1 : -1;
      } else {
        bld.isWorking = true;
        bld.facing = -1;
        underConstruction.buildProgress = Math.min(1, underConstruction.buildProgress + 0.006 * dtScale);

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
        const step = Math.min(dist, 0.022 * dtScale);
        bld.x += (dx / dist) * step;
        bld.y += (dy / dist) * step;
        const p1 = gridToScreen(bld.x, bld.y);
        const p2 = gridToScreen(bld.tx, bld.ty);
        if (Math.abs(p2.x - p1.x) > 0.5) bld.facing = (p2.x - p1.x) >= 0 ? 1 : -1;
        bld.dir = getIsoDirection4(p2.x - p1.x, p2.y - p1.y);
      } else {
        bld.idleTimer = (bld.idleTimer === undefined ? 120 : bld.idleTimer) - dtScale;
        if (bld.idleTimer <= 0) {
          bld.tx = 5 + Math.random() * 6;
          bld.ty = 5 + Math.random() * 6;
          bld.idleTimer = 140 + Math.random() * 90;
        }
      }
    }
  }

  game.troops.forEach(t => {
    if (t.hp <= 0 && !t.deathStarted) {
      t.deathStarted = true;
      t.attackAnim = 0;
      t.pendingHit = null;
      t.pendingShot = null;
      t.deathMax = t.type === "archer" ? 58 : 48;
      t.deathTimer = t.deathMax;
      SoundFX.play("troop_die");
      spawnParticles(t.x, t.y, "#e040fb", 10);
    }
    if (t.deathTimer > 0) {
      t.deathTimer = Math.max(0, t.deathTimer - dtScale);
    }
  });
  game.troops = game.troops.filter(t => t.hp > 0 || t.deathTimer > 0);
  game.troops.sort((a, b) => (a.x + a.y) - (b.x + b.y));

  game.troops.forEach(t => {
    if (t.hp <= 0) return;
    if (t.cooldown > 0) t.cooldown = Math.max(0, t.cooldown - dtScale);
    if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dtScale);

    if (t.attackAnim > 0) {
      t.attackAnim = Math.max(0, t.attackAnim - dtScale);

      if (t.type === "barbarian" && t.pendingHit && t.attackAnim <= 14) {
        if (t.pendingHit.target && t.pendingHit.target.hp > 0) {
          SoundFX.play("sword");
          applyDamageToBuilding(t.pendingHit.target, t.pendingHit.damage, "#ffeb3b");
        }
        t.pendingHit = null;
      }

      if (t.type === "archer" && t.pendingShot && t.attackAnim <= 20) {
        if (t.pendingShot.targetBuilding && t.pendingShot.targetBuilding.hp > 0) {
          SoundFX.play("arrow");
          game.projectiles.push(t.pendingShot);
        }
        t.pendingShot = null;
      }
    }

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

      if (Math.hypot(sdx, sdy) > 2.0) {
        if (Math.abs(sdx) > 1.5) t.facing = sdx >= 0 ? 1 : -1;
        t.dir = getIsoDirection4(sdx, sdy);
        t.dir8 = getIsoDirection8(sdx, sdy);
      }
      t.aimTilt = Math.max(-0.35, Math.min(0.35, Math.atan2(sdy, Math.max(12, Math.abs(sdx)))));

      // Hanya bergerak jika sedang TIDAK mengayunkan serangan
      if (minDist > t.range && t.attackAnim <= 0) {
        const moveStep = Math.min(minDist - t.range * 0.96, t.speed * dtScale);
        if (moveStep > 0) {
          t.x += (dx / minDist) * moveStep;
          t.y += (dy / minDist) * moveStep;
        }
      } else if (minDist <= t.range && t.cooldown <= 0 && t.attackAnim <= 0) {
        const atkFrames = t.type === "archer" ? 36 : 32;
        t.cooldown = atkFrames + 4;
        t.attackAnim = atkFrames;
        t.attackMax = atkFrames;
        t.currentAttackAnim = (t.type === "barbarian" && Math.random() < 0.35) ? "attack2" : "attack1";

        if (t.type === "barbarian") {
          t.pendingHit = { target, damage: t.damage };
        } else {
          t.pendingShot = {
            type: "arrow",
            x: t.x + t.facing * 0.16,
            y: t.y - 0.06,
            tx: target.gx + 0.5,
            ty: target.gy + 0.5,
            targetBuilding: target,
            speed: 0.24,
            damage: t.damage
          };
        }
      }
    }
  });

  game.projectiles = game.projectiles.filter(p => {
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    const pStep = p.speed * dtScale;

    if (dist <= pStep) {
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
    p.x += (dx / dist) * pStep;
    p.y += (dy / dist) * pStep;
    return true;
  });
}

// ==========================================
// 9. KONTROL SENTUHAN: 1 JARI GESER & 2 JARI PINCH-ZOOM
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
  if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) {
    selectBuildingOnMap(null);
    return;
  }

  if (game.raidMode) {
    if ((game.army[game.selectedDeployType] || 0) > 0) {
      game.army[game.selectedDeployType]--;
      spawnBattleTroop(game.selectedDeployType, gx + 0.5, gy + 0.5);
      saveGame();
    }
    return;
  }

  if (game.movingBuilding) {
    const occupied = game.buildings.some(b => b !== game.movingBuilding && b.gx === gx && b.gy === gy);
    if (!occupied) {
      game.movingBuilding.gx = gx;
      game.movingBuilding.gy = gy;
      SoundFX.play("build");
      spawnParticles(gx + 0.5, gy + 0.5, "#ffd54f", 10);
      selectBuildingOnMap(game.movingBuilding);
      window.cancelBuildPlacement();
      saveGame();
    }
    return;
  }

  if (!game.selectedBuildingType) {
    const tapped = game.buildings.find(b => b.gx === gx && b.gy === gy);
    if (tapped) {
      game.builder.tx = tapped.gx + 0.85;
      game.builder.ty = tapped.gy + 0.85;
      selectBuildingOnMap(tapped);
    } else {
      selectBuildingOnMap(null);
    }
    return;
  }

  const occupied = game.buildings.some(b => b.gx === gx && b.gy === gy);
  const info = BUILDING_INFO[game.selectedBuildingType];
  const th = game.buildings.find(b => b.type === "town_hall");
  const curThLvl = (th && th.level) || 1;

  if (!occupied && info && game.gold >= info.cost) {
    game.gold -= info.cost;
    const scaledHp = Math.round(info.maxHp * (1 + (curThLvl - 1) * 0.25));
    const newB = {
      type: game.selectedBuildingType,
      level: curThLvl,
      gx, gy,
      hp: scaledHp,
      maxHp: scaledHp,
      angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false,
      fireCooldown: 0,
      buildProgress: 0.05
    };
    game.buildings.push(newB);
    game.builder.tx = gx + 0.95;
    game.builder.ty = gy + 0.95;
    SoundFX.play("build");
    game.deployRings.push({ x: gx + 0.5, y: gy + 0.5, radius: 0.1, life: 20 });
    spawnParticles(gx + 0.5, gy + 0.5, "#ffffff", 10);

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
// 10. MULAI GAME
// ==========================================
let frameCount = 0;
let lastLoopTime = 0;

function loop(now) {
  const tNow = now || performance.now();
  const dtSec = lastLoopTime > 0 ? Math.min(0.05, Math.max(0.001, (tNow - lastLoopTime) / 1000)) : 1 / 60;
  lastLoopTime = tNow;
  const dtScale = dtSec * 60;

  frameCount++;
  updateSimulation(frameCount, dtScale);
  renderScene(frameCount);
  requestAnimationFrame(loop);
}

updateIsoMetrics();
updateHUD();
initFirebase();
requestAnimationFrame(loop);
