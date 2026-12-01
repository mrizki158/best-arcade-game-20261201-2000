// Boot + frame loop for EMBERKEEPER.
// One job: size the canvas, run the loop, and pose staged screenshots.
import { VIEW_W, VIEW_H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam == null ? undefined : Number(seedParam) || 1;
const shot = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();
const { game, update } = createGame(seed);
window.__emberkeeper = { game, update, input };

if (shot) applyShot({ game }, shot);

const status = document.getElementById('status');
function announce() {
  if (!status) return;
  status.textContent = 'Emberkeeper: score ' + game.score + ', wave ' + game.wave + ', lives ' + game.lives;
}

let last = performance.now();
let frozenT = 1.0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    // A staged screenshot: render the posed frame, never advance the game.
    render(ctx, game, input, frozenT);
  } else {
    const pressed = input.consumePressed();
    if (pressed.has('m')) audio.toggleMute();
    // Hand the presses back: update() consumes them for its own mode logic.
    for (const k of pressed) input.pressed.add(k);
    update(dt, input, audio);
    render(ctx, game, input, game.time);
    announce();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
