// The screenshot scenes behind ?shot=cover|tower|bridge|collapse.
// One clear job: build a preset yard with the real part factories, step the
// real physics forward a fixed number of steps, and leave the world paused on
// the frame a screenshot takes. The same seed always gives the same frame.

import { DITCH_LEFT, DITCH_RIGHT, GROUND_Y, STEP } from './config.js';

function stepFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/** A tower of crates, three storeys high: a single aligned column, each crate resting on the one below, with a ball crowning the top. The crates are spaced 60px apart (their physics size) so the stack just touches. It stands cleanly for the first couple of seconds — long enough for the shot — and will lean or topple if left alone or knocked, which is the point of a physics sandbox. */
function buildTower(world, baseX, baseY) {
  world.crate(baseX, baseY - 29, 56, 0.01);
  world.crate(baseX, baseY - 89, 56, -0.01);
  world.crate(baseX, baseY - 149, 56, 0.01);
  world.ball(baseX, baseY - 191, 16);
}

/**
 * A truss bridge across the ditch: a deck beam at ground level, a top chord
 * above it, verticals and diagonals between them, and both ends pinned to
 * anchors on the cliffs. The cart rolls along the deck.
 */
function buildBridge(world) {
  const left = DITCH_LEFT;
  const right = DITCH_RIGHT;
  const deckY = GROUND_Y - 4;
  const topY = GROUND_Y - 110;
  const anchorL = world.anchor(left - 14, GROUND_Y - 4);
  const anchorR = world.anchor(right + 14, GROUND_Y - 4);
  // The deck is a beam of small, closely spaced particles: its top is a
  // nearly smooth road for the cart's wheels instead of a row of bumps.
  const deck = world.beam(left - 30, deckY, right + 30, deckY, { segLen: 9, r: 3, breakStrain: 0.6 });
  const top = world.beam(left - 30, topY, right + 30, topY);
  world.link(anchorL, 0, deck, 0, 0.5);
  world.link(anchorR, 0, deck, deck.particles.length - 1, 0.5);
  world.link(anchorL, 0, top, 0, 0.6);
  world.link(anchorR, 0, top, top.particles.length - 1, 0.6);
  // Gentle ramps onto the deck at both ends, so the cart's wheels can climb
  // up. Tiny, closely spaced particles make a smooth slope from the ground
  // instead of a bump; each ramp is pinned to the ground at its outer end
  // and bolted to the deck at its inner end, so the cart climbs it instead
  // of shoving it away.
  const rampL = world.beam(left - 90, GROUND_Y - 2, left - 30, deckY, { r: 2, segLen: 10 });
  const rampR = world.beam(right + 30, deckY, right + 90, GROUND_Y - 2, { r: 2, segLen: 10 });
  // The ramps are fixed approach slopes: every particle pinned, so the cart
  // rolls up a steady surface instead of shoving a loose beam around.
  for (const p of rampL.particles) {
    p.pinned = true;
    p.invMass = 0;
  }
  for (const p of rampR.particles) {
    p.pinned = true;
    p.invMass = 0;
  }
  world.link(rampL, rampL.particles.length - 1, deck, 1);
  world.link(rampR, 0, deck, deck.particles.length - 2);
  // Verticals and diagonals between the chords, every ~44px. Each panel is
  // X-braced (both diagonals), so the truss holds its shape under a load.
  const steps = 5;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const di = Math.round(t * (deck.particles.length - 1));
    const ti = Math.round(t * (top.particles.length - 1));
    world.joinParticles(deck.particles[di], top.particles[ti], deck);
    if (i < steps - 1) {
      const ti2 = Math.round(((i + 1) / steps) * (top.particles.length - 1));
      const di2 = Math.round(((i + 1) / steps) * (deck.particles.length - 1));
      world.joinParticles(deck.particles[di], top.particles[ti2], deck);
      world.joinParticles(deck.particles[di2], top.particles[ti], deck);
    }
  }
}

/**
 * Set `world` to the named scene and return the label the status bar shows.
 * Unknown names fall back to the cover scene.
 */
export function stageShot(name, world) {
  world.clear();
  if (name === 'tower') {
    buildTower(world, 300, GROUND_Y);
    buildTower(world, 950, GROUND_Y);
    stepFor(world, 1.2);
    return 'Tower scene: two crate towers reaching for the goal line';
  }
  if (name === 'bridge') {
    buildBridge(world);
    buildTower(world, 260, GROUND_Y);
    world.startBridgeTest();
    stepFor(world, 3.0);
    return 'Bridge scene: the test cart rolls across the ditch';
  }
  if (name === 'collapse') {
    // A single narrow column, four crates high — the wobbliest thing in the
    // yard — with a heavy ball dropped on top and a quake to finish it.
    // On solid ground (not over the ditch) so the whole collapse stays visible.
    world.crate(350, GROUND_Y - 29, 56, 0.02);
    world.crate(350, GROUND_Y - 93, 56, -0.03);
    world.crate(350, GROUND_Y - 157, 56, 0.04);
    world.crate(350, GROUND_Y - 221, 56, -0.02);
    world.beam(310, GROUND_Y - 256, 390, GROUND_Y - 256);
    world.ball(350, 90, 24);
    world.ball(270, 60, 18);
    stepFor(world, 0.8);
    world.quake();
    world.quake();
    stepFor(world, 0.8);
    return 'Collapse scene: the tower comes down under the quake';
  }
  // Cover: a full yard — towers, a truss bridge, the cart mid-crossing, balls in play.
  buildTower(world, 250, GROUND_Y);
  buildTower(world, 980, GROUND_Y);
  buildBridge(world);
  world.ball(430, 200, 20);
  world.ball(1180, 140, 16);
  world.startBridgeTest();
  stepFor(world, 3.2);
  return 'Cover scene: towers, bridge and cart in one yard';
}
