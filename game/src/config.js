// EMBER CLASH — tuning constants, fighter data and stage data.
// One place for every number the world, the renderer and the screenshot
// stager agree on, so a staged scene and a live game feel identical.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 596;
export const GRAVITY = 2600;
export const WALK_SPEED = 300;
export const DASH_SPEED = 780;
export const JUMP_VEL = 980;
export const MAX_HEALTH = 120;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 7;
export const HITSTOP_SPECIAL = 9;
export const STUN_MAX = 100;
export const STUN_DECAY = 14; // per second while not being hit
export const COMBO_WINDOW = 0.75; // seconds between hits to keep a combo alive

// Fighter archetypes. Ash is a fast ember brawler with short reach and a
// rising flame special; Mira is a frost lancer with long spear pokes and an
// ice-lance projectile. Both specials are projectiles so the matchup reads
// at a glance in a screenshot.
export const FIGHTERS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'Ember Brawler',
    height: 148,
    width: 52,
    walkSpeed: 320,
    jumpVel: 1000,
    // Reach is measured from the fighter's centre to the tip of the attack.
    light: { damage: 5, range: 78, startup: 4, active: 3, recover: 9, knock: 120, stun: 8, push: 26 },
    heavy: { damage: 11, range: 96, startup: 11, active: 4, recover: 17, knock: 320, stun: 22, push: 70 },
    special: { damage: 13, range: 0, startup: 14, active: 2, recover: 22, knock: 260, stun: 16, push: 60, projectileSpeed: 640, projectileSize: 26 },
    colors: {
      skin: '#e8a06a', cloth: '#d84a1f', clothDark: '#8f2a0c', trim: '#ffc23f',
      hair: '#ff7a1a', accent: '#ff5a00', glow: '#ffb347', boots: '#4a2410',
    },
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'Frost Lancer',
    height: 168,
    width: 48,
    walkSpeed: 280,
    jumpVel: 940,
    light: { damage: 6, range: 104, startup: 6, active: 3, recover: 11, knock: 130, stun: 9, push: 30 },
    heavy: { damage: 12, range: 128, startup: 13, active: 4, recover: 19, knock: 340, stun: 24, push: 78 },
    special: { damage: 14, range: 0, startup: 16, active: 2, recover: 24, knock: 280, stun: 18, push: 64, projectileSpeed: 560, projectileSize: 30 },
    colors: {
      skin: '#f0d0b8', cloth: '#2f7fc9', clothDark: '#173f6e', trim: '#9fe8ff',
      hair: '#bfe9ff', accent: '#37c8ff', glow: '#aee9ff', boots: '#12283f',
    },
  },
};

export const FIGHTER_IDS = ['ash', 'mira'];

// Three arenas. Each stage is a palette plus a skyline motif the renderer
// draws; the floor and lighting never fight the fighters.
export const STAGES = [
  {
    id: 'dojo',
    name: 'NEON DOJO',
    skyTop: '#1a0b2e', skyMid: '#3d1458', skyBottom: '#12081f',
    sun: '#ff5ad1', sunY: 150, floor: '#241533', floorLine: '#ff5ad1',
    accent: '#ff5ad1', accent2: '#37e0ff', motif: 'neon',
  },
  {
    id: 'rooftop',
    name: 'SUNSET ROOFTOP',
    skyTop: '#2b1a4e', skyMid: '#c94b2d', skyBottom: '#f2a03d',
    sun: '#ffd76a', sunY: 210, floor: '#3a2430', floorLine: '#ffb347',
    accent: '#ffb347', accent2: '#ff6a3d', motif: 'city',
  },
  {
    id: 'shrine',
    name: 'FROZEN SHRINE',
    skyTop: '#0d2036', skyMid: '#1d4e6b', skyBottom: '#7fb8c9',
    sun: '#e8f6ff', sunY: 130, floor: '#22303c', floorLine: '#9fe8ff',
    accent: '#9fe8ff', accent2: '#e8f6ff', motif: 'torii',
  },
];

export const COLORS = {
  hudBg: 'rgba(10, 8, 18, 0.72)',
  hudBorder: 'rgba(255, 255, 255, 0.22)',
  healthFull: '#ffd23f',
  healthLow: '#ff4d2e',
  healthBack: '#3a1520',
  meterFull: '#37e0ff',
  meterBack: '#12283f',
  text: '#ffffff',
  textDim: 'rgba(255, 255, 255, 0.72)',
  ko: '#ff2e2e',
  spark: '#ffe066',
};
