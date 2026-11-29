// Collision pass for Timberfall Yard. Runs after the sticks settle, so shapes are
// already near their rest pose when contacts are resolved. Two contact types:
// round-against-round (every body is circles: balls, crate corners and cores,
// plank ends) and speck-against-plank (capsule).

import { YARD_FLOOR } from './verlet.js';

/**
 * Push two round specks apart until their radii no longer overlap, then bleed
 * off their relative motion along the tangent (friction). The friction is what
 * lets crates stand in a stack: without it any small tilt grows, because
 * circle contacts can only push along the line between the centres.
 * `grip` is the share of tangential slip removed per contact (0.15 by
 * default; crate-against-crate uses more).
 */
export function pushRounds(a, b, grip = 0.15) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= reach * reach || distSq === 0) return false;
  const dist = Math.sqrt(distSq);
  // Relative velocity before the push, for the friction step below.
  const rvx = (a.x - a.ox) - (b.x - b.ox);
  const rvy = (a.y - a.oy) - (b.y - b.oy);
  const push = ((reach - dist) / dist) * 0.5;
  const px = dx * push;
  const py = dy * push;
  const wa = a.pinned ? 0 : 1;
  const wb = b.pinned ? 0 : 1;
  const sum = wa + wb;
  if (sum === 0) return false;
  a.x -= px * 2 * (wa / sum);
  a.y -= py * 2 * (wa / sum);
  b.x += px * 2 * (wb / sum);
  b.y += py * 2 * (wb / sum);
  if (reach - dist > 2) {
    a.hit = 2;
    b.hit = 2;
  }
  // Friction: pull the two tangential velocities toward each other.
  const nx = dx / dist;
  const ny = dy / dist;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  if (vt !== 0) {
    const corr = vt * grip;
    a.ox += tx * corr * (wa / sum);
    a.oy += ty * corr * (wa / sum);
    b.ox -= tx * corr * (wb / sum);
    b.oy -= ty * corr * (wb / sum);
  }
  return true;
}

/** Closest point on segment AB to point P, with the distance alongside it. */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby || 0.0001;
  let t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
}

/**
 * Push a speck out of a plank's capsule (segment + half thickness). The
 * correction is split between the speck and the plank's two ends, so a ball
 * settles on a plank instead of shoving through it, and a crate resting on a
 * plank shares the load with the plank instead of sinking through it.
 */
export function pushOffPlank(speck, plank) {
  const [a, b] = plank.specks;
  const near = closestOnSegment(speck.x, speck.y, a.x, a.y, b.x, b.y);
  const reach = plank.thick / 2 + speck.radius;
  if (near.dist >= reach || near.dist === 0) return false;
  const push = (reach - near.dist) / near.dist;
  const px = (speck.x - near.x) * push * 0.5;
  const py = (speck.y - near.y) * push * 0.5;
  if (!speck.pinned) {
    speck.x += px;
    speck.y += py;
    if (reach - near.dist > 2) speck.hit = 2;
  }
  for (const end of [a, b]) {
    if (!end.pinned) {
      end.x -= px;
      end.y -= py;
    }
  }
  return true;
}

/** One full contact pass over every pair that can touch. Every contact here is
 * circle against circle (or a speck against a plank capsule): the two sides
 * share one correction along the line between their centres, which is the one
 * contact shape Verlet handles without ever injecting energy. A crate's hidden
 * core circle is what other bodies rest on; its corners keep it from rolling.
 */
export function resolveContacts(yard) {
  const { bodies } = yard;
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const A = bodies[i];
      const B = bodies[j];
      if (A.kind === 'ball' && B.kind === 'ball') {
        pushRounds(A.specks[0], B.specks[0]);
      } else if (A.kind === 'ball' && B.kind === 'crate') {
        for (const s of B.specks) pushRounds(A.specks[0], s);
      } else if (A.kind === 'crate' && B.kind === 'ball') {
        for (const s of A.specks) pushRounds(s, B.specks[0]);
      } else if (A.kind === 'ball' && B.kind === 'plank') {
        pushOffPlank(A.specks[0], B);
        for (const end of B.specks) pushRounds(A.specks[0], end);
      } else if (A.kind === 'plank' && B.kind === 'ball') {
        pushOffPlank(B.specks[0], A);
        for (const end of A.specks) pushRounds(end, B.specks[0]);
      } else if (A.kind === 'crate' && B.kind === 'crate') {
        // Crates grip each other hard so a stack stands instead of sliding.
        for (const s of A.specks) {
          for (const t of B.specks) pushRounds(s, t, 0.9);
        }
      } else if (A.kind === 'crate' && B.kind === 'plank') {
        for (const s of A.specks) {
          pushOffPlank(s, B);
          for (const end of B.specks) pushRounds(s, end);
        }
      } else if (A.kind === 'plank' && B.kind === 'crate') {
        for (const s of B.specks) {
          pushOffPlank(s, A);
          for (const end of A.specks) pushRounds(end, s);
        }
      }
    }
  }
  // Balls rest on the floor with a little bounce absorbed by the fence already;
  // this only marks hard landings so the sound layer can thock.
  for (const b of bodies) {
    if (b.kind !== 'ball') continue;
    const s = b.specks[0];
    if (s.y >= YARD_FLOOR - s.radius - 0.5 && Math.abs(s.y - s.oy) > 4) s.hit = 3;
  }
}
