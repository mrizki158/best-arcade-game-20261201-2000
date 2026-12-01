// Particles, floating score text, drifting ember motes and the reef backdrop.
// One job: everything that sparkles, floats or fades — no gameplay logic here.
import { VIEW_W, VIEW_H } from './config.js';

export function createParticles(rng) {
  const parts = [];
  const texts = [];
  const motes = [];
  for (let i = 0; i < 46; i++) {
    motes.push({
      x: rng() * VIEW_W, y: rng() * VIEW_H,
      r: 1 + rng() * 2.4, speed: 6 + rng() * 14,
      drift: (rng() - 0.5) * 12, phase: rng() * Math.PI * 2,
    });
  }

  return {
    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2;
        const v = speed * (0.3 + rng() * 0.9);
        parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 0.5 + rng() * 0.5, max: 1, color,
          r: 1.5 + rng() * 3,
        });
      }
    },
    ring(x, y, color) {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        parts.push({ x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.7, max: 0.7, color, r: 2.5 });
      }
    },
    floatText(x, y, text, color, big) {
      texts.push({ x, y, text, color, life: 1.1, max: 1.1, big: !!big });
    },
    update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.96; p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) parts.splice(i, 1);
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.y -= 42 * dt; t.life -= dt;
        if (t.life <= 0) texts.splice(i, 1);
      }
      for (const m of motes) {
        m.y -= m.speed * dt;
        m.x += Math.sin(m.phase) * 0.2;
        m.phase += dt * 0.6;
        if (m.y < -6) { m.y = VIEW_H + 6; m.x = rng() * VIEW_W; }
      }
    },
    drawBackground(ctx, t) {
      const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      g.addColorStop(0, '#04141c');
      g.addColorStop(0.55, '#06222f');
      g.addColorStop(1, '#031018');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      // Distant reef silhouettes: soft coral mounds along the bottom.
      ctx.fillStyle = '#072a38';
      ctx.beginPath();
      ctx.moveTo(0, VIEW_H);
      for (let x = 0; x <= VIEW_W; x += 80) {
        ctx.lineTo(x, VIEW_H - 26 - Math.sin(x * 0.011 + 1.7) * 22 - Math.sin(x * 0.004) * 14);
      }
      ctx.lineTo(VIEW_W, VIEW_H);
      ctx.closePath();
      ctx.fill();
      // Drifting ember motes.
      for (const m of motes) {
        const tw = 0.35 + 0.3 * Math.sin(t * 2 + m.phase);
        ctx.globalAlpha = tw;
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    draw(ctx) {
      for (const p of parts) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const t of texts) {
        ctx.globalAlpha = Math.max(0, t.life / t.max);
        ctx.font = (t.big ? 'bold 26px' : 'bold 17px') + ' "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
  };
}
