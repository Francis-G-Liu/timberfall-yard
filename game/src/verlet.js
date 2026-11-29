// Verlet core for Timberfall Yard: specks (point masses) tied by sticks (distance links).
// Every body in the yard is built from these two pieces only; the solver relaxes the
// sticks several times per frame so wood and crates hold their shape while still flexing.

export const YARD_WIDTH = 1280;
export const YARD_HEIGHT = 800;
export const YARD_FLOOR = 752;
export const YARD_LEFT_WALL = 24;
export const YARD_RIGHT_WALL = 1256;

/** One point mass. `ox/oy` remember the previous spot, which is how Verlet gets velocity. */
export function makeSpeck(x, y, radius = 4, pinned = false) {
  return { x, y, ox: x, oy: y, radius, pinned, hit: 0 };
}

/** A distance link between two specks. `stiff` 1 is rigid wood, lower values sag. */
export function makeStick(a, b, stiff = 1) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiff };
}

/** The whole yard: specks, sticks, and the list of bodies they belong to. */
export function makeYard() {
  return {
    specks: [],
    sticks: [],
    bodies: [],
    gravity: 0.55,
    drag: 0.996,
    settleRounds: 3,
    shakeAt: 0,
  };
}

export function addSpeck(yard, speck) {
  yard.specks.push(speck);
  return speck;
}

export function addStick(yard, stick) {
  yard.sticks.push(stick);
  return stick;
}

/** Advance every free speck one step: keep its motion, pull it down, then bleed speed. */
export function stepSpecks(yard) {
  const { gravity, drag } = yard;
  for (const s of yard.specks) {
    if (s.pinned) continue;
    const vx = (s.x - s.ox) * drag;
    const vy = (s.y - s.oy) * drag;
    s.ox = s.x;
    s.oy = s.y;
    s.x += vx;
    s.y += vy + gravity;
    if (s.hit > 0) s.hit -= 1;
  }
}

/** Pull each stick back toward its rest length, sharing the correction between its ends. */
export function settleSticks(yard) {
  for (const link of yard.sticks) {
    const { a, b } = link;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = ((dist - link.rest) / dist) * 0.5 * link.stiff;
    dx *= diff;
    dy *= diff;
    const wa = a.pinned ? 0 : 1;
    const wb = b.pinned ? 0 : 1;
    const sum = wa + wb;
    if (sum === 0) continue;
    a.x += dx * 2 * (wa / sum);
    a.y += dy * 2 * (wa / sum);
    b.x -= dx * 2 * (wb / sum);
    b.y -= dy * 2 * (wb / sum);
  }
}

/** Keep specks inside the yard: floor, ceiling, and both side walls. Specks
 * flagged fence === false (a crate's hidden core) are skipped: their corners
 * are fenced, and the sticks keep the core inside. */
export function fenceSpecks(yard) {
  for (const s of yard.specks) {
    if (s.pinned || s.fence === false) continue;
    const r = s.radius;
    if (s.y > YARD_FLOOR - r) s.y = YARD_FLOOR - r;
    if (s.y >= YARD_FLOOR - r - 0.6) {
      // Floor friction: bleed off horizontal speed while resting on the ground,
      // so crates stop sliding instead of gliding to the walls.
      const vx = s.x - s.ox;
      s.ox = s.x - vx * 0.86;
      if (Math.abs(s.y - s.oy) > 3) s.hit = 3;
    }
    if (s.y < r) s.y = r;
    if (s.x < YARD_LEFT_WALL + r) s.x = YARD_LEFT_WALL + r;
    if (s.x > YARD_RIGHT_WALL - r) s.x = YARD_RIGHT_WALL - r;
  }
}

/** One full tick: integrate, fence, then relax sticks a few times with fencing between. */
export function tickYard(yard) {
  stepSpecks(yard);
  fenceSpecks(yard);
  for (let i = 0; i < yard.settleRounds; i += 1) {
    settleSticks(yard);
    fenceSpecks(yard);
  }
}

/** Highest point of the STRUCTURE above the floor, in pixels (0 when the yard is
 * empty). Only crates and planks count: a ball dropped from the sky is not a
 * tower, so falling balls never inflate the best. */
export function towerHeight(yard) {
  let top = YARD_FLOOR;
  for (const body of yard.bodies) {
    if (body.kind === 'ball') continue;
    for (const s of body.specks) {
      if (s.y - s.radius < top) top = s.y - s.radius;
    }
  }
  return Math.max(0, Math.round(YARD_FLOOR - top));
}

/** Remove a body and any speck/stick that belongs only to it. */
export function removeBody(yard, body) {
  const gone = new Set(body.specks);
  yard.specks = yard.specks.filter((s) => !gone.has(s));
  yard.sticks = yard.sticks.filter((l) => !gone.has(l.a) && !gone.has(l.b));
  yard.bodies = yard.bodies.filter((b) => b !== body);
}
