// ==========================================
// KONFIGURASI SKALA, MODE & PRESET
// ==========================================
export const SPRITE_SCALE = {
  barbarian: 0.88,
  archerLpc: 0.78
};

// Preset ukuran karakter & titik jangkar kaki (selaras dengan splitter.html v4.0)
export const SPRITE_MODE_PRESETS = {
  // Strip lama yang isinya hampir memenuhi sel (seperti output splitter lama)
  legacy_tight: {
    charFill: 0.88,
    footAnchorY: 0.925,
    smooth: true,
    scale: 1.0
  },
  // Preset Adventurer 4 arah (pixel art tajam, padding serangan lebar)
  adventurer_dir4: {
    charFill: 0.50,
    footAnchorY: 0.72,
    smooth: false,
    scale: 1.0
  },
  // Preset Archer Chibi 4 arah v4.0 (HD halus)
  chibi_dir4: {
    charFill: 0.56,
    footAnchorY: 0.76,
    smooth: true,
    scale: 1.0
  },
  // Preset CoC 5 -> 8 arah v4.0 (HD halus, sw/w/nw otomatis mirror)
  coc_dir5_iso: {
    charFill: 0.58,
    footAnchorY: 0.78,
    smooth: true,
    scale: 1.0
  },
  // Preset 8 arah penuh v4.0 (native sw/w/nw jika tersedia, fallback mirror)
  coc_dir8_full: {
    charFill: 0.58,
    footAnchorY: 0.78,
    smooth: true,
    scale: 1.0
  }
};

export const UNIT_FOLDERS = ["barbarian", "archer"];
export const ANIM_STATES = ["idle", "run", "attack1", "attack2", "die"];
export const ANIM_DIRS = ["down", "left", "right", "up"];
export const ANIM_DIRS_5 = ["n", "ne", "e", "se", "s"];
export const ANIM_DIRS_8 = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

const ANIM_FOLDER_MAP = {
  idle: "IDLE",
  run: "RUN",
  attack1: "ATTACK 1",
  attack2: "ATTACK 2",
  die: "DIE"
};

// Pengaturan per unit — cukup ubah di sini untuk pindah mode 4 arah <-> 5-8 arah
// Catatan: jika strip lama masih mepet tepi sel, ganti preset ke SPRITE_MODE_PRESETS.legacy_tight
export const UNIT_SPRITE_CONFIG = {
  barbarian: {
    mode: "auto",             // "auto" | "dir4" | "dir5" | "dir8"
    preferMode: "iso",        // saat mode="auto", utamakan "iso" (5/8 arah) atau "dir4"
    folderStyle: "standard",  // "standard" (assets/unit/anim/) | "adventurer" (assets/unit/Sprites/ATTACK 1/)
    loadLooseDir8: false,     // true jika ada PNG lepas *_sw/_w/_nw.png (agar bebas 404 jika belum ada)
    metricsByMode: {
      dir4: { ...SPRITE_MODE_PRESETS.chibi_dir4 },
      dir5: { ...SPRITE_MODE_PRESETS.coc_dir5_iso },
      dir8: { ...SPRITE_MODE_PRESETS.coc_dir8_full }
    },
    animOverrides: {
      // Contoh jika 1 aksi saja beda format:
      // attack1: { ...SPRITE_MODE_PRESETS.adventurer_dir4 }
    }
  },
  archer: {
    mode: "auto",             // "auto" | "dir4" | "dir5" | "dir8"
    preferMode: "iso",        // ubah ke "dir4" jika aset utama Archer sudah pakai 4 arah
    folderStyle: "standard",  // ubah ke "adventurer" jika pakai struktur Sprites/ATTACK 1/
    loadLooseDir8: false,
    metricsByMode: {
      dir4: { ...SPRITE_MODE_PRESETS.chibi_dir4 },
      dir5: { ...SPRITE_MODE_PRESETS.coc_dir5_iso },
      dir8: { ...SPRITE_MODE_PRESETS.coc_dir8_full }
    },
    animOverrides: {
      // Contoh jika attack1 Archer pakai format Adventurer pixel art:
      // attack1: { ...SPRITE_MODE_PRESETS.adventurer_dir4 }
    }
  }
};

// Peta 8 arah mata angin -> prioritas native 8 arah lalu 5 arah unik + auto-flip horizontal
const DIR8_TO_SOURCE = {
  N:  { key: "n",  flipX: false, fallback4: "up" },
  NE: { key: "ne", flipX: false, fallback4: "right" },
  E:  { key: "e",  flipX: false, fallback4: "right" },
  SE: { key: "se", flipX: false, fallback4: "right" },
  S:  { key: "s",  flipX: false, fallback4: "down" },
  SW: { key: "se", flipX: true,  fallback4: "left" },
  W:  { key: "e",  flipX: true,  fallback4: "left" },
  NW: { key: "ne", flipX: true,  fallback4: "left" }
};

// Urutan pencarian isometrik umum (native sw/w/nw dipakai dulu sebelum mirror)
const ISO_LOOKUP_ORDER = {
  N:  [{ key: "n",  flipX: false }],
  NE: [{ key: "ne", flipX: false }],
  E:  [{ key: "e",  flipX: false }],
  SE: [{ key: "se", flipX: false }],
  S:  [{ key: "s",  flipX: false }],
  SW: [{ key: "sw", flipX: false }, { key: "se", flipX: true }],
  W:  [{ key: "w",  flipX: false }, { key: "e",  flipX: true }],
  NW: [{ key: "nw", flipX: false }, { key: "ne", flipX: true }]
};

// Urutan fallback animasi die (native sw/w/nw dulu, lalu mirror se/ne/e)
const DIE_FALLBACK_ORDER = {
  N:  [{ key: "n",  flipX: false }, { key: "ne", flipX: false }, { key: "se", flipX: false }],
  NE: [{ key: "ne", flipX: false }, { key: "se", flipX: false }],
  E:  [{ key: "e",  flipX: false }, { key: "se", flipX: false }, { key: "ne", flipX: false }],
  SE: [{ key: "se", flipX: false }, { key: "ne", flipX: false }],
  S:  [{ key: "s",  flipX: false }, { key: "se", flipX: false }, { key: "ne", flipX: false }],
  SW: [{ key: "sw", flipX: false }, { key: "se", flipX: true  }, { key: "ne", flipX: true  }],
  W:  [{ key: "w",  flipX: false }, { key: "e",  flipX: true  }, { key: "se", flipX: true  }, { key: "ne", flipX: true  }],
  NW: [{ key: "nw", flipX: false }, { key: "ne", flipX: true  }, { key: "se", flipX: true  }]
};

const DIR4_FALLBACK_ORDER = {
  down:  [{ key: "down",  flipX: false }],
  up:    [{ key: "up",    flipX: false }],
  right: [{ key: "right", flipX: false }],
  left:  [{ key: "left",  flipX: false }, { key: "right", flipX: true }]
};

function isImgReady(img) {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function normalizeAnimName(rawAnim) {
  const a = String(rawAnim || "idle").toLowerCase();
  if (a === "walk" || a === "move" || a === "moving") return "run";
  if (a === "attack") return "attack1";
  if (a === "death" || a === "dead") return "die";
  return a;
}

function normalizeModeName(rawMode) {
  const m = String(rawMode || "auto").toLowerCase();
  if (m === "4" || m === "4dir" || m === "dir4") return "dir4";
  if (m === "5" || m === "5dir" || m === "5to8" || m === "dir5" || m === "dir5_iso") return "dir5";
  if (m === "8" || m === "8dir" || m === "dir8" || m === "dir8_full" || m === "iso") return "dir8";
  return "auto";
}

function ensureUnitConfig(unit) {
  if (!UNIT_SPRITE_CONFIG[unit]) {
    UNIT_SPRITE_CONFIG[unit] = {
      mode: "auto",
      preferMode: "iso",
      folderStyle: "standard",
      loadLooseDir8: false,
      metricsByMode: {
        dir4: { ...SPRITE_MODE_PRESETS.chibi_dir4 },
        dir5: { ...SPRITE_MODE_PRESETS.coc_dir5_iso },
        dir8: { ...SPRITE_MODE_PRESETS.coc_dir8_full }
      },
      animOverrides: {}
    };
  }
  return UNIT_SPRITE_CONFIG[unit];
}

export function getUnitSpriteConfig(unit) {
  return ensureUnitConfig(unit);
}

export function getUnitAnimMetrics(unit, animKey, modeUsed = "dir5") {
  const cfg = ensureUnitConfig(unit);
  const modeDefaults = cfg.metricsByMode?.[modeUsed]
    || (modeUsed === "dir4" ? SPRITE_MODE_PRESETS.chibi_dir4 : SPRITE_MODE_PRESETS.coc_dir5_iso);
  const override = cfg.animOverrides?.[animKey] || null;
  return {
    charFill: override?.charFill ?? modeDefaults.charFill ?? 0.56,
    footAnchorY: override?.footAnchorY ?? modeDefaults.footAnchorY ?? 0.76,
    smooth: override?.smooth ?? modeDefaults.smooth ?? true,
    scale: override?.scale ?? modeDefaults.scale ?? 1.0
  };
}

export function setUnitSpriteMode(unit, mode, options = {}) {
  const cfg = ensureUnitConfig(unit);
  cfg.mode = normalizeModeName(mode);
  if (options.preferMode) cfg.preferMode = options.preferMode === "dir4" ? "dir4" : "iso";
  if (options.folderStyle) cfg.folderStyle = options.folderStyle;
  return cfg;
}

export function applySpritePreset(unit, presetName, targetMode = null) {
  const preset = SPRITE_MODE_PRESETS[presetName];
  if (!preset) return null;
  const cfg = ensureUnitConfig(unit);
  const modes = targetMode
    ? [normalizeModeName(targetMode)]
    : ["dir4", "dir5", "dir8"];
  modes.forEach(m => {
    if (m === "auto") return;
    cfg.metricsByMode[m] = { ...preset };
  });
  return cfg;
}

function buildLooseCandidates(unit, anim, dir, folderStyle = "standard") {
  const candidates = [];
  if (folderStyle === "adventurer") {
    const subDir = ANIM_FOLDER_MAP[anim] || anim.toUpperCase();
    candidates.push(`assets/${unit}/Sprites/${subDir}/${anim}_${dir}.png`);
  }
  candidates.push(`assets/${unit}/${anim}/${anim}_${dir}.png`);
  candidates.push(`assets/${unit}/${anim}_${dir}.png`);
  return candidates;
}

function createStripImage(candidates) {
  const img = new Image();
  let idx = 0;

  img.onload = () => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      img._frameCount = Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
      img._fromZip = false;
      console.log(`[SPRITE] Loaded ${candidates[idx]} (${img.naturalWidth}x${img.naturalHeight}, ${img._frameCount} frame)`);
    }
  };

  img.onerror = () => {
    idx++;
    if (idx < candidates.length) {
      img.src = candidates[idx];
    }
    // Tanpa console.warn agar Console bersih selama migrasi bertahap 4 arah <-> 5-8 arah
  };

  img.src = candidates[0];
  return img;
}

const UNIT_SPRITES_5 = {}; // menyimpan arah kompas n, ne, e, se, s (+ sw, w, nw jika ada)
const UNIT_SPRITES = {};   // menyimpan 4 arah down, left, right, up

UNIT_FOLDERS.forEach(unit => {
  const cfg = ensureUnitConfig(unit);
  UNIT_SPRITES_5[unit] = {};
  UNIT_SPRITES[unit] = {};

  const looseIsoDirs = (cfg.loadLooseDir8 || cfg.mode === "dir8") ? ANIM_DIRS_8 : ANIM_DIRS_5;

  ANIM_STATES.forEach(anim => {
    UNIT_SPRITES_5[unit][anim] = {};
    UNIT_SPRITES[unit][anim] = {};

    // Muat strip arah isometrik (5 arah default, atau 8 arah jika loadLooseDir8/mode="dir8")
    looseIsoDirs.forEach(dIso => {
      UNIT_SPRITES_5[unit][anim][dIso] = createStripImage(
        buildLooseCandidates(unit, anim, dIso, cfg.folderStyle)
      );
    });

    // Muat strip 4 arah (down, left, right, up)
    ANIM_DIRS.forEach(d4 => {
      UNIT_SPRITES[unit][anim][d4] = createStripImage(
        buildLooseCandidates(unit, anim, d4, cfg.folderStyle)
      );
    });
  });
});

// ==========================================
// PELACAK KESIAPAN ASET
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

setTimeout(() => { ASSETS_READY = true; }, 1600);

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
// PEMOTONG SPRITE SHEET 3D (MENDUKUNG 8 ARAH & SEQUENTIAL)
// ==========================================
export const CUSTOM_TROOP_SHEETS = {
  barbarian: null,
  archer: null
};

function sliceCustomCharacterSheet(img, rowConfigs, options = {}) {
  const W = img.naturalWidth || img.width;
  const H = img.naturalHeight || img.height;
  if (!W || !H) return null;

  const cropLeft = Math.round(W * (options.leftMarginRatio || 0));
  const cropRight = Math.round(W * (1 - (options.rightMarginRatio || 0)));
  const usableW = Math.max(32, cropRight - cropLeft);
  const bottomLabelTrim = options.bottomLabelTrimRatio || 0;

  const totalRows = rowConfigs.length;
  const rowH = H / totalRows;
  const result = { is8Dir: Boolean(options.is8Dir) };
  let standingFootRatio = 0.86;

  rowConfigs.forEach((cfg, rIdx) => {
    const colW = usableW / cfg.totalCols;
    const activeCount = cfg.activeCols || cfg.totalCols;
    const rawCells = [];

    for (let c = 0; c < activeCount; c++) {
      const sx = Math.max(0, Math.round(cropLeft + c * colW));
      const sy = Math.max(0, Math.round(rIdx * rowH));
      const sw = Math.max(8, Math.min(W - sx, Math.round(colW)));
      const sh = Math.max(8, Math.min(H - sy, Math.round(rowH * (1 - bottomLabelTrim))));

      const cellCanvas = document.createElement("canvas");
      cellCanvas.width = sw;
      cellCanvas.height = sh;
      const cctx = cellCanvas.getContext("2d");
      cctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      let bodyCenterX = sw * 0.5;
      let footY = sh * 0.86;

      try {
        const imgData = cctx.getImageData(0, 0, sw, sh);
        const data = imgData.data;
        const totalPx = sw * sh;
        const visited = new Uint8Array(totalPx);
        const queue = new Int32Array(totalPx);
        let head = 0, tail = 0;

        // Sampel warna latar belakang dari pojok kiri atas sel
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];

        const isBgPixel = (p) => {
          const i = p * 4;
          if (data[i + 3] < 16) return true;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const maxC = Math.max(r, g, b);
          if (maxC < (options.pureBlackBg ? 18 : 26)) return true;
          const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
          return maxC < 64 && diff < 46;
        };

        for (let x = 0; x < sw; x++) {
          const topP = x;
          const botP = (sh - 1) * sw + x;
          if (isBgPixel(topP) && !visited[topP]) { visited[topP] = 1; queue[tail++] = topP; }
          if (isBgPixel(botP) && !visited[botP]) { visited[botP] = 1; queue[tail++] = botP; }
        }
        for (let y = 0; y < sh; y++) {
          const leftP = y * sw;
          const rightP = y * sw + (sw - 1);
          if (isBgPixel(leftP) && !visited[leftP]) { visited[leftP] = 1; queue[tail++] = leftP; }
          if (isBgPixel(rightP) && !visited[rightP]) { visited[rightP] = 1; queue[tail++] = rightP; }
        }

        while (head < tail) {
          const p = queue[head++];
          data[p * 4 + 3] = 0;
          const px = p % sw;
          const py = (p - px) / sw;

          if (px > 0 && !visited[p - 1] && isBgPixel(p - 1)) { visited[p - 1] = 1; queue[tail++] = p - 1; }
          if (px < sw - 1 && !visited[p + 1] && isBgPixel(p + 1)) { visited[p + 1] = 1; queue[tail++] = p + 1; }
          if (py > 0 && !visited[p - sw] && isBgPixel(p - sw)) { visited[p - sw] = 1; queue[tail++] = p - sw; }
          if (py < sh - 1 && !visited[p + sw] && isBgPixel(p + sw)) { visited[p + sw] = 1; queue[tail++] = p + sw; }
        }

        // Haluskan tepi piksel gelap dan temukan kotak batas tubuh utama (abaikan teks label sisa)
        const compId = new Int32Array(totalPx);
        const compBounds = [null];
        let largestCid = 0;
        let largestSize = 0;

        for (let p = 0; p < totalPx; p++) {
          const i = p * 4;
          if (data[i + 3] > 0) {
            const maxC = Math.max(data[i], data[i + 1], data[i + 2]);
            const diff = Math.abs(data[i] - bgR) + Math.abs(data[i + 1] - bgG) + Math.abs(data[i + 2] - bgB);
            if (maxC < 56 && diff < 36) {
              data[i + 3] = Math.round((diff / 36) * 255);
            }
          }
        }

        for (let p = 0; p < totalPx; p++) {
          if (data[p * 4 + 3] > 80 && compId[p] === 0) {
            const cid = compBounds.length;
            let qh = 0, qt = 0;
            let minX = sw, maxX = 0, minY = sh, maxY = 0;
            compId[p] = cid;
            queue[qt++] = p;

            while (qh < qt) {
              const cur = queue[qh++];
              const cx = cur % sw;
              const cy = (cur - cx) / sw;
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;

              for (let dy = -1; dy <= 1; dy++) {
                const ny = cy + dy;
                if (ny < 0 || ny >= sh) continue;
                for (let dx = -1; dx <= 1; dx++) {
                  const nx = cx + dx;
                  if (nx < 0 || nx >= sw) continue;
                  const np = ny * sw + nx;
                  if (compId[np] === 0 && data[np * 4 + 3] > 80) {
                    compId[np] = cid;
                    queue[qt++] = np;
                  }
                }
              }
            }

            compBounds.push({ minX, maxX, minY, maxY, size: qt });
            if (qt > largestSize) {
              largestSize = qt;
              largestCid = cid;
            }
          }
        }

        // Hapus serpihan teks kecil yang terpisah dari karakter utama
        if (!options.keepSecondaryParts) {
          for (let p = 0; p < totalPx; p++) {
            const cid = compId[p];
            if (cid > 0 && cid !== largestCid) {
              const b = compBounds[cid];
              if (b && b.size < largestSize * 0.14) {
                data[p * 4 + 3] = 0;
              }
            }
          }
        }

        cctx.putImageData(imgData, 0, 0);

        const mainBox = compBounds[largestCid] || {
          minX: sw * 0.25,
          maxX: sw * 0.75,
          minY: sh * 0.15,
          maxY: sh * 0.86
        };

        bodyCenterX = (mainBox.minX + mainBox.maxX) * 0.5;
        footY = mainBox.maxY;
      } catch (err) {
        console.warn("[SHEET] Pembersihan piksel dilewati:", err);
      }

      if (rIdx === 0 && c === 0) {
        standingFootRatio = footY / sh;
      }
      if (cfg.name === "die" && c >= 2) {
        footY = Math.max(footY, sh * standingFootRatio);
      }

      rawCells.push({
        canvas: cellCanvas,
        w: sw,
        h: sh,
        bodyCenterX,
        footY
      });
    }

    // Normalkan ukuran ke kanvas 160x160 dengan telapak sepatu tepat di y = 148 (92.5% tinggi)
    const normSize = 160;
    const targetGroundY = normSize * 0.925;
    const normalizedList = rawCells.map(item => {
      const out = document.createElement("canvas");
      out.width = normSize;
      out.height = normSize;
      const octx = out.getContext("2d");
      const scale = (normSize * 0.84) / item.h;
      const dw = item.w * scale;
      const dh = item.h * scale;
      const dx = (normSize * 0.5) - (item.bodyCenterX * scale);
      const dy = targetGroundY - (item.footY * scale);
      octx.drawImage(item.canvas, dx, dy, dw, dh);
      return out;
    });

    if (cfg.dirOrder && Array.isArray(cfg.dirOrder)) {
      const dirMap = {};
      cfg.dirOrder.forEach((dirName, i) => {
        if (normalizedList[i]) dirMap[dirName] = normalizedList[i];
      });
      result[cfg.name] = dirMap;
      result[`${cfg.name}List`] = normalizedList;
    } else {
      result[cfg.name] = normalizedList;
    }
  });

  return result;
}

// Muat Sprite Sheet Barbarian 8-Arah (Baris: DIAM, LARI, SERANG, MATI)
loadImageCandidates([
  "assets/barbarian_sheet.png",
  "assets/barbarian_sheet.jpg",
  "assets/barbarian/barbarian_sheet.png",
  "assets/barbarian/sheet.png"
], (img) => {
  CUSTOM_TROOP_SHEETS.barbarian = sliceCustomCharacterSheet(
    img,
    [
      { name: "idle",   totalCols: 8, activeCols: 8, dirOrder: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] },
      { name: "run",    totalCols: 8, activeCols: 8, dirOrder: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] },
      { name: "attack", totalCols: 8, activeCols: 8, dirOrder: ["S", "SE", "E", "NE", "N", "NW", "W", "SW"] },
      { name: "die",    totalCols: 8, activeCols: 6 }
    ],
    {
      is8Dir: true,
      leftMarginRatio: 0.088,
      rightMarginRatio: 0.015,
      bottomLabelTrimRatio: 0.17
    }
  );
}, true);

// Muat Sprite Sheet Archer
// Pastikan totalCols/activeCols cocok dengan jumlah kolom asli archer_sheet.png
loadImageCandidates([
  "assets/archer_sheet.png",
  "assets/archer_sheet.jpg",
  "assets/archer/archer_sheet.png",
  "assets/archer/sheet.png"
], (img) => {
  CUSTOM_TROOP_SHEETS.archer = sliceCustomCharacterSheet(
    img,
    [
      { name: "idle",   totalCols: 7, activeCols: 7 },
      { name: "run",    totalCols: 7, activeCols: 7 },
      { name: "attack", totalCols: 7, activeCols: 7 },
      { name: "die",    totalCols: 7, activeCols: 6 }
    ],
    { pureBlackBg: true, keepSecondaryParts: true }
  );
}, true);

// ==========================================
// FUNGSI EKSTRAK SPRITE BANGUNAN LATAR HITAM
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

  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    const maxC = Math.max(data[i], data[i + 1], data[i + 2]);
    if (maxC < 20) {
      data[i + 3] = 0;
    } else if (maxC < 38) {
      data[i + 3] = Math.round(((maxC - 20) / 18) * 255);
    }
  }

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
// SPRITE BANGUNAN EVOLUSI (1 - 8)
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

        if (px > 0 && !visited[p - 1] && isWhiteBg(p - 1)) { visited[p - 1] = 1; queue[tail++] = p - 1; }
        if (px < sw - 1 && !visited[p + 1] && isWhiteBg(p + 1)) { visited[p + 1] = 1; queue[tail++] = p + 1; }
        if (py > 0 && !visited[p - sw] && isWhiteBg(p - sw)) { visited[p - sw] = 1; queue[tail++] = p - sw; }
        if (py < sh - 1 && !visited[p + sw] && isWhiteBg(p + sw)) { visited[p + sw] = 1; queue[tail++] = p + sw; }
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
        cleanCanvas.getContext("2d").drawImage(rawCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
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

export let ARCHER_LPC_ANIMS = null;

// ==========================================
// INTERNAL RESOLVER DUAL-MODE (4 ARAH & 5-8 ARAH)
// ==========================================
function buildStateOrder(rawAnim, allowDieFallback = false) {
  const anim = normalizeAnimName(rawAnim);
  if (anim === "idle") return ["idle", "run"];
  if (anim === "attack2") return ["attack2", "attack1"];
  if (anim === "die") return allowDieFallback ? ["die", "idle", "run"] : ["die"];
  return [anim];
}

function buildSpriteResult(unit, animKey, img, extra) {
  const modeUsed = extra.modeUsed;
  const metrics = getUnitAnimMetrics(unit, animKey, modeUsed);
  return {
    img,
    flipX: Boolean(extra.flipX),
    srcDir: extra.srcDir,
    animKey,
    is5Dir: modeUsed !== "dir4",
    is4Dir: modeUsed === "dir4",
    is8DirNative: Boolean(extra.is8DirNative),
    modeUsed,
    dirKey: extra.dirKey,
    frameCount: getStripFrameCount(img),
    charFill: metrics.charFill,
    footAnchorY: metrics.footAnchorY,
    smooth: metrics.smooth,
    scale: metrics.scale
  };
}

function hasAnyNativeLeft8(dirMap) {
  if (!dirMap) return false;
  return isImgReady(dirMap.sw) || isImgReady(dirMap.w) || isImgReady(dirMap.nw);
}

function resolveFromDir4(unit, stateName, dir4) {
  const dirMap = UNIT_SPRITES[unit]?.[stateName];
  if (!dirMap) return null;

  const baseDir = ANIM_DIRS.includes(dir4) ? dir4 : "down";
  const baseOrder = DIR4_FALLBACK_ORDER[baseDir] || DIR4_FALLBACK_ORDER.down;
  const candidates = stateName === "die"
    ? [...baseOrder, { key: "right", flipX: false }, { key: "down", flipX: false }]
    : baseOrder;

  for (const cand of candidates) {
    if (isImgReady(dirMap[cand.key])) {
      return buildSpriteResult(unit, stateName, dirMap[cand.key], {
        flipX: cand.flipX,
        srcDir: cand.key,
        modeUsed: "dir4",
        is8DirNative: false,
        dirKey: baseDir
      });
    }
  }
  return null;
}

function resolveFromIso(unit, stateName, dir8Key) {
  const dirMap = UNIT_SPRITES_5[unit]?.[stateName];
  if (!dirMap) return null;

  const order = stateName === "die"
    ? (DIE_FALLBACK_ORDER[dir8Key] || DIE_FALLBACK_ORDER.SE)
    : (ISO_LOOKUP_ORDER[dir8Key] || ISO_LOOKUP_ORDER.S);

  const hasLeft8 = hasAnyNativeLeft8(dirMap);
  const modeUsed = hasLeft8 ? "dir8" : "dir5";

  for (const cand of order) {
    if (isImgReady(dirMap[cand.key])) {
      return buildSpriteResult(unit, stateName, dirMap[cand.key], {
        flipX: cand.flipX,
        srcDir: cand.key,
        modeUsed,
        is8DirNative: modeUsed === "dir8" && !cand.flipX,
        dirKey: dir8Key
      });
    }
  }
  return null;
}

// ==========================================
// FUNGSI HELPER PUBLIK
// ==========================================

// Helper 4-arah lama (tetap return Image agar kompatibel 100%)
export function getReadySprite(unit, anim, dir) {
  const res = getReadySprite4(unit, anim, dir);
  return res ? res.img : null;
}

// Helper 4-arah lengkap (return objek + flipX fallback left <- right + metadata)
export function getReadySprite4(unit, anim, dir = "down", options = {}) {
  const stateOrder = buildStateOrder(anim, Boolean(options.allowDieFallback));
  for (const stateName of stateOrder) {
    const res = resolveFromDir4(unit, stateName, dir);
    if (res) return res;
  }
  return null;
}

// Helper 8-arah isometrik (hormati UNIT_SPRITE_CONFIG[unit].mode, native sw/w/nw -> mirror -> fallback 4 arah)
export function getReadySprite8(unit, anim, dir8 = "S", options = {}) {
  const dirKey = String(dir8 || "S").toUpperCase();
  const mapInfo = DIR8_TO_SOURCE[dirKey] || DIR8_TO_SOURCE.S;
  const cfg = ensureUnitConfig(unit);
  const modePref = normalizeModeName(options.mode || cfg.mode || "auto");
  const sourceOrder = modePref === "dir4"
    ? ["dir4", "iso"]
    : (modePref === "auto" && cfg.preferMode === "dir4" ? ["dir4", "iso"] : ["iso", "dir4"]);

  const dir4Target = options.dir4 || mapInfo.fallback4;
  const stateOrder = buildStateOrder(anim, Boolean(options.allowDieFallback));

  for (const stateName of stateOrder) {
    for (const src of sourceOrder) {
      const res = src === "dir4"
        ? resolveFromDir4(unit, stateName, dir4Target)
        : resolveFromIso(unit, stateName, dirKey);
      if (res) return res;
    }
  }

  return null;
}

// Helper UTAMA untuk renderer.js — pilih 4 arah (sudut 45°) atau 5-8 arah otomatis per unit/aksi
export function getReadySpriteAuto(unit, anim, dxScreen = 0, dyScreen = 1, options = {}) {
  const cfg = ensureUnitConfig(unit);
  const modePref = normalizeModeName(options.mode || cfg.mode || "auto");
  const dir4 = options.dir4 || getIsoDirection4(dxScreen, dyScreen, options.fallbackDir4 || "down");
  const dir8 = options.dir8 || getIsoDirection8(dxScreen, dyScreen, options.fallbackDir8 || "S");

  const sourceOrder = modePref === "dir4"
    ? ["dir4", "iso"]
    : (modePref === "auto" && cfg.preferMode === "dir4" ? ["dir4", "iso"] : ["iso", "dir4"]);

  const stateOrder = buildStateOrder(anim, Boolean(options.allowDieFallback));

  for (const stateName of stateOrder) {
    for (const src of sourceOrder) {
      const res = src === "dir4"
        ? resolveFromDir4(unit, stateName, dir4)
        : resolveFromIso(unit, stateName, dir8);
      if (res) return res;
    }
  }

  return null;
}

// Diagnostik cepat di Console: console.table(getUnitLoadedInfo("archer"))
export function getUnitLoadedInfo(unit) {
  const cfg = ensureUnitConfig(unit);
  const info = {};
  ANIM_STATES.forEach(anim => {
    const d4 = ANIM_DIRS.filter(d => isImgReady(UNIT_SPRITES[unit]?.[anim]?.[d]));
    const dIso = ANIM_DIRS_8.filter(d => isImgReady(UNIT_SPRITES_5[unit]?.[anim]?.[d]));
    const hasLeft8 = dIso.some(d => d === "sw" || d === "w" || d === "nw");
    const sample = UNIT_SPRITES_5[unit]?.[anim]?.[dIso[0]] || UNIT_SPRITES[unit]?.[anim]?.[d4[0]] || null;
    info[anim] = {
      configMode: cfg.mode,
      active: dIso.length > 0 ? (hasLeft8 ? "dir8" : "dir5") : (d4.length > 0 ? "dir4" : "none"),
      dir4: d4.join(",") || "-",
      iso: dIso.join(",") || "-",
      frames: sample ? getStripFrameCount(sample) : 0
    };
  });
  return info;
}

export function getIsoDirection4(dxScreen, dyScreen, fallback = "down") {
  if (Math.abs(dxScreen) < 0.0001 && Math.abs(dyScreen) < 0.0001) return fallback;
  if (Math.abs(dxScreen) >= Math.abs(dyScreen)) {
    return dxScreen >= 0 ? "right" : "left";
  }
  return dyScreen >= 0 ? "down" : "up";
}

export function getIsoDirection8(dxScreen, dyScreen, fallback = "S") {
  if (Math.abs(dxScreen) < 0.0001 && Math.abs(dyScreen) < 0.0001) return fallback;
  const deg = (Math.atan2(dyScreen, dxScreen) * 180) / Math.PI;
  if (deg >= -22.5 && deg < 22.5) return "E";
  if (deg >= 22.5 && deg < 67.5) return "SE";
  if (deg >= 67.5 && deg < 112.5) return "S";
  if (deg >= 112.5 && deg < 157.5) return "SW";
  if (deg >= 157.5 || deg < -157.5) return "W";
  if (deg >= -157.5 && deg < -112.5) return "NW";
  if (deg >= -112.5 && deg < -67.5) return "N";
  return "NE";
}

export function getStripFrameCount(img) {
  if (!img) return 1;
  if (img._frameCount) return img._frameCount;
  const w = img.naturalWidth || img.width || 0;
  const h = img.naturalHeight || img.height || 0;
  if (!w || !h) return 1;
  return Math.max(1, Math.round(w / h));
}

// ==========================================
// PEMUAT SPRITE LANGSUNG DARI FILE .ZIP (STORED & DEFLATE)
// ==========================================
async function inflateRawBytes(compBytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Browser/WebView tidak mendukung DecompressionStream untuk ZIP Deflate.");
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const readPromise = new Response(ds.readable).arrayBuffer();
  await writer.write(compBytes.slice());
  await writer.close();
  return new Uint8Array(await readPromise);
}

async function loadUnitFromZip(unit) {
  const finishLoad = trackCriticalLoad();
  try {
    const zipCandidates = [
      `assets/${unit}/${unit}.zip`,
      `assets/${unit}.zip`
    ];

    let buffer = null;
    for (const url of zipCandidates) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          buffer = await res.arrayBuffer();
          break;
        }
      } catch (e) {}
    }
    if (!buffer) return;

    const bytes = new Uint8Array(buffer);
    const dv = new DataView(buffer);

    // Cari End of Central Directory (EOCD)
    let eocdOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOffset; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) return;

    const totalEntries = dv.getUint16(eocdOffset + 10, true);
    let cdOff = dv.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder();
    const imgPromises = [];

    for (let i = 0; i < totalEntries; i++) {
      if (cdOff + 46 > bytes.length || dv.getUint32(cdOff, true) !== 0x02014b50) break;

      const method = dv.getUint16(cdOff + 10, true);
      const compSize = dv.getUint32(cdOff + 20, true);
      const nameLen = dv.getUint16(cdOff + 28, true);
      const extraLen = dv.getUint16(cdOff + 30, true);
      const commentLen = dv.getUint16(cdOff + 32, true);
      const localOff = dv.getUint32(cdOff + 42, true);

      const entryPath = decoder.decode(bytes.subarray(cdOff + 46, cdOff + 46 + nameLen));
      cdOff += 46 + nameLen + extraLen + commentLen;

      if (entryPath.endsWith("/") || compSize === 0 || entryPath.includes("__MACOSX")) continue;

      const fileName = entryPath.split("/").pop().toLowerCase();
      if (fileName.startsWith("._")) continue;

      if (method !== 0 && method !== 8) {
        console.warn(`[ZIP] Lewati ${entryPath} (method kompresi=${method} tidak didukung)`);
        continue;
      }

      const match = fileName.match(/^(idle|run|walk|attack1|attack2|attack|die|death)_(n|ne|e|se|s|sw|w|nw|down|left|right|up)\.png$/);
      if (!match) {
        console.warn(`[ZIP] Nama tidak cocok pola: ${entryPath}`);
        continue;
      }

      if (localOff + 30 > bytes.length || dv.getUint32(localOff, true) !== 0x04034b50) continue;
      const lhNameLen = dv.getUint16(localOff + 26, true);
      const lhExtraLen = dv.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lhNameLen + lhExtraLen;
      if (dataStart + compSize > bytes.length) continue;

      const rawSlice = bytes.subarray(dataStart, dataStart + compSize);
      let pngBytes = rawSlice;

      if (method === 8) {
        try {
          pngBytes = await inflateRawBytes(rawSlice);
        } catch (err) {
          console.error(`[ZIP] Gagal ekstrak ${entryPath}:`, err);
          continue;
        }
      }

      const blobUrl = URL.createObjectURL(new Blob([pngBytes], { type: "image/png" }));
      const rawAnim = match[1];
      const anim = normalizeAnimName(rawAnim);
      const dir = match[2];
      const isDir4 = ANIM_DIRS.includes(dir);

      const imgTask = new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(blobUrl);
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            img._frameCount = Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
            img._fromZip = true;
            const targetBucket = isDir4 ? UNIT_SPRITES : UNIT_SPRITES_5;
            if (!targetBucket[unit]) targetBucket[unit] = {};
            if (!targetBucket[unit][anim]) targetBucket[unit][anim] = {};
            // Jangan timpa attack1_ jika file bernama generik attack_
            if (rawAnim === "attack" && isImgReady(targetBucket[unit][anim][dir])) {
              resolve();
              return;
            }
            targetBucket[unit][anim][dir] = img;
            console.log(`[ZIP] Loaded ${unit}/${anim}_${dir} (${img.naturalWidth}x${img.naturalHeight}, ${img._frameCount} frame)`);
          }
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          console.warn(`[ZIP] Gagal decode PNG: ${entryPath}`);
          resolve();
        };
        img.src = blobUrl;
      });

      imgPromises.push(imgTask);
    }

    await Promise.allSettled(imgPromises);
  } finally {
    finishLoad();
  }
}

UNIT_FOLDERS.forEach(unit => loadUnitFromZip(unit));
