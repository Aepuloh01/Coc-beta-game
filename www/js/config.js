export const GRID_SIZE = 16;

export const firebaseConfig = {
  apiKey: "AIzaSyBIcKIW_yRVDZ17i_94QPWOVAyFnH3hCRA",
  authDomain: "coc-game-beta.firebaseapp.com",
  projectId: "coc-game-beta",
  storageBucket: "coc-game-beta.firebasestorage.app",
  messagingSenderId: "602225555960",
  appId: "1:602225555960:web:2790f02130bdf798f7be0d"
};

export const BUILDING_INFO = {
  town_hall:        { name: "Town Hall", cost: 0,   maxHp: 700 },
  army_camp:        { name: "Army Camp", cost: 150, maxHp: 250 },
  barracks:         { name: "Barak",     cost: 150, maxHp: 280 },
  gold_mine:        { name: "Tambang",   cost: 100, maxHp: 220 },
  elixir_collector: { name: "Elixir",    cost: 100, maxHp: 220 },
  cannon:           { name: "Cannon",    cost: 200, maxHp: 350 },
  wall:             { name: "Tembok",    cost: 25,  maxHp: 200 }
};

export const TROOP_STATS = {
  barbarian: { hp: 130, speed: 0.036, range: 0.72, damage: 22, cost: 20 },
  archer:    { hp: 75,  speed: 0.042, range: 3.50, damage: 15, cost: 25 }
};

// Hutan pinus & ek di sekeliling desa
export const BORDER_TREES = [
  { gx: -1.4, gy: 0.5, kind: "pine" }, { gx: -1.6, gy: 3.5, kind: "oak" },
  { gx: -1.3, gy: 6.8, kind: "pine" }, { gx: -1.7, gy: 10.2, kind: "oak" },
  { gx: -1.4, gy: 13.8, kind: "pine" },
  { gx: 16.6, gy: 1.2, kind: "oak" },  { gx: 16.9, gy: 4.6, kind: "pine" },
  { gx: 16.5, gy: 8.2, kind: "oak" },  { gx: 16.8, gy: 11.8, kind: "pine" },
  { gx: 16.5, gy: 14.8, kind: "oak" },
  { gx: 1.2, gy: -1.5, kind: "pine" }, { gx: 4.8, gy: -1.7, kind: "oak" },
  { gx: 8.5, gy: -1.4, kind: "pine" }, { gx: 12.2, gy: -1.6, kind: "oak" },
  { gx: 15.0, gy: -1.3, kind: "pine" },
  { gx: 2.0, gy: 16.3, kind: "oak" },  { gx: 7.5, gy: 16.4, kind: "pine" },
  { gx: 13.2, gy: 16.3, kind: "oak" }
];

export function createInitialBuildings() {
  return [
    { type: "town_hall", gx: 7, gy: 7, hp: 700, maxHp: 700, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "army_camp", gx: 5, gy: 9, hp: 250, maxHp: 250, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 },
    { type: "barracks",  gx: 9, gy: 5, hp: 280, maxHp: 280, angle: 0, hitFlash: 0, shake: 0, recoil: 0, destroyed: false, buildProgress: 1 }
  ];
}

export const game = {
  gold: 800,
  elixir: 600,
  army: { barbarian: 4, archer: 2 },
  buildings: createInitialBuildings(),
  selectedBuildingType: null,
  selectedDeployType: "barbarian",
  raidMode: false,
  hoverTile: null,
  camera: { zoom: 1.45, offsetX: 0, offsetY: 0 },
  troops: [],
  projectiles: [],
  particles: [],
  smokePuffs: [],
  slashEffects: [],
  deployRings: [],
  floatingTexts: [],
  builder: { x: 7.5, y: 8.5, tx: 7.5, ty: 8.5, facing: 1, dir: "down", isWorking: false }
};
