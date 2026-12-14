import { GRID_SIZE, BUILDING_INFO, TROOP_STATS, createInitialBuildings, game } from "./config.js";
import { SoundFX } from "./audio.js";
import { getIsoDirection4 } from "./sprites.js";
import { getMaxCampCapacity, getCurrentArmyCount, updateHUD, saveGame, initFirebase } from "./firebase.js";
import { canvas, updateIsoMetrics, gridToScreen, screenToGrid, spawnParticles, spawnFloatingText, renderScene } from "./renderer.js";

let troopIdCounter = 1;
let pointerState = { down: false, startX: 0, startY: 0, lastX: 0, lastY: 0, dragged: false };

// ==========================================
// TOMBOL & MENU ANTARMUKA (UI)
// ==========================================
window.changeZoom = function (delta) {
  SoundFX.init();
  game.camera.zoom = Math.max(0.85, Math.min(2.6, game.camera.zoom + delta));
  updateIsoMetrics();
};

window.selectBuild = function (type) {
  SoundFX.init();
  game.selectedBuildingType = game.selectedBuildingType === type ? null : type;
  document.querySelectorAll("#build-panel button").forEach(b => b.classList.remove("active"));
  const mapBtn = {
    army_camp: "btn-camp",
    barracks: "btn-barracks",
    gold_mine: "btn-mine",
    elixir_collector: "btn-collector",
    cannon: "btn-cannon",
    wall: "btn-wall"
  };
  if (game.selectedBuildingType && mapBtn[game.selectedBuildingType]) {
    document.getElementById(mapBtn[game.selectedBuildingType]).classList.add("active");
  }
};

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
    msgEl.textContent = "⚠️ Army Camp penuh! Bangun Army Camp baru untuk menambah kapasitas.";
    msgEl.style.color = "#ffd700";
    return;
  }
  const cost = TROOP_STATS[type].cost;
  if (game.elixir < cost) {
    msgEl.textContent = "⚠️ Elixir tidak cukup! Panen Kolektor Elixir dulu.";
    msgEl.style.color = "#ff8a80";
    return;
  }

  game.elixir -= cost;
  game.army[type] = (game.army[type] || 0) + 1;
  SoundFX.play("train");
  msgEl.textContent = `✅ 1 ${type.toUpperCase()} selesai dilatih dan masuk ke Army Camp!`;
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
  let g = 0, e = 0;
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
  });
  if (g > 0 || e > 0) SoundFX.play("collect");
  stateAddResources(g, e);
  saveGame();
};

function stateAddResources(g, e) {
  game.gold += g;
  game.elixir += e;
}

window.toggleRaidMode = function () {
  SoundFX.init();
  game.raidMode = !game.raidMode;
  game.selectedBuildingType = null;
  document.querySelectorAll("#build-panel button").forEach(b => b.classList.remove("active"));

  const btn = document.getElementById("btn-raid");
  const buildPanel = document.getElementById("build-panel");
  const troopPanel = document.getElementById("troop-panel");
  const villageActions = document.getElementById("village-actions");

  if (game.raidMode) {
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
  game.camera = { zoom: 1.45, offsetX: 0, offsetY: 0 };
  updateIsoMetrics();
  game.gold = 800;
  game.elixir = 600;
  game.army = { barbarian: 4, archer: 2 };
  game.buildings = createInitialBuildings();
  saveGame();
};

// ==========================================
// LOGIKA PERTARUNGAN & AI PASUKAN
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
  // Cannon bertahan saat mode serang
  game.buildings.forEach(b => {
    if (b.hp > 0 && b.type === "cannon" && game.raidMode && game.troops.length > 0) {
      let nearest = null;
      let bestDist = 5.0;
      game.troops.forEach(t => {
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
          game.projectiles.push({
            type: "cannonball",
            x: b.gx + 0.5, y: b.gy + 0.5,
            tx: nearest.x, ty: nearest.y,
            targetTroop: nearest, speed: 0.16, damage: 30
          });
        }
      }
    }
  });

  // Pergerakan & aksi memalu Builder saat membangun bangunan baru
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
        bld.facing = -1; // Menghadap ke bangunan
        underConstruction.buildProgress = Math.min(1, underConstruction.buildProgress + 0.005);

        if (frameCount % 16 === 0) {
          spawnParticles(underConstruction.gx + 0.5, underConstruction.gy + 0.5, "#ffd54f", 4);
        }
        if (frameCount % 34 === 0) {
          SoundFX.play("build");
        }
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

  // Pasukan gugur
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

  // AI gerak & serang tiap pasukan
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

  // Pergerakan proyektil panah & meriam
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
// KONTROL SENTUH LAYAR (GESER & KETUK)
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
    if (Math.hypot(sx - pointerState.startX, sy - pointerState.startY) > 10) {
      pointerState.dragged = true;
      game.camera.offsetX += sx - pointerState.lastX;
      game.camera.offsetY += sy - pointerState.lastY;
      updateIsoMetrics();
    }
    pointerState.lastX = sx;
    pointerState.lastY = sy;
    return;
  }

  const pos = screenToGrid(sx, sy);
  game.hoverTile = (pos.gx >= 0 && pos.gy >= 0 && pos.gx < GRID_SIZE && pos.gy < GRID_SIZE) ? pos : null;
});

canvas.addEventListener("pointerup", (e) => {
  const wasDragged = pointerState.dragged;
  pointerState.down = false;
  if (wasDragged) return;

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

  if (!game.selectedBuildingType) {
    const tapped = game.buildings.find(b => b.gx === gx && b.gy === gy);
    if (tapped) {
      game.builder.tx = tapped.gx + 0.85;
      game.builder.ty = tapped.gy + 0.85;
      if (tapped.type === "barracks" || tapped.type === "army_camp") {
        window.openBarracks();
      }
    }
    return;
  }

  const occupied = game.buildings.some(b => b.gx === gx && b.gy === gy);
  const info = BUILDING_INFO[game.selectedBuildingType];
  if (!occupied && game.gold >= info.cost) {
    game.gold -= info.cost;
    game.buildings.push({
      type: game.selectedBuildingType,
      gx, gy,
      hp: info.maxHp,
      maxHp: info.maxHp,
      angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false,
      buildProgress: 0.05 // Mulai konstruksi dengan perancah kayu
    });
    game.builder.tx = gx + 0.95;
    game.builder.ty = gy + 0.95;
    SoundFX.play("build");
    game.deployRings.push({ x: gx + 0.5, y: gy + 0.5, radius: 0.1, life: 20 });
    spawnParticles(gx + 0.5, gy + 0.5, "#ffffff", 10);
    saveGame();
  }
});

// ==========================================
// MULAI GAME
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
