// Staged scenes for the entry's screenshots (?shot=cover|action|boss|gameover).
// Each scene is a real render of the game's own code in a fixed state:
// the cover shows the whole game at a glance (score top, lives corner,
// wave number, live action, nearest threat readable); gameover shows the
// final score. Nothing here is composited or edited — it only poses the game.
import { VIEW_W, VIEW_H } from './config.js';
import { spawnEnemy, spawnBoss } from './enemies.js';

function posePlayer(game, x, y) {
  game.player.x = x;
  game.player.y = y;
  game.player.alive = true;
  game.player.shield = 0;
  game.player.aim = -Math.PI / 2;
  game.mouseX = x;
  game.mouseY = y - 220;
}

function scatterShades(game, specs, wave) {
  for (const [kind, x, y] of specs) {
    const e = spawnEnemy(kind, x, y, wave, game.rng);
    e.t = 1.2; // mid-animation, not fresh-spawn
    game.enemies.push(e);
  }
}

export function applyShot(game, name) {
  const g = game.game;
  g.mode = 'playing';
  g.enemies = [];
  g.bullets = [];
  g.enemyBullets = [];
  g.powerups.drops = [];
  g.time = 1.0;

  if (name === 'cover') {
    // Wave 3, mid-fight: score, lives, wave, combo, a spread of shades,
    // one dasher lunging close (the nearest threat), a graze in progress.
    g.wave = 3;
    g.waveName = 'Dash Warning';
    g.score = 2480;
    g.lives = 3;
    g.kills = 41;
    g.grazes = 12;
    g.combo = 4;
    g.comboTimer = 2.4;
    posePlayer(g, 640, 620);
    scatterShades(g, [
      ['drifter', 220, 180], ['drifter', 430, 130], ['drifter', 880, 150],
      ['weaver', 330, 260], ['weaver', 760, 240], ['weaver', 1020, 210],
      ['dasher', 700, 470], ['dasher', 520, 330],
      ['spitter', 180, 330], ['spitter', 1090, 320],
      ['splitter', 940, 420],
    ], 3);
    g.bullets.push(
      { x: 640, y: 560, vx: 0, vy: -720, r: 5, damage: 1 },
      { x: 655, y: 540, vx: 120, vy: -700, r: 5, damage: 1 },
      { x: 625, y: 545, vx: -120, vy: -700, r: 5, damage: 1 },
    );
    g.particles.floatText(700, 430, '+360 CLOSE x3', '#e8f6ff');
    g.particles.burst(880, 150, '#8ef0ff', 8, 120);
    return;
  }

  if (name === 'action') {
    // Wave 7, heavy fight: bulwark tank, wraiths phasing, a tri-flame drop.
    g.wave = 7;
    g.waveName = 'Shell Game';
    g.score = 7310;
    g.lives = 2;
    g.kills = 128;
    g.grazes = 31;
    g.combo = 6;
    g.comboTimer = 2.0;
    g.effects.triflame = 6;
    posePlayer(g, 560, 640);
    scatterShades(g, [
      ['bulwark', 640, 260], ['bulwark', 300, 220],
      ['wraith', 820, 300], ['wraith', 430, 380],
      ['weaver', 200, 180], ['weaver', 1000, 200], ['weaver', 760, 150],
      ['dasher', 640, 480], ['splitter', 1040, 400], ['spitter', 150, 420],
    ], 7);
    g.powerups.drops.push({ id: 'slowglass', x: 760, y: 520, vy: 0, t: 0.5, radius: 15 });
    g.enemyBullets.push({ x: 300, y: 300, vx: 60, vy: 180, r: 6, color: '#a4ff6a' });
    g.particles.floatText(640, 210, '+1500 POINT-BLANK x5', '#ffd23e', true);
    return;
  }

  if (name === 'boss') {
    // Wave 10 boss fight: Gloom Maw with its health bar, radial thorn-shots.
    g.wave = 10;
    g.waveName = 'GLOOM MAW';
    g.score = 12480;
    g.lives = 3;
    g.kills = 210;
    g.grazes = 44;
    g.combo = 3;
    g.comboTimer = 1.8;
    posePlayer(g, 640, 660);
    const boss = spawnBoss(10, g.rng);
    boss.x = 640; boss.y = 170; boss.state = 'fight'; boss.hp = Math.floor(boss.maxHp * 0.62);
    g.enemies.push(boss);
    g.boss = boss;
    scatterShades(g, [['drifter', 260, 300], ['weaver', 1010, 300]], 10);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.15 + (i / 6) * Math.PI * 0.7;
      g.enemyBullets.push({
        x: 640 + Math.cos(a) * 90, y: 230 + Math.sin(a) * 90,
        vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 7, color: '#ff4d6d',
      });
    }
    g.bullets.push(
      { x: 640, y: 560, vx: 0, vy: -720, r: 5, damage: 1 },
      { x: 620, y: 540, vx: -60, vy: -700, r: 5, damage: 1 },
    );
    return;
  }

  if (name === 'gameover') {
    g.mode = 'gameover';
    g.wave = 9;
    g.score = 9870;
    g.kills = 187;
    g.grazes = 39;
    g.bestCombo = 8;
    g.bossesSlain = 1;
    g.lives = 0;
    g.deathReason = 'A Dasher crashed into your lantern';
    g.newBest = true;
    g.medals = new Set(['first-blood', 'grazer', 'point-blank', 'combo-4', 'combo-8', 'boss-slayer', 'wave-5']);
    g.time = 0.5; // blink phase: the restart line shows in the screenshot
    g.scores = [
      { name: 'YOU', score: 9870, wave: 9 },
      { name: 'REEF', score: 8200, wave: 9 },
      { name: 'MAW', score: 5400, wave: 7 },
      { name: 'WISP', score: 3100, wave: 5 },
      { name: 'GLOW', score: 1800, wave: 4 },
    ];
    posePlayer(g, 640, 620);
    g.player.alive = false;
    return;
  }

  // Unknown shot name: plain title screen.
  g.mode = 'title';
}
