// Renderer for Timberfall Yard: everything is drawn with Canvas 2D — a sky, a timber
// floor, and the bodies themselves with grain, rivets and soft shadows so the yard
// reads as built, not dumped. No images are loaded.

import { YARD_FLOOR, YARD_LEFT_WALL, YARD_RIGHT_WALL } from './verlet.js';

export const GOAL_HEIGHT_PX = 300;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Sky, sun, hills, floor boards and side walls. */
export function paintBackdrop(ctx, width, height, timeMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#7fb0dd');
  sky.addColorStop(0.55, '#a9c8e4');
  sky.addColorStop(1, '#e8d9b0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Sun with a soft halo.
  ctx.save();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(1120, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 163, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 110, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((timeMs * 0.012 + i * 430) % 1500) - 110;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling green hills behind the yard.
  ctx.fillStyle = '#7da05e';
  ctx.beginPath();
  ctx.moveTo(0, YARD_FLOOR);
  ctx.quadraticCurveTo(320, 640, 640, YARD_FLOOR);
  ctx.quadraticCurveTo(960, 668, 1280, YARD_FLOOR);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b8f52';
  ctx.beginPath();
  ctx.moveTo(0, YARD_FLOOR);
  ctx.quadraticCurveTo(420, 690, 900, YARD_FLOOR);
  ctx.quadraticCurveTo(1120, 706, 1280, YARD_FLOOR);
  ctx.closePath();
  ctx.fill();

  // Timber floor: thick boards with grain lines and nail heads.
  ctx.fillStyle = '#8a5a28';
  ctx.fillRect(0, YARD_FLOOR, width, height - YARD_FLOOR);
  ctx.fillStyle = '#a06a32';
  ctx.fillRect(0, YARD_FLOOR, width, 8);
  ctx.strokeStyle = 'rgba(60, 35, 10, 0.55)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, YARD_FLOOR + 8);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d3a16';
  for (let x = 80; x < width; x += 160) {
    ctx.beginPath();
    ctx.arc(x, YARD_FLOOR + 26, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Side walls: stacked logs.
  for (const wx of [YARD_LEFT_WALL - 24, YARD_RIGHT_WALL]) {
    ctx.fillStyle = '#7a4a20';
    ctx.fillRect(wx, 0, 24, YARD_FLOOR);
    ctx.strokeStyle = 'rgba(50, 28, 8, 0.6)';
    ctx.lineWidth = 2;
    for (let y = 24; y < YARD_FLOOR; y += 48) {
      ctx.beginPath();
      ctx.moveTo(wx, y);
      ctx.lineTo(wx + 24, y);
      ctx.stroke();
    }
  }
}

/** The dashed goal line: stack anything 300 px above the floor to win the tower goal. */
export function paintGoalLine(ctx) {
  const y = YARD_FLOOR - GOAL_HEIGHT_PX;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(YARD_LEFT_WALL, y);
  ctx.lineTo(YARD_RIGHT_WALL, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⛳ TOWER GOAL 300 px', YARD_LEFT_WALL + 10, y - 8);
  ctx.restore();
}

function paintBall(ctx, body) {
  const s = body.specks[0];
  ctx.save();
  // Soft shadow on the floor.
  const floorGap = Math.max(0, YARD_FLOOR - (s.y + body.radius));
  ctx.fillStyle = `rgba(20, 12, 4, ${Math.max(0, 0.28 - floorGap / 900)})`;
  ctx.beginPath();
  ctx.ellipse(s.x, YARD_FLOOR + 4, body.radius * 0.9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const shine = ctx.createRadialGradient(
    s.x - body.radius * 0.35, s.y - body.radius * 0.4, body.radius * 0.1,
    s.x, s.y, body.radius,
  );
  shine.addColorStop(0, '#ffffff');
  shine.addColorStop(0.25, body.color);
  shine.addColorStop(1, '#26221e');
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(s.x, s.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 18, 8, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(s.x - body.radius * 0.35, s.y - body.radius * 0.4, body.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintCrate(ctx, body) {
  const [a, b, c, d] = body.specks;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = body.tint;
  ctx.fill();
  ctx.strokeStyle = '#5d3a16';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cross braces and a nail at each corner.
  ctx.strokeStyle = 'rgba(93, 58, 22, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(c.x, c.y);
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  ctx.fillStyle = '#3d2410';
  for (const s of body.specks) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintPlank(ctx, body) {
  const [a, b] = body.specks;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const half = body.thick / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x + nx * half, a.y + ny * half);
  ctx.lineTo(b.x + nx * half, b.y + ny * half);
  ctx.lineTo(b.x - nx * half, b.y - ny * half);
  ctx.lineTo(a.x - nx * half, a.y - ny * half);
  ctx.closePath();
  ctx.fillStyle = body.tint;
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Wood grain along the beam.
  ctx.strokeStyle = 'rgba(107, 68, 35, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * half * 0.4, a.y + ny * half * 0.4);
  ctx.lineTo(b.x + nx * half * 0.4, b.y + ny * half * 0.4);
  ctx.moveTo(a.x - nx * half * 0.4, a.y - ny * half * 0.4);
  ctx.lineTo(b.x - nx * half * 0.4, b.y - ny * half * 0.4);
  ctx.stroke();
  // Bolt heads at both ends.
  ctx.fillStyle = '#3d2410';
  for (const s of body.specks) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw every body, crates and planks first so balls sit visibly on top. */
export function paintBodies(ctx, yard) {
  for (const body of yard.bodies) {
    if (body.kind === 'plank') paintPlank(ctx, body);
  }
  for (const body of yard.bodies) {
    if (body.kind === 'crate') paintCrate(ctx, body);
  }
  for (const body of yard.bodies) {
    if (body.kind === 'ball') paintBall(ctx, body);
  }
}

/** Ghost preview while the player drags out a new plank. */
export function paintPlankPreview(ctx, from, to) {
  if (!from || !to) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.95)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd98a';
  for (const p of [from, to]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const len = Math.round(Math.hypot(to.x - from.x, to.y - from.y));
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${len} px`, (from.x + to.x) / 2, (from.y + to.y) / 2 - 14);
  ctx.restore();
}

/** Highlight ring around the body the grab tool is holding: corners for a crate,
 * every speck for anything else (a crate's hidden core and midpoints stay out). */
export function paintGrabbed(ctx, body) {
  if (!body) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  const dots = body.kind === 'crate' ? body.specks.slice(0, 4) : body.specks;
  for (const s of dots) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, (body.radius ?? 6) + 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
