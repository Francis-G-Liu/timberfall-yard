// Canvas rendering for the Timberfall Yard sandbox.
// One clear job: draw the yard — sky, hills, ground and ditch, every part with
// its material and its strain, the goal line, the drag ghost and the result
// banners. It never changes the world, only shows it.

import { DITCH_LEFT, DITCH_RIGHT, GROUND_Y, TOWER_GOAL_Y, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

function makeBackground() {
  const bg = document.createElement('canvas');
  bg.width = WORLD_WIDTH;
  bg.height = WORLD_HEIGHT;
  const c = bg.getContext('2d');
  // Sky.
  const sky = c.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#bfe3f7');
  sky.addColorStop(0.75, '#e8f3d8');
  sky.addColorStop(1, '#d9e8c0');
  c.fillStyle = sky;
  c.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // Sun with a soft halo.
  const glow = c.createRadialGradient(1080, 110, 10, 1080, 110, 130);
  glow.addColorStop(0, 'rgba(255, 244, 180, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 236, 150, 0.55)');
  glow.addColorStop(1, 'rgba(255, 236, 150, 0)');
  c.fillStyle = glow;
  c.fillRect(920, 0, 360, 260);
  c.fillStyle = '#ffdf6b';
  c.beginPath();
  c.arc(1080, 110, 42, 0, Math.PI * 2);
  c.fill();
  // Distant hills.
  c.fillStyle = '#9dc08a';
  c.beginPath();
  c.moveTo(0, 560);
  c.quadraticCurveTo(220, 470, 480, 545);
  c.quadraticCurveTo(760, 610, 1040, 520);
  c.quadraticCurveTo(1180, 480, 1280, 540);
  c.lineTo(1280, WORLD_HEIGHT);
  c.lineTo(0, WORLD_HEIGHT);
  c.closePath();
  c.fill();
  c.fillStyle = '#7fae6d';
  c.beginPath();
  c.moveTo(0, 600);
  c.quadraticCurveTo(320, 540, 640, 590);
  c.quadraticCurveTo(960, 630, 1280, 580);
  c.lineTo(1280, WORLD_HEIGHT);
  c.lineTo(0, WORLD_HEIGHT);
  c.closePath();
  c.fill();
  // Ground: dirt with a grassy top, and the ditch cut through it.
  c.fillStyle = '#8a5a33';
  c.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);
  c.fillStyle = '#6f4525';
  c.fillRect(DITCH_LEFT, GROUND_Y, DITCH_RIGHT - DITCH_LEFT, WORLD_HEIGHT - GROUND_Y);
  c.fillStyle = '#5d3a20';
  c.fillRect(DITCH_LEFT, 700, DITCH_RIGHT - DITCH_LEFT, WORLD_HEIGHT - 700);
  // Dirt speckles.
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 977) % WORLD_WIDTH;
    const y = GROUND_Y + 8 + ((i * 613) % (WORLD_HEIGHT - GROUND_Y - 12));
    c.fillStyle = i % 3 === 0 ? '#a06b3d' : '#754a28';
    c.fillRect(x, y, 3, 2);
  }
  // Grassy top edge, broken by the ditch.
  c.fillStyle = '#58a34a';
  c.fillRect(0, GROUND_Y - 6, DITCH_LEFT, 8);
  c.fillRect(DITCH_RIGHT, GROUND_Y - 6, WORLD_WIDTH - DITCH_RIGHT, 8);
  c.fillStyle = '#3f7d33';
  for (let x = 6; x < WORLD_WIDTH; x += 14) {
    if (x > DITCH_LEFT - 8 && x < DITCH_RIGHT + 8) continue;
    c.fillRect(x, GROUND_Y - 12, 3, 7);
  }
  // Warning stripes on the ditch edges.
  c.save();
  c.beginPath();
  c.rect(DITCH_LEFT - 4, GROUND_Y - 6, 8, 10);
  c.rect(DITCH_RIGHT - 4, GROUND_Y - 6, 8, 10);
  c.clip();
  c.fillStyle = '#f2c230';
  c.fillRect(DITCH_LEFT - 4, GROUND_Y - 6, 8, 10);
  c.fillRect(DITCH_RIGHT - 4, GROUND_Y - 6, 8, 10);
  c.fillStyle = '#222';
  for (let y = GROUND_Y - 8; y < GROUND_Y + 6; y += 6) {
    c.fillRect(DITCH_LEFT - 4, y, 8, 3);
    c.fillRect(DITCH_RIGHT - 4, y, 8, 3);
  }
  c.restore();
  return bg;
}

function woodColor(strain) {
  // Fresh timber is honey-brown; a beam near its breaking strain glows red.
  const t = Math.min(1, strain * 5);
  const r = Math.round(176 + (198 - 176) * t);
  const g = Math.round(122 - 82 * t);
  const b = Math.round(62 - 34 * t);
  return `rgb(${r},${g},${b})`;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.background = makeBackground();
    this.clouds = [
      { x: 140, y: 90, s: 1.1, v: 6 },
      { x: 520, y: 150, s: 0.8, v: 9 },
      { x: 900, y: 70, s: 1.3, v: 5 },
    ];
  }

  draw(world, ui) {
    const c = this.ctx;
    c.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    c.drawImage(this.background, 0, 0);
    // Drifting clouds.
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cloud of this.clouds) {
      cloud.x += cloud.v * 0.016;
      if (cloud.x > WORLD_WIDTH + 90) cloud.x = -90;
      c.beginPath();
      c.ellipse(cloud.x, cloud.y, 52 * cloud.s, 17 * cloud.s, 0, 0, Math.PI * 2);
      c.ellipse(cloud.x + 34 * cloud.s, cloud.y + 6, 34 * cloud.s, 13 * cloud.s, 0, 0, Math.PI * 2);
      c.ellipse(cloud.x - 36 * cloud.s, cloud.y + 7, 30 * cloud.s, 12 * cloud.s, 0, 0, Math.PI * 2);
      c.fill();
    }
    this.drawTowerGoal(c, world);
    for (const made of world.bodies) this.drawBody(c, made);
    this.drawChips(c, world);
    if (ui.ghost) this.drawGhost(c, ui.ghost);
    this.drawBanner(c, world);
  }

  drawTowerGoal(c, world) {
    c.save();
    c.setLineDash([10, 8]);
    c.strokeStyle = world.towerGoalReached ? '#2e9e4f' : 'rgba(46, 158, 79, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(60, TOWER_GOAL_Y);
    c.lineTo(WORLD_WIDTH - 60, TOWER_GOAL_Y);
    c.stroke();
    c.setLineDash([]);
    c.font = 'bold 15px system-ui, sans-serif';
    c.fillStyle = world.towerGoalReached ? '#2e9e4f' : 'rgba(30, 90, 40, 0.85)';
    c.fillText(world.towerGoalReached ? '★ TOWER GOAL REACHED ★' : '— TOWER GOAL: build above this line —', 72, TOWER_GOAL_Y - 8);
    c.restore();
  }

  drawBody(c, made) {
    if (made.kind === 'beam' || made.kind === 'plank') return this.drawRod(c, made);
    if (made.kind === 'crate') return this.drawCrate(c, made);
    if (made.kind === 'ball') return this.drawBall(c, made);
    if (made.kind === 'rope') return this.drawRope(c, made);
    if (made.kind === 'anchor') return this.drawAnchor(c, made);
    if (made.kind === 'cart') return this.drawCart(c, made);
  }

  drawRod(c, made) {
    const pts = made.particles;
    const strain = Math.max(...made.constraints.map((link) => link.strain));
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const trace = () => {
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i].x, pts[i].y);
    };
    c.strokeStyle = '#7c4a1e';
    c.lineWidth = made.width + 2;
    trace();
    c.stroke();
    c.strokeStyle = woodColor(strain);
    c.lineWidth = made.width;
    trace();
    c.stroke();
    // Grain line down the middle, and end caps.
    c.strokeStyle = 'rgba(90, 50, 15, 0.55)';
    c.lineWidth = 1.5;
    trace();
    c.stroke();
    c.fillStyle = '#8a5a2a';
    for (const p of [pts[0], pts[pts.length - 1]]) {
      c.beginPath();
      c.arc(p.x, p.y, (made.width / 2) * 0.85, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  drawCrate(c, made) {
    // The crate's corners are particles 0, 2, 4, 6; the rest are edge midpoints and a centre.
    const pts = [made.particles[0], made.particles[2], made.particles[4], made.particles[6]];
    c.save();
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i += 1) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
    c.fillStyle = '#c98f4a';
    c.fill();
    c.strokeStyle = '#7c4a1e';
    c.lineWidth = 3;
    c.stroke();
    // Cross planks.
    c.strokeStyle = 'rgba(124, 74, 30, 0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    c.lineTo(pts[2].x, pts[2].y);
    c.moveTo(pts[1].x, pts[1].y);
    c.lineTo(pts[3].x, pts[3].y);
    c.stroke();
    c.restore();
  }

  drawBall(c, made) {
    const p = made.particles[0];
    const grad = c.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r);
    grad.addColorStop(0, `hsl(${made.hue}, 70%, 72%)`);
    grad.addColorStop(1, `hsl(${made.hue}, 65%, 42%)`);
    c.save();
    c.fillStyle = grad;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }

  drawRope(c, made) {
    c.save();
    c.strokeStyle = '#8a6d3b';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(made.particles[0].x, made.particles[0].y);
    for (let i = 1; i < made.particles.length; i += 1) c.lineTo(made.particles[i].x, made.particles[i].y);
    c.stroke();
    c.restore();
  }

  drawAnchor(c, made) {
    const p = made.particles[0];
    c.save();
    c.fillStyle = '#5b6770';
    c.beginPath();
    c.arc(p.x, p.y, 10, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#2f363c';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = '#dfe6ea';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(p.x - 5, p.y);
    c.lineTo(p.x + 5, p.y);
    c.moveTo(p.x, p.y - 5);
    c.lineTo(p.x, p.y + 5);
    c.stroke();
    c.restore();
  }

  drawCart(c, made) {
    const [wl, wr, cl, cr, load] = made.particles;
    c.save();
    // Chassis and load.
    c.strokeStyle = '#37474f';
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cl.x, cl.y);
    c.lineTo(cr.x, cr.y);
    c.stroke();
    c.fillStyle = '#e8a33d';
    c.beginPath();
    c.arc(load.x, load.y, 11, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#8a5a10';
    c.lineWidth = 2;
    c.stroke();
    // Wheels with spokes that turn as the cart rolls.
    for (const w of [wl, wr]) {
      c.fillStyle = '#263238';
      c.beginPath();
      c.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#90a4ae';
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < 3; i += 1) {
        const a = made.angle + (i * Math.PI * 2) / 3;
        c.moveTo(w.x, w.y);
        c.lineTo(w.x + Math.cos(a) * (w.r - 2), w.y + Math.sin(a) * (w.r - 2));
      }
      c.stroke();
    }
    c.restore();
  }

  drawChips(c, world) {
    c.save();
    for (const chip of world.chips) {
      c.globalAlpha = Math.max(0, chip.life);
      c.translate(chip.p.x, chip.p.y);
      c.rotate(chip.rot);
      c.fillStyle = '#a8763a';
      c.fillRect(-3, -2, 6, 4);
      c.rotate(-chip.rot);
      c.translate(-chip.p.x, -chip.p.y);
    }
    c.restore();
  }

  drawGhost(c, ghost) {
    c.save();
    c.globalAlpha = 0.55;
    c.strokeStyle = '#fff';
    c.setLineDash([6, 5]);
    c.lineWidth = ghost.kind === 'plank' ? 8 : 13;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ghost.x1, ghost.y1);
    c.lineTo(ghost.x2, ghost.y2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.font = 'bold 13px system-ui, sans-serif';
    c.fillStyle = '#fff';
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.lineWidth = 3;
    const len = Math.round(Math.hypot(ghost.x2 - ghost.x1, ghost.y2 - ghost.y1));
    const label = `${len}px`;
    c.strokeText(label, ghost.x2 + 8, ghost.y2 - 8);
    c.fillText(label, ghost.x2 + 8, ghost.y2 - 8);
    c.restore();
  }

  drawBanner(c, world) {
    const bridge = world.bridge;
    if (bridge.state !== 'success' && bridge.state !== 'failed') return;
    c.save();
    c.font = 'bold 30px system-ui, sans-serif';
    c.textAlign = 'center';
    const text = bridge.message;
    const x = WORLD_WIDTH / 2;
    const y = 120;
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(0,0,0,0.55)';
    c.strokeText(text, x, y);
    c.fillStyle = bridge.state === 'success' ? '#ffd94d' : '#ff8a7a';
    c.fillText(text, x, y);
    c.restore();
  }
}
