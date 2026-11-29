// Timberfall Yard: boot and game loop.
// One clear job: wire the world, renderer, input and sounds together, run the
// fixed-step loop, and keep the status bar honest. With ?shot=cover|tower|
// bridge|collapse it instead stages one preset scene, renders it once, and
// stops — that frozen frame is what a screenshot takes.

import { STEP, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const world = new World();
const renderer = new Renderer(canvas);
const sound = new SoundBank();
world.onSnap = () => sound.snap();
world.onThud = (_particle, impact) => sound.thud(impact);

const stats = {
  parts: document.getElementById('stat-parts'),
  height: document.getElementById('stat-height'),
  bridge: document.getElementById('stat-bridge'),
  breaks: document.getElementById('stat-breaks'),
  state: document.getElementById('stat-state'),
  hint: document.getElementById('hint'),
};

function updateStatus() {
  if (stats.parts) stats.parts.textContent = `Parts: ${world.bodies.length}`;
  if (stats.height) stats.height.textContent = `Tower: ${world.towerBest}px best`;
  if (stats.breaks) stats.breaks.textContent = `Breaks: ${world.breaks}`;
  if (stats.bridge) {
    const bridge = world.bridge;
    stats.bridge.textContent =
      bridge.state === 'running' ? 'Bridge: testing…' :
      bridge.state === 'success' ? 'Bridge: HOLDS ✓' :
      bridge.state === 'failed' ? 'Bridge: collapsed ✗' : 'Bridge: not tested';
  }
  if (stats.state) {
    stats.state.textContent = world.paused
      ? 'Paused'
      : world.engine.gravityScale < 1
        ? 'Moon gravity'
        : world.windOn
          ? 'Wind on'
          : 'Playing';
  }
}

const input = new Input(canvas, world, {
  sound,
  onChange: updateStatus,
  togglePause: () => {
    world.paused = !world.paused;
    sound.click();
    updateStatus();
  },
  clear: () => {
    world.clear();
    sound.click();
    updateStatus();
  },
  toggleGravity: () => {
    const scale = world.toggleGravity();
    if (stats.hint) stats.hint.textContent = scale < 1 ? 'Moon gravity — everything floats longer' : 'Earth gravity restored';
    sound.click();
    updateStatus();
  },
  toggleWind: () => {
    world.setWind(!world.windOn);
    if (stats.hint) stats.hint.textContent = world.windOn ? 'Wind on — it gusts left and right' : 'Wind off';
    sound.click();
    updateStatus();
  },
  quake: () => {
    world.quake();
    sound.snap();
    if (stats.hint) stats.hint.textContent = 'Quake! Weak builds come down';
    updateStatus();
  },
  bridgeTest: () => {
    world.startBridgeTest();
    sound.click();
    if (stats.hint) stats.hint.textContent = 'Bridge test running — the cart is rolling';
    updateStatus();
  },
});

// A starter yard so the first frame already shows a build in progress.
function seedYard() {
  world.crate(300, 611, 56, 0.02);
  world.crate(358, 611, 56, -0.03);
  world.beam(268, 576, 390, 576);
  world.crate(318, 547, 56, 0.04);
  world.ball(900, 300, 20);
  world.ball(950, 200, 15);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const label = stageShot(shot, world);
  world.paused = true;
  updateStatus();
  if (stats.hint) stats.hint.textContent = label;
  renderer.draw(world, input);
  document.title = 'shot-ready';
  window.__shotReady = true;
} else {
  seedYard();
  updateStatus();
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world, input);
    updateStatus();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Exposed for smoke tests and screenshots: the live world, nothing else.
window.__yard = { world, input, WORLD_WIDTH, WORLD_HEIGHT };
