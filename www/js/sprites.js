// Ubah angka di bawah ini jika ingin mengatur besar/kecil ukuran karakter di peta
export const SPRITE_SCALE = {
  barbarian: 1.95, // Sheet 96x80 punya ruang kosong di atas & bawah
  archerLpc: 1.00  // Sheet LPC 64x64 sudah pas sejajar tinggi dengan Barbarian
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
