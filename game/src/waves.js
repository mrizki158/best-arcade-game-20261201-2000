// The wave director: reads a wave pattern, drips its groups in over time,
// and says when the wave is done. Boss waves every 5th wave.
// One job: turn pattern #N into a schedule of spawns.
import { WAVE_PATTERNS } from './config.js';
import { spawnEnemy, spawnBoss, spawnPoint } from './enemies.js';

export function createDirector(rng) {
  let queue = []; // pending spawn events {at, kind, x, y}
  let elapsed = 0;
  let active = false;
  let waveNumber = 0;

  function startWave(n) {
    waveNumber = n;
    const pattern = WAVE_PATTERNS[(n - 1) % WAVE_PATTERNS.length];
    queue = [];
    elapsed = 0;
    active = true;
    let at = 0.6;
    for (const group of pattern.groups) {
      for (let i = 0; i < group.count; i++) {
        const p = group.kind === 'boss'
          ? { x: 640, y: -90 }
          : spawnPoint(group.shape, i, group.count, rng);
        queue.push({ at, kind: group.kind, x: p.x, y: p.y });
        at += group.gap;
      }
      at += 0.8; // breath between groups
    }
    return pattern;
  }

  function update(dt, wave) {
    if (!active) return;
    elapsed += dt;
    while (queue.length > 0 && queue[0].at <= elapsed) {
      const s = queue.shift();
      if (s.kind === 'boss') wave.push(spawnBoss(waveNumber, rng));
      else wave.push(spawnEnemy(s.kind, s.x, s.y, waveNumber, rng));
    }
    if (queue.length === 0) active = false;
  }

  return {
    startWave,
    update,
    isSpawning: () => active,
    waveName: (n) => WAVE_PATTERNS[(n - 1) % WAVE_PATTERNS.length].name,
    isBossWave: (n) => WAVE_PATTERNS[(n - 1) % WAVE_PATTERNS.length].groups.some((g) => g.kind === 'boss'),
  };
}
