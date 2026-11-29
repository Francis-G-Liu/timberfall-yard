// Demo scenes for Timberfall Yard. Each builder places parts at fixed coordinates so
// screenshots are reproducible: the same scene URL always shows the same yard.
// Query param `?scene=mixed|tower|bridge` picks one; with no param the yard starts
// with a small welcome pile instead.

import { buildBall, buildCrate, buildPlank } from './bodies.js';
import { YARD_FLOOR } from './verlet.js';

/** A busy yard: crates, balls and planks mid-tumble — the cover shot. */
export function sceneMixed(yard) {
  buildCrate(yard, 300, YARD_FLOOR - 36, 62);
  buildCrate(yard, 368, YARD_FLOOR - 36, 62);
  buildCrate(yard, 334, YARD_FLOOR - 100, 62);
  buildCrate(yard, 900, YARD_FLOOR - 36, 62);
  buildCrate(yard, 968, YARD_FLOOR - 36, 62);
  buildCrate(yard, 934, YARD_FLOOR - 100, 62);
  buildCrate(yard, 934, YARD_FLOOR - 164, 62);
  buildBall(yard, 240, YARD_FLOOR - 20, 20);
  buildBall(yard, 440, YARD_FLOOR - 18, 18);
  buildBall(yard, 700, 300, 22);
  buildBall(yard, 760, 180, 16);
  buildBall(yard, 1030, YARD_FLOOR - 20, 20);
  buildBall(yard, 620, 120, 18);
  buildPlank(yard, 560, YARD_FLOOR - 130, 800, YARD_FLOOR - 170);
  buildPlank(yard, 180, YARD_FLOOR - 120, 300, YARD_FLOOR - 200);
  buildPlank(yard, 1020, YARD_FLOOR - 120, 1140, YARD_FLOOR - 190);
}

/** A tall crate tower with balls balanced on top — the tower-goal shot. */
export function sceneTower(yard) {
  const cx = 640;
  // Five layers, each 2 px clear of the one below so nothing spawns touching.
  // Ground crates sit with their bottom corners exactly on the floor line.
  buildCrate(yard, cx - 68, YARD_FLOOR - 36, 62);
  buildCrate(yard, cx, YARD_FLOOR - 36, 62);
  buildCrate(yard, cx + 68, YARD_FLOOR - 36, 62);
  buildCrate(yard, cx - 34, YARD_FLOOR - 100, 62);
  buildCrate(yard, cx + 34, YARD_FLOOR - 100, 62);
  buildCrate(yard, cx, YARD_FLOOR - 164, 62);
  buildCrate(yard, cx, YARD_FLOOR - 228, 62);
  buildCrate(yard, cx, YARD_FLOOR - 292, 62);
  buildPlank(yard, cx - 130, YARD_FLOOR - 326, cx + 130, YARD_FLOOR - 326);
  buildBall(yard, cx - 70, YARD_FLOOR - 350, 18);
  buildBall(yard, cx + 70, YARD_FLOOR - 350, 18);
  buildBall(yard, cx, YARD_FLOOR - 352, 20);
  buildBall(yard, 210, YARD_FLOOR - 20, 20);
  buildBall(yard, 1070, YARD_FLOOR - 18, 18);
  buildCrate(yard, 300, YARD_FLOOR - 36, 62);
  buildCrate(yard, 980, YARD_FLOOR - 36, 62);
}

/** Two twin pillars with planks spanning the gap — the bridge shot.
 * The pillars are two crates high: that height stands on its own, so the
 * deck stays up for the shot instead of toppling with the pillars. */
export function sceneBridge(yard) {
  for (const px of [300, 368]) {
    for (const py of [36, 100]) buildCrate(yard, px, YARD_FLOOR - py, 62);
  }
  for (const px of [920, 988]) {
    for (const py of [36, 100]) buildCrate(yard, px, YARD_FLOOR - py, 62);
  }
  buildPlank(yard, 330, YARD_FLOOR - 135, 640, YARD_FLOOR - 135);
  buildPlank(yard, 640, YARD_FLOOR - 135, 950, YARD_FLOOR - 135);
  buildPlank(yard, 480, YARD_FLOOR - 158, 800, YARD_FLOOR - 158);
  buildBall(yard, 480, YARD_FLOOR - 184, 18);
  buildBall(yard, 640, YARD_FLOOR - 186, 20);
  buildBall(yard, 800, YARD_FLOOR - 184, 18);
  buildBall(yard, 100, YARD_FLOOR - 20, 20);
  buildBall(yard, 1200, YARD_FLOOR - 20, 20);
  buildCrate(yard, 180, YARD_FLOOR - 36, 62);
  buildCrate(yard, 1120, YARD_FLOOR - 36, 62);
}

/** Small welcome pile for a fresh yard with no scene requested. */
export function sceneWelcome(yard) {
  buildCrate(yard, 600, YARD_FLOOR - 36, 62);
  buildCrate(yard, 668, YARD_FLOOR - 36, 62);
  buildCrate(yard, 634, YARD_FLOOR - 100, 62);
  buildBall(yard, 540, YARD_FLOOR - 20, 20);
  buildPlank(yard, 480, YARD_FLOOR - 130, 700, YARD_FLOOR - 160);
}

export const SCENES = { mixed: sceneMixed, tower: sceneTower, bridge: sceneBridge, welcome: sceneWelcome };
