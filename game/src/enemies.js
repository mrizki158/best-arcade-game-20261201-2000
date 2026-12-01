// Enemy kinds, their movement brains, and the Gloom Maw boss.
// One job: spawn an enemy, move it, and say when it shoots or splits.
import { ENEMY_KINDS, BOSS, VIEW_W, VIEW_H } from './config.js';
import { range, clamp } from './rng.js';

let nextId = 1;

export function spawnEnemy(kind, x, y, wave, rng) {
  const def = ENEMY_KINDS[kind];
  const hpScale = 1 + Math.floor((wave - 1) / 6); // waves 7+ hit a little harder
  return {
    id: nextId++,
    kind,
    x, y,
    vx: 0, vy: 0,
    hp: def.hp + (kind === 'bulwark' ? hpScale - 1 : 0),
    maxHp: def.hp + (kind === 'bulwark' ? hpScale - 1 : 0),
    radius: def.radius,
    speed: def.speed * (1 + (wave - 1) * 0.03),
    score: def.score,
    color: def.color,
    shape: def.shape,
    name: def.name,
    t: 0,
    seed: rng() * Math.PI * 2,
    state: 'enter',
    stateT: 0,
    shootT: range(rng, 1.2, 2.4),
    phased: false,
    phaseT: 0,
    grazed: false, // already gave a graze this pass
    flash: 0,
  };
}

export function spawnBoss(wave, rng) {
  const cycle = Math.floor(wave / 5);
  const hp = BOSS.hpBase + (cycle - 1) * BOSS.hpPerCycle;
  return {
    id: nextId++,
    kind: 'boss',
    x: VIEW_W / 2, y: -90,
    vx: 0, vy: 0,
    hp, maxHp: hp,
    radius: BOSS.radius,
    speed: BOSS.speed,
    score: BOSS.score,
    color: BOSS.color,
    shape: 'maw',
    name: BOSS.name,
    t: 0, seed: 0, state: 'enter', stateT: 0,
    shootT: 2.0, phased: false, phaseT: 0,
    grazed: false, flash: 0,
  };
}

// Where a spawn group puts its enemies on screen.
export function spawnPoint(shape, index, count, rng) {
  const margin = 50;
  if (shape === 'ring') {
    const a = (index / Math.max(1, count)) * Math.PI * 2;
    return { x: VIEW_W / 2 + Math.cos(a) * 420, y: 150 + Math.sin(a) * 110 };
  }
  if (shape === 'arc') {
    return { x: 120 + (index / Math.max(1, count - 1)) * (VIEW_W - 240), y: 60 + (index % 2) * 46 };
  }
  if (shape === 'swarm') {
    return { x: range(rng, margin, VIEW_W - margin), y: range(rng, -40, 90) };
  }
  // 'line' and default: a row marching down from the top.
  return { x: 90 + (index / Math.max(1, count - 1)) * (VIEW_W - 180), y: -30 - index * 34 };
}

// Move one enemy for dt seconds. Returns enemy bullets it fired (or null).
export function updateEnemy(e, dt, player, rng) {
  e.t += dt;
  e.stateT += dt;
  if (e.flash > 0) e.flash -= dt;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d, ny = dy / d;
  let fired = null;

  switch (e.kind) {
    case 'drifter': {
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 1.4 + e.seed) * 22 * dt;
      break;
    }
    case 'weaver': {
      e.y += e.speed * 0.8 * dt;
      e.x += Math.sin(e.t * 3.2 + e.seed) * 190 * dt;
      break;
    }
    case 'dasher': {
      if (e.state === 'enter' && e.y > 120) { e.state = 'aim'; e.stateT = 0; }
      if (e.state === 'aim') {
        e.y += e.speed * 0.25 * dt;
        if (e.stateT > 0.8) { e.state = 'lunge'; e.stateT = 0; e.vx = nx * 460; e.vy = ny * 460; }
      } else if (e.state === 'lunge') {
        e.x += e.vx * dt; e.y += e.vy * dt;
        e.vx *= 0.985; e.vy *= 0.985;
        if (e.stateT > 0.7) { e.state = 'aim'; e.stateT = 0; }
      } else {
        e.y += e.speed * dt;
      }
      break;
    }
    case 'spitter': {
      e.y += e.speed * 0.55 * dt;
      e.x += Math.sin(e.t * 1.1 + e.seed) * 40 * dt;
      e.shootT -= dt;
      if (e.shootT <= 0 && e.y > 40 && e.y < VIEW_H - 160) {
        e.shootT = range(rng, 1.8, 2.6);
        fired = [{ x: e.x, y: e.y + e.radius, vx: nx * 210, vy: ny * 210, r: 6, color: '#a4ff6a' }];
      }
      break;
    }
    case 'splitter': {
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 2.0 + e.seed) * 60 * dt;
      break;
    }
    case 'bulwark': {
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 0.8 + e.seed) * 14 * dt;
      break;
    }
    case 'wraith': {
      // Phases out (untouchable, see-through) then back in, hunting the player.
      e.phaseT += dt;
      const cycle = e.phaseT % 3.2;
      e.phased = cycle > 1.7;
      e.x += nx * e.speed * dt;
      e.y += ny * e.speed * 0.75 * dt;
      break;
    }
    case 'boss': {
      if (e.state === 'enter') {
        e.y += 70 * dt;
        if (e.y >= 150) { e.state = 'fight'; e.stateT = 0; }
        break;
      }
      // Strafe across the top, sinking lower as it loses health.
      const targetY = 130 + (1 - e.hp / e.maxHp) * 90;
      e.y += clamp(targetY - e.y, -40, 40) * dt;
      e.x += Math.sin(e.t * 0.7) * 130 * dt;
      e.x = clamp(e.x, 120, VIEW_W - 120);
      e.shootT -= dt;
      if (e.shootT <= 0) {
        e.shootT = e.hp < e.maxHp * 0.5 ? 1.1 : 1.7;
        fired = [];
        const n = 7;
        for (let i = 0; i < n; i++) {
          const a = Math.PI * 0.15 + (i / (n - 1)) * Math.PI * 0.7;
          fired.push({ x: e.x, y: e.y + e.radius * 0.6, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 7, color: '#ff4d6d' });
        }
      }
      break;
    }
    default: {
      e.y += e.speed * dt;
    }
  }
  return fired;
}

// Splitters burst into two fast drifters when killed.
export function splitOnDeath(e, rng) {
  if (e.kind !== 'splitter') return [];
  return [0, 1].map((i) => {
    const m = spawnEnemy('drifter', e.x + (i === 0 ? -22 : 22), e.y, 1, rng);
    m.speed = 150; m.radius = 11; m.score = 30;
    return m;
  });
}
