// Power-up drops and timed effects.
// One job: what a pickup is, how long it lasts, and what it changes.
import { POWERUPS, POWERUP_DROP_CHANCE } from './config.js';

export function createPowerups(rng) {
  const drops = [];

  return {
    drops,
    maybeDrop(x, y) {
      if (rng() > POWERUP_DROP_CHANCE) return;
      const ids = Object.keys(POWERUPS);
      const id = ids[Math.floor(rng() * ids.length)];
      drops.push({ id, x, y, vy: 55, t: 0, radius: 15 });
    },
    update(dt, player, magnetRadius) {
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.t += dt;
        // Magnet: drops drift toward the player when close.
        const dx = player.x - d.x, dy = player.y - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist < magnetRadius) {
          d.x += (dx / (dist || 1)) * 260 * dt;
          d.y += (dy / (dist || 1)) * 260 * dt;
        } else {
          d.y += d.vy * dt;
        }
        if (d.y > 820) drops.splice(i, 1);
      }
    },
  };
}

// The player's active timed effects.
export function createEffects() {
  return {
    triflame: 0,
    slowglass: 0,
    aegis: false,
    tick(dt) {
      if (this.triflame > 0) this.triflame -= dt;
      if (this.slowglass > 0) this.slowglass -= dt;
    },
    apply(id) {
      if (id === 'triflame') this.triflame = POWERUPS.triflame.duration;
      else if (id === 'slowglass') this.slowglass = POWERUPS.slowglass.duration;
      else if (id === 'aegis') this.aegis = true;
    },
    timeScale() { return this.slowglass > 0 ? 0.45 : 1; },
  };
}
