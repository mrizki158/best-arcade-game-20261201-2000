// Everything the player sees: the reef, the lantern wisp, the shades,
// bullets, the HUD (score top, lives corner, wave number), and every screen.
// One job: draw the current state — it never changes it.
import { VIEW_W, VIEW_H, PLAYER, PAYOFF, POWERUPS, UPGRADES, MEDALS, PALETTE } from './config.js';
import { clamp } from './rng.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function heart(ctx, x, y, s, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.2, y, x - s * 0.55, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.55, y - s, x + s * 1.2, y, x, y + s * 0.9);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,77,109,0.18)';
  ctx.fill();
}

function drawShade(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.phased) ctx.globalAlpha = 0.35;
  if (e.flash > 0) ctx.globalAlpha = 0.9;
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2.5;
  const r = e.radius;
  const pulse = 1 + 0.06 * Math.sin(t * 5 + e.seed);
  ctx.scale(pulse, pulse);

  if (e.shape === 'orb') {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#04141c';
    ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.2, r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.2, r * 0.28, 0, Math.PI * 2); ctx.fill();
  } else if (e.shape === 'dart') {
    ctx.beginPath();
    ctx.moveTo(0, r); ctx.lineTo(-r * 0.8, -r * 0.6); ctx.lineTo(0, -r * 0.2); ctx.lineTo(r * 0.8, -r * 0.6);
    ctx.closePath(); ctx.fill();
  } else if (e.shape === 'spike') {
    ctx.rotate(Math.sin(t * 3 + e.seed) * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = i % 2 === 0 ? r * 1.15 : r * 0.55;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#04141c';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (e.shape === 'pod') {
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#04141c';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(i * r * 0.45, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    }
  } else if (e.shape === 'hex') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#04141c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2); ctx.stroke();
  } else if (e.shape === 'shell') {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#04141c'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * r * 0.35, -r * 0.8); ctx.lineTo(i * r * 0.35, r * 0.8); ctx.stroke();
    }
  } else if (e.shape === 'wisp') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 1.1, 0, 0, r);
    ctx.quadraticCurveTo(-r * 1.1, 0, 0, -r);
    ctx.fill();
    ctx.fillStyle = '#04141c';
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (e.shape === 'maw') {
    // Gloom Maw: a huge ringed mouth with teeth, slowly rotating.
    ctx.rotate(Math.sin(t * 0.9) * 0.15);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a0508';
    ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62 + r * 0.1);
      ctx.lineTo(Math.cos(a + 0.18) * r * 0.62, Math.sin(a + 0.18) * r * 0.62 + r * 0.1);
      ctx.lineTo(Math.cos(a + 0.09) * r * 0.34, Math.sin(a + 0.09) * r * 0.34 + r * 0.1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(-r * 0.4, -r * 0.55, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.4, -r * 0.55, r * 0.14, 0, Math.PI * 2); ctx.fill();
  }

  // Hit points that matter: a thin ring shows a tough shade's remaining hp.
  if (e.maxHp > 2 && e.kind !== 'boss') {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(232,246,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + (e.hp / e.maxHp) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, g, t) {
  const p = g.player;
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Lantern glow: the light that makes the reef readable.
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 150);
  glow.addColorStop(0, 'rgba(255,210,62,0.30)');
  glow.addColorStop(1, 'rgba(255,210,62,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.fill();

  if (p.shield > 0 && Math.floor(t * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // The wisp: a teardrop lantern with a bright core.
  ctx.rotate(p.aim + Math.PI / 2);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER.radius - 6);
  ctx.quadraticCurveTo(PLAYER.radius, 0, 0, PLAYER.radius);
  ctx.quadraticCurveTo(-PLAYER.radius, 0, 0, -PLAYER.radius - 6);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#04141c';
  ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Aegis ring.
  if (g.effects.aegis) {
    ctx.save();
    ctx.strokeStyle = '#8dff9e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 12 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, g) {
  // Top bar: wave left, score centre, lives right.
  ctx.fillStyle = 'rgba(3,16,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 64, VIEW_W, 3);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('WAVE ' + g.wave + ' — ' + g.waveName, 20, 26);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('KILLS ' + g.kills + '   GRAZE ' + g.grazes, 20, 48);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px ' + FONT;
  ctx.fillText(String(g.score).padStart(6, '0'), VIEW_W / 2, 28);
  ctx.font = '13px ' + FONT;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SCORE  ·  SHOTS COST 1 PT', VIEW_W / 2, 50);

  ctx.textAlign = 'right';
  for (let i = 0; i < g.maxLives; i++) {
    heart(ctx, VIEW_W - 24 - i * 34, 24, 11, i < g.lives);
  }
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = g.combo > 1 ? '#7affd4' : PALETTE.dim;
  ctx.fillText(g.combo > 1 ? 'COMBO x' + g.combo : 'COMBO x1', VIEW_W - 20, 50);

  // Boss health bar.
  if (g.boss) {
    const b = g.boss;
    const bw = 420;
    const bx = (VIEW_W - bw) / 2;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(b.name, VIEW_W / 2, 88);
    ctx.fillStyle = 'rgba(255,77,109,0.25)';
    ctx.fillRect(bx, 98, bw, 10);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(bx, 98, bw * clamp(b.hp / b.maxHp, 0, 1), 10);
  }

  // Active power-up timers, bottom-left.
  let py = VIEW_H - 24;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px ' + FONT;
  if (g.effects.triflame > 0) {
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('TRI-FLAME ' + Math.ceil(g.effects.triflame) + 's', 20, py); py -= 20;
  }
  if (g.effects.slowglass > 0) {
    ctx.fillStyle = '#6ad2ff';
    ctx.fillText('SLOWGLASS ' + Math.ceil(g.effects.slowglass) + 's', 20, py); py -= 20;
  }
  if (g.effects.aegis) {
    ctx.fillStyle = '#8dff9e';
    ctx.fillText('AEGIS READY', 20, py);
  }

  // Payoff legend, bottom-right — the rule, always visible.
  ctx.textAlign = 'right';
  ctx.font = '13px ' + FONT;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('KILL CLOSE = x5  ·  CLOSE = x3  ·  GRAZE BUILDS COMBO', VIEW_W - 20, VIEW_H - 24);
}

function drawTitle(ctx, g, t) {
  ctx.fillStyle = 'rgba(3,16,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 74px ' + FONT;
  ctx.fillText('EMBERKEEPER', VIEW_W / 2, 210);
  ctx.fillStyle = '#8ef0ff';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('KILL CLOSE, SCORE BIG', VIEW_W / 2, 258);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '19px ' + FONT;
  ctx.fillText('You are the last lantern in the Gloaming Reef. Shades come for your light.', VIEW_W / 2, 306);
  ctx.fillText('A kill at point-blank range pays x5. Every shot costs 1 point.', VIEW_W / 2, 336);
  ctx.fillText('Brush past a shade without touching it to GRAZE it and build your combo.', VIEW_W / 2, 366);

  ctx.font = 'bold 17px ' + FONT;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('WASD / ARROWS move  ·  MOUSE aims  ·  HOLD CLICK or SPACE to fire', VIEW_W / 2, 424);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '16px ' + FONT;
  ctx.fillText('7 shade kinds  ·  18 wave patterns  ·  a Gloom Maw boss every 5 waves', VIEW_W / 2, 456);
  ctx.fillText('3 power-ups  ·  between-wave upgrades  ·  12 medals  ·  top-5 lantern board', VIEW_W / 2, 482);

  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('PRESS ENTER OR CLICK TO LIGHT THE LANTERN', VIEW_W / 2, 560);
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px ' + FONT;
  ctx.fillText('M mute  ·  R instant restart after game over', VIEW_W / 2, 610);
}

function drawShop(ctx, g, input) {
  ctx.fillStyle = 'rgba(3,16,24,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText('WAVE ' + g.wave + ' CLEAR', VIEW_W / 2, 150);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '20px ' + FONT;
  ctx.fillText('The reef is quiet. Spend your embers — or save them for the next wave.', VIEW_W / 2, 196);
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('SCORE  ' + g.score, VIEW_W / 2, 240);

  const w = 300, h = 210, gap = 30;
  const total = 3 * w + 2 * gap;
  const x0 = (VIEW_W - total) / 2;
  const y0 = 300;
  g.shopChoices.forEach((u, i) => {
    const x = x0 + i * (w + gap);
    const afford = g.score >= u.cost;
    const hover = input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y0 && input.mouseY <= y0 + h;
    ctx.fillStyle = hover ? '#0d3a4d' : '#082a38';
    ctx.fillRect(x, y0, w, h);
    ctx.strokeStyle = afford ? '#ffd23e' : 'rgba(127,168,189,0.4)';
    ctx.lineWidth = hover ? 3 : 2;
    ctx.strokeRect(x, y0, w, h);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('[' + (i + 1) + ']', x + w / 2, y0 + 34);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(u.name, x + w / 2, y0 + 78);
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(u.desc, x + w / 2, y0 + 112);
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = afford ? '#ffd23e' : '#ff4d6d';
    ctx.fillText(afford ? u.cost + ' PTS' : 'NEED ' + u.cost, x + w / 2, y0 + 162);
  });

  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 20px ' + FONT;
  if (Math.floor(g.time * 1.6) % 2 === 0) {
    ctx.fillText('PRESS ENTER TO DIVE INTO WAVE ' + (g.wave + 1), VIEW_W / 2, 600);
  }
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Lives: ' + '♥'.repeat(g.lives) + '   Medals: ' + g.medals.size + '/12', VIEW_W / 2, 640);
}

function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(3,16,24,0.80)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.font = 'bold 58px ' + FONT;
  ctx.fillText('THE LIGHT GOES OUT', VIEW_W / 2, 170);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '19px ' + FONT;
  ctx.fillText(g.deathReason || 'The reef took your lantern.', VIEW_W / 2, 214);

  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('FINAL SCORE  ' + g.score, VIEW_W / 2, 280);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '19px ' + FONT;
  ctx.fillText('Wave ' + g.wave + '  ·  ' + g.kills + ' shades banished  ·  ' + g.grazes + ' grazes  ·  best combo x' + g.bestCombo, VIEW_W / 2, 318);
  if (g.newBest) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('★ NEW LANTERN RECORD ★', VIEW_W / 2, 356);
  }

  // Medals earned this run.
  const earned = MEDALS.filter((m) => g.medals.has(m.id));
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '15px ' + FONT;
  ctx.fillText('MEDALS ' + earned.length + '/12: ' + (earned.map((m) => m.name).join(' · ') || 'none yet — graze more, kill closer'), VIEW_W / 2, 396);

  // High-score table.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('— LANTERN BOARD —', VIEW_W / 2, 452);
  ctx.font = '18px ' + FONT;
  g.scores.forEach((s, i) => {
    ctx.fillStyle = s.name === 'YOU' ? '#ffd23e' : PALETTE.ink;
    ctx.fillText((i + 1) + '.  ' + s.name + '   ' + s.score + '   (wave ' + s.wave + ')', VIEW_W / 2, 486 + i * 28);
  });

  if (Math.floor(g.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText('PRESS R TO LIGHT UP AGAIN — INSTANT RESTART', VIEW_W / 2, 680);
  }
}

export function render(ctx, g, input, t) {
  g.particles.drawBackground(ctx, t);

  // Enemy bullets under the shades.
  for (const b of g.enemyBullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, Math.PI * 2); ctx.fill();
  }

  // Power-up drops.
  for (const d of g.powerups.drops) {
    const def = POWERUPS[d.id];
    const bob = Math.sin(d.t * 5) * 3;
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(0, 0, d.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#04141c';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.id === 'triflame' ? 'x3' : d.id === 'slowglass' ? '◷' : 'A', 0, 1);
    ctx.restore();
  }

  for (const e of g.enemies) drawShade(ctx, e, t);
  drawPlayer(ctx, g, t);

  // Player bullets.
  for (const b of g.bullets) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2); ctx.fill();
  }

  g.particles.draw(ctx);

  // Aim reticle.
  if (g.mode === 'playing' && g.player.alive) {
    ctx.strokeStyle = 'rgba(232,246,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(input.mouseX, input.mouseY, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(input.mouseX - 14, input.mouseY); ctx.lineTo(input.mouseX - 6, input.mouseY);
    ctx.moveTo(input.mouseX + 6, input.mouseY); ctx.lineTo(input.mouseX + 14, input.mouseY);
    ctx.moveTo(input.mouseX, input.mouseY - 14); ctx.lineTo(input.mouseX, input.mouseY - 6);
    ctx.moveTo(input.mouseX, input.mouseY + 6); ctx.lineTo(input.mouseX, input.mouseY + 14);
    ctx.stroke();
  }

  if (g.mode === 'playing' || g.mode === 'shop') drawHud(ctx, g);
  if (g.mode === 'title') drawTitle(ctx, g, t);
  else if (g.mode === 'shop') drawShop(ctx, g, input);
  else if (g.mode === 'gameover') drawGameOver(ctx, g);
}
