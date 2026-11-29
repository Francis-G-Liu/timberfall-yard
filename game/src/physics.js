// Verlet particle + distance-constraint engine for the Timberfall Yard sandbox.
// One clear job: integrate particles, satisfy constraints, and collide with the
// ground segments and with each other. It knows nothing about tools, parts or UI.
// Beams, crates and ropes are all built from these two primitives, so a structure
// that is over-stressed really does snap, sag and tumble.

import { GRAVITY } from './config.js';

/** A point mass. `px, py` is where it was last step, which is how Verlet remembers velocity. */
export class Particle {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.px = x - (options.vx ?? 0) / 60;
    this.py = y - (options.vy ?? 0) / 60;
    this.invMass = options.pinned ? 0 : (options.invMass ?? 1);
    this.r = options.r ?? 6;
    this.pinned = Boolean(options.pinned);
    // Surface grip for particle-to-particle contact: a low value rolls
    // (cart wheels), a high value grabs (crates). The contact uses the
    // lower of the two, so a wheel still rolls on a grippy crate.
    this.friction = options.friction ?? 0.12;
    this.ax = 0;
    this.ay = 0;
  }
}

/** A distance link between two particles. Ropes only pull, rods push and pull. */
export class Constraint {
  constructor(a, b, options = {}) {
    this.a = a;
    this.b = b;
    this.rest = options.rest ?? Math.hypot(b.x - a.x, b.y - a.y);
    this.stiff = options.stiff ?? 1;
    this.breakStrain = options.breakStrain ?? Infinity;
    this.rope = Boolean(options.rope);
    this.broken = false;
    this.strain = 0;
    this.kind = options.kind ?? 'rod';
  }
}

export class Engine {
  constructor(segments) {
    this.particles = [];
    this.constraints = [];
    this.segments = segments;
    this.gravity = GRAVITY;
    this.wind = 0;
    this.gravityScale = 1;
    this.onBreak = null;
    this.onImpact = null;
    this.lastDt = 1 / 60;
  }

  addParticle(particle) {
    this.particles.push(particle);
    return particle;
  }

  addConstraint(constraint) {
    this.constraints.push(constraint);
    return constraint;
  }

  removeParticle(particle) {
    const index = this.particles.indexOf(particle);
    if (index !== -1) this.particles.splice(index, 1);
  }

  removeConstraint(constraint) {
    const index = this.constraints.indexOf(constraint);
    if (index !== -1) this.constraints.splice(index, 1);
  }

  step(dt) {
    this.lastDt = dt;
    const substeps = 2;
    const h = dt / substeps;
    this.subDt = h;
    for (let s = 0; s < substeps; s += 1) {
      this.integrate(h);
      for (let i = 0; i < 16; i += 1) this.solveConstraints();
      this.collide();
    }
    // Sweep broken constraints out once a step so the world can react to snaps.
    for (let i = this.constraints.length - 1; i >= 0; i -= 1) {
      if (this.constraints[i].broken) this.constraints.splice(i, 1);
    }
    // Per-step accelerations (the cart's drive) are spent now, so a fresh
    // step starts clean; they were read by both substeps above.
    for (const p of this.particles) {
      p.ax = 0;
      p.ay = 0;
    }
  }

  integrate(h) {
    const gx = this.wind;
    const gy = this.gravity * this.gravityScale;
    for (const p of this.particles) {
      if (p.pinned) continue;
      const nx = p.x + (p.x - p.px) * 0.999 + (gx + p.ax) * h * h;
      const ny = p.y + (p.y - p.py) * 0.999 + (gy + p.ay) * h * h;
      p.px = p.x;
      p.py = p.y;
      p.x = nx;
      p.y = ny;
    }
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      // A rope goes slack instead of pushing its ends apart.
      if (c.rope && dist < c.rest) {
        c.strain = 0;
        continue;
      }
      c.strain = Math.abs(dist - c.rest) / Math.max(c.rest, 1);
      if (c.strain > c.breakStrain) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c);
        continue;
      }
      const w = c.a.invMass + c.b.invMass;
      if (w === 0) continue;
      const corr = ((dist - c.rest) / dist) * c.stiff;
      const wa = c.a.invMass / w;
      const wb = c.b.invMass / w;
      c.a.x += dx * corr * wa;
      c.a.y += dy * corr * wa;
      c.b.x -= dx * corr * wb;
      c.b.y -= dy * corr * wb;
    }
  }

  collide() {
    for (const p of this.particles) {
      if (p.pinned) continue;
      for (const s of this.segments) {
        this.collideSegment(p, s);
      }
    }
    // Particle against particle: circles push each other apart by inverse mass.
    const list = this.particles;
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j += 1) {
        const b = list[j];
        if (a.pinned && b.pinned) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        const w = a.invMass + b.invMass;
        if (w === 0) continue;
        const wa = a.invMass / w;
        const wb = b.invMass / w;
        // Push the pair apart — and move their previous positions by the same
        // amount, so the correction does not invent velocity and stacked parts
        // spawned touching do not explode apart.
        a.x -= dx * push * wa;
        a.y -= dy * push * wa;
        a.px -= dx * push * wa;
        a.py -= dy * push * wa;
        b.x += dx * push * wb;
        b.y += dy * push * wb;
        b.px += dx * push * wb;
        b.py += dy * push * wb;
        // Friction, Coulomb-style: the grip between two parts is bounded by
        // how hard they press together. The coefficient is the lower of the
        // two surfaces, so a driven wheel (low) still rolls along a beam of
        // particles while a dropped ball still grabs the crate it lands on,
        // and crates (high) grip each other enough to stack. The normal
        // press is the approach speed plus the weight the contact carries
        // while at rest (gravity over one substep); without the rest term a
        // stacked crate would have no grip at all and slide off.
        const nx = dx / d;
        const ny = dy / d;
        const tx = -ny;
        const ty = nx;
        const rvx = (a.x - a.px) - (b.x - b.px);
        const rvy = (a.y - a.py) - (b.y - b.py);
        const vnRel = rvx * nx + rvy * ny;
        const vtRel = rvx * tx + rvy * ty;
        const mu = Math.min(a.friction ?? 0.12, b.friction ?? 0.12);
        const restPress = this.gravity * (this.subDt ?? 1 / 120);
        const maxFriction = mu * (Math.abs(vnRel) + restPress);
        const impulse = Math.max(-maxFriction, Math.min(maxFriction, vtRel * 0.5));
        a.px += tx * impulse * wa;
        a.py += ty * impulse * wa;
        b.px -= tx * impulse * wb;
        b.py -= ty * impulse * wb;
      }
    }
  }

  collideSegment(p, s) {
    const sx = s.x2 - s.x1;
    const sy = s.y2 - s.y1;
    const len2 = sx * sx + sy * sy || 1;
    let t = ((p.x - s.x1) * sx + (p.y - s.y1) * sy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = s.x1 + sx * t;
    const cy = s.y1 + sy * t;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d >= p.r) return;
    // Push the particle out along the segment's own normal, toward the side
    // it came from — its previous position decides the side — so a part
    // resting on the ground is never shoved through it or sideways along it.
    // A floor segment is one-sided and always pushes up, so a part pressed
    // down through the yard by a collision above pops back up instead of
    // falling through the world. At a segment's end (a ditch corner, a wall
    // top) the normal is radial from that end point to the particle's current
    // spot, so a wheel can roll up and over the corner instead of being
    // teleported back to the corner's x by a straight-up push.
    const segLen = Math.hypot(sx, sy) || 1;
    let nx;
    let ny;
    if (t <= 0 || t >= 1) {
      nx = dx;
      ny = dy;
      const nd = Math.hypot(nx, ny);
      if (nd < 0.001) {
        nx = p.px - cx;
        ny = p.py - cy;
        const pd = Math.hypot(nx, ny);
        if (pd < 0.001) {
          nx = 0;
          ny = -1;
        } else {
          nx /= pd;
          ny /= pd;
        }
      } else {
        nx /= nd;
        ny /= nd;
      }
    } else if (s.floor) {
      nx = 0;
      ny = -1;
    } else {
      nx = -sy / segLen;
      ny = sx / segLen;
      const side = (p.px - cx) * nx + (p.py - cy) * ny;
      if (side < -0.001) {
        nx = -nx;
        ny = -ny;
      } else if (side <= 0.001 && Math.abs(nx) < 0.001) {
        ny = -1;
      }
    }
    p.x = cx + nx * p.r;
    p.y = cy + ny * p.r;
    // Bounce a little off the surface, and bleed off a little of the slide:
    // a gentle rolling drag, not a brake — a driven cart must still roll.
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      const impact = -vn;
      const tx = -ny;
      const ty = nx;
      const vt = vx * tx + vy * ty;
      const drag = Math.max(0, 1 - 0.35 * (this.subDt ?? 1 / 120));
      const nvx = nx * (-vn * 0.3) + tx * vt * drag;
      const nvy = ny * (-vn * 0.3) + ty * vt * drag;
      p.px = p.x - nvx;
      p.py = p.y - nvy;
      if (impact > 4 && this.onImpact) this.onImpact(p, impact);
    }
  }
}
