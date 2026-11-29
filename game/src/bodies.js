// Body factory for Timberfall Yard: balls, crates and planks, each assembled from the
// Verlet core's specks and sticks. Nothing here knows about the canvas or the mouse;
// it only builds shapes and remembers what kind each one is.

import { addSpeck, addStick, makeSpeck, makeStick } from './verlet.js';

let nextId = 1;

const BALL_COLORS = ['#d94f3d', '#e8a13a', '#3f8f5f', '#3a6fd8', '#8a5fc0', '#d8709a'];
const CRATE_TINTS = ['#b07a3e', '#a06a32', '#bd8548'];

/** A ball is a single speck with a visible radius. */
export function buildBall(yard, x, y, radius = 20) {
  const speck = addSpeck(yard, makeSpeck(x, y, radius));
  const body = {
    id: nextId,
    kind: 'ball',
    specks: [speck],
    radius,
    color: BALL_COLORS[(nextId - 1) % BALL_COLORS.length],
  };
  nextId += 1;
  yard.bodies.push(body);
  return body;
}

/**
 * A crate is four corner specks (small, radius 3), one hidden core speck at its
 * centre (radius 30, just inside the faces), and four edge-midpoint specks
 * (radius 1.5) sitting on its faces. The core is what gives the crate bulk
 * and the midpoints are what it rests on: every contact in the yard is circle
 * against circle, and a face-to-face stack is held up by its midpoints and
 * corners touching the crate below. The core and midpoints are never drawn,
 * and the core is not fenced (its corners are, and the sticks keep it inside).
 */
export function buildCrate(yard, x, y, size = 62) {
  const h = size / 2;
  const corners = [
    addSpeck(yard, makeSpeck(x - h, y - h, 3)),
    addSpeck(yard, makeSpeck(x + h, y - h, 3)),
    addSpeck(yard, makeSpeck(x + h, y + h, 3)),
    addSpeck(yard, makeSpeck(x - h, y + h, 3)),
  ];
  const core = addSpeck(yard, makeSpeck(x, y, 30));
  core.fence = false;
  const mids = [
    addSpeck(yard, makeSpeck(x, y - h, 2.5)),
    addSpeck(yard, makeSpeck(x + h, y, 2.5)),
    addSpeck(yard, makeSpeck(x, y + h, 2.5)),
    addSpeck(yard, makeSpeck(x - h, y, 2.5)),
  ];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  for (const [i, j] of edges) addStick(yard, makeStick(corners[i], corners[j], 1));
  for (let i = 0; i < 4; i += 1) {
    addStick(yard, makeStick(corners[i], core, 1));
    addStick(yard, makeStick(mids[i], core, 1));
    addStick(yard, makeStick(mids[i], corners[i], 1));
    addStick(yard, makeStick(mids[i], corners[(i + 1) % 4], 1));
  }
  const body = {
    id: nextId,
    kind: 'crate',
    specks: [...corners, core, ...mids],
    core,
    size,
    tint: CRATE_TINTS[(nextId - 1) % CRATE_TINTS.length],
  };
  nextId += 1;
  yard.bodies.push(body);
  return body;
}

/** A plank is two end specks joined by one stiff stick; it can span a gap as a bridge. */
export function buildPlank(yard, x1, y1, x2, y2) {
  const a = addSpeck(yard, makeSpeck(x1, y1, 3));
  const b = addSpeck(yard, makeSpeck(x2, y2, 3));
  addStick(yard, makeStick(a, b, 1));
  const body = {
    id: nextId,
    kind: 'plank',
    specks: [a, b],
    thick: 13,
    tint: '#c99a55',
  };
  nextId += 1;
  yard.bodies.push(body);
  return body;
}

/** The speck of a body nearest to a point (used by the grab tool). */
export function nearestSpeck(body, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const s of body.specks) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { speck: best, dist: bestDist };
}

/** Rough centre of a body, for labels and for deciding what the mouse grabbed. */
export function bodyCentre(body) {
  let x = 0;
  let y = 0;
  for (const s of body.specks) {
    x += s.x;
    y += s.y;
  }
  return { x: x / body.specks.length, y: y / body.specks.length };
}

/** Count bodies by kind, for the HUD. */
export function tallyBodies(yard) {
  const tally = { balls: 0, crates: 0, planks: 0 };
  for (const b of yard.bodies) {
    if (b.kind === 'ball') tally.balls += 1;
    else if (b.kind === 'crate') tally.crates += 1;
    else if (b.kind === 'plank') tally.planks += 1;
  }
  tally.total = yard.bodies.length;
  return tally;
}
