// Mouse and keyboard input for the Timberfall Yard sandbox.
// One clear job: turn pointer drags and key presses into world edits — lay a
// beam, drop a crate, pin an anchor, grab a part, erase a part — and keep the
// toolbar and the status bar in step with the selected tool.

import { MAX_BEAM_LENGTH, MIN_DRAG_LENGTH, TOOLS, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { Constraint, Particle } from './physics.js';

export class Input {
  constructor(canvas, world, hooks) {
    this.canvas = canvas;
    this.world = world;
    this.hooks = hooks;
    this.tool = 'beam';
    this.drag = null;
    this.grabLink = null;
    this.mouseParticle = null;
    this.mouse = { x: 0, y: 0 };
    this.bindPointer();
    this.bindKeys();
    this.bindToolbar();
    this.selectTool('beam');
  }

  position(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT,
    };
  }

  bindPointer() {
    this.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.hooks.sound.ensure();
      const pos = this.position(event);
      this.mouse = pos;
      const tool = this.tool;
      if (tool === 'beam' || tool === 'plank' || tool === 'rope') {
        this.drag = { tool, x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y };
        return;
      }
      if (tool === 'grab') {
        const target = this.world.particleNear(pos.x, pos.y, 30);
        if (target) {
          this.mouseParticle = new Particle(pos.x, pos.y, { pinned: true, r: 4 });
          this.world.engine.addParticle(this.mouseParticle);
          this.grabLink = new Constraint(this.mouseParticle, target, { stiff: 0.35, kind: 'grab' });
          this.world.engine.addConstraint(this.grabLink);
        }
        return;
      }
      if (tool === 'erase') {
        const made = this.world.bodyNear(pos.x, pos.y, 28);
        if (made) {
          this.world.remove(made);
          this.hooks.sound.click();
          this.hooks.onChange();
        }
        return;
      }
      if (tool === 'anchor') {
        const target = this.world.particleNear(pos.x, pos.y, 24);
        if (target) {
          target.pinned = true;
          target.invMass = 0;
        } else {
          this.world.anchor(pos.x, pos.y);
        }
        this.hooks.sound.click();
        this.hooks.onChange();
        return;
      }
      if (tool === 'crate') {
        this.world.crate(pos.x, pos.y, 56, (Math.random() - 0.5) * 0.4);
        this.hooks.sound.click();
        this.hooks.onChange();
        return;
      }
      if (tool === 'ball') {
        const radius = 13 + Math.random() * 11;
        this.world.ball(pos.x, pos.y, radius);
        this.hooks.sound.click();
        this.hooks.onChange();
      }
    });
    this.canvas.addEventListener('pointermove', (event) => {
      const pos = this.position(event);
      this.mouse = pos;
      if (this.drag) {
        this.drag.x2 = pos.x;
        this.drag.y2 = pos.y;
      }
      if (this.mouseParticle) {
        this.mouseParticle.x = pos.x;
        this.mouseParticle.y = pos.y;
        this.mouseParticle.px = pos.x;
        this.mouseParticle.py = pos.y;
      }
    });
    const finishDrag = () => {
      if (this.drag) {
        const d = this.drag;
        this.drag = null;
        const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
        if (len >= MIN_DRAG_LENGTH) {
          const clamped = Math.min(len, MAX_BEAM_LENGTH);
          const t = clamped / len;
          const x2 = d.x1 + (d.x2 - d.x1) * t;
          const y2 = d.y1 + (d.y2 - d.y1) * t;
          if (d.tool === 'beam') this.world.beam(d.x1, d.y1, x2, y2);
          if (d.tool === 'plank') this.world.plank(d.x1, d.y1, x2, y2);
          if (d.tool === 'rope') this.world.rope(d.x1, d.y1, x2, y2);
          this.hooks.sound.click();
          this.hooks.onChange();
        }
      }
      if (this.grabLink) {
        this.world.engine.removeConstraint(this.grabLink);
        this.grabLink = null;
      }
      if (this.mouseParticle) {
        this.world.engine.removeParticle(this.mouseParticle);
        this.mouseParticle = null;
      }
    };
    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', finishDrag);
    this.canvas.addEventListener('pointerleave', finishDrag);
  }

  bindKeys() {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      const tool = TOOLS.find((t) => t.key === event.key);
      if (tool) {
        this.selectTool(tool.id);
        return;
      }
      if (key === ' ') {
        event.preventDefault();
        this.hooks.togglePause();
      } else if (key === 'c') {
        this.hooks.clear();
      } else if (key === 'g') {
        this.hooks.toggleGravity();
      } else if (key === 'w') {
        this.hooks.toggleWind();
      } else if (key === 'q') {
        this.hooks.quake();
      } else if (key === 'b') {
        this.hooks.bridgeTest();
      } else if (key === 'escape') {
        this.drag = null;
      }
    });
  }

  bindToolbar() {
    for (const button of document.querySelectorAll('[data-tool]')) {
      button.addEventListener('click', () => this.selectTool(button.dataset.tool));
    }
    for (const [id, action] of [
      ['btn-bridge', () => this.hooks.bridgeTest()],
      ['btn-quake', () => this.hooks.quake()],
      ['btn-wind', () => this.hooks.toggleWind()],
      ['btn-pause', () => this.hooks.togglePause()],
      ['btn-clear', () => this.hooks.clear()],
    ]) {
      const button = document.getElementById(id);
      if (button) button.addEventListener('click', action);
    }
  }

  selectTool(id) {
    this.tool = id;
    for (const button of document.querySelectorAll('[data-tool]')) {
      button.classList.toggle('active', button.dataset.tool === id);
    }
    const tool = TOOLS.find((t) => t.id === id);
    const hint = document.getElementById('hint');
    if (hint && tool) hint.textContent = tool.hint;
    this.canvas.style.cursor = id === 'erase' ? 'not-allowed' : id === 'grab' ? 'grab' : 'crosshair';
  }

  /** The drag ghost the renderer draws, or null when nothing is being dragged. */
  get ghost() {
    if (!this.drag) return null;
    const d = this.drag;
    const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
    if (len < MIN_DRAG_LENGTH) return null;
    const clamped = Math.min(len, MAX_BEAM_LENGTH);
    const t = clamped / len;
    return { kind: d.tool, x1: d.x1, y1: d.y1, x2: d.x1 + (d.x2 - d.x1) * t, y2: d.y1 + (d.y2 - d.y1) * t };
  }
}
