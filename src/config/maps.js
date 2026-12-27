// 50 Handcrafted Regional Battlefields (8 Realistic Biomes) + 8 Tank CS PvP Arena Maps + 10 Breakthrough Archetypes
// Grid: 26 columns x 20 rows (54 rows for Breakthrough), Tile size: 32px -> 832x640 viewport

export const GRID_W = 26;
export const GRID_H = 20;
export const TILE_SIZE = 32;

export const TILE = {
  EMPTY: 0,
  BRICK: 1,
  STEEL: 2,
  WATER: 3,
  BUSH: 4,
  ICE: 5,
  HQ_BLUE: 6,
  HQ_RED: 7,
  FUEL: 8,
  MINE: 9
};

export const BIOMES = {
  city: {
    id: 'city',
    groundA: '#232625',
    groundB: '#1c1f1e',
    roadCol: '#191b1c',
    gridLine: 'rgba(255,255,255,0.02)',
    brickTop: '#783c2b',
    brickFace: '#482016',
    brickMortar: '#2c140e',
    steelTop: '#606a70',
    steelFace: '#343b40',
    waterA: '#153442',
    waterB: '#1f4b5e',
    bushA: '#203a21',
    bushB: '#2e4f2d',
    weather: 'dust'
  },
  steppe: {
    id: 'steppe',
    groundA: '#323a29',
    groundB: '#293022',
    roadCol: '#383024',
    gridLine: 'rgba(220,235,200,0.022)',
    brickTop: '#734532',
    brickFace: '#45281c',
    brickMortar: '#2a1811',
    steelTop: '#5c6662',
    steelFace: '#333b38',
    waterA: '#18373e',
    waterB: '#25525c',
    bushA: '#223f1f',
    bushB: '#34592c',
    weather: 'dust'
  },
  winter: {
    id: 'winter',
    groundA: '#4a565d',
    groundB: '#3c474d',
    roadCol: '#2e363b',
    gridLine: 'rgba(220,235,245,0.03)',
    brickTop: '#6b443c',
    brickFace: '#422621',
    brickMortar: '#8fa1ad',
    steelTop: '#657682',
    steelFace: '#37444d',
    waterA: '#142c3e',
    waterB: '#1f4763',
    bushA: '#193329',
    bushB: '#274a3b',
    weather: 'snow'
  },
  desert: {
    id: 'desert',
    groundA: '#5b4d3a',
    groundB: '#4d4130',
    roadCol: '#3f3527',
    gridLine: 'rgba(255,235,200,0.022)',
    brickTop: '#845939',
    brickFace: '#523520',
    brickMortar: '#332114',
    steelTop: '#636058',
    steelFace: '#3a3833',
    waterA: '#17454d',
    waterB: '#23636e',
    bushA: '#394724',
    bushB: '#4b5d30',
    weather: 'sand'
  },
  jungle: {
    id: 'jungle',
    groundA: '#212e22',
    groundB: '#1a241b',
    roadCol: '#2d261c',
    gridLine: 'rgba(180,230,190,0.02)',
    brickTop: '#6a4431',
    brickFace: '#3e261a',
    brickMortar: '#261710',
    steelTop: '#505c58',
    steelFace: '#2b3330',
    waterA: '#123338',
    waterB: '#1c4d52',
    bushA: '#16381c',
    bushB: '#245229',
    weather: 'rain'
  },
  citadel: {
    id: 'citadel',
    groundA: '#181d21',
    groundB: '#121619',
    roadCol: '#111417',
    gridLine: 'rgba(205,155,55,0.025)',
    brickTop: '#59342f',
    brickFace: '#341a17',
    brickMortar: '#1d0f0d',
    steelTop: '#4f5a63',
    steelFace: '#293138',
    waterA: '#122732',
    waterB: '#1d3e4f',
    bushA: '#1d3027',
    bushB: '#2a4337',
    weather: 'rain'
  },
  industrial: {
    id: 'industrial',
    groundA: '#282522',
    groundB: '#201e1b',
    roadCol: '#181716',
    gridLine: 'rgba(245, 158, 11, 0.028)',
    brickTop: '#7a442d',
    brickFace: '#4a2618',
    brickMortar: '#2c170f',
    steelTop: '#645c54',
    steelFace: '#38332e',
    waterA: '#182b33',
    waterB: '#223f4a',
    bushA: '#293322',
    bushB: '#38462e',
    weather: 'dust'
  },
  night: {
    id: 'night',
    groundA: '#111720',
    groundB: '#0c1118',
    roadCol: '#090d14',
    gridLine: 'rgba(56, 189, 248, 0.032)',
    brickTop: '#4f2c27',
    brickFace: '#2b1614',
    brickMortar: '#180d0b',
    steelTop: '#3e4c59',
    steelFace: '#1e2730',
    waterA: '#0b1d2e',
    waterB: '#122e47',
    bushA: '#12261c',
    bushB: '#1a3628',
    weather: 'rain',
    isNight: true
  }
};

// HQ protective ring coordinates (bottom-center BLUE HQ at cols 12-13, rows 18-19)
export const BLUE_HQ_TILES = [
  [12, 18], [13, 18], [12, 19], [13, 19]
];
export const BLUE_HQ_RING = [
  [11, 17], [12, 17], [13, 17], [14, 17],
  [11, 18], [14, 18],
  [11, 19], [14, 19]
];
export const RED_HQ_TILES = [
  [12, 0], [13, 0], [12, 1], [13, 1]
];
export const RED_HQ_RING = [
  [11, 0], [14, 0],
  [11, 1], [14, 1],
  [11, 2], [12, 2], [13, 2], [14, 2]
];

function makeEmptyGrid() {
  return Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W));
}

function paintRect(grid, x, y, w, h, tile) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      if (r >= 0 && r < GRID_H && c >= 0 && c < GRID_W) {
        grid[r][c] = tile;
      }
    }
  }
}

function mirrorX(grid) {
  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W / 2; c++) {
      grid[r][GRID_W - 1 - c] = grid[r][c];
    }
  }
}

function mirrorY(grid) {
  for (let r = 0; r < GRID_H / 2; r++) {
    for (let c = 0; c < GRID_W; c++) {
      grid[GRID_H - 1 - r][c] = grid[r][c];
    }
  }
}

function finalizeCampaignGrid(grid) {
  paintRect(grid, 0, 0, 3, 2, TILE.EMPTY);
  paintRect(grid, 11, 0, 4, 2, TILE.EMPTY);
  paintRect(grid, 23, 0, 3, 2, TILE.EMPTY);
  paintRect(grid, 2, 17, 9, 3, TILE.EMPTY);
  paintRect(grid, 15, 17, 9, 3, TILE.EMPTY);
  // Place strategic explosive fuel barrels near mid-field cover for tactical chain blasts
  for (const [fc, fr] of [[4, 6], [21, 6], [9, 10], [16, 10]]) {
    if (grid[fr][fc] === TILE.EMPTY) grid[fr][fc] = TILE.FUEL;
  }
  for (const [c, r] of BLUE_HQ_RING) grid[r][c] = TILE.BRICK;
  for (const [c, r] of BLUE_HQ_TILES) grid[r][c] = TILE.HQ_BLUE;
  return grid;
}

function finalizeCsGrid(grid) {
  paintRect(grid, 4, 16, 7, 3, TILE.EMPTY);
  paintRect(grid, 15, 16, 7, 3, TILE.EMPTY);
  paintRect(grid, 4, 1, 7, 3, TILE.EMPTY);
  paintRect(grid, 15, 1, 7, 3, TILE.EMPTY);
  for (const [c, r] of BLUE_HQ_RING) grid[r][c] = TILE.BRICK;
  for (const [c, r] of BLUE_HQ_TILES) grid[r][c] = TILE.HQ_BLUE;
  for (const [c, r] of RED_HQ_RING) grid[r][c] = TILE.BRICK;
  for (const [c, r] of RED_HQ_TILES) grid[r][c] = TILE.HQ_RED;
  return grid;
}

// Build each of 50 handcrafted tactical battlefield layouts
export function buildRegionLayout(layoutNum) {
  const g = makeEmptyGrid();
  const n = ((layoutNum - 1) % 50) + 1;

  switch (n) {
    case 1:
      for (let i = 0; i < 4; i++) paintRect(g, 2 + i * 3, 3, 2, 6, TILE.BRICK);
      paintRect(g, 12, 4, 2, 4, TILE.BRICK);
      paintRect(g, 2, 11, 2, 4, TILE.BRICK);
      paintRect(g, 6, 10, 3, 2, TILE.BRICK);
      paintRect(g, 11, 10, 2, 3, TILE.BRICK);
      paintRect(g, 0, 9, 2, 1, TILE.STEEL);
      paintRect(g, 6, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 2:
      paintRect(g, 2, 2, 2, 5, TILE.BRICK);
      paintRect(g, 6, 3, 2, 4, TILE.STEEL);
      paintRect(g, 10, 2, 2, 6, TILE.BRICK);
      paintRect(g, 1, 8, 4, 3, TILE.BUSH);
      paintRect(g, 6, 9, 4, 2, TILE.BRICK);
      paintRect(g, 11, 10, 2, 2, TILE.STEEL);
      paintRect(g, 3, 13, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 3:
      paintRect(g, 0, 7, 5, 2, TILE.WATER);
      paintRect(g, 8, 7, 4, 2, TILE.WATER);
      paintRect(g, 5, 6, 3, 4, TILE.BRICK);
      paintRect(g, 6, 7, 1, 2, TILE.EMPTY);
      paintRect(g, 2, 3, 3, 2, TILE.BRICK);
      paintRect(g, 8, 3, 3, 2, TILE.BRICK);
      paintRect(g, 2, 11, 3, 3, TILE.BRICK);
      paintRect(g, 7, 11, 4, 2, TILE.BUSH);
      paintRect(g, 11, 12, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 4:
      paintRect(g, 3, 3, 3, 2, TILE.STEEL);
      paintRect(g, 8, 4, 3, 3, TILE.BRICK);
      paintRect(g, 1, 7, 3, 3, TILE.BUSH);
      paintRect(g, 5, 8, 4, 2, TILE.BRICK);
      paintRect(g, 11, 8, 2, 2, TILE.STEEL);
      paintRect(g, 2, 12, 4, 2, TILE.BRICK);
      paintRect(g, 8, 12, 3, 2, TILE.BRICK);
      paintRect(g, 6, 14, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 5:
      for (let r = 3; r <= 13; r += 3) {
        paintRect(g, 2, r, 4, 2, TILE.BRICK);
        paintRect(g, 8, r + 1, 4, 1, TILE.BRICK);
      }
      paintRect(g, 6, 5, 2, 2, TILE.STEEL);
      paintRect(g, 6, 11, 2, 2, TILE.BUSH);
      paintRect(g, 0, 10, 2, 2, TILE.WATER);
      mirrorX(g);
      break;
    case 6:
      paintRect(g, 4, 4, 5, 4, TILE.BUSH);
      paintRect(g, 10, 4, 3, 2, TILE.STEEL);
      paintRect(g, 2, 9, 4, 2, TILE.WATER);
      paintRect(g, 8, 9, 4, 2, TILE.BRICK);
      paintRect(g, 3, 12, 3, 3, TILE.BRICK);
      paintRect(g, 8, 13, 3, 2, TILE.BUSH);
      paintRect(g, 11, 11, 2, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 7:
      paintRect(g, 4, 2, 4, 14, TILE.ICE);
      paintRect(g, 10, 4, 3, 10, TILE.ICE);
      paintRect(g, 1, 4, 3, 3, TILE.BRICK);
      paintRect(g, 8, 5, 2, 3, TILE.STEEL);
      paintRect(g, 1, 10, 3, 3, TILE.BUSH);
      paintRect(g, 8, 11, 2, 3, TILE.BRICK);
      mirrorX(g);
      break;
    case 8:
      paintRect(g, 0, 6, 4, 2, TILE.WATER);
      paintRect(g, 7, 6, 4, 2, TILE.WATER);
      paintRect(g, 4, 5, 3, 4, TILE.ICE);
      paintRect(g, 11, 5, 2, 4, TILE.ICE);
      paintRect(g, 2, 3, 4, 2, TILE.BRICK);
      paintRect(g, 8, 3, 2, 2, TILE.STEEL);
      paintRect(g, 2, 10, 4, 2, TILE.BRICK);
      paintRect(g, 8, 10, 3, 2, TILE.BUSH);
      paintRect(g, 6, 13, 3, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 9:
      paintRect(g, 1, 3, 4, 5, TILE.BUSH);
      paintRect(g, 7, 3, 4, 4, TILE.BUSH);
      paintRect(g, 5, 5, 2, 4, TILE.BRICK);
      paintRect(g, 11, 5, 2, 4, TILE.STEEL);
      paintRect(g, 2, 10, 5, 2, TILE.ICE);
      paintRect(g, 8, 9, 4, 3, TILE.BUSH);
      paintRect(g, 4, 13, 4, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 10:
      paintRect(g, 3, 4, 7, 2, TILE.WATER);
      paintRect(g, 10, 4, 3, 2, TILE.ICE);
      paintRect(g, 1, 7, 4, 2, TILE.BRICK);
      paintRect(g, 7, 8, 3, 2, TILE.STEEL);
      paintRect(g, 3, 11, 6, 2, TILE.ICE);
      paintRect(g, 10, 11, 2, 3, TILE.BRICK);
      paintRect(g, 1, 13, 2, 3, TILE.BUSH);
      mirrorX(g);
      break;
    case 11:
      paintRect(g, 2, 3, 9, 1, TILE.BRICK);
      paintRect(g, 2, 4, 1, 6, TILE.BRICK);
      paintRect(g, 5, 5, 3, 2, TILE.STEEL);
      paintRect(g, 9, 5, 2, 5, TILE.BRICK);
      paintRect(g, 4, 8, 4, 4, TILE.ICE);
      paintRect(g, 1, 12, 4, 2, TILE.BUSH);
      paintRect(g, 7, 13, 4, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 12:
      paintRect(g, 2, 3, 3, 2, TILE.STEEL);
      paintRect(g, 7, 3, 3, 2, TILE.BRICK);
      paintRect(g, 1, 6, 11, 2, TILE.ICE);
      paintRect(g, 4, 8, 3, 2, TILE.STEEL);
      paintRect(g, 9, 8, 3, 2, TILE.BRICK);
      paintRect(g, 0, 11, 3, 2, TILE.WATER);
      paintRect(g, 5, 11, 4, 2, TILE.BUSH);
      paintRect(g, 10, 12, 2, 3, TILE.BRICK);
      mirrorX(g);
      break;
    case 13:
      paintRect(g, 2, 3, 4, 3, TILE.BRICK);
      paintRect(g, 8, 3, 2, 4, TILE.STEEL);
      paintRect(g, 4, 8, 5, 2, TILE.BRICK);
      paintRect(g, 11, 7, 2, 4, TILE.BRICK);
      paintRect(g, 1, 11, 3, 3, TILE.BRICK);
      paintRect(g, 6, 12, 4, 2, TILE.BUSH);
      paintRect(g, 11, 13, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 14:
      paintRect(g, 5, 5, 4, 4, TILE.WATER);
      paintRect(g, 4, 4, 6, 1, TILE.BUSH);
      paintRect(g, 4, 9, 6, 1, TILE.BUSH);
      paintRect(g, 1, 4, 2, 5, TILE.BRICK);
      paintRect(g, 11, 4, 2, 4, TILE.STEEL);
      paintRect(g, 2, 11, 4, 2, TILE.BRICK);
      paintRect(g, 8, 12, 3, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 15:
      for (let i = 0; i < 4; i++) {
        paintRect(g, 1 + i * 3, 3 + i * 2, 2, 3, i % 2 === 0 ? TILE.BRICK : TILE.STEEL);
      }
      paintRect(g, 9, 3, 3, 2, TILE.BRICK);
      paintRect(g, 2, 11, 4, 2, TILE.BRICK);
      paintRect(g, 7, 13, 4, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 16:
      paintRect(g, 1, 4, 4, 2, TILE.STEEL);
      paintRect(g, 7, 4, 4, 2, TILE.BRICK);
      paintRect(g, 3, 7, 3, 3, TILE.BRICK);
      paintRect(g, 8, 8, 3, 2, TILE.STEEL);
      paintRect(g, 0, 10, 2, 3, TILE.WATER);
      paintRect(g, 5, 11, 4, 2, TILE.BRICK);
      paintRect(g, 10, 12, 3, 2, TILE.BUSH);
      paintRect(g, 2, 14, 3, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 17:
      paintRect(g, 2, 3, 2, 8, TILE.BRICK);
      paintRect(g, 6, 3, 2, 5, TILE.STEEL);
      paintRect(g, 10, 4, 3, 2, TILE.BRICK);
      paintRect(g, 6, 10, 5, 2, TILE.BRICK);
      paintRect(g, 2, 13, 4, 2, TILE.BUSH);
      paintRect(g, 9, 13, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 18:
      paintRect(g, 3, 3, 6, 1, TILE.BRICK);
      paintRect(g, 4, 4, 4, 1, TILE.STEEL);
      paintRect(g, 5, 5, 2, 2, TILE.BRICK);
      paintRect(g, 1, 8, 3, 2, TILE.BUSH);
      paintRect(g, 7, 8, 4, 2, TILE.WATER);
      paintRect(g, 3, 12, 5, 2, TILE.BRICK);
      paintRect(g, 10, 12, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 19:
      paintRect(g, 1, 4, 4, 2, TILE.STEEL);
      paintRect(g, 7, 4, 4, 2, TILE.STEEL);
      paintRect(g, 5, 4, 2, 2, TILE.BRICK);
      paintRect(g, 2, 8, 5, 2, TILE.BRICK);
      paintRect(g, 9, 8, 4, 2, TILE.BRICK);
      paintRect(g, 4, 12, 3, 2, TILE.STEEL);
      paintRect(g, 9, 12, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 20:
      paintRect(g, 4, 4, 3, 3, TILE.STEEL);
      paintRect(g, 9, 4, 4, 2, TILE.WATER);
      paintRect(g, 1, 8, 4, 2, TILE.BRICK);
      paintRect(g, 7, 8, 3, 3, TILE.STEEL);
      paintRect(g, 11, 8, 2, 3, TILE.BRICK);
      paintRect(g, 3, 12, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 21:
      for (let r = 3; r <= 12; r += 3) {
        paintRect(g, 1, r, 3, 2, TILE.STEEL);
        paintRect(g, 6, r, 3, 2, TILE.BRICK);
        paintRect(g, 11, r + 1, 2, 1, TILE.STEEL);
      }
      paintRect(g, 4, 7, 2, 5, TILE.ICE);
      mirrorX(g);
      break;
    case 22:
      paintRect(g, 2, 3, 8, 1, TILE.STEEL);
      paintRect(g, 2, 4, 1, 5, TILE.BRICK);
      paintRect(g, 9, 4, 1, 5, TILE.BRICK);
      paintRect(g, 5, 6, 2, 4, TILE.WATER);
      paintRect(g, 1, 11, 5, 2, TILE.BRICK);
      paintRect(g, 8, 11, 4, 2, TILE.STEEL);
      paintRect(g, 5, 14, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 23:
      paintRect(g, 1, 3, 2, 4, TILE.STEEL);
      paintRect(g, 5, 3, 4, 2, TILE.BRICK);
      paintRect(g, 11, 3, 2, 3, TILE.STEEL);
      paintRect(g, 3, 7, 4, 2, TILE.WATER);
      paintRect(g, 8, 7, 3, 3, TILE.BUSH);
      paintRect(g, 1, 11, 4, 2, TILE.BRICK);
      paintRect(g, 7, 12, 3, 2, TILE.STEEL);
      paintRect(g, 11, 12, 2, 3, TILE.BRICK);
      mirrorX(g);
      break;
    case 24:
      paintRect(g, 2, 3, 3, 2, TILE.STEEL);
      paintRect(g, 7, 3, 3, 2, TILE.STEEL);
      paintRect(g, 5, 4, 2, 3, TILE.BRICK);
      paintRect(g, 0, 7, 3, 2, TILE.WATER);
      paintRect(g, 4, 7, 4, 2, TILE.ICE);
      paintRect(g, 10, 7, 3, 2, TILE.STEEL);
      paintRect(g, 2, 10, 4, 2, TILE.BRICK);
      paintRect(g, 8, 10, 3, 2, TILE.BUSH);
      paintRect(g, 5, 13, 3, 2, TILE.STEEL);
      paintRect(g, 10, 13, 2, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 25: // Steppe Forest Belts
      paintRect(g, 1, 4, 5, 2, TILE.BUSH);
      paintRect(g, 8, 4, 4, 2, TILE.BRICK);
      paintRect(g, 3, 8, 4, 2, TILE.BRICK);
      paintRect(g, 9, 8, 3, 2, TILE.STEEL);
      paintRect(g, 1, 12, 4, 3, TILE.BUSH);
      paintRect(g, 7, 12, 4, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 26: // Suez Canal Crossing
      paintRect(g, 5, 2, 2, 6, TILE.WATER);
      paintRect(g, 5, 11, 2, 5, TILE.WATER);
      paintRect(g, 2, 5, 2, 3, TILE.BRICK);
      paintRect(g, 9, 4, 3, 2, TILE.STEEL);
      paintRect(g, 8, 9, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 27: // Mekong Jungle River
      paintRect(g, 0, 6, 4, 2, TILE.WATER);
      paintRect(g, 7, 5, 4, 3, TILE.BUSH);
      paintRect(g, 11, 7, 2, 2, TILE.WATER);
      paintRect(g, 2, 10, 4, 3, TILE.BUSH);
      paintRect(g, 7, 10, 3, 2, TILE.BRICK);
      paintRect(g, 4, 3, 3, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 28: // Mountain Pass Bastion
      paintRect(g, 0, 3, 4, 3, TILE.STEEL);
      paintRect(g, 6, 4, 3, 2, TILE.BRICK);
      paintRect(g, 11, 5, 2, 2, TILE.STEEL);
      paintRect(g, 2, 8, 4, 2, TILE.BRICK);
      paintRect(g, 8, 9, 3, 2, TILE.BRICK);
      paintRect(g, 0, 12, 3, 2, TILE.STEEL);
      paintRect(g, 5, 13, 4, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 29: // Pacific Island Atoll
      paintRect(g, 3, 4, 3, 3, TILE.WATER);
      paintRect(g, 9, 4, 3, 2, TILE.BUSH);
      paintRect(g, 1, 9, 3, 2, TILE.BRICK);
      paintRect(g, 6, 8, 4, 2, TILE.STEEL);
      paintRect(g, 11, 9, 2, 2, TILE.WATER);
      paintRect(g, 3, 12, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 30: // Rhine Industrial Corridor
      for (let c = 2; c <= 10; c += 4) {
        paintRect(g, c, 3, 2, 4, TILE.STEEL);
        paintRect(g, c, 9, 2, 4, TILE.BRICK);
      }
      paintRect(g, 4, 6, 2, 2, TILE.BUSH);
      paintRect(g, 8, 12, 2, 2, TILE.WATER);
      mirrorX(g);
      break;
    case 31: // Arctic Radar Base
      paintRect(g, 2, 3, 5, 3, TILE.ICE);
      paintRect(g, 9, 3, 3, 2, TILE.STEEL);
      paintRect(g, 1, 7, 3, 2, TILE.BRICK);
      paintRect(g, 6, 7, 5, 3, TILE.ICE);
      paintRect(g, 3, 11, 4, 2, TILE.STEEL);
      paintRect(g, 9, 12, 3, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 32: // Sahara Oil Refinery
      paintRect(g, 2, 3, 3, 2, TILE.BRICK);
      paintRect(g, 7, 3, 4, 2, TILE.STEEL);
      paintRect(g, 1, 7, 4, 2, TILE.BRICK);
      paintRect(g, 7, 7, 3, 2, TILE.BRICK);
      paintRect(g, 11, 8, 2, 3, TILE.STEEL);
      paintRect(g, 3, 12, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 33: // Korean DMZ Trenchline
      paintRect(g, 1, 5, 10, 1, TILE.BRICK);
      paintRect(g, 4, 5, 2, 1, TILE.STEEL);
      paintRect(g, 9, 5, 2, 1, TILE.STEEL);
      paintRect(g, 2, 9, 4, 2, TILE.BUSH);
      paintRect(g, 8, 9, 4, 2, TILE.BRICK);
      paintRect(g, 1, 13, 3, 2, TILE.STEEL);
      paintRect(g, 6, 13, 4, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 34: // Amazon Riverhead
      paintRect(g, 2, 3, 4, 4, TILE.BUSH);
      paintRect(g, 8, 4, 3, 2, TILE.WATER);
      paintRect(g, 1, 9, 3, 2, TILE.WATER);
      paintRect(g, 6, 8, 4, 3, TILE.BUSH);
      paintRect(g, 11, 9, 2, 2, TILE.BRICK);
      paintRect(g, 3, 13, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 35: // Strait of Hormuz Naval Fort
      paintRect(g, 0, 5, 5, 2, TILE.WATER);
      paintRect(g, 8, 5, 4, 2, TILE.STEEL);
      paintRect(g, 3, 9, 4, 2, TILE.BRICK);
      paintRect(g, 9, 9, 4, 2, TILE.WATER);
      paintRect(g, 1, 12, 3, 2, TILE.BRICK);
      paintRect(g, 6, 13, 4, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 36: // Superpower Command Citadel
      paintRect(g, 2, 3, 4, 2, TILE.STEEL);
      paintRect(g, 8, 3, 3, 2, TILE.STEEL);
      paintRect(g, 1, 7, 3, 2, TILE.BRICK);
      paintRect(g, 6, 7, 4, 2, TILE.STEEL);
      paintRect(g, 11, 7, 2, 2, TILE.BRICK);
      paintRect(g, 2, 11, 4, 2, TILE.BRICK);
      paintRect(g, 8, 11, 3, 2, TILE.BUSH);
      paintRect(g, 5, 14, 3, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 37: // Alaska Bering Ice Crossing
      paintRect(g, 1, 4, 5, 3, TILE.ICE);
      paintRect(g, 8, 4, 4, 2, TILE.STEEL);
      paintRect(g, 0, 8, 4, 2, TILE.WATER);
      paintRect(g, 6, 8, 5, 3, TILE.ICE);
      paintRect(g, 2, 12, 4, 2, TILE.BRICK);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 38: // Greenland Night Radar Array
      paintRect(g, 3, 3, 3, 2, TILE.STEEL);
      paintRect(g, 9, 3, 3, 3, TILE.ICE);
      paintRect(g, 1, 7, 4, 2, TILE.BUSH);
      paintRect(g, 7, 7, 3, 2, TILE.STEEL);
      paintRect(g, 3, 11, 5, 2, TILE.ICE);
      paintRect(g, 10, 12, 2, 3, TILE.BRICK);
      mirrorX(g);
      break;
    case 39: // Gibraltar Refinery Dockyard
      paintRect(g, 0, 5, 3, 3, TILE.WATER);
      paintRect(g, 5, 4, 3, 2, TILE.BRICK);
      paintRect(g, 10, 4, 3, 2, TILE.STEEL);
      paintRect(g, 3, 9, 4, 2, TILE.STEEL);
      paintRect(g, 9, 9, 3, 2, TILE.BRICK);
      paintRect(g, 2, 13, 4, 2, TILE.BRICK);
      paintRect(g, 8, 13, 3, 2, TILE.BUSH);
      g[6][4] = TILE.FUEL;
      g[11][7] = TILE.FUEL;
      mirrorX(g);
      break;
    case 40: // Danube Urban Bridges
      paintRect(g, 0, 8, 4, 2, TILE.WATER);
      paintRect(g, 7, 8, 4, 2, TILE.WATER);
      paintRect(g, 2, 4, 4, 2, TILE.BRICK);
      paintRect(g, 8, 4, 3, 2, TILE.BRICK);
      paintRect(g, 4, 11, 4, 2, TILE.BRICK);
      paintRect(g, 10, 11, 3, 2, TILE.STEEL);
      paintRect(g, 1, 13, 3, 2, TILE.BUSH);
      mirrorX(g);
      break;
    case 41: // Black Sea Night Fortress
      paintRect(g, 0, 4, 3, 2, TILE.WATER);
      paintRect(g, 4, 4, 4, 2, TILE.STEEL);
      paintRect(g, 10, 4, 3, 2, TILE.BRICK);
      paintRect(g, 2, 8, 4, 3, TILE.BUSH);
      paintRect(g, 8, 8, 4, 2, TILE.STEEL);
      paintRect(g, 4, 12, 4, 2, TILE.BRICK);
      paintRect(g, 10, 13, 3, 2, TILE.STEEL);
      g[6][9] = TILE.FUEL;
      mirrorX(g);
      break;
    case 42: // Baltic Industrial Port
      for (let i = 0; i < 3; i++) {
        paintRect(g, 2 + i * 4, 3, 2, 3, TILE.BRICK);
        paintRect(g, 2 + i * 4, 9, 2, 3, i === 1 ? TILE.STEEL : TILE.BRICK);
      }
      paintRect(g, 0, 6, 2, 2, TILE.WATER);
      paintRect(g, 5, 13, 4, 2, TILE.BUSH);
      g[7][4] = TILE.FUEL;
      mirrorX(g);
      break;
    case 43: // Gobi Tank Steppe
      paintRect(g, 3, 4, 4, 2, TILE.BRICK);
      paintRect(g, 9, 5, 3, 2, TILE.BUSH);
      paintRect(g, 1, 9, 3, 2, TILE.STEEL);
      paintRect(g, 6, 9, 4, 2, TILE.BRICK);
      paintRect(g, 3, 13, 5, 2, TILE.BUSH);
      paintRect(g, 10, 13, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 44: // Taiwan Strait Night Landing
      paintRect(g, 0, 6, 5, 2, TILE.WATER);
      paintRect(g, 8, 6, 3, 2, TILE.WATER);
      paintRect(g, 5, 4, 3, 2, TILE.STEEL);
      paintRect(g, 2, 10, 4, 2, TILE.STEEL);
      paintRect(g, 8, 10, 4, 2, TILE.BRICK);
      paintRect(g, 5, 13, 3, 2, TILE.BUSH);
      g[8][6] = TILE.FUEL;
      mirrorX(g);
      break;
    case 45: // Mekong Jungle Ambush
      paintRect(g, 1, 3, 4, 4, TILE.BUSH);
      paintRect(g, 7, 4, 4, 2, TILE.WATER);
      paintRect(g, 3, 8, 4, 3, TILE.BUSH);
      paintRect(g, 9, 8, 3, 2, TILE.BRICK);
      paintRect(g, 1, 12, 3, 2, TILE.WATER);
      paintRect(g, 6, 12, 4, 2, TILE.BRICK);
      paintRect(g, 11, 13, 2, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 46: // Indus Canyon Pass
      paintRect(g, 0, 3, 3, 4, TILE.STEEL);
      paintRect(g, 5, 4, 4, 2, TILE.BRICK);
      paintRect(g, 11, 4, 2, 3, TILE.STEEL);
      paintRect(g, 2, 9, 4, 2, TILE.BRICK);
      paintRect(g, 8, 9, 3, 2, TILE.STEEL);
      paintRect(g, 1, 13, 3, 2, TILE.BUSH);
      paintRect(g, 6, 13, 4, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 47: // Andes Industrial Ridge
      paintRect(g, 2, 3, 3, 2, TILE.STEEL);
      paintRect(g, 7, 3, 4, 2, TILE.BRICK);
      paintRect(g, 1, 7, 4, 2, TILE.BRICK);
      paintRect(g, 7, 7, 3, 2, TILE.STEEL);
      paintRect(g, 11, 8, 2, 3, TILE.BRICK);
      paintRect(g, 3, 12, 4, 2, TILE.STEEL);
      paintRect(g, 9, 13, 3, 2, TILE.BUSH);
      g[5][6] = TILE.FUEL;
      mirrorX(g);
      break;
    case 48: // Patagonia Tank Flats
      paintRect(g, 2, 4, 4, 2, TILE.BRICK);
      paintRect(g, 8, 4, 3, 2, TILE.STEEL);
      paintRect(g, 4, 8, 4, 3, TILE.BUSH);
      paintRect(g, 10, 8, 3, 2, TILE.BRICK);
      paintRect(g, 1, 12, 4, 2, TILE.BRICK);
      paintRect(g, 7, 13, 4, 2, TILE.STEEL);
      mirrorX(g);
      break;
    case 49: // East Africa Rift Savanna
      paintRect(g, 1, 4, 4, 3, TILE.BUSH);
      paintRect(g, 7, 4, 3, 2, TILE.BRICK);
      paintRect(g, 11, 5, 2, 2, TILE.WATER);
      paintRect(g, 3, 9, 4, 2, TILE.BRICK);
      paintRect(g, 9, 9, 3, 2, TILE.STEEL);
      paintRect(g, 2, 13, 5, 2, TILE.BUSH);
      paintRect(g, 9, 13, 3, 2, TILE.BRICK);
      mirrorX(g);
      break;
    case 50: // New Zealand Southern Bastion (Final Citadel)
    default:
      paintRect(g, 0, 5, 4, 2, TILE.WATER);
      paintRect(g, 6, 4, 4, 2, TILE.STEEL);
      paintRect(g, 11, 4, 2, 2, TILE.STEEL);
      paintRect(g, 2, 8, 4, 2, TILE.BRICK);
      paintRect(g, 8, 8, 4, 2, TILE.STEEL);
      paintRect(g, 1, 12, 3, 2, TILE.BUSH);
      paintRect(g, 6, 12, 4, 2, TILE.STEEL);
      paintRect(g, 11, 13, 2, 2, TILE.BRICK);
      g[6][5] = TILE.FUEL;
      g[10][7] = TILE.FUEL;
      mirrorX(g);
      break;
  }

  // Sprinkle Anti-Tank Mines on mid/high-tier regional maps for ambush tactics!
  if (n >= 4) {
    const mineCoords = n % 2 === 0
      ? [[6, 6], [19, 6], [11, 10], [14, 10]]
      : [[8, 7], [17, 7], [5, 11], [20, 11]];
    for (const [mc, mr] of mineCoords) {
      if (g[mr][mc] === TILE.EMPTY) g[mr][mc] = TILE.MINE;
    }
  }

  return finalizeCampaignGrid(g);
}

// Legacy 24-level list kept for LAN Co-op & backward compat
function buildWaveRoster(levelNum) {
  const isBoss = levelNum % 4 === 0;
  const total = Math.min(28, 8 + Math.floor(levelNum * 0.85));
  const list = [];
  for (let i = 0; i < total; i++) {
    const r = (i * 37 + levelNum * 13) % 100;
    if (levelNum <= 2) list.push(r < 55 ? 'scout' : r < 85 ? 'bmp' : 'assault');
    else if (levelNum <= 6) list.push(r < 28 ? 'scout' : r < 58 ? 'bmp' : r < 86 ? 'assault' : 'heavy');
    else if (levelNum <= 12) list.push(r < 18 ? 'bmp' : r < 42 ? 'fast' : r < 70 ? 'assault' : r < 88 ? 'heavy' : 'rocket');
    else if (levelNum <= 18) list.push(r < 14 ? 'bmp' : r < 34 ? 'fast' : r < 60 ? 'assault' : r < 80 ? 'heavy' : 'rocket');
    else list.push(r < 18 ? 'bmp' : r < 44 ? 'assault' : r < 74 ? 'heavy' : 'rocket');
  }
  if (isBoss) list.push('boss');
  return list;
}

const LEVEL_NAMES = [
  { ru: 'Кирпичный Рубеж', en: 'Brick Outpost' },
  { ru: 'Бульварная Засада', en: 'Boulevard Ambush' },
  { ru: 'Два Канала', en: 'Twin Canals' },
  { ru: 'Осада Площади', en: 'City Square Siege' },
  { ru: 'Кирпичный Лабиринт', en: 'Brick Labyrinth' },
  { ru: 'Центральный Парк', en: 'Central Park' },
  { ru: 'Ледяная Трасса', en: 'Frozen Highway' },
  { ru: 'Плотина Стужи', en: 'Frostbite Dam' },
  { ru: 'Хвойный Прорыв', en: 'Pine Ambush' },
  { ru: 'Ледокол', en: 'Icebreaker' },
  { ru: 'Снежный Бастион', en: 'Snow Bastion' },
  { ru: 'Ледяная Цитадель', en: 'Glacial Fortress' },
  { ru: 'Песчаный Форпост', en: 'Sandstone Outpost' },
  { ru: 'Мираж Оазиса', en: 'Oasis Mirage' },
  { ru: 'Каньон Скорпиона', en: 'Scorpion Canyon' },
  { ru: 'Цитадель Дюн', en: 'Dune Citadel' },
  { ru: 'Бункер Бури', en: 'Storm Bunker' },
  { ru: 'Две Пирамиды', en: 'Twin Pyramids' },
  { ru: 'Внешний Вал', en: 'Outer Ramparts' },
  { ru: 'Ядро Реактора', en: 'Reactor Core' },
  { ru: 'Железный Строй', en: 'Iron Gauntlet' },
  { ru: 'Стальной Лабиринт', en: 'Steel Maze' },
  { ru: 'Преторианцы', en: 'Praetorian Guard' },
  { ru: 'ЖЕЛЕЗНЫЙ БАСТИОН', en: 'IRON BASTION' }
];

export const CAMPAIGN_LEVELS = Array.from({ length: 24 }, (_, idx) => {
  const num = idx + 1;
  const biome = num <= 6 ? 'city' : num <= 12 ? 'winter' : num <= 18 ? 'desert' : 'citadel';
  const isBoss = num % 4 === 0;
  return {
    id: num,
    biome,
    isBoss,
    name: LEVEL_NAMES[idx],
    maxActiveEnemies: Math.min(8, 4 + Math.floor(num / 5)),
    spawnInterval: Math.max(1.5, 3.0 - num * 0.055),
    enemyScale: 1 + idx * 0.065,
    baseReward: 180 + num * 48 + (isBoss ? 260 : 0),
    waves: buildWaveRoster(num),
    buildGrid: () => buildRegionLayout(num)
  };
});

// 8 Dedicated Symmetric Tank CS PvP Arena Maps
function buildCsMap(id) {
  const g = makeEmptyGrid();
  if (id === 'de_brickdust') {
    paintRect(g, 2, 4, 4, 2, TILE.BRICK);
    paintRect(g, 8, 4, 3, 2, TILE.STEEL);
    paintRect(g, 3, 7, 3, 3, TILE.BUSH);
    paintRect(g, 7, 8, 4, 2, TILE.BRICK);
    paintRect(g, 12, 8, 2, 2, TILE.STEEL);
    paintRect(g, 0, 9, 2, 2, TILE.STEEL);
    g[6][6] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
    paintRect(g, 11, 9, 4, 2, TILE.BRICK);
  } else if (id === 'de_bridge') {
    paintRect(g, 0, 9, 4, 2, TILE.WATER);
    paintRect(g, 6, 9, 5, 2, TILE.WATER);
    paintRect(g, 11, 9, 4, 2, TILE.EMPTY);
    paintRect(g, 4, 9, 2, 2, TILE.EMPTY);
    paintRect(g, 2, 5, 3, 2, TILE.BRICK);
    paintRect(g, 7, 5, 3, 2, TILE.BUSH);
    paintRect(g, 11, 5, 2, 2, TILE.STEEL);
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_bunker') {
    paintRect(g, 5, 4, 4, 6, TILE.ICE);
    paintRect(g, 1, 5, 3, 3, TILE.BUSH);
    paintRect(g, 10, 5, 3, 2, TILE.STEEL);
    paintRect(g, 3, 8, 2, 2, TILE.BRICK);
    paintRect(g, 9, 8, 3, 2, TILE.BRICK);
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_refinery') {
    // Oil Refinery: fuel cistern chain-reaction lanes & heavy pipe bunkers
    paintRect(g, 1, 4, 3, 2, TILE.STEEL);
    paintRect(g, 6, 4, 4, 2, TILE.BRICK);
    paintRect(g, 2, 8, 4, 2, TILE.BRICK);
    paintRect(g, 8, 8, 3, 2, TILE.STEEL);
    g[6][4] = TILE.FUEL;
    g[6][11] = TILE.FUEL;
    g[9][6] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_nightops') {
    // Night Stealth: wide bush ambush corridors + concrete sniper islands + flank mines
    paintRect(g, 1, 4, 4, 4, TILE.BUSH);
    paintRect(g, 7, 5, 3, 2, TILE.STEEL);
    paintRect(g, 11, 4, 2, 3, TILE.BRICK);
    paintRect(g, 5, 8, 4, 2, TILE.BUSH);
    paintRect(g, 10, 9, 3, 1, TILE.STEEL);
    g[7][3] = TILE.MINE;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_canyon') {
    // Iron Canyon: armored ridge flanks with fast central kill-box
    paintRect(g, 0, 4, 3, 4, TILE.STEEL);
    paintRect(g, 5, 5, 3, 2, TILE.BRICK);
    paintRect(g, 9, 6, 3, 2, TILE.BRICK);
    paintRect(g, 3, 9, 4, 1, TILE.STEEL);
    g[7][7] = TILE.FUEL;
    g[8][10] = TILE.MINE;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_foundry') {
    // Heavy Reactor Foundry: twin molten water vents + fuel cores
    paintRect(g, 3, 5, 2, 4, TILE.WATER);
    paintRect(g, 7, 4, 3, 2, TILE.STEEL);
    paintRect(g, 11, 5, 2, 2, TILE.BRICK);
    paintRect(g, 6, 8, 3, 2, TILE.BRICK);
    paintRect(g, 0, 8, 2, 2, TILE.BUSH);
    g[7][10] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_harbor') {
    // Naval Harbor: twin dock canals & shipping container alleys
    paintRect(g, 0, 7, 4, 3, TILE.WATER);
    paintRect(g, 8, 8, 3, 2, TILE.WATER);
    paintRect(g, 5, 4, 3, 2, TILE.STEEL);
    paintRect(g, 10, 4, 3, 2, TILE.BRICK);
    paintRect(g, 5, 8, 2, 2, TILE.BRICK);
    g[6][8] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_glacier') {
    // Polar Glacier: huge central ice drift arena + flanking sniper forests
    paintRect(g, 4, 5, 9, 5, TILE.ICE);
    paintRect(g, 1, 4, 3, 4, TILE.BUSH);
    paintRect(g, 8, 4, 3, 1, TILE.STEEL);
    paintRect(g, 5, 8, 3, 2, TILE.BRICK);
    g[7][11] = TILE.MINE;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_oasis') {
    // Desert Oasis: central water pool ringed by palm groves & explosive fuel barrels
    paintRect(g, 9, 7, 4, 3, TILE.WATER);
    paintRect(g, 7, 6, 2, 4, TILE.BUSH);
    paintRect(g, 2, 4, 4, 2, TILE.BRICK);
    paintRect(g, 2, 8, 3, 2, TILE.STEEL);
    g[5][7] = TILE.FUEL;
    g[9][6] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
  } else if (id === 'de_metro') {
    // Metro Bunker: tight steel corridors & close-quarters ambush rooms
    for (let c = 2; c <= 10; c += 4) {
      paintRect(g, c, 4, 2, 3, TILE.STEEL);
      paintRect(g, c + 1, 8, 2, 2, TILE.BRICK);
    }
    g[6][4] = TILE.MINE;
    g[7][10] = TILE.FUEL;
    mirrorX(g);
    mirrorY(g);
  } else {
    // de_citadel
    paintRect(g, 2, 4, 3, 2, TILE.STEEL);
    paintRect(g, 7, 4, 3, 2, TILE.BRICK);
    paintRect(g, 4, 7, 4, 2, TILE.STEEL);
    paintRect(g, 10, 7, 3, 2, TILE.BRICK);
    paintRect(g, 1, 8, 2, 2, TILE.BUSH);
    paintRect(g, 12, 9, 2, 2, TILE.WATER);
    mirrorX(g);
    mirrorY(g);
  }
  return finalizeCsGrid(g);
}

export const CS_MAPS = [
  { id: 'de_brickdust', name: { ru: 'de_brickdust (Пустыня)', en: 'de_brickdust (Desert)' }, biome: 'desert', buildGrid: () => buildCsMap('de_brickdust') },
  { id: 'de_bridge', name: { ru: 'de_bridge (Мосты)', en: 'de_bridge (City Bridges)' }, biome: 'city', buildGrid: () => buildCsMap('de_bridge') },
  { id: 'de_bunker', name: { ru: 'de_bunker (Зимний Бункер)', en: 'de_bunker (Winter Bunker)' }, biome: 'winter', buildGrid: () => buildCsMap('de_bunker') },
  { id: 'de_citadel', name: { ru: 'de_citadel (Цитадель)', en: 'de_citadel (Iron Citadel)' }, biome: 'citadel', buildGrid: () => buildCsMap('de_citadel') },
  { id: 'de_refinery', name: { ru: 'de_refinery (Нефтезавод)', en: 'de_refinery (Oil Refinery)' }, biome: 'industrial', buildGrid: () => buildCsMap('de_refinery') },
  { id: 'de_nightops', name: { ru: 'de_nightops (Ночной Штурм)', en: 'de_nightops (Night Strike)' }, biome: 'night', buildGrid: () => buildCsMap('de_nightops') },
  { id: 'de_canyon', name: { ru: 'de_canyon (Каньон)', en: 'de_canyon (Iron Canyon)' }, biome: 'steppe', buildGrid: () => buildCsMap('de_canyon') },
  { id: 'de_foundry', name: { ru: 'de_foundry (Литейная)', en: 'de_foundry (Reactor Foundry)' }, biome: 'industrial', buildGrid: () => buildCsMap('de_foundry') },
  { id: 'de_harbor', name: { ru: 'de_harbor (Порт)', en: 'de_harbor (Naval Harbor)' }, biome: 'city', buildGrid: () => buildCsMap('de_harbor') },
  { id: 'de_glacier', name: { ru: 'de_glacier (Ледник)', en: 'de_glacier (Polar Glacier)' }, biome: 'winter', buildGrid: () => buildCsMap('de_glacier') },
  { id: 'de_oasis', name: { ru: 'de_oasis (Оазис)', en: 'de_oasis (Desert Oasis)' }, biome: 'desert', buildGrid: () => buildCsMap('de_oasis') },
  { id: 'de_metro', name: { ru: 'de_metro (Метро-Бункер)', en: 'de_metro (Metro Bunker)' }, biome: 'night', buildGrid: () => buildCsMap('de_metro') }
];

// Create live destructible tile state from a raw tile grid (supports both standard 26x20 & tall scrolling Breakthrough maps!)
export function createMapRuntime(rawGrid, biomeId = 'city') {
  const gridH = rawGrid.length;
  const gridW = rawGrid[0]?.length || GRID_W;
  const tiles = Array.from({ length: gridH }, (_, r) => new Uint8Array(rawGrid[r]));
  const brickMask = Array.from({ length: gridH }, (_, r) => {
    const row = new Uint8Array(gridW);
    for (let c = 0; c < gridW; c++) {
      row[c] = tiles[r][c] === TILE.BRICK ? 15 : 0;
    }
    return row;
  });
  const steelHp = Array.from({ length: gridH }, (_, r) => {
    const row = new Uint8Array(gridW);
    for (let c = 0; c < gridW; c++) {
      row[c] = tiles[r][c] === TILE.STEEL ? 2 : 0;
    }
    return row;
  });
  return {
    biomeId,
    biome: BIOMES[biomeId] || BIOMES.city,
    gridW,
    gridH,
    worldW: gridW * TILE_SIZE,
    worldH: gridH * TILE_SIZE,
    tiles,
    brickMask,
    steelHp
  };
}

// Custom Map Storage (Map Editor)
const CUSTOM_MAPS_KEY = 'iron_bastion_custom_maps_v1';

export function loadCustomMaps() {
  try {
    const raw = localStorage.getItem(CUSTOM_MAPS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveCustomMap(mapDef) {
  const list = loadCustomMaps();
  const idx = list.findIndex((m) => m.id === mapDef.id);
  if (idx >= 0) list[idx] = mapDef;
  else list.unshift(mapDef);
  try {
    localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(list.slice(0, 20)));
  } catch { /* ignore */ }
  return list;
}

export function deleteCustomMap(id) {
  const list = loadCustomMaps().filter((m) => m.id !== id);
  try {
    localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
  return list;
}

export function customMapToGrid(mapDef) {
  const g = makeEmptyGrid();
  for (let r = 0; r < GRID_H; r++) {
    const src = mapDef.rows?.[r] || [];
    for (let c = 0; c < GRID_W; c++) {
      g[r][c] = Number(src[c]) || 0;
    }
  }
  return mapDef.mode === 'cs' ? finalizeCsGrid(g) : finalizeCampaignGrid(g);
}

// Strategic Supply Depot coordinates (Endless Front & Regional Supply Mode)
export const ENDLESS_DEPOT_COORDS = [
  { id: 'west', label: 'ALPHA', col: 4, row: 10 },
  { id: 'mid', label: 'BRAVO', col: 13, row: 8 },
  { id: 'east', label: 'CHARLIE', col: 21, row: 10 }
];

// 12 Distinct Handcrafted Endless Front Defense Maps (each with its own unique geometry & biome!)
export const ENDLESS_MAPS = [
  { id: 'steppe_outpost', biome: 'steppe', name: { ru: 'Степной Форпост', en: 'Steppe Outpost' } },
  { id: 'city_bridges', biome: 'city', name: { ru: 'Городские Мосты', en: 'City Bridges' } },
  { id: 'winter_glacier', biome: 'winter', name: { ru: 'Ледяной Котёл', en: 'Frozen Cauldron' } },
  { id: 'desert_oasis', biome: 'desert', name: { ru: 'Пустынный Оазис', en: 'Desert Oasis' } },
  { id: 'jungle_ambush', biome: 'jungle', name: { ru: 'Засада Джунглей', en: 'Jungle Ambush' } },
  { id: 'citadel_fortress', biome: 'citadel', name: { ru: 'Стальная Цитадель', en: 'Steel Citadel' } },
  { id: 'industrial_refinery', biome: 'industrial', name: { ru: 'Нефтезавод (Взрывы)', en: 'Oil Refinery (Blasts)' } },
  { id: 'night_blackout', biome: 'night', name: { ru: 'Ночная Оборона', en: 'Night Blackout' } },
  { id: 'iron_canyon', biome: 'steppe', name: { ru: 'Железный Каньон', en: 'Iron Canyon' } },
  { id: 'fuel_inferno', biome: 'industrial', name: { ru: 'Топливный Ад', en: 'Fuel Inferno' } },
  { id: 'mine_corridor', biome: 'desert', name: { ru: 'Минный Коридор', en: 'Minefield Corridor' } },
  { id: 'twin_dams', biome: 'winter', name: { ru: 'Две Плотины', en: 'Twin Ice Dams' } }
];

export function getEndlessMapDef(mapOrBiomeId) {
  return ENDLESS_MAPS.find((m) => m.id === mapOrBiomeId)
    || ENDLESS_MAPS.find((m) => m.biome === mapOrBiomeId)
    || ENDLESS_MAPS[0];
}

export function buildEndlessStrategyGrid(mapOrBiomeId = 'steppe_outpost') {
  const def = getEndlessMapDef(mapOrBiomeId);
  const g = makeEmptyGrid();

  switch (def.id) {
    case 'city_bridges':
      paintRect(g, 0, 6, 4, 2, TILE.WATER);
      paintRect(g, 7, 6, 4, 2, TILE.WATER);
      paintRect(g, 2, 3, 4, 2, TILE.BRICK);
      paintRect(g, 8, 3, 3, 2, TILE.STEEL);
      paintRect(g, 1, 13, 4, 2, TILE.BRICK);
      paintRect(g, 7, 12, 4, 2, TILE.BRICK);
      paintRect(g, 11, 13, 2, 2, TILE.STEEL);
      break;
    case 'winter_glacier':
      paintRect(g, 5, 3, 6, 11, TILE.ICE);
      paintRect(g, 1, 4, 3, 3, TILE.STEEL);
      paintRect(g, 1, 12, 4, 2, TILE.BUSH);
      paintRect(g, 8, 12, 3, 2, TILE.BRICK);
      paintRect(g, 11, 4, 2, 2, TILE.STEEL);
      break;
    case 'desert_oasis':
      paintRect(g, 6, 5, 3, 3, TILE.WATER);
      paintRect(g, 5, 4, 5, 1, TILE.BUSH);
      paintRect(g, 1, 4, 3, 2, TILE.BRICK);
      paintRect(g, 10, 4, 3, 2, TILE.BRICK);
      paintRect(g, 2, 13, 4, 2, TILE.BRICK);
      paintRect(g, 8, 12, 3, 2, TILE.STEEL);
      g[6][2] = TILE.FUEL;
      break;
    case 'jungle_ambush':
      paintRect(g, 1, 3, 5, 4, TILE.BUSH);
      paintRect(g, 7, 3, 4, 3, TILE.BUSH);
      paintRect(g, 0, 12, 3, 2, TILE.WATER);
      paintRect(g, 5, 12, 4, 3, TILE.BUSH);
      paintRect(g, 10, 12, 3, 2, TILE.BRICK);
      paintRect(g, 6, 7, 2, 2, TILE.STEEL);
      break;
    case 'citadel_fortress':
      paintRect(g, 1, 4, 4, 2, TILE.STEEL);
      paintRect(g, 7, 4, 4, 2, TILE.STEEL);
      paintRect(g, 6, 7, 3, 2, TILE.BRICK);
      paintRect(g, 1, 13, 4, 2, TILE.STEEL);
      paintRect(g, 7, 13, 4, 2, TILE.BRICK);
      g[6][5] = TILE.MINE;
      break;
    case 'industrial_refinery':
      paintRect(g, 2, 3, 3, 2, TILE.STEEL);
      paintRect(g, 7, 3, 3, 2, TILE.BRICK);
      paintRect(g, 6, 7, 3, 2, TILE.STEEL);
      paintRect(g, 2, 13, 3, 2, TILE.BRICK);
      paintRect(g, 8, 12, 3, 2, TILE.STEEL);
      g[5][3] = TILE.FUEL;
      g[5][10] = TILE.FUEL;
      g[11][7] = TILE.FUEL;
      g[13][6] = TILE.FUEL;
      break;
    case 'night_blackout':
      paintRect(g, 1, 4, 4, 3, TILE.BUSH);
      paintRect(g, 7, 4, 3, 2, TILE.STEEL);
      paintRect(g, 7, 11, 4, 3, TILE.BUSH);
      paintRect(g, 2, 13, 3, 2, TILE.STEEL);
      paintRect(g, 11, 4, 2, 3, TILE.BRICK);
      g[6][6] = TILE.MINE;
      g[12][5] = TILE.MINE;
      break;
    case 'iron_canyon':
      paintRect(g, 0, 3, 3, 5, TILE.STEEL);
      paintRect(g, 6, 4, 4, 2, TILE.BRICK);
      paintRect(g, 11, 4, 2, 2, TILE.STEEL);
      paintRect(g, 0, 12, 3, 4, TILE.STEEL);
      paintRect(g, 6, 12, 4, 2, TILE.BRICK);
      g[6][10] = TILE.FUEL;
      break;
    case 'fuel_inferno':
      paintRect(g, 2, 4, 2, 3, TILE.BRICK);
      paintRect(g, 7, 4, 3, 2, TILE.BRICK);
      paintRect(g, 2, 13, 3, 2, TILE.BRICK);
      paintRect(g, 7, 13, 3, 2, TILE.BRICK);
      for (const [fc, fr] of [[5, 4], [10, 5], [7, 7], [1, 7], [6, 12], [11, 13]]) g[fr][fc] = TILE.FUEL;
      break;
    case 'mine_corridor':
      paintRect(g, 2, 4, 4, 2, TILE.BRICK);
      paintRect(g, 8, 4, 3, 2, TILE.STEEL);
      paintRect(g, 2, 13, 4, 2, TILE.STEEL);
      paintRect(g, 8, 12, 3, 2, TILE.BRICK);
      for (const [mc, mr] of [[6, 5], [10, 6], [7, 10], [2, 7], [6, 13]]) g[mr][mc] = TILE.MINE;
      break;
    case 'twin_dams':
      paintRect(g, 0, 6, 5, 2, TILE.WATER);
      paintRect(g, 6, 5, 4, 3, TILE.ICE);
      paintRect(g, 10, 6, 3, 2, TILE.WATER);
      paintRect(g, 2, 3, 3, 2, TILE.STEEL);
      paintRect(g, 8, 3, 3, 2, TILE.BRICK);
      paintRect(g, 2, 13, 4, 2, TILE.BRICK);
      paintRect(g, 8, 13, 3, 2, TILE.STEEL);
      break;
    case 'steppe_outpost':
    default:
      paintRect(g, 2, 4, 3, 2, TILE.BRICK);
      paintRect(g, 7, 3, 3, 2, TILE.STEEL);
      paintRect(g, 11, 4, 2, 2, TILE.BRICK);
      paintRect(g, 1, 7, 2, 2, TILE.BUSH);
      paintRect(g, 7, 7, 3, 2, TILE.BRICK);
      paintRect(g, 1, 13, 3, 2, TILE.STEEL);
      paintRect(g, 6, 13, 3, 2, TILE.BRICK);
      paintRect(g, 10, 12, 2, 2, TILE.BUSH);
      break;
  }

  mirrorX(g);

  for (const dep of ENDLESS_DEPOT_COORDS) {
    paintRect(g, dep.col - 1, dep.row - 1, 3, 3, TILE.EMPTY);
  }
  return finalizeCampaignGrid(g);
}

// ---------------- INFINITE FORWARD BREAKTHROUGH GENERATOR (26 x 54 Tall Scrolling Warfront!) ----------------
export const BREAKTHROUGH_H = 54;
const BREAKTHROUGH_BIOMES = ['steppe', 'city', 'industrial', 'desert', 'winter', 'night', 'jungle', 'citadel'];
const SECTOR_TITLES_RU = [
  'Линия Прорыва', 'Промзона «Восток»', 'Мост Свободы', 'Высота 304',
  'Нефтяной Терминал', 'Ночной Плацдарм', 'Железный Каньон', 'Цитадель Севера',
  'Степной Коридор', 'Крепость Рубеж', 'Танковый Кулак', 'Стальной Хребет',
  'Портовый Вал', 'Ледяной Пролив', 'Оазис Бури', 'Реактор Омега'
];
const SECTOR_TITLES_EN = [
  'Breakthrough Line', 'East Refinery', 'Freedom Bridge', 'Hill 304',
  'Oil Terminal', 'Night Beachhead', 'Iron Canyon', 'Northern Citadel',
  'Steppe Corridor', 'Frontier Bastion', 'Armored Fist', 'Steel Ridge',
  'Harbor Rampart', 'Glacier Strait', 'Storm Oasis', 'Reactor Omega'
];

export const SECTOR_MUTATORS = [
  { id: 'standard', ru: 'СТАНДАРТНЫЙ ШТУРМ', en: 'STANDARD ASSAULT' },
  { id: 'oil_inferno', ru: 'НЕФТЯНОЙ АД (+ЦИСТЕРНЫ)', en: 'OIL INFERNO (+FUEL)' },
  { id: 'mine_belt', ru: 'МИННЫЙ РУБЕЖ (+МИНЫ)', en: 'MINEFIELD BELT (+MINES)' },
  { id: 'drone_storm', ru: 'ШТОРМ БПЛА (ПВО ТРЕВОГА)', en: 'UAV STORM (AA ALERT)' },
  { id: 'loot_convoy', ru: 'ТРОФЕЙНЫЙ КОНВОЙ (+ЗОЛОТО)', en: 'LOOT CONVOY (+GOLD)' },
  { id: 'iron_guard', ru: 'ЖЕЛЕЗНАЯ ГВАРДИЯ (ЭЛИТА)', en: 'IRON GUARD (ELITES)' }
];

export function buildBreakthroughSector(sectorNum = 1, biomeOverride = null) {
  const H = BREAKTHROUGH_H;
  const g = Array.from({ length: H }, () => new Uint8Array(GRID_W));
  let seed = (sectorNum * 2654435761 + 1013904223) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const paintTall = (x, y, w, h, tile) => {
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) {
        if (r >= 0 && r < H && c >= 0 && c < GRID_W) g[r][c] = tile;
      }
    }
  };

  const biomeId = biomeOverride || BREAKTHROUGH_BIOMES[(sectorNum - 1) % BREAKTHROUGH_BIOMES.length];
  const pattern = (sectorNum - 1) % 16;
  const mutator = sectorNum <= 1 ? SECTOR_MUTATORS[0] : SECTOR_MUTATORS[(sectorNum * 5 + 1) % SECTOR_MUTATORS.length];

  // --- ZONE 1 (rows 34..46): 16 Distinct Forward Defense Archetypes ---
  if (pattern % 5 === 0) {
    // Armored River Crossing with 3 bridges
    paintTall(0, 41, 4, 2, TILE.WATER);
    paintTall(7, 41, 4, 2, TILE.WATER);
    paintTall(15, 41, 4, 2, TILE.WATER);
    paintTall(22, 41, 4, 2, TILE.WATER);
    paintTall(2, 38, 3, 2, TILE.BRICK);
    paintTall(9, 38, 3, 2, TILE.BRICK);
    paintTall(14, 38, 3, 2, TILE.BRICK);
    paintTall(21, 38, 3, 2, TILE.BRICK);
  } else if (pattern % 5 === 1) {
    // Urban Cauldron & Flanking Groves
    paintTall(1, 40, 4, 3, TILE.BUSH);
    paintTall(21, 40, 4, 3, TILE.BUSH);
    paintTall(6, 39, 5, 2, TILE.BRICK);
    paintTall(15, 39, 5, 2, TILE.BRICK);
    paintTall(11, 41, 4, 1, TILE.STEEL);
  } else if (pattern % 5 === 2) {
    // Oil Refinery Fuel Maze (extra chain blasts!)
    paintTall(2, 42, 4, 2, TILE.STEEL);
    paintTall(20, 42, 4, 2, TILE.STEEL);
    paintTall(8, 40, 3, 3, TILE.BRICK);
    paintTall(15, 40, 3, 3, TILE.BRICK);
    g[40][6] = TILE.FUEL;
    g[40][19] = TILE.FUEL;
    g[39][12] = TILE.FUEL;
    g[39][13] = TILE.FUEL;
  } else if (pattern % 5 === 3) {
    // Frozen Highway / Canyon Chokepoint
    paintTall(0, 39, 4, 4, TILE.STEEL);
    paintTall(22, 39, 4, 4, TILE.STEEL);
    paintTall(7, 38, 12, 3, biomeId === 'winter' ? TILE.ICE : TILE.BUSH);
    paintTall(5, 42, 3, 2, TILE.BRICK);
    paintTall(18, 42, 3, 2, TILE.BRICK);
  } else {
    // Twin Fortress & Jungle Ambush
    paintTall(3, 41, 5, 2, TILE.STEEL);
    paintTall(18, 41, 5, 2, TILE.STEEL);
    paintTall(10, 39, 6, 2, TILE.BRICK);
    paintTall(1, 37, 4, 3, TILE.BUSH);
    paintTall(21, 37, 4, 3, TILE.BUSH);
  }
  paintTall(4, 34, 3, 2, TILE.BRICK);
  paintTall(19, 34, 3, 2, TILE.BRICK);

  // --- ZONE 2 (rows 18..32): Heavy Armored Trench Line & Supply Refinery ---
  paintTall(2, 29, 4, 2, TILE.STEEL);
  paintTall(20, 29, 4, 2, TILE.STEEL);
  paintTall(8, 28, 4, 2, TILE.BRICK);
  paintTall(14, 28, 4, 2, TILE.BRICK);
  if (biomeId === 'winter' || pattern === 4) {
    paintTall(5, 24, 16, 2, TILE.ICE);
  } else if (pattern === 3 || pattern === 8) {
    paintTall(3, 24, 4, 2, TILE.WATER);
    paintTall(19, 24, 4, 2, TILE.WATER);
  } else {
    paintTall(1, 24, 4, 3, TILE.BUSH);
    paintTall(21, 24, 4, 3, TILE.BUSH);
  }
  paintTall(6, 22, 3, 2, TILE.BRICK);
  paintTall(17, 22, 3, 2, TILE.BRICK);
  paintTall(11, 23, 4, 2, TILE.STEEL);

  // Procedural midfield cover blocks for fresh variety every sector
  for (let i = 0; i < 6; i++) {
    const col = 2 + Math.floor(rand() * 9);
    const row = 15 + Math.floor(rand() * 28);
    const tile = rand() < 0.55 ? TILE.BRICK : rand() < 0.8 ? TILE.BUSH : TILE.STEEL;
    paintTall(col, row, 2, 2, tile);
    paintTall(GRID_W - col - 2, row, 2, 2, tile);
  }

  // --- ZONE 3 (rows 4..16): Enemy Citadel Approach & Command Bunker ---
  paintTall(3, 13, 4, 2, TILE.STEEL);
  paintTall(19, 13, 4, 2, TILE.STEEL);
  paintTall(9, 12, 8, 2, TILE.BRICK);
  paintTall(2, 7, 3, 3, TILE.BRICK);
  paintTall(21, 7, 3, 3, TILE.BRICK);
  paintTall(8, 6, 3, 2, TILE.STEEL);
  paintTall(15, 6, 3, 2, TILE.STEEL);

  // Clear checkpoint zones & spawn corridors
  const cp1Row = 36;
  const cp2Row = 20;
  paintTall(10, cp1Row - 2, 6, 4, TILE.EMPTY);
  paintTall(10, cp2Row - 2, 6, 4, TILE.EMPTY);

  // Explosive Fuel Cisterns near enemy bunkers & cover (extra clusters on Oil Inferno mutator!)
  const fuelSpots = [
    [5, 38], [20, 38], [12, 32], [13, 32],
    [6, 28], [19, 28], [8, 21], [17, 21],
    [7, 13], [18, 13], [10, 8], [15, 8],
    ...(mutator.id === 'oil_inferno' ? [[9, 34], [16, 34], [4, 24], [21, 24], [12, 16], [13, 16]] : [])
  ];
  for (const [fc, fr] of fuelSpots) {
    g[fr][fc] = TILE.FUEL;
  }

  // Tactical Anti-Tank Mines on enemy flanks & approaches (doubled on Mine Belt mutator!)
  const mineSpots = [
    [7, 33], [18, 33], [10, 26], [15, 26], [8, 15], [17, 15],
    ...(mutator.id === 'mine_belt' ? [[4, 30], [21, 30], [6, 20], [19, 20], [11, 10], [14, 10]] : [])
  ];
  for (const [mc, mr] of mineSpots) {
    if (g[mr][mc] === TILE.EMPTY) g[mr][mc] = TILE.MINE;
  }

  // Flanking Gold Loot Crate spots (+2 extra crates on Loot Convoy mutator!)
  const lootSpots = [
    { col: 2.5, row: 36.5 },
    { col: 23.5, row: 26.5 },
    { col: 2.5, row: 16.5 },
    { col: 23.5, row: 10.5 },
    ...(mutator.id === 'loot_convoy' ? [{ col: 23.5, row: 36.5 }, { col: 2.5, row: 26.5 }] : [])
  ];
  for (const ls of lootSpots) {
    paintTall(Math.floor(ls.col) - 1, Math.floor(ls.row) - 1, 2, 2, TILE.EMPTY);
  }

  // Southern Allied FOB Launch Area (rows 47..53)
  paintTall(2, 48, 22, 6, TILE.EMPTY);
  const blueHqRing = [
    [11, 50], [12, 50], [13, 50], [14, 50],
    [11, 51], [14, 51], [11, 52], [14, 52], [11, 53], [14, 53]
  ];
  const blueHqTiles = [[12, 51], [13, 51], [12, 52], [13, 52]];
  for (const [c, r] of blueHqRing) g[r][c] = TILE.BRICK;
  for (const [c, r] of blueHqTiles) g[r][c] = TILE.HQ_BLUE;

  // Northern Enemy Command HQ Citadel (rows 0..3)
  paintTall(8, 0, 10, 5, TILE.EMPTY);
  const redHqRing = [
    [11, 0], [14, 0], [11, 1], [14, 1],
    [11, 2], [12, 2], [13, 2], [14, 2]
  ];
  const redHqTiles = [[12, 0], [13, 0], [12, 1], [13, 1]];
  for (const [c, r] of redHqRing) g[r][c] = sectorNum >= 3 ? TILE.STEEL : TILE.BRICK;
  for (const [c, r] of redHqTiles) g[r][c] = TILE.HQ_RED;

  const isTwinBoss = sectorNum % 5 === 0;
  const garrisons = [
    // Zone 1 patrol
    { col: 6, row: 42, type: sectorNum <= 1 ? 'scout' : 'bmp' },
    { col: 19, row: 42, type: sectorNum <= 1 ? 'scout' : 'fast' },
    { col: 12.5, row: 35, type: sectorNum <= 2 ? 'bmp' : 'assault' },
    // Zone 2 heavy armored line
    { col: 5, row: 26, type: 'assault' },
    { col: 20, row: 26, type: sectorNum >= 2 ? 'rocket' : 'bmp' },
    { col: 12.5, row: 19, type: sectorNum >= 2 ? 'heavy' : 'assault' },
    // Zone 3 Citadel guard + Sector Boss (Twin Boss on every 5th sector!)
    { col: 6, row: 9, type: 'heavy' },
    { col: 19, row: 9, type: 'rocket' },
    ...(isTwinBoss
      ? [{ col: 9.5, row: 4.5, type: 'boss' }, { col: 16.5, row: 4.5, type: 'boss' }]
      : [{ col: 12.5, row: 4.5, type: 'boss' }])
  ];

  const titleIdx = (sectorNum - 1) % SECTOR_TITLES_RU.length;
  return {
    grid: g,
    biomeId,
    sectorNum,
    isTwinBoss,
    mutator,
    name: {
      ru: `Сектор ${sectorNum}: ${SECTOR_TITLES_RU[titleIdx]}${isTwinBoss ? ' [2× БОСС]' : ''}`,
      en: `Sector ${sectorNum}: ${SECTOR_TITLES_EN[titleIdx]}${isTwinBoss ? ' [2x BOSS]' : ''}`
    },
    blueHqRing,
    blueHqPos: { x: 13 * TILE_SIZE, y: 52 * TILE_SIZE },
    redHqPos: { x: 13 * TILE_SIZE, y: 1 * TILE_SIZE },
    lootSpots,
    checkpoints: [
      { id: 'line1', label: 'РУБЕЖ I', labelEn: 'LINE I', col: 12.5, row: cp1Row, tier: 1 },
      { id: 'line2', label: 'РУБЕЖ II', labelEn: 'LINE II', col: 12.5, row: cp2Row, tier: 2 }
    ],
    enemyTurrets: [
      { col: 7.5, row: 36, kind: 'turret' },
      { col: 18.5, row: 36, kind: 'turret' },
      { col: 5.5, row: 21, kind: 'turret' },
      { col: 20.5, row: 21, kind: 'turret' },
      { col: 8.5, row: 5, kind: 'turret' },
      { col: 17.5, row: 5, kind: 'turret' }
    ],
    garrisons
  };
}
