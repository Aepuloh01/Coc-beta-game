import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, createInitialBuildings, game } from "./config.js";

let db = null;
let userDocRef = null;
let isSyncingFromCloud = false;

export function getMaxCampCapacity() {
  const camps = game.buildings.filter(
    b => b.type === "army_camp" && b.hp > 0 && (b.buildProgress === undefined || b.buildProgress >= 1)
  );
  return Math.max(10, camps.length * 10);
}

export function getCurrentArmyCount() {
  return (game.army.barbarian || 0) + (game.army.archer || 0);
}

export function getStorageCapacities() {
  const th = game.buildings.find(b => b.type === "town_hall");
  const thLvl = (th && th.level) || 1;
  const ready = (type) => game.buildings.filter(
    b => b.type === type && b.hp > 0 && (b.buildProgress === undefined || b.buildProgress >= 1)
  ).length;

  return {
    gold: 1000 * thLvl + ready("gold_storage") * 1500 * thLvl,
    elixir: 1000 * thLvl + ready("elixir_storage") * 1500 * thLvl,
    dark: 250 * thLvl + ready("dark_storage") * 500 * thLvl
  };
}

export function updateHUD() {
  const caps = getStorageCapacities();
  if (game.darkElixir === undefined) game.darkElixir = 150;

  // Update bilah resource kanan atas bergaya CoC
  const gVal = document.getElementById("coc-gold-val");
  const eVal = document.getElementById("coc-elixir-val");
  const dVal = document.getElementById("coc-dark-val");
  const gFill = document.getElementById("coc-gold-fill");
  const eFill = document.getElementById("coc-elixir-fill");
  const dFill = document.getElementById("coc-dark-fill");

  if (gVal) gVal.textContent = `${Math.floor(game.gold)} / ${caps.gold}`;
  if (eVal) eVal.textContent = `${Math.floor(game.elixir)} / ${caps.elixir}`;
  if (dVal) dVal.textContent = `${Math.floor(game.darkElixir)} / ${caps.dark}`;

  if (gFill) gFill.style.width = `${Math.min(100, (game.gold / Math.max(1, caps.gold)) * 100)}%`;
  if (eFill) eFill.style.width = `${Math.min(100, (game.elixir / Math.max(1, caps.elixir)) * 100)}%`;
  if (dFill) dFill.style.width = `${Math.min(100, (game.darkElixir / Math.max(1, caps.dark)) * 100)}%`;

  // Update kapasitas pasukan & tombol serang
  const campText = document.getElementById("coc-camp-text");
  if (campText) campText.textContent = `${getCurrentArmyCount()} / ${getMaxCampCapacity()}`;

  const bCount = document.getElementById("deploy-barb-count");
  const aCount = document.getElementById("deploy-arch-count");
  if (bCount) bCount.textContent = game.army.barbarian || 0;
  if (aCount) aCount.textContent = game.army.archer || 0;

  if (typeof window.refreshCocPanels === "function") {
    window.refreshCocPanels();
  }
}

export async function saveGame() {
  updateHUD();
  if (isSyncingFromCloud) return;

  const payload = {
    gold: game.gold,
    elixir: game.elixir,
    darkElixir: game.darkElixir || 0,
    army: game.army,
    buildings: game.buildings.map(b => ({
      type: b.type,
      level: b.level || 1,
      gx: b.gx,
      gy: b.gy,
      hp: b.maxHp,
      maxHp: b.maxHp,
      buildProgress: b.buildProgress === undefined ? 1 : b.buildProgress
    })),
    updatedAt: Date.now()
  };

  localStorage.setItem("coc_beta_village", JSON.stringify(payload));
  if (userDocRef) {
    try {
      await setDoc(userDocRef, payload, { merge: true });
    } catch (e) {}
  }
}

function loadLocalSave() {
  const raw = localStorage.getItem("coc_beta_village");
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (typeof data.gold === "number") game.gold = data.gold;
    if (typeof data.elixir === "number") game.elixir = data.elixir;
    if (typeof data.darkElixir === "number") game.darkElixir = data.darkElixir;
    if (data.army) game.army = { barbarian: data.army.barbarian || 0, archer: data.army.archer || 0 };
    if (Array.isArray(data.buildings) && data.buildings.length > 0) {
      game.buildings = data.buildings.map(b => ({
        ...b,
        level: b.level || 1,
        hp: b.maxHp,
        angle: 0,
        hitFlash: 0,
        shake: 0,
        recoil: 0,
        destroyed: false,
        buildProgress: b.buildProgress === undefined ? 1 : b.buildProgress
      }));
    }
  } catch (e) {}
}

export function initFirebase() {
  const statusEl = document.getElementById("coc-net-status");
  loadLocalSave();
  updateHUD();

  try {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    db = getFirestore(app);

    signInAnonymously(auth).catch(() => {
      if (statusEl) statusEl.textContent = "🟠 Offline";
    });

    onAuthStateChanged(auth, (user) => {
      if (!user) return;
      if (statusEl) statusEl.textContent = "🟢 Online";
      userDocRef = doc(db, "villages", user.uid);

      onSnapshot(userDocRef, (snap) => {
        if (!snap.exists()) {
          saveGame();
          return;
        }
        if (game.raidMode) return;
        const data = snap.data();
        isSyncingFromCloud = true;
        if (typeof data.gold === "number") game.gold = data.gold;
        if (typeof data.elixir === "number") game.elixir = data.elixir;
        if (typeof data.darkElixir === "number") game.darkElixir = data.darkElixir;
        if (data.army) game.army = { barbarian: data.army.barbarian || 0, archer: data.army.archer || 0 };
        if (Array.isArray(data.buildings) && data.buildings.length > 0) {
          game.buildings = data.buildings.map(b => ({
            ...b,
            level: b.level || 1,
            hp: b.maxHp,
            angle: 0,
            hitFlash: 0,
            shake: 0,
            recoil: 0,
            destroyed: false,
            buildProgress: b.buildProgress === undefined ? 1 : b.buildProgress
          }));
        } else {
          game.buildings = createInitialBuildings();
        }
        updateHUD();
        isSyncingFromCloud = false;
      });
    });
  } catch (err) {
    if (statusEl) statusEl.textContent = "🟠 Lokal";
  }
}
