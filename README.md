# Emberkeeper — Kill Close, Score Big

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mrizki158/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mrizki158/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A complete 2D arcade game in plain canvas JavaScript, built for the
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000)
bounty on make.fun. You are the last lantern in the Gloaming Reef, and the
shades are coming for your light.

**The one rule:** kill close, score big. A point-blank kill pays x5, a close
kill x3, a far kill x1 — and every shot costs 1 point, so spraying bleeds your
score dry. Brush past a shade without touching it to **graze** it and build a
combo up to x8.

**Content:** 7 shade kinds (Drifter, Weaver, Dasher, Spitter, Splitter,
Bulwark, Wraith) · 18 wave patterns · a Gloom Maw boss every 5 waves · 3
power-ups (Tri-Flame, Slowglass, Aegis) · a between-wave upgrade shop (5
upgrades) · 12 medals · a top-5 lantern board · synthesized sound and music,
no audio files, no network.

## Play

Serve `game/` and open it in desktop Chrome:

```
node serve.ts
# http://localhost:8080
```

- **WASD / arrows** move · **mouse** aims · **hold click or Space** to fire
- **1–3** buy a shop upgrade between waves · **Enter** next wave · **M** mute
- **R** instant restart after game over

## Screenshots

`1-cover.jpg` is the game mid-fight on wave 3; `2-action.jpg` is wave 7 with
a Tri-Flame active; `3-boss.jpg` is the Gloom Maw on wave 10; `4-gameover.jpg`
is the game-over screen with the final score and the lantern board. All four
are real renders of the game's own code, staged with `?shot=` (see
`game/src/shots.js`).

## Layout

- `game/src/config.js` — tuning, enemy kinds, 18 wave patterns, medals, upgrades
- `game/src/rng.js` — seeded RNG
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sounds + music pulse
- `game/src/enemies.js` — enemy brains + the Gloom Maw boss
- `game/src/particles.js` — particles, floating text, reef backdrop
- `game/src/powerups.js` — drops and timed effects
- `game/src/waves.js` — the wave director
- `game/src/game.js` — state machine, scoring, grazes, medals, shop, records
- `game/src/render.js` — all canvas drawing (HUD, title, shop, game over)
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot + frame loop
- `main.ts` — the make.fun entry program (copies game/ + screenshots/, writes dossier.json)

## License

MIT — see LICENSE.
