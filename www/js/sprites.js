// Ubah angka di bawah ini jika ingin mengatur besar/kecil ukuran karakter di peta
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
// PEMUAT LATAR DESA AIR TERJUN & PELANGI
// ==========================================
export let VILLAGE_BG_IMG = null;

(function loadVillageBackground() {
  const candidates = [
    "assets/village_bg.jpg",
    "assets/village_bg.png",
    "assets/bg.jpg",
    "assets/bg.png"
  ];

  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) VILLAGE_BG_IMG = img;
      else { idx++; tryNext(); }
    };
    img.onerror = () => { idx++; tryNext(); };
    img.src = candidates[idx];
  }
  tryNext();
})();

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
  } catch (e) {
    console.warn("Gagal memproses gambar Town Hall:", e);
  }
}

(function loadTownHallSheet() {
  const candidates = [
    "assets/townhall_levels.jpg",
    "assets/townhall_levels.png",
    "assets/townhall/levels.jpg",
    "assets/townhall/levels.png",
    "assets/townhall.jpg",
    "assets/townhall.png"
  ];

  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) sliceTownHallLevels(img);
      else { idx++; tryNext(); }
    };
    img.onerror = () => { idx++; tryNext(); };
    img.src = candidates[idx];
  }
  tryNext();
})();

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
      if (img.naturalWidth > 0) buildLpcArcherAnimations(img);
      else { idx++; tryNext(); }
    };
    img.onerror = () => { idx++; tryNext(); };
    img.src = candidates[idx];
  }
  tryNext();
})();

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
