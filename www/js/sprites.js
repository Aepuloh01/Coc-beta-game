export const SPRITE_SCALE = {
  barbarian: 1.95,
  archerLpc: 1.00
};

export const UNIT_FOLDERS = ["barbarian", "archer"];
export const ANIM_STATES = ["idle", "run", "attack1", "attack2"];
export const ANIM_DIRS = ["down", "left", "right", "up"];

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
// PELACAK KESIAPAN ASET AGAR TIDAK FLASH TAMPILAN LAMA
// ==========================================
export let ASSETS_READY = false;
let pendingCriticalLoads = 0;

function trackCriticalLoad(doneCallback) {
  pendingCriticalLoads++;
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pendingCriticalLoads = Math.max(0, pendingCriticalLoads - 1);
    if (pendingCriticalLoads === 0) ASSETS_READY = true;
    if (doneCallback) doneCallback();
  };
}

// Pengaman maksimal 1.5 detik agar game tidak pernah macet di layar loading
setTimeout(() => { ASSETS_READY = true; }, 1500);

function loadImageCandidates(candidates, onSuccess, isCritical = false) {
  const finishLoad = isCritical ? trackCriticalLoad() : null;
  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) {
      if (finishLoad) finishLoad();
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) {
        onSuccess(img);
        if (finishLoad) finishLoad();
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
}

// ==========================================
// PEMUAT LATAR DESA
// ==========================================
export let VILLAGE_BG_IMG = null;

loadImageCandidates([
  "assets/village_bg.jpg",
  "assets/village_bg.png",
  "assets/bg.jpg",
  "assets/bg.png"
], (img) => {
  VILLAGE_BG_IMG = img;
}, true);

// ==========================================
// FUNGSI EKSTRAK SPRITE LATAR HITAM + HAPUS LABEL TEKS & PIL MERAH
// ==========================================
function extractBlackBgSprite(img, u1, v1, u2, v2) {
  const W = img.naturalWidth || img.width;
  const H = img.naturalHeight || img.height;
  const sx = Math.max(0, Math.round(u1 * W));
  const sy = Math.max(0, Math.round(v1 * H));
  const sw = Math.max(8, Math.min(W - sx, Math.round((u2 - u1) * W)));
  const sh = Math.max(8, Math.min(H - sy, Math.round((v2 - v1) * H)));

  const rawCanvas = document.createElement("canvas");
  rawCanvas.width = sw;
  rawCanvas.height = sh;
  const rctx = rawCanvas.getContext("2d");
  rctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = rctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const totalPx = sw * sh;

  // 1. Hapus latar hitam dengan tepi anti-alias halus
  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    const maxC = Math.max(data[i], data[i + 1], data[i + 2]);
    if (maxC < 20) {
      data[i + 3] = 0;
    } else if (maxC < 38) {
      data[i + 3] = Math.round(((maxC - 20) / 18) * 255);
    }
  }

  // 2. Deteksi komponen terpisah & hanya pertahankan bangunan utama
  const compId = new Int32Array(totalPx);
  const compSizes = [0];
  const compMaxY = [0];
  const queue = new Int32Array(totalPx);
  let largestCid = 0;
  let largestSize = 0;

  for (let p = 0; p < totalPx; p++) {
    if (data[p * 4 + 3] > 35 && compId[p] === 0) {
      const id = compSizes.length;
      let head = 0, tail = 0, maxY = 0;
      compId[p] = id;
      queue[tail++] = p;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % sw;
        const cy = (cur - cx) / sw;
        if (cy > maxY) maxY = cy;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= sh) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            if (nx < 0 || nx >= sw) continue;
            const np = ny * sw + nx;
            if (compId[np] === 0 && data[np * 4 + 3] > 35) {
              compId[np] = id;
              queue[tail++] = np;
            }
          }
        }
      }
      compSizes.push(tail);
      compMaxY.push(maxY);
      if (tail > largestSize) {
        largestSize = tail;
        largestCid = id;
      }
    }
  }

  const mainBottomY = compMaxY[largestCid] || sh;
  let minX = sw, minY = sh, maxX = 0, maxY = 0;

  for (let p = 0; p < totalPx; p++) {
    const cid = compId[p];
    if (cid > 0 && cid !== largestCid) {
      // Buang label teks/pil merah di bagian bawah serta objek terpisah kecil
      const isBelowMain = compMaxY[cid] > mainBottomY - 4;
      const isTooSmall = compSizes[cid] < largestSize * 0.35;
      if (isBelowMain || isTooSmall) {
        data[p * 4 + 3] = 0;
      }
    }
    if (data[p * 4 + 3] > 20) {
      const px = p % sw;
      const py = (p - px) / sw;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
  }

  rctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) return null;
  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const cleanCanvas = document.createElement("canvas");
  cleanCanvas.width = trimW;
  cleanCanvas.height = trimH;
  cleanCanvas.getContext("2d").drawImage(rawCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
  return cleanCanvas;
}

// ==========================================
// 1. PENYIMPANAN GOLD, ELIXIR, DARK ELIXIR (8 LEVEL)
// ==========================================
export const BUILDING_LEVEL_SPRITES = {
  gold_storage: [],
  elixir_storage: [],
  dark_storage: [],
  archer_tower: [],
  dragon_tower: [],
  cannon: [],
  barracks: []
};

loadImageCandidates(["assets/storages.png", "assets/storages.jpg", "assets/storage.png", "assets/storage.jpg"], (img) => {
  const rowRanges = [
    { key: "gold_storage",   v1: 0.075, v2: 0.315 },
    { key: "elixir_storage", v1: 0.390, v2: 0.630 },
    { key: "dark_storage",   v1: 0.715, v2: 0.950 }
  ];
  rowRanges.forEach(r => {
    for (let col = 0; col < 8; col++) {
      const u1 = col / 8 + 0.004;
      const u2 = (col + 1) / 8 - 0.004;
      BUILDING_LEVEL_SPRITES[r.key][col] = extractBlackBgSprite(img, u1, r.v1, u2, r.v2);
    }
  });
}, true);

// ==========================================
// 2. ARCHER TOWER (8 TINGKAT EVOLUSI)
// ==========================================
loadImageCandidates(["assets/archer_tower.png", "assets/archer_tower.jpg", "assets/archertower.png"], (img) => {
  const boxes = [
    [0.02, 0.02, 0.17, 0.33],
    [0.18, 0.02, 0.34, 0.33],
    [0.35, 0.02, 0.51, 0.33],
    [0.52, 0.01, 0.68, 0.33],
    [0.69, 0.02, 0.84, 0.36],
    [0.02, 0.33, 0.18, 0.62],
    [0.20, 0.55, 0.40, 0.98],
    [0.79, 0.49, 0.99, 0.98]
  ];
  boxes.forEach((b, idx) => {
    BUILDING_LEVEL_SPRITES.archer_tower[idx] = extractBlackBgSprite(img, b[0], b[1], b[2], b[3]);
  });
}, true);

// ==========================================
// 3. DRAGON TOWER (8 TINGKAT EVOLUSI)
// ==========================================
loadImageCandidates(["assets/dragon_tower.png", "assets/dragon_tower.jpg", "assets/dragontower.png"], (img) => {
  const boxes = [
    [0.010, 0.04, 0.145, 0.39],
    [0.145, 0.03, 0.285, 0.39],
    [0.285, 0.03, 0.430, 0.39],
    [0.430, 0.03, 0.575, 0.39],
    [0.715, 0.03, 0.855, 0.39],
    [0.855, 0.02, 0.995, 0.39],
    [0.550, 0.41, 0.760, 0.98],
    [0.760, 0.39, 0.995, 0.98]
  ];
  boxes.forEach((b, idx) => {
    BUILDING_LEVEL_SPRITES.dragon_tower[idx] = extractBlackBgSprite(img, b[0], b[1], b[2], b[3]);
  });
}, true);

// ==========================================
// 4. CANNON (8 TINGKAT EVOLUSI)
// ==========================================
loadImageCandidates(["assets/cannon.png", "assets/cannon.jpg", "assets/cannons.png"], (img) => {
  const boxes = [
    [0.010, 0.08, 0.175, 0.48],
    [0.175, 0.08, 0.340, 0.48],
    [0.340, 0.08, 0.505, 0.48],
    [0.505, 0.08, 0.670, 0.48],
    [0.670, 0.08, 0.835, 0.48],
    [0.175, 0.52, 0.340, 0.93],
    [0.670, 0.52, 0.835, 0.93],
    [0.835, 0.52, 0.995, 0.93]
  ];
  boxes.forEach((b, idx) => {
    BUILDING_LEVEL_SPRITES.cannon[idx] = extractBlackBgSprite(img, b[0], b[1], b[2], b[3]);
  });
}, true);

// ==========================================
// 5. BARRACKS (8 TINGKAT EVOLUSI)
// ==========================================
loadImageCandidates(["assets/barracks.png", "assets/barracks.jpg", "assets/barrack.png"], (img) => {
  for (let idx = 0; idx < 8; idx++) {
    const row = Math.floor(idx / 4);
    const col = idx % 4;
    const u1 = col * 0.25 + 0.01;
    const u2 = (col + 1) * 0.25 - 0.01;
    const v1 = row * 0.50 + 0.02;
    const v2 = (row + 1) * 0.50 - 0.02;
    BUILDING_LEVEL_SPRITES.barracks[idx] = extractBlackBgSprite(img, u1, v1, u2, v2);
  }
}, true);

// ==========================================
// PEMOTONG OTOMATIS TOWN HALL LEVEL 1 - 8
// ==========================================
export const TOWNHALL_SPRITES = [];

function sliceTownHallLevels(img) {
  try {
    const W = img.naturalWidth || img.width;
    const H = img.naturalHeight || img.height;
    if (!W || !H) return;

    const colW = W / 4;
    const rowH = H / 2;

    for (let idx = 0; idx < 8; idx++) {
      const row = Math.floor(idx / 4);
      const col = idx % 4;

      const padLeft = (col === 0 || col === 1) ? W * 0.018 : W * 0.004;
      const padRight = (col === 0 || col === 3) ? W * 0.018 : W * 0.004;
      const padTop = H * 0.025;
      const padBot = H * 0.025;

      const sx = Math.round(col * colW + padLeft);
      const sy = Math.round(row * rowH + padTop);
      const sw = Math.max(10, Math.round(colW - padLeft - padRight));
      const sh = Math.max(10, Math.round(rowH - padTop - padBot));

      const rawCanvas = document.createElement("canvas");
      rawCanvas.width = sw;
      rawCanvas.height = sh;
      const rctx = rawCanvas.getContext("2d");
      rctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const imgData = rctx.getImageData(0, 0, sw, sh);
      const data = imgData.data;
      const visited = new Uint8Array(sw * sh);
      const queue = new Int32Array(sw * sh);
      let head = 0;
      let tail = 0;

      const isWhiteBg = (p) => {
        const i = p * 4;
        return data[i] > 232 && data[i + 1] > 232 && data[i + 2] > 232;
      };

      for (let x = 0; x < sw; x++) {
        const topP = x;
        const botP = (sh - 1) * sw + x;
        if (isWhiteBg(topP) && !visited[topP]) { visited[topP] = 1; queue[tail++] = topP; }
        if (isWhiteBg(botP) && !visited[botP]) { visited[botP] = 1; queue[tail++] = botP; }
      }
      for (let y = 0; y < sh; y++) {
        const leftP = y * sw;
        const rightP = y * sw + (sw - 1);
        if (isWhiteBg(leftP) && !visited[leftP]) { visited[leftP] = 1; queue[tail++] = leftP; }
        if (isWhiteBg(rightP) && !visited[rightP]) { visited[rightP] = 1; queue[tail++] = rightP; }
      }

      while (head < tail) {
        const p = queue[head++];
        data[p * 4 + 3] = 0;

        const px = p % sw;
        const py = (p - px) / sw;

        if (px > 0) {
          const n = p - 1;
          if (!visited[n] && isWhiteBg(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (px < sw - 1) {
          const n = p + 1;
          if (!visited[n] && isWhiteBg(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (py > 0) {
          const n = p - sw;
          if (!visited[n] && isWhiteBg(n)) { visited[n] = 1; queue[tail++] = n; }
        }
        if (py < sh - 1) {
          const n = p + sw;
          if (!visited[n] && isWhiteBg(n)) { visited[n] = 1; queue[tail++] = n; }
        }
      }

      rctx.putImageData(imgData, 0, 0);

      let minX = sw, minY = sh, maxX = 0, maxY = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (data[(y * sw + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX > minX && maxY > minY) {
        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const cleanCanvas = document.createElement("canvas");
        cleanCanvas.width = trimW;
        cleanCanvas.height = trimH;
        const cctx = cleanCanvas.getContext("2d");
        cctx.drawImage(rawCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        TOWNHALL_SPRITES[idx] = cleanCanvas;
      }
    }
  } catch (e) {}
}

loadImageCandidates([
  "assets/townhall_levels.jpg",
  "assets/townhall_levels.png",
  "assets/townhall/levels.jpg",
  "assets/townhall/levels.png",
  "assets/townhall.jpg",
  "assets/townhall.png"
], sliceTownHallLevels, true);

// ==========================================
// PEMOTONG OTOMATIS UNIVERSAL LPC ARCHER
// ==========================================
export let ARCHER_LPC_ANIMS = null;

function buildLpcArcherAnimations(img) {
  try {
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH || origH <= origW * 1.25) return;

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
  } catch (e) {}
}

loadImageCandidates([
  "assets/archer/archer_sheet.png",
  "assets/barbarian/archer/archer_sheet.png",
  "assets/archer/archer.png",
  "assets/barbarian/archer/archer.png",
  "assets/archer_sheet.png",
  "assets/archer.png"
], buildLpcArcherAnimations, false);

export function getReadySprite(unit, anim, dir) {
  const unitSet = UNIT_SPRITES[unit];
  if (!unitSet) return null;

  const fallbacks = [anim];
  if (anim === "attack2") fallbacks.push("attack1");
  if (anim === "idle") fallbacks.push("run");

  for (const stateName of fallbacks) {
    const img = unitSet[stateName] && unitSet[stateName][dir];
    if (img && img.complete && img.naturalWidth > 0) return img;
  }
  return null;
}

export function getIsoDirection4(dxScreen, dyScreen) {
  if (Math.abs(dxScreen) >= Math.abs(dyScreen)) {
    return dxScreen >= 0 ? "right" : "left";
  }
  return dyScreen >= 0 ? "down" : "up";
}
