// Sandbox controller for Timberfall Yard: mouse + keyboard tools, the HUD, the tower
// goal, and the frame loop that steps the physics and paints the yard. This is the
// only file that touches the DOM; the physics, bodies and drawing live elsewhere.

import { buildBall, buildCrate, buildPlank, bodyCentre, nearestSpeck, tallyBodies } from './bodies.js';
import { resolveContacts } from './collide.js';
import { GOAL_HEIGHT_PX, paintBackdrop, paintBodies, paintGoalLine, paintGrabbed, paintPlankPreview } from './draw.js';
import { SCENES } from './scenes.js';
import { makeSoundBoard, playFanfare, playKnock, playPop, playThock } from './sound.js';
import { YARD_FLOOR, makeYard, removeBody, tickYard, towerHeight } from './verlet.js';

const BALL_RADII = [16, 20, 24];
const DROP_TOP_Y = 70;

function toYardCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
  };
}

function pickBodyAt(yard, x, y, maxDist = 70) {
  let best = null;
  let bestDist = maxDist;
  for (const body of yard.bodies) {
    const centre = bodyCentre(body);
    const d = Math.hypot(centre.x - x, centre.y - y);
    const reach = body.kind === 'ball' ? body.radius + 30 : 70;
    if (d < Math.min(bestDist, reach)) {
      bestDist = d;
      best = body;
    }
  }
  return best;
}

export function createSandbox(canvas, ui) {
  const ctx = canvas.getContext('2d');
  const yard = makeYard();
  const sound = makeSoundBoard();
  const state = {
    yard,
    tool: 'plank',
    plankFrom: null,
    plankTo: null,
    grabbed: null,
    grabTarget: null,
    towerBest: 0,
    goalCheered: false,
    ballSizeStep: 0,
    frames: 0,
    fps: 0,
    lastFpsAt: performance.now(),
  };

  // ---- HUD ---------------------------------------------------------------
  function refreshHud() {
    const tally = tallyBodies(yard);
    ui.parts.textContent = String(tally.total);
    ui.planks.textContent = String(tally.planks);
    ui.crates.textContent = String(tally.crates);
    ui.balls.textContent = String(tally.balls);
    ui.tower.textContent = `${state.towerBest} px`;
    if (state.towerBest >= GOAL_HEIGHT_PX) {
      ui.goal.textContent = '★ Tower goal reached!';
      ui.goal.classList.add('done');
    } else {
      ui.goal.textContent = `Goal: stack ${GOAL_HEIGHT_PX} px`;
      ui.goal.classList.remove('done');
    }
    for (const btn of ui.toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === state.tool);
    }
  }

  function showToast(text, ms = 2600) {
    ui.toast.textContent = text;
    ui.toast.hidden = false;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      ui.toast.hidden = true;
    }, ms);
  }

  // ---- Spawning ------------------------------------------------------------
  function dropBall(x, y) {
    const radius = BALL_RADII[state.ballSizeStep % BALL_RADII.length];
    state.ballSizeStep += 1;
    buildBall(yard, x, y, radius);
    playPop(sound, true);
    refreshHud();
  }

  function dropCrate(x, y) {
    buildCrate(yard, x, y, 62);
    playPop(sound, false);
    refreshHud();
  }

  function dropFromTop(kind) {
    const x = 120 + Math.random() * 1040;
    if (kind === 'crate') dropCrate(x, DROP_TOP_Y);
    else dropBall(x, DROP_TOP_Y);
  }

  function clearYard() {
    for (const body of [...yard.bodies]) removeBody(yard, body);
    state.towerBest = 0;
    state.goalCheered = false;
    refreshHud();
  }

  function rainBalls() {
    for (let i = 0; i < 5; i += 1) {
      window.setTimeout(() => dropBall(200 + Math.random() * 880, DROP_TOP_Y), i * 130);
    }
  }

  function shakeYard() {
    for (const s of yard.specks) {
      if (s.pinned) continue;
      const shove = (Math.random() - 0.5) * 22;
      s.ox = s.x - shove;
    }
    playThock(sound, 12);
  }

  // ---- Tools ---------------------------------------------------------------
  function setTool(tool) {
    state.tool = tool;
    state.plankFrom = null;
    state.plankTo = null;
    state.grabbed = null;
    refreshHud();
  }

  function onPointerDown(event) {
    const pos = toYardCoords(canvas, event.clientX, event.clientY);
    canvas.setPointerCapture(event.pointerId);
    canvas.focus();
    if (state.tool === 'ball') {
      dropBall(pos.x, pos.y);
    } else if (state.tool === 'crate') {
      dropCrate(pos.x, pos.y);
    } else if (state.tool === 'plank') {
      state.plankFrom = pos;
      state.plankTo = pos;
    } else if (state.tool === 'grab') {
      const body = pickBodyAt(yard, pos.x, pos.y);
      if (body) {
        const { speck } = nearestSpeck(body, pos.x, pos.y);
        state.grabbed = { body, speck };
        state.grabTarget = { x: pos.x, y: pos.y, vx: 0, vy: 0 };
        speck.pinned = true;
      }
    }
  }

  function onPointerMove(event) {
    const pos = toYardCoords(canvas, event.clientX, event.clientY);
    if (state.tool === 'plank' && state.plankFrom) {
      state.plankTo = pos;
    } else if (state.grabbed && state.grabTarget) {
      state.grabTarget.vx = pos.x - state.grabTarget.x;
      state.grabTarget.vy = pos.y - state.grabTarget.y;
      state.grabTarget.x = pos.x;
      state.grabTarget.y = pos.y;
    }
  }

  function onPointerUp() {
    if (state.tool === 'plank' && state.plankFrom && state.plankTo) {
      const len = Math.hypot(state.plankTo.x - state.plankFrom.x, state.plankTo.y - state.plankFrom.y);
      if (len >= 40) {
        buildPlank(yard, state.plankFrom.x, state.plankFrom.y, state.plankTo.x, state.plankTo.y);
        playKnock(sound);
        refreshHud();
      }
    }
    if (state.grabbed) {
      // Let go with the pointer's velocity so parts can be thrown.
      const { speck } = state.grabbed;
      speck.pinned = false;
      if (state.grabTarget) {
        speck.ox = speck.x - state.grabTarget.vx;
        speck.oy = speck.y - state.grabTarget.vy;
      }
      state.grabbed = null;
      state.grabTarget = null;
    }
    state.plankFrom = null;
    state.plankTo = null;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === '1') setTool('plank');
    else if (key === '2') setTool('grab');
    else if (key === '3') dropFromTop('crate');
    else if (key === '4') dropFromTop('ball');
  }

  // ---- Frame loop ------------------------------------------------------------
  function frame(now) {
    // Dragged parts follow the pointer before the physics step.
    if (state.grabbed && state.grabTarget) {
      const { speck } = state.grabbed;
      speck.ox = state.grabTarget.x - state.grabTarget.vx;
      speck.oy = state.grabTarget.y - state.grabTarget.vy;
      speck.x = state.grabTarget.x;
      speck.y = state.grabTarget.y;
    }
    tickYard(yard);
    resolveContacts(yard);

    // Landing sounds: any speck flagged hard this step thocks once.
    let hardest = 0;
    for (const s of yard.specks) {
      if (s.hit === 3) hardest = Math.max(hardest, Math.abs(s.y - s.oy));
    }
    if (hardest > 5) playThock(sound, hardest);

    const height = towerHeight(yard);
    if (height > state.towerBest) {
      state.towerBest = height;
      if (height >= GOAL_HEIGHT_PX && !state.goalCheered) {
        state.goalCheered = true;
        playFanfare(sound);
        showToast(`★ Tower goal reached — ${height} px!`);
      }
      refreshHud();
    }

    paintBackdrop(ctx, canvas.width, canvas.height, now);
    paintGoalLine(ctx);
    paintBodies(ctx, yard);
    paintPlankPreview(ctx, state.plankFrom, state.plankTo);
    paintGrabbed(ctx, state.grabbed ? state.grabbed.body : null);

    state.frames += 1;
    if (now - state.lastFpsAt >= 1000) {
      state.fps = state.frames;
      state.frames = 0;
      state.lastFpsAt = now;
      if (ui.fps) ui.fps.textContent = `${state.fps} fps · ${yard.bodies.length} parts`;
    }
    window.requestAnimationFrame(frame);
  }

  // ---- Wiring ---------------------------------------------------------------
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  for (const btn of ui.toolButtons) {
    btn.addEventListener('click', () => setTool(btn.dataset.tool));
  }
  ui.rain.addEventListener('click', rainBalls);
  ui.shake.addEventListener('click', shakeYard);
  ui.clear.addEventListener('click', clearYard);
  ui.sound.addEventListener('change', () => {
    sound.enabled = ui.sound.checked;
  });

  // Starting scene: a query param picks a demo, otherwise a welcome pile.
  const params = new URLSearchParams(window.location.search);
  const sceneName = params.get('scene');
  if (sceneName && SCENES[sceneName]) SCENES[sceneName](yard);
  else SCENES.welcome(yard);

  refreshHud();
  window.requestAnimationFrame(frame);

  // Test hooks for automated play-testing (harmless in normal play).
  window.yard = {
    state,
    yard,
    setTool,
    dropBall,
    dropCrate,
    dropFromTop,
    clearYard,
    rainBalls,
    shakeYard,
    towerHeight: () => towerHeight(yard),
    tally: () => tallyBodies(yard),
  };
  return state;
}
