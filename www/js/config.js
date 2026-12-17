export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

export const GRID_SIZE = 16;

export const TOWNHALL_LEVELS = [
  { level: 1, name: "Balai Kota Kayu",       maxHp: 600,  upgradeCost: 400,  scale: 1.48 },
  { level: 2, name: "Balai Kota Batu",       maxHp: 900,  upgradeCost: 750,  scale: 1.52 },
  { level: 3, name: "Balai Kota Benteng",    maxHp: 1300, upgradeCost: 1200, scale: 1.56 },
  { level: 4, name: "Balai Kota Menara",     maxHp: 1800, upgradeCost: 1800, scale: 1.60 },
  { level: 5, name: "Balai Kota Kristal",    maxHp: 2400, upgradeCost: 2600, scale: 1.64 },
  { level: 6, name: "Balai Kota Kerajaan",   maxHp: 3100, upgradeCost: 3500, scale: 1.68 },
  { level: 7, name: "Balai Kota Naga",       maxHp: 4000, upgradeCost: 4800, scale: 1.72 },
  { level: 8, name: "Balai Kota Legendaris", maxHp: 5200, upgradeCost: 0,    scale: 1.78 }
];

export const BUILDING_INFO = {
  town_hall: {
    name: "Balai Kota",
    cost: 0,
    maxHp: 600,
    category: "defense",
    maxPerTh: [1, 1, 1, 1, 1, 1, 1, 1]
  },
  gold_mine: {
    name: "Tambang Emas",
    cost: 120,
    maxHp: 220,
    category: "resource",
    maxPerTh: [1, 2, 2, 3, 3, 4, 4, 5]
  },
  elixir_collector: {
    name: "Pompa Elixir",
    cost: 120,
    maxHp: 220,
    category: "resource",
    maxPerTh: [1, 2, 2, 3, 3, 4, 4, 5]
  },
  gold_storage: {
    name: "Penyimpanan Emas",
    cost: 180,
    maxHp: 340,
    category: "resource",
    maxPerTh: [1, 1, 2, 2, 3, 3, 4, 4]
  },
  elixir_storage: {
    name: "Penyimpanan Elixir",
    cost: 180,
    maxHp: 340,
    category: "resource",
    maxPerTh: [1, 1, 2, 2, 3, 3, 4, 4]
  },
  dark_storage: {
    name: "Tangki Elixir Hitam",
    cost: 350,
    maxHp: 420,
    category: "resource",
    maxPerTh: [0, 1, 1, 1, 2, 2, 2, 3]
  },
  army_camp: {
    name: "Kamp Tentara",
    cost: 200,
    maxHp: 260,
    category: "pasukan",
    maxPerTh: [1, 2, 2, 3, 3, 4, 4, 4]
  },
  barracks: {
    name: "Barak",
    cost: 180,
    maxHp: 280,
    category: "pasukan",
    maxPerTh: [1, 1, 2, 2, 2, 3, 3, 4]
  },
  cannon: {
    name: "Meriam",
    cost: 220,
    maxHp: 320,
    category: "defense",
    maxPerTh: [1, 2, 2, 3, 3, 4, 5, 5]
  },
  archer_tower: {
    name: "Menara Pemanah",
    cost: 280,
    maxHp: 300,
    category: "defense",
    maxPerTh: [0, 1, 2, 2, 3, 4, 4, 5]
  },
  dragon_tower: {
    name: "Menara Naga",
    cost: 480,
    maxHp: 440,
    category: "defense",
    maxPerTh: [0, 0, 1, 1, 2, 2, 3, 4]
  },
  wall: {
    name: "Tembok Batu",
    cost: 40,
    maxHp: 260,
    category: "defense",
    maxPerTh: [8, 14, 20, 26, 32, 38, 44, 52]
  }
};

export const TROOP_STATS = {
  barbarian: {
    name: "Barbarian",
    cost: 20,
    hp: 130,
    speed: 0.032,
    range: 0.85,
    damage: 24,
    attackFrames: 32,
    hitAtFrame: 14
  },
  archer: {
    name: "Archer",
    cost: 25,
    hp: 75,
    speed: 0.036,
    range: 3.6,
    damage: 18,
    attackFrames: 34,
    hitAtFrame: 16
  }
};

export function createInitialBuildings() {
  const list = [
    { type: "town_hall",        level: 1, gx: 7,  gy: 7,  hp: 600, maxHp: 600 },
    { type: "gold_mine",        level: 1, gx: 4,  gy: 6,  hp: 220, maxHp: 220 },
    { type: "elixir_collector", level: 1, gx: 6,  gy: 4,  hp: 220, maxHp: 220 },
    { type: "gold_storage",     level: 1, gx: 9,  gy: 5,  hp: 340, maxHp: 340 },
    { type: "elixir_storage",   level: 1, gx: 5,  gy: 9,  hp: 340, maxHp: 340 },
    { type: "army_camp",        level: 1, gx: 10, gy: 10, hp: 260, maxHp: 260 },
    { type: "barracks",         level: 1, gx: 10, gy: 7,  hp: 280, maxHp: 280 },
    { type: "cannon",           level: 1, gx: 7,  gy: 10, hp: 320, maxHp: 320 }
  ];

  return list.map(b => ({
    ...b,
    angle: 0,
    hitFlash: 0,
    shake: 0,
    recoil: 0,
    destroyed: false,
    buildProgress: 1
  }));
}

export const game = {
  gold: 900,
  elixir: 700,
  darkElixir: 150,
  army: { barbarian: 4, archer: 2 },
  buildings: createInitialBuildings(),
  troops: [],
  projectiles: [],
  slashEffects: [],
  particles: [],
  floatingTexts: [],
  smokePuffs: [],
  deployRings: [],
  raidMode: false,
  selectedBuildingType: null,
  selectedVillageBuilding: null,
  movingBuilding: null,
  selectedDeployType: "barbarian",
  hoverTile: null,
  camera: {
    zoom: 1.0,
    offsetX: 0,
    offsetY: 0,
    initializedDrone: false
  },
  builder: {
    x: 8.2,
    y: 8.2,
    tx: 8.2,
    ty: 8.2,
    facing: 1,
    dir: "down",
    isWorking: false
  }
};
