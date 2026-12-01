// EMBERKEEPER game state: the state machine, the loop's rules, scoring,
// grazes, medals, the between-wave shop and the high-score table.
// One job: decide what happens; render.js decides how it looks.
import {
  VIEW_W, VIEW_H, PLAYER, PAYOFF, GRAZE_DIST, GRAZE_SCORE, COMBO_MAX,
  COMBO_WINDOW, SHOT_COST, MEDALS, UPGRADES, DEFAULT_SCORES, BOSS,
} from './config.js';
import { makeRng, clamp, dist2 } from './rng.js';
import { createParticles } from './particles.js';
import { createPowerups, createEffects } from './powerups.js';
import { createDirector } from './waves.js';
import { updateEnemy, splitOnDeath } from './enemies.js';

const STORE_KEY = 'emberkeeper.scores.v1';

export function loadScores() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
    }
  } catch { /* a fresh table is fine */ }
  return DEFAULT_SCORES.map((s) => ({ ...s }));
}

export function saveScores(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 5))); } catch { /* ignore */ }
}

export function createGame(rngSeed) {
  const rng = makeRng(rngSeed == null ? (Math.random() * 1e9) | 0 : rngSeed);
  const particles = createParticles(rng);
  const powerups = createPowerups(rng);
  const effects = createEffects();
  const director = createDirector(rng);

  const game = {
    mode: 'title', // title | playing | shop | gameover
    time: 0,
    wave: 0,
    waveName: '',
    score: 0,
    lives: PLAYER.lives,
    maxLives: PLAYER.lives,
    kills: 0,
    grazes: 0,
    pointBlanks: 0,
    combo: 1,
    comboTimer: 0,
    bestCombo: 1,
    bossesSlain: 0,
    deathReason: '',
    medals: new Set(),
    scores: loadScores(),
    newBest: false,
    player: {
      x: VIEW_W / 2, y: VIEW_H - 130,
      vx: 0, vy: 0,
      radius: PLAYER.radius,
      fireTimer: 0,
      shield: 0, // respawn invulnerability seconds
      alive: true,
      aim: 0,
      fireRate: PLAYER.fireInterval,
      bulletDamage: PLAYER.bulletDamage,
      speed: PLAYER.speed,
      magnet: PLAYER.magnetRadius,
    },
    enemies: [],
    bullets: [],
    enemyBullets: [],
    shopChoices: [],
    boss: null,
    particles,
    powerups,
    effects,
    director,
    rng,
    muted: false,
  };

  function awardMedal(id) {
    if (game.medals.has(id)) return;
    game.medals.add(id);
    const def = MEDALS.find((m) => m.id === id);
    if (def) particles.floatText(game.player.x, game.player.y - 60, 'MEDAL: ' + def.name, '#ffd23e', true);
  }

  function payoffFor(dist) {
    for (const p of PAYOFF) {
      if (dist <= p.maxDist) return p;
    }
    return PAYOFF[PAYOFF.length - 1];
  }

  function killEnemy(index, byBullet) {
    const e = game.enemies[index];
    const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    const pay = payoffFor(d);
    const gained = Math.max(1, e.score * pay.mult * game.combo);
    game.score += gained;
    game.kills += 1;
    if (pay.mult === 5) {
      game.pointBlanks += 1;
      if (game.pointBlanks >= 10) awardMedal('point-blank');
    }
    game.combo = Math.min(COMBO_MAX, game.combo + (game.comboTimer > 0 ? 0 : 1));
    game.comboTimer = COMBO_WINDOW;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    if (game.combo >= 4) awardMedal('combo-4');
    if (game.combo >= 8) awardMedal('combo-8');
    particles.burst(e.x, e.y, e.color, e.kind === 'boss' ? 60 : 16, 240);
    particles.floatText(e.x, e.y - 14, '+' + gained + (pay.mult > 1 ? ' ' + pay.label : ''), pay.mult >= 5 ? '#ffd23e' : '#e8f6ff');
    if (game.kills === 1) awardMedal('first-blood');
    if (game.score >= 10000) awardMedal('rich');
    if (e.kind === 'boss') {
      game.bossesSlain += 1;
      awardMedal('boss-slayer');
      particles.ring(e.x, e.y, '#ffd23e');
    }
    // Splitters leave two drifters behind; everyone else may drop a power-up.
    const kids = splitOnDeath(e, rng);
    game.enemies.splice(index, 1);
    for (const k of kids) game.enemies.push(k);
    if (kids.length === 0) powerups.maybeDrop(e.x, e.y);
  }

  function hurtPlayer(reason) {
    if (game.player.shield > 0 || !game.player.alive) return;
    if (effects.aegis) {
      effects.aegis = false;
      particles.ring(game.player.x, game.player.y, '#8dff9e');
      particles.floatText(game.player.x, game.player.y - 40, 'AEGIS HELD', '#8dff9e', true);
      return;
    }
    game.lives -= 1;
    game.combo = 1;
    game.comboTimer = 0;
    game.deathReason = reason;
    particles.burst(game.player.x, game.player.y, '#ff4d6d', 30, 320);
    if (game.lives > 0) {
      game.player.shield = PLAYER.respawnShield;
      game.player.x = VIEW_W / 2;
      game.player.y = VIEW_H - 130;
    } else {
      game.player.alive = false;
      endRun();
    }
  }

  function endRun() {
    game.mode = 'gameover';
    const entry = { name: 'YOU', score: game.score, wave: game.wave };
    const table = [...game.scores, entry].sort((a, b) => b.score - a.score).slice(0, 5);
    game.newBest = table[0] === entry && game.score > 0;
    game.scores = table;
    saveScores(table);
  }

  function startWave(n) {
    game.wave = n;
    game.waveName = director.waveName(n);
    game.boss = null;
    director.startWave(n);
    if (director.isBossWave(n)) particles.floatText(VIEW_W / 2, 200, 'WARNING: ' + BOSS.name, '#ff4d6d', true);
  }

  function openShop() {
    game.mode = 'shop';
    // Three random upgrades the player can still afford to look at.
    const pool = [...UPGRADES].sort(() => rng() - 0.5).slice(0, 3);
    game.shopChoices = pool;
    if (game.lives === 1) awardMedal('survivor');
  }

  function buyUpgrade(u) {
    if (game.score < u.cost) return false;
    game.score -= u.cost;
    const p = game.player;
    if (u.id === 'rapid') p.fireRate *= 0.85;
    else if (u.id === 'heavy') p.bulletDamage += 1;
    else if (u.id === 'swift') p.speed *= 1.12;
    else if (u.id === 'magnet') p.magnet *= 1.6;
    else if (u.id === 'heart') { game.maxLives += 1; game.lives = Math.min(game.maxLives, game.lives + 1); }
    return true;
  }

  function startRun() {
    game.mode = 'playing';
    game.time = 0;
    game.score = 0;
    game.lives = PLAYER.lives;
    game.maxLives = PLAYER.lives;
    game.kills = 0; game.grazes = 0; game.pointBlanks = 0;
    game.combo = 1; game.comboTimer = 0; game.bestCombo = 1;
    game.bossesSlain = 0;
    game.medals = new Set();
    game.newBest = false;
    game.deathReason = '';
    game.enemies = [];
    game.bullets = [];
    game.enemyBullets = [];
    game.player.x = VIEW_W / 2;
    game.player.y = VIEW_H - 130;
    game.player.alive = true;
    game.player.shield = 1.0;
    game.player.fireRate = PLAYER.fireInterval;
    game.player.bulletDamage = PLAYER.bulletDamage;
    game.player.speed = PLAYER.speed;
    game.player.magnet = PLAYER.magnetRadius;
    effects.triflame = 0; effects.slowglass = 0; effects.aegis = false;
    startWave(1);
  }

  function fireBullet() {
    const p = game.player;
    const aim = Math.atan2(game.mouseY - p.y, game.mouseX - p.x);
    p.aim = aim;
    const shots = effects.triflame > 0 ? [-0.16, 0, 0.16] : [0];
    for (const off of shots) {
      const a = aim + off;
      game.bullets.push({
        x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20,
        vx: Math.cos(a) * PLAYER.bulletSpeed, vy: Math.sin(a) * PLAYER.bulletSpeed,
        r: 5, damage: p.bulletDamage,
      });
    }
    game.score = Math.max(0, game.score - SHOT_COST * shots.length);
  }

  function updatePlaying(dt, input, audio) {
    game.time += dt;
    const p = game.player;
    effects.tick(dt);
    const scale = effects.timeScale();

    // Movement.
    const ax = input.axis();
    p.x = clamp(p.x + ax.x * p.speed * dt, 24, VIEW_W - 24);
    p.y = clamp(p.y + ax.y * p.speed * dt, 110, VIEW_H - 24);
    p.aim = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
    if (p.shield > 0) p.shield -= dt;

    // Firing.
    p.fireTimer -= dt;
    if (input.firing() && p.fireTimer <= 0 && p.alive) {
      p.fireTimer = p.fireRate;
      fireBullet();
      audio.sfx.shoot();
    }

    // Combo decay.
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) game.combo = 1;
    }

    // Wave director (spawn schedule runs on real time, not slowed time).
    director.update(dt, game.enemies);
    game.boss = game.enemies.find((e) => e.kind === 'boss') || null;

    // Enemies.
    const edt = dt * scale;
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      const fired = updateEnemy(e, edt, p, rng);
      if (fired) game.enemyBullets.push(...fired);
      if (e.y > VIEW_H + 80 || e.x < -120 || e.x > VIEW_W + 120) {
        game.enemies.splice(i, 1); // escaped past the reef floor: no penalty, no score
      }
    }

    // Player bullets.
    for (let i = game.bullets.length - 1; i >= 0; i--) {
      const b = game.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) {
        game.bullets.splice(i, 1);
        continue;
      }
      for (let j = game.enemies.length - 1; j >= 0; j--) {
        const e = game.enemies[j];
        if (e.phased) continue; // wraiths cannot be hit while phased out
        const rr = e.radius + b.r;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          e.hp -= b.damage;
          e.flash = 0.12;
          game.bullets.splice(i, 1);
          if (e.hp <= 0) { killEnemy(j, true); audio.sfx.kill(1); }
          break;
        }
      }
    }

    // Enemy bullets.
    for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
      const b = game.enemyBullets[i];
      b.x += b.vx * edt; b.y += b.vy * edt;
      if (b.x < -20 || b.x > VIEW_W + 20 || b.y < -20 || b.y > VIEW_H + 20) {
        game.enemyBullets.splice(i, 1);
        continue;
      }
      if (p.alive && p.shield <= 0) {
        const rr = p.radius + b.r;
        if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
          game.enemyBullets.splice(i, 1);
          hurtPlayer('A thorn-shot found your lantern');
          audio.sfx.hurt();
        }
      }
    }

    // Player vs enemy contact + grazes.
    if (p.alive) {
      for (let j = game.enemies.length - 1; j >= 0; j--) {
        const e = game.enemies[j];
        const rr = e.radius + p.radius;
        const d2 = dist2(p.x, p.y, e.x, e.y);
        if (d2 < rr * rr) {
          if (e.phased) continue;
          hurtPlayer('A ' + e.name + ' crashed into your lantern');
          audio.sfx.hurt();
          if (e.kind !== 'boss') {
            // The shade shatters on impact too.
            particles.burst(e.x, e.y, e.color, 14, 200);
            game.enemies.splice(j, 1);
          }
          break;
        }
        // Graze: close enough to feel, far enough to live.
        const grazeR = rr + GRAZE_DIST;
        if (!e.grazed && d2 < grazeR * grazeR && p.shield <= 0) {
          e.grazed = true;
          game.grazes += 1;
          game.score += GRAZE_SCORE * game.combo;
          game.combo = Math.min(COMBO_MAX, game.combo + 1);
          game.comboTimer = COMBO_WINDOW;
          game.bestCombo = Math.max(game.bestCombo, game.combo);
          particles.floatText(p.x, p.y - 30, 'GRAZE +' + (GRAZE_SCORE * game.combo), '#7affd4');
          audio.sfx.graze();
          if (game.grazes >= 10) awardMedal('grazer');
          if (game.grazes >= 50) awardMedal('graze-master');
        } else if (e.grazed && d2 > (grazeR + 60) * (grazeR + 60)) {
          e.grazed = false; // can graze the same shade again on a new pass
        }
      }
    }

    // Power-up drops.
    powerups.update(dt, p, p.magnet);
    for (let i = powerups.drops.length - 1; i >= 0; i--) {
      const d = powerups.drops[i];
      const rr = d.radius + p.radius;
      if (p.alive && dist2(d.x, d.y, p.x, p.y) < rr * rr) {
        effects.apply(d.id);
        particles.floatText(d.x, d.y - 20, d.id.toUpperCase() + '!', '#ffd23e', true);
        audio.sfx.powerup();
        powerups.drops.splice(i, 1);
      }
    }

    particles.update(dt);

    // Wave cleared: shop, then the next wave.
    if (!director.isSpawning() && game.enemies.length === 0 && game.enemyBullets.length === 0) {
      if (game.wave >= 5 && game.wave % 5 === 0) awardMedal('wave-' + game.wave);
      else if (game.wave === 5) awardMedal('wave-5');
      if (game.wave === 10) awardMedal('wave-10');
      if (game.wave === 15) awardMedal('wave-15');
      audio.sfx.waveClear();
      openShop();
    }
  }

  function update(dt, input, audio) {
    game.mouseX = input.mouseX;
    game.mouseY = input.mouseY;
    if (game.mode === 'playing') {
      // Play consumes no menu keys: discard presses so none leaks into the shop.
      input.consumePressed();
      input.consumeClick();
      updatePlaying(dt, input, audio);
      return;
    }
    particles.update(dt);
    const pressed = input.consumePressed();
    const clicked = input.consumeClick();

    if (game.mode === 'title') {
      if (pressed.has('enter') || pressed.has(' ') || clicked) {
        audio.sfx.unlock();
        audio.startMusic();
        startRun();
      }
    } else if (game.mode === 'shop') {
      // Keys 1-3 or a click on a card buy; Enter/Space skips to the next wave.
      let bought = null;
      game.shopChoices.forEach((u, i) => {
        if (pressed.has(String(i + 1))) bought = u;
      });
      if (clicked) {
        const card = shopCardAt(input.mouseX, input.mouseY);
        if (card >= 0) bought = game.shopChoices[card];
      }
      if (bought) {
        if (buyUpgrade(bought)) audio.sfx.buy();
        else audio.sfx.denied();
      }
      if (pressed.has('enter') || pressed.has(' ') || (clicked && input.mouseY > VIEW_H - 110)) {
        startWave(game.wave + 1);
        game.mode = 'playing';
      }
    } else if (game.mode === 'gameover') {
      if (pressed.has('r') || pressed.has('enter') || pressed.has(' ') || clicked) {
        audio.sfx.unlock();
        startRun();
      }
    }
  }

  // Shop card hit-test, shared with render.js.
  function shopCardAt(mx, my) {
    const w = 300, h = 210, gap = 30;
    const total = 3 * w + 2 * gap;
    const x0 = (VIEW_W - total) / 2;
    const y0 = 300;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (w + gap);
      if (mx >= x && mx <= x + w && my >= y0 && my <= y0 + h) return i;
    }
    return -1;
  }

  return {
    game,
    update,
    startRun,
    shopCardAt,
    awardMedal,
  };
}
