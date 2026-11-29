// Part factories for the Timberfall Yard sandbox.
// One clear job: turn a player's gesture into bodies — beams, planks, crates,
// balls, ropes, anchors and the bridge-test cart — built from engine particles
// and constraints. Rendering and rules live elsewhere; this file only builds.

import { Constraint, Particle } from './physics.js';

let nextId = 1;

function body(kind, particles, constraints, extra = {}) {
  return { id: nextId, kind, particles, constraints, ...extra };
}

function addBody(engine, made) {
  for (const p of made.particles) engine.addParticle(p);
  for (const c of made.constraints) engine.addConstraint(c);
  return made;
}

function removeBody(engine, made) {
  for (const c of made.constraints) engine.removeConstraint(c);
  for (const p of made.particles) engine.removeParticle(p);
}

/**
 * A rod — a beam or a plank — as a chain of particles along its length, with a
 * link between neighbours and a stiffer brace two apart, so it bends a little
 * under load, can be stood on along its whole length, and snaps when strained.
 */
function makeRod(engine, x1, y1, x2, y2, options) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const segments = Math.max(1, Math.round(len / (options.segLen ?? 30)));
  const particles = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    particles.push(new Particle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { r: options.r, invMass: options.invMass, friction: 0.3 }));
  }
  const constraints = [];
  for (let i = 0; i < segments; i += 1) {
    constraints.push(new Constraint(particles[i], particles[i + 1], { stiff: 1, breakStrain: options.breakStrain, kind: options.kind }));
  }
  for (let i = 0; i < segments - 1; i += 1) {
    constraints.push(new Constraint(particles[i], particles[i + 2], { stiff: 1, breakStrain: 0.45, kind: options.kind }));
  }
  return addBody(engine, body(options.kind, particles, constraints, { width: options.width }));
}

/** A wooden beam between two points: thick, heavy, hard to snap. */
export function makeBeam(engine, x1, y1, x2, y2, options = {}) {
  return makeRod(engine, x1, y1, x2, y2, { r: options.r ?? 7, invMass: 0.5, breakStrain: options.breakStrain ?? 0.22, kind: 'beam', width: 13, segLen: options.segLen });
}

/** A long thin plank: lighter than a beam and quicker to snap. */
export function makePlank(engine, x1, y1, x2, y2) {
  return makeRod(engine, x1, y1, x2, y2, { r: 5, invMass: 0.75, breakStrain: 0.15, kind: 'plank', width: 8 });
}

/** A wooden crate: four corners, four edge midpoints and a centre, ringed and braced, so it holds its shape until it is crushed — and so its flat edges stack instead of rolling off each other. */
export function makeCrate(engine, x, y, size = 56, angle = 0) {
  // The corner and edge particles sit 2px inside the visual square and are
  // small (r=4), so a crate's physics size is ~60px: two crates stacked
  // 60px apart just touch instead of overlapping 12px and shoving each
  // other sideways. That overlap was what made stacked crates spin into
  // diamonds instead of standing.
  const half = size / 2 - 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const place = (ox, oy, r, invMass) => new Particle(x + ox * cos - oy * sin, y + ox * sin + oy * cos, { r, invMass, friction: 0.6 });
  const particles = [
    place(-half, -half, 4, 0.5),
    place(0, -half, 4, 0.6),
    place(half, -half, 4, 0.5),
    place(half, 0, 4, 0.6),
    place(half, half, 4, 0.5),
    place(0, half, 4, 0.6),
    place(-half, half, 4, 0.5),
    place(-half, 0, 4, 0.6),
    place(0, 0, 3, 0.5),
  ];
  const constraints = [];
  const links = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
    [0, 4], [2, 6],
    [8, 0], [8, 2], [8, 4], [8, 6],
  ];
  for (const [i, j] of links) {
    constraints.push(new Constraint(particles[i], particles[j], { stiff: 1, breakStrain: 0.45, kind: 'crate' }));
  }
  return addBody(engine, body('crate', particles, constraints, { size }));
}

/** A ball: one heavy particle. Bigger balls hit harder. */
export function makeBall(engine, x, y, radius = 18) {
  const p = new Particle(x, y, { r: radius, invMass: 26 / radius, friction: 0.2 });
  const made = body('ball', [p], [], { radius, hue: (nextId * 47) % 360 });
  return addBody(engine, made);
}

/** A rope strung between two points: a chain of small links that sag and snap under strain. */
export function makeRope(engine, x1, y1, x2, y2) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const links = Math.max(2, Math.round(dist / 16));
  const particles = [];
  const constraints = [];
  for (let i = 0; i <= links; i += 1) {
    const t = i / links;
    particles.push(new Particle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { r: 3, invMass: 1.2 }));
  }
  for (let i = 0; i < links; i += 1) {
    constraints.push(new Constraint(particles[i], particles[i + 1], { stiff: 0.9, breakStrain: 0.4, rope: true, kind: 'rope' }));
  }
  return addBody(engine, body('rope', particles, constraints, {}));
}

/** A bolt pinned to the world: a fixed point other parts can hang from. */
export function makeAnchor(engine, x, y) {
  const p = new Particle(x, y, { r: 8, pinned: true });
  return addBody(engine, body('anchor', [p], [], {}));
}

/**
 * The bridge-test cart: two heavy wheels, a chassis beam and a load crate on top.
 * It drives itself right while a test runs, so a bridge has to hold a moving load.
 */
export function makeCart(engine, x, y) {
  const wheelL = new Particle(x - 40, y, { r: 22, invMass: 0.7, friction: 0.05 });
  const wheelR = new Particle(x + 40, y, { r: 22, invMass: 0.7, friction: 0.05 });
  const chassisL = new Particle(x - 40, y - 26, { r: 6, invMass: 0.9 });
  const chassisR = new Particle(x + 40, y - 26, { r: 6, invMass: 0.9 });
  const load = new Particle(x, y - 38, { r: 9, invMass: 0.8 });
  const particles = [wheelL, wheelR, chassisL, chassisR, load];
  const links = [
    [wheelL, chassisL],
    [wheelR, chassisR],
    [chassisL, chassisR],
    [chassisL, load],
    [chassisR, load],
    [wheelL, wheelR],
    [wheelL, load],
    [wheelR, load],
  ].map(([a, b]) => new Constraint(a, b, { stiff: 1, breakStrain: 0.6, kind: 'cart' }));
  const made = body('cart', particles, links, { drive: 0, angle: 0 });
  return addBody(engine, made);
}

export { removeBody };
