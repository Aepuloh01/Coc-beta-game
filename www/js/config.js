export const GRID_SIZE = 16;

export const firebaseConfig = {
  apiKey: "AIzaSyBIcKIW_yRVDZ17i_94QPWOVAyFnH3hCRA",
  authDomain: "coc-game-beta.firebaseapp.com",
  projectId: "coc-game-beta",
  storageBucket: "coc-game-beta.firebasestorage.app",
  messagingSenderId: "602225555960",
  appId: "1:602225555960:web:2790f02130bdf798f7be0d"
};

export const TOWNHALL_LEVELS = [
  { level: 1, name: "Pondok Kayu (Lv. 1)",     maxHp: 700,  upgradeCost: 250,  scale: 1.48 },
  { level: 2, name: "Balai Kayu (Lv. 2)",      maxHp: 1000, upgradeCost: 450,  scale: 1.54 },
  { level: 3, name: "Balai Menara (Lv. 3)",    maxHp: 1350, upgradeCost: 700,  scale: 1.62 },
  { level: 4, name: "Kastil Merah (Lv. 4)",    maxHp: 1750, upgradeCost: 1000, scale: 1.70 },
  { level: 5, name: "Kastil Agung (Lv. 5)",    maxHp: 2200, upgradeCost: 1400, scale: 1.76 },
  { level: 6, name: "Menara Kerajaan (Lv. 6)", maxHp: 2700, upgradeCost: 1900, scale: 1.84 },
  { level: 7, name: "Benteng Emas (Lv. 7)",    maxHp: 3300, upgradeCost: 2500, scale: 1.82 },
  { level: 8, name: "Istana Utama (Lv. 8)",    maxHp: 4000, upgradeCost: 0,    scale: 1.88 }
];

// maxPerTh = batas maksimal bangunan berdasarkan Town Hall Lv. 1 - Lv. 8
export const BUILDING_INFO = {
  town_hall:        { name: "Town Hall",     cost: 0,   maxHp: 700, category: "utama",    maxPerTh: [1, 1, 1, 1, 1, 1, 1, 1] },
  army_camp:        { name: "Army Camp",     cost: 150, maxHp: 250, category: "pasukan",  maxPerTh: [1, 2, 2, 3, 3, 4, 4, 4] },
  barracks:         { name: "Barak",         cost: 150, maxHp: 280, category: "pasukan",  maxPerTh: [1, 1, 2, 2, 2, 3, 3, 3] },
  gold_mine:        { name: "Tambang Gold",  cost: 100, maxHp: 220, category: "resource", maxPerTh: [1, 2, 3, 3, 4, 4, 5, 5] },
  elixir_collector: { name: "Pompa Elixir",  cost: 100, maxHp: 220, category: "resource", maxPerTh: [1, 2, 3, 3, 4, 4, 5, 5] },
  gold_storage:     { name: "Gudang Gold",   cost: 120, maxHp: 320, category: "resource", maxPerTh: [1, 1, 2, 2, 2, 3, 3, 3] },
  elixir_storage:   { name: "Gudang Elixir", cost: 120, maxHp: 320, category: "resource", maxPerTh: [1, 1, 2, 2, 2, 3, 3, 3] },
  dark_storage:     { name: "Dark Storage",  cost: 180, maxHp: 360, category: "resource", maxPerTh: [1, 1, 1, 1, 1, 2, 2, 2] },
  cannon:           { name: "Cannon",        cost: 200, maxHp: 350, category: "defense",  maxPerTh: [1, 2, 2, 3, 3, 4, 4, 5] },
  archer_tower:     { name: "Archer Tower",  cost: 220, maxHp: 340, category: "defense",  maxPerTh: [1, 1, 2, 2, 3, 3, 4, 4] },
  dragon_tower:     { name: "Dragon Tower",  cost: 300, maxHp: 420, category: "defense",  maxPerTh: [0, 1, 1, 1, 2, 2, 3, 3] },
  wall:             { name: "Tembok",        cost: 25,  maxHp: 200, category: "defense",  maxPerTh: [10, 20, 30, 40, 50, 60, 75, 90] }
};

export const TROOP_STATS = {
  barbarian: { name: "Barbarian", hp: 130, speed: 0.036, range: 0.72, damage: 22, cost: 20, housing: 1 },
  archer:    { name: "Archer",    hp: 75,  speed: 0.042, range: 3.50, damage: 15, cost: 25, housing: 1 }
};

export const BORDER_TREES = [];

export function createInitialBuildings() {
  return [
    { type: "town_hall",      level: 1, gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "army_camp",      level: 1, gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "barracks",       level: 1, gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "gold_storage",   level: 1, gx: 6, gy: 5, hp: 320, maxHp: 320, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "elixir_storage", level: 1, gx: 9, gy: 8, hp: 320, maxHp: 320, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 }
  ];
}

export const game = {
  gold: 900,
  elixir: 700,
  darkElixir: 150,
  army: { barbarian: 4, archer: 2 },
  buildings: createInitialBuildings(),
  selectedBuildingType: null,
  selectedDeployType: "barbarian",
  raidMode: false,
  hoverTile: null,
  camera: { zoom: 1.18, offsetX: 0, offsetY: -25 },
  troops: [],
  projectiles: [],
  particles: [],
  smokePuffs: [],
  slashEffects: [],
  deployRings: [],
  floatingTexts: [],
  builder: { x: 7.5, y: 8.5, tx: 7.5, ty: 8.5, facing: 1, dir: "down", isWorking: false }
};
