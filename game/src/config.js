// EMBERKEEPER — tuning, enemy kinds, wave patterns, medals, upgrades.
// The Lantern Engine runs the Gloaming Reef: a dark reef lit only by your lantern.
// One rule: kill close, score big. Shots cost 1 point. Grazing a shade builds combo.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const PLAYER = {
  radius: 16,
  speed: 340,
  fireInterval: 0.16,
  bulletSpeed: 720,
  bulletDamage: 1,
  lives: 3,
  respawnShield: 2.0,
  magnetRadius: 90,
};

// Kill payoff by distance from the player at the moment of the kill.
export const PAYOFF = [
  { maxDist: 130, mult: 5, label: 'POINT-BLANK x5' },
  { maxDist: 260, mult: 3, label: 'CLOSE x3' },
  { maxDist: Infinity, mult: 1, label: 'FAR x1' },
];
export const GRAZE_DIST = 30; // enemy passes this close without touching: graze
export const GRAZE_SCORE = 25;
export const COMBO_MAX = 8;
export const COMBO_WINDOW = 3.0; // seconds to keep the combo alive
export const SHOT_COST = 1;

// Enemy kinds. hp, speed, radius, base score, behaviour tag, colour, shape.
export const ENEMY_KINDS = {
  drifter:  { hp: 1, speed: 55,  radius: 16, score: 50,  move: 'drift',   color: '#8ef0ff', shape: 'orb',    name: 'Drifter' },
  weaver:   { hp: 1, speed: 95,  radius: 15, score: 80,  move: 'weave',   color: '#c78bff', shape: 'dart',   name: 'Weaver' },
  dasher:   { hp: 2, speed: 70,  radius: 17, score: 120, move: 'dash',    color: '#ff7a5c', shape: 'spike',  name: 'Dasher' },
  spitter:  { hp: 2, speed: 48,  radius: 18, score: 150, move: 'spit',    color: '#a4ff6a', shape: 'pod',    name: 'Spitter' },
  splitter: { hp: 3, speed: 62,  radius: 20, score: 140, move: 'drift',   color: '#ffd23e', shape: 'hex',    name: 'Splitter' },
  bulwark:  { hp: 6, speed: 34,  radius: 30, score: 300, move: 'drift',   color: '#ff9de2', shape: 'shell',  name: 'Bulwark' },
  wraith:   { hp: 2, speed: 110, radius: 15, score: 200, move: 'phase',   color: '#7affd4', shape: 'wisp',   name: 'Wraith' },
};
export const ENEMY_ORDER = ['drifter', 'weaver', 'dasher', 'spitter', 'splitter', 'bulwark', 'wraith'];

// A wave pattern: a list of spawn groups. Each group: kind, count, gap seconds,
// and a shape ('ring' | 'line' | 'arc' | 'swarm' | 'escort').
export const WAVE_PATTERNS = [
  { name: 'First Light',   groups: [{ kind: 'drifter', count: 8, gap: 0.9, shape: 'line' }] },
  { name: 'Weave In',      groups: [{ kind: 'drifter', count: 6, gap: 0.8, shape: 'line' }, { kind: 'weaver', count: 5, gap: 0.7, shape: 'arc' }] },
  { name: 'Dash Warning',  groups: [{ kind: 'weaver', count: 6, gap: 0.6, shape: 'arc' }, { kind: 'dasher', count: 4, gap: 1.0, shape: 'line' }] },
  { name: 'Spit Take',     groups: [{ kind: 'spitter', count: 4, gap: 1.1, shape: 'ring' }, { kind: 'drifter', count: 8, gap: 0.7, shape: 'line' }] },
  { name: 'GLOOM MAW',     groups: [{ kind: 'boss', count: 1, gap: 0, shape: 'boss' }] },
  { name: 'Split Decision', groups: [{ kind: 'splitter', count: 5, gap: 0.9, shape: 'arc' }, { kind: 'weaver', count: 6, gap: 0.6, shape: 'line' }] },
  { name: 'Shell Game',    groups: [{ kind: 'bulwark', count: 3, gap: 1.4, shape: 'ring' }, { kind: 'drifter', count: 8, gap: 0.6, shape: 'line' }] },
  { name: 'Ghost Parade',  groups: [{ kind: 'wraith', count: 6, gap: 0.8, shape: 'swarm' }, { kind: 'dasher', count: 4, gap: 0.9, shape: 'arc' }] },
  { name: 'Crossfire',     groups: [{ kind: 'spitter', count: 5, gap: 0.9, shape: 'ring' }, { kind: 'weaver', count: 7, gap: 0.5, shape: 'arc' }] },
  { name: 'GLOOM MAW',     groups: [{ kind: 'boss', count: 1, gap: 0, shape: 'boss' }, { kind: 'drifter', count: 6, gap: 1.2, shape: 'line' }] },
  { name: 'The Gauntlet',  groups: [{ kind: 'dasher', count: 6, gap: 0.7, shape: 'line' }, { kind: 'splitter', count: 4, gap: 0.8, shape: 'arc' }, { kind: 'bulwark', count: 2, gap: 1.2, shape: 'ring' }] },
  { name: 'Wraith Waltz',  groups: [{ kind: 'wraith', count: 8, gap: 0.6, shape: 'swarm' }, { kind: 'spitter', count: 4, gap: 1.0, shape: 'ring' }] },
  { name: 'Iron Tide',     groups: [{ kind: 'bulwark', count: 4, gap: 1.1, shape: 'ring' }, { kind: 'weaver', count: 8, gap: 0.5, shape: 'arc' }, { kind: 'dasher', count: 5, gap: 0.7, shape: 'line' }] },
  { name: 'Spore Storm',   groups: [{ kind: 'splitter', count: 6, gap: 0.7, shape: 'swarm' }, { kind: 'spitter', count: 5, gap: 0.9, shape: 'ring' }, { kind: 'drifter', count: 10, gap: 0.5, shape: 'line' }] },
  { name: 'GLOOM MAW',     groups: [{ kind: 'boss', count: 1, gap: 0, shape: 'boss' }, { kind: 'wraith', count: 5, gap: 1.0, shape: 'swarm' }] },
  { name: 'Reef Riot',     groups: [{ kind: 'weaver', count: 10, gap: 0.45, shape: 'arc' }, { kind: 'dasher', count: 7, gap: 0.6, shape: 'line' }, { kind: 'bulwark', count: 3, gap: 1.0, shape: 'ring' }] },
  { name: 'Dark Harvest',  groups: [{ kind: 'splitter', count: 7, gap: 0.6, shape: 'swarm' }, { kind: 'spitter', count: 6, gap: 0.8, shape: 'ring' }, { kind: 'wraith', count: 6, gap: 0.6, shape: 'swarm' }] },
  { name: 'The Long Night', groups: [{ kind: 'bulwark', count: 5, gap: 1.0, shape: 'ring' }, { kind: 'dasher', count: 8, gap: 0.55, shape: 'line' }, { kind: 'weaver', count: 10, gap: 0.45, shape: 'arc' }, { kind: 'spitter', count: 5, gap: 0.9, shape: 'ring' }] },
];

export const BOSS = {
  name: 'GLOOM MAW',
  radius: 64,
  hpBase: 60,
  hpPerCycle: 25,
  speed: 42,
  score: 2500,
  color: '#ff4d6d',
};

// Power-ups dropped by shades. duration in seconds.
export const POWERUPS = {
  triflame:  { color: '#ffb02e', label: 'TRI-FLAME', desc: 'Three-way shots', duration: 12 },
  slowglass: { color: '#6ad2ff', label: 'SLOWGLASS', desc: 'The reef slows down', duration: 8 },
  aegis:     { color: '#8dff9e', label: 'AEGIS', desc: 'One free hit', duration: 0 },
};
export const POWERUP_DROP_CHANCE = 0.09;

// Between-wave shop. cost in score, applied to the player build.
export const UPGRADES = [
  { id: 'rapid',  name: 'Rapid Wick',   desc: '+15% fire rate',      cost: 400 },
  { id: 'heavy',  name: 'Heavy Ember',  desc: '+1 bullet damage',    cost: 600 },
  { id: 'swift',  name: 'Swift Current', desc: '+12% move speed',    cost: 350 },
  { id: 'magnet', name: 'Ember Magnet', desc: '+60% pickup radius',  cost: 300 },
  { id: 'heart',  name: 'Spare Heart',  desc: '+1 max life',         cost: 900 },
];

// Medals: id, name, how to earn (checked in game.js).
export const MEDALS = [
  { id: 'first-blood',  name: 'First Blood',   desc: 'First shade banished' },
  { id: 'grazer',       name: 'Grazer',        desc: '10 grazes in one run' },
  { id: 'graze-master', name: 'Graze Master',  desc: '50 grazes in one run' },
  { id: 'point-blank',  name: 'Point-Blank',   desc: '10 point-blank kills' },
  { id: 'combo-4',      name: 'Hot Streak',    desc: 'Reach combo x4' },
  { id: 'combo-8',      name: 'Wildfire',      desc: 'Reach combo x8' },
  { id: 'boss-slayer',  name: 'Boss Slayer',   desc: 'Banish a Gloom Maw' },
  { id: 'wave-5',       name: 'Wave 5',        desc: 'Clear wave 5' },
  { id: 'wave-10',      name: 'Wave 10',       desc: 'Clear wave 10' },
  { id: 'wave-15',      name: 'Wave 15',       desc: 'Clear wave 15' },
  { id: 'survivor',     name: 'Survivor',      desc: 'Clear a wave with 1 life left' },
  { id: 'rich',         name: 'Ember Rich',    desc: 'Score 10,000 in one run' },
];

// Default high-score table shown until the player sets their own.
export const DEFAULT_SCORES = [
  { name: 'REEF', score: 8200, wave: 9 },
  { name: 'MAW', score: 5400, wave: 7 },
  { name: 'WISP', score: 3100, wave: 5 },
  { name: 'GLOW', score: 1800, wave: 4 },
  { name: 'ASH', score: 900, wave: 2 },
];

export const PALETTE = {
  bgDeep: '#04141c',
  bgMid: '#07222e',
  reef: '#0a2e3d',
  coral: '#ff7a5c',
  gold: '#ffd23e',
  ink: '#e8f6ff',
  dim: '#7fa8bd',
  danger: '#ff4d6d',
};
