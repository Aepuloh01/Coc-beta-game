import { firebaseConfig, game } from "./config.js";

let firestoreSetDoc = null;
let userId = null;

export function getMaxCampCapacity() {
  const camps = game.buildings.filter(b => b.type === "army_camp" && b.hp > 0).length;
  return 10 + camps * 15;
}

export function getCurrentArmyCount() {
  return (game.army.barbarian || 0) + (game.army.archer || 0);
}

export function updateHUD() {
  document.getElementById("gold-val").textContent = game.gold;
  document.getElementById("elixir-val").textContent = game.elixir;
  document.getElementById("camp-count").textContent = `${getCurrentArmyCount()}/${getMaxCampCapacity()}`;
  document.getElementById("avail-barb").textContent = game.army.barbarian || 0;
  document.getElementById("avail-arch").textContent = game.army.archer || 0;
  document.getElementById("modal-barb").textContent = game.army.barbarian || 0;
  document.getElementById("modal-arch").textContent = game.army.archer || 0;
}

export async function saveGame() {
  updateHUD();
  if (!firestoreSetDoc || !userId) return;
  try {
    const cleanBuildings = game.buildings.map(({ type, level, gx, gy, hp, maxHp, angle }) => ({
      type,
      level: level || 1,
      gx,
      gy,
      hp,
      maxHp,
      angle: angle || 0
    }));
    await firestoreSetDoc(userId, {
      gold: game.gold,
      elixir: game.elixir,
      army: game.army,
      buildings: cleanBuildings
    });
  } catch (e) {
    console.error(e);
  }
}

export async function initFirebase() {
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
          if (typeof b.level !== "number") b.level = 1;
          b.hitFlash = 0;
          b.shake = 0;
          b.recoil = 0;
          b.destroyed = false;
          b.buildProgress = 1;
        });
        game.gold = loaded.gold ?? 800;
        game.elixir = loaded.elixir ?? 600;
        game.army = loaded.army || { barbarian: 4, archer: 2 };
        game.buildings = loaded.buildings;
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
