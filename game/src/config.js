// NOVA SALVAGE — tuning constants. One file, one job: every number the game
// balances on lives here, so a tweak never means hunting through logic.
export const FIELD = { width: 960, height: 600 };

export const PLAYER = {
  radius: 14,
  thrust: 620, // acceleration, px/s^2
  drag: 0.86, // velocity kept per step at 60 Hz
  maxSpeed: 340,
  fireCooldown: 0.16, // seconds between shots
  bulletSpeed: 560,
  invulnerableSeconds: 2.0,
  startLives: 3,
};

export const BULLET = { radius: 4, life: 0.9 };

export const ROCK = {
  // Big rocks split into mediums, mediums into smalls; smalls just shatter.
  sizes: [
    { radius: 42, speed: 55, score: 20, sides: 9 },
    { radius: 26, speed: 95, score: 40, sides: 8 },
    { radius: 14, speed: 150, score: 80, sides: 7 },
  ],
  spinMax: 1.6,
};

export const POD = {
  radius: 11,
  baseScore: 50,
  comboWindow: 5.0, // seconds to grab the next pod and keep the chain
  maxCombo: 5,
  drift: 26,
};

export const WAVES = {
  baseRocks: 4, // wave 1 starts with this many big rocks
  rocksPerWave: 2, // each later wave adds this many
  speedPerWave: 9, // extra px/s per wave, capped below
  maxSpeedBonus: 90,
  podsPerWave: 4, // salvage pods seeded when a wave starts
};

export const PARTICLES = { max: 320, sparkLife: 0.7, debrisLife: 1.1 };

export const COLORS = {
  space: '#070b1a',
  star: '#cdd8ff',
  ship: '#7df9ff',
  shipDark: '#1899ad',
  bullet: '#ffe45e',
  pod: '#7dff9e',
  podCore: '#eafff0',
  rock: '#b08968',
  rockDark: '#6b4a2f',
  rockHot: '#ff9d5c',
  score: '#ffffff',
  accent: '#ff5c8a',
  danger: '#ff4d4d',
  dim: '#8b98c9',
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  fire: ['Space'],
  restart: ['KeyR', 'Enter'],
  pause: ['KeyP'],
  mute: ['KeyM'],
};
