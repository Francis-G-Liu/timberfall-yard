// World state for the Timberfall Yard sandbox.
// One clear job: own the bodies, the debris, the wind, and the two goals —
// bridging the ditch with the test cart, and stacking a tower to the goal line —
// and step the engine forward. It knows nothing about drawing or input.

import { DITCH_FLOOR_Y, DITCH_LEFT, DITCH_RIGHT, GROUND_SEGMENTS, GROUND_Y, STEP, TOWER_GOAL_Y, WORLD_HEIGHT } from './config.js';
import { Constraint, Engine, Particle } from './physics.js';
import { makeAnchor, makeBall, makeBeam, makeCart, makeCrate, makePlank, makeRope, removeBody } from './parts.js';

export const BRIDGE_TIMEOUT = 12;

export class World {
  constructor() {
    this.engine = new Engine(GROUND_SEGMENTS);
    this.bodies = [];
    this.chips = [];
    this.paused = false;
    this.wind = 0;
    this.windOn = false;
    this.time = 0;
    this.breaks = 0;
    this.cart = null;
    this.bridge = { state: 'idle', timer: 0, message: '' };
    this.towerBest = 0;
    this.onSnap = null;
    this.onThud = null;
    this.engine.onBreak = (constraint) => this.handleBreak(constraint);
    this.engine.onImpact = (particle, impact) => {
      if (this.onThud) this.onThud(particle, impact);
    };
  }

  add(made) {
    this.bodies.push(made);
    return made;
  }

  beam(x1, y1, x2, y2, options) { return this.add(makeBeam(this.engine, x1, y1, x2, y2, options)); }
  plank(x1, y1, x2, y2) { return this.add(makePlank(this.engine, x1, y1, x2, y2)); }
  crate(x, y, size, angle) { return this.add(makeCrate(this.engine, x, y, size, angle)); }
  ball(x, y, radius) { return this.add(makeBall(this.engine, x, y, radius)); }
  rope(x1, y1, x2, y2) { return this.add(makeRope(this.engine, x1, y1, x2, y2)); }
  anchor(x, y) { return this.add(makeAnchor(this.engine, x, y)); }

  remove(made) {
    const index = this.bodies.indexOf(made);
    if (index !== -1) this.bodies.splice(index, 1);
    removeBody(this.engine, made);
    if (made === this.cart) this.cart = null;
  }

  /** The body whose nearest particle lies within `radius` of the point, or null. */
  bodyNear(x, y, radius = 26) {
    let best = null;
    let bestDist = radius;
    for (const made of this.bodies) {
      for (const p of made.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = made;
        }
      }
    }
    return best;
  }

  /** The free particle nearest the point, for grabbing and pinning. */
  particleNear(x, y, radius = 26) {
    let best = null;
    let bestDist = radius;
    for (const made of this.bodies) {
      for (const p of made.particles) {
        if (p.pinned) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
    }
    return best;
  }

  clear() {
    for (const made of [...this.bodies]) this.remove(made);
    this.chips = [];
    this.breaks = 0;
    this.towerBest = 0;
    this.bridge = { state: 'idle', timer: 0, message: '' };
    this.cart = null;
  }

  quake() {
    for (const p of this.engine.particles) {
      if (p.pinned) continue;
      p.px -= (Math.random() - 0.5) * 9;
      p.py -= Math.random() * 7;
    }
    this.spawnDebris(640, GROUND_Y - 10, 26);
  }

  setWind(on) {
    this.windOn = on;
    this.engine.wind = on ? 170 : 0;
  }

  toggleGravity() {
    this.engine.gravityScale = this.engine.gravityScale === 1 ? 0.35 : 1;
    return this.engine.gravityScale;
  }

  startBridgeTest() {
    if (this.cart) this.remove(this.cart);
    // The cart starts on the deck, just past the approach ramp: the test is
    // the bridge, not the climb onto it.
    this.cart = this.add(makeCart(this.engine, 540, 600));
    this.bridge = { state: 'running', timer: 0, message: 'Cart rolling — hold the bridge!' };
  }

  handleBreak(constraint) {
    this.breaks += 1;
    const midX = (constraint.a.x + constraint.b.x) / 2;
    const midY = (constraint.a.y + constraint.b.y) / 2;
    this.spawnDebris(midX, midY, 7);
    if (this.onSnap) this.onSnap(midX, midY);
  }

  spawnDebris(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const p = new Particle(x, y, {
        r: 3,
        invMass: 1.6,
        vx: (Math.random() - 0.5) * 260,
        vy: -Math.random() * 220,
      });
      this.engine.addParticle(p);
      this.chips.push({ p, life: 0.9, rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 12 });
    }
  }

  /** Highest point any structural part has reached, in pixels above the ground. Balls don't count: dropping one from high up is not building. */
  towerHeight() {
    let top = GROUND_Y;
    for (const made of this.bodies) {
      if (made.kind !== 'beam' && made.kind !== 'plank' && made.kind !== 'crate') continue;
      for (const p of made.particles) {
        if (p.y < top) top = p.y;
      }
    }
    return Math.max(0, Math.round(GROUND_Y - top));
  }

  /** Bolt two bodies together at given particle indexes, so a bridge can be pinned to its anchors. The link's rest length is the distance at creation. */
  link(aBody, aIndex, bBody, bIndex, breakStrain = 0.25) {
    const link = new Constraint(aBody.particles[aIndex], bBody.particles[bIndex], { stiff: 1, breakStrain, kind: 'link' });
    this.engine.addConstraint(link);
    aBody.constraints.push(link);
    return link;
  }

  /** Join two bare particles with a stiff link, owned by `owner` so erasing it cleans the link up. */
  joinParticles(a, b, owner, breakStrain = 0.6) {
    const link = new Constraint(a, b, { stiff: 1, breakStrain, kind: 'link' });
    this.engine.addConstraint(link);
    owner.constraints.push(link);
    return link;
  }

  step(dt = STEP) {
    if (this.paused) return;
    this.time += dt;
    if (this.windOn) this.engine.wind = 170 * Math.sin(this.time * 0.7);
    // The cart drives itself right while a bridge test runs.
    if (this.cart && this.bridge.state === 'running') {
      // The whole cart is driven: the wheels alone cannot push it up the
      // approach ramp, and the truss top chord now clears the cart, so it
      // cannot pitch forward into it.
      for (const p of this.cart.particles) {
        if (!p.pinned) p.ax += 450;
      }
      this.cart.angle += 0.06;
      this.bridge.timer += dt;
      const cx = (this.cart.particles[0].x + this.cart.particles[1].x) / 2;
      const cy = (this.cart.particles[0].y + this.cart.particles[1].y) / 2;
      if (cx > DITCH_RIGHT + 70 && cy < GROUND_Y + 8) {
        this.bridge = { state: 'success', timer: this.bridge.timer, message: `BRIDGE HOLDS! Cart crossed in ${this.bridge.timer.toFixed(1)}s` };
      } else if (cy > DITCH_FLOOR_Y - 6 || this.bridge.timer > BRIDGE_TIMEOUT) {
        this.bridge = { state: 'failed', timer: this.bridge.timer, message: 'The cart went down — rebuild and try again' };
      }
    }
    this.engine.step(dt);
    const height = this.towerHeight();
    if (height > this.towerBest) this.towerBest = height;
    for (let i = this.chips.length - 1; i >= 0; i -= 1) {
      const chip = this.chips[i];
      chip.life -= dt;
      chip.rot += chip.spin * dt;
      if (chip.life <= 0 || chip.p.y > WORLD_HEIGHT + 20) {
        this.engine.removeParticle(chip.p);
        this.chips.splice(i, 1);
      }
    }
  }

  get towerGoalReached() {
    return this.towerBest >= GROUND_Y - TOWER_GOAL_Y;
  }
}
