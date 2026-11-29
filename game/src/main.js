// Entry point for Timberfall Yard: grab the canvas and the HUD nodes, hand them to
// the sandbox controller, and get out of the way. No game logic lives here.

import { createSandbox } from './sandbox.js';

const canvas = document.getElementById('yard-canvas');

createSandbox(canvas, {
  parts: document.getElementById('stat-parts'),
  planks: document.getElementById('stat-planks'),
  crates: document.getElementById('stat-crates'),
  balls: document.getElementById('stat-balls'),
  tower: document.getElementById('stat-tower'),
  goal: document.getElementById('stat-goal'),
  toast: document.getElementById('yard-toast'),
  fps: document.getElementById('yard-fps'),
  rain: document.getElementById('btn-rain'),
  shake: document.getElementById('btn-shake'),
  clear: document.getElementById('btn-clear'),
  sound: document.getElementById('chk-sound'),
  toolButtons: [...document.querySelectorAll('#yard-toolbar .tool')],
});
