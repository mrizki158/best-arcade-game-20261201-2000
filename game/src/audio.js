// All sound is synthesized with WebAudio — no audio files, no network.
// One job: bleeps for shots/kills/grazes/power-ups, and a quiet pulse loop.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let musicStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  const sfx = {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    shoot() { tone(880, 0.06, 'square', 0.05, 440); },
    kill(mult) { tone(220 + mult * 60, 0.14, 'triangle', 0.14, 90); },
    graze() { tone(1320, 0.08, 'sine', 0.1, 1980); },
    hurt() { tone(160, 0.35, 'sawtooth', 0.2, 55); },
    powerup() { tone(523, 0.1, 'sine', 0.14); setTimeout(() => tone(784, 0.14, 'sine', 0.14), 90); },
    boss() { tone(98, 0.6, 'sawtooth', 0.18, 49); tone(147, 0.6, 'sawtooth', 0.12, 73); },
    waveClear() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.12), i * 90)); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 160)); },
    buy() { tone(660, 0.09, 'sine', 0.12); setTimeout(() => tone(990, 0.12, 'sine', 0.12), 70); },
    denied() { tone(140, 0.12, 'square', 0.1, 110); },
  };

  // A slow two-note bass pulse + sparse sparkle, scheduled on an interval.
  function startMusic() {
    if (musicTimer || !ensure()) return;
    const roots = [110, 110, 131, 98];
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      const root = roots[musicStep % roots.length];
      tone(root, 0.5, 'sine', 0.05);
      if (musicStep % 4 === 2) tone(root * 3, 0.3, 'sine', 0.03);
      musicStep++;
    }, 480);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.35;
    return muted;
  }

  return { sfx, startMusic, toggleMute, isMuted: () => muted };
}
