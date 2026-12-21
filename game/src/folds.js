// The three folds: starting them, animating the flip, and drawing the
// folded paper flaps with their crease shadows.
//
// A fold flips a panel around its crease like a page: the panel's width
// compresses to the crease at the halfway point, then expands mirrored on
// the other side. `foldScale` gives the signed horizontal (or vertical)
// scale of the panel at progress t, which the renderer uses both for the
// moving flap and for carrying objects (the key case, the crank socket)
// across the crease.

import { SHEET, CREASE, PAL, easeInOut } from './config.js';

export const FOLD_IDS = ['fold1', 'fold2', 'fold3'];
const FOLD_SECONDS = 0.85;

// Signed scale of a flipping panel: +1 flat, 0 edge-on at the crease,
// -1 fully folded over (mirrored).
export function foldScale(t) {
  return Math.cos(Math.PI * easeInOut(Math.min(1, Math.max(0, t))));
}

// Where a point lands after its panel folds: mirror across the crease.
export function mirrorX(x, creaseX) { return 2 * creaseX - x; }
export function mirrorY(y, creaseY) { return 2 * creaseY - y; }

// Current on-screen position of a point riding a flipping panel.
export function rideX(x, creaseX, t) { return creaseX + (x - creaseX) * foldScale(t); }
export function rideY(y, creaseY, t) { return creaseY + (y - creaseY) * foldScale(t); }

// Begin a fold if it has not happened yet. Returns true when started.
// Folds are one-way: the plan only ever gets more folded, so the puzzle
// can never soft-lock by unfolding a panel under an item.
export function startFold(s, id, onDone) {
  if (s.fold[id] >= 1 || s.foldAnim) return false;
  s.foldAnim = { id, t: 0, onDone };
  s.foldsUsed += 1;
  return true;
}

// Advance the in-flight fold; fires onDone when the panel lands.
export function updateFolds(s, dt) {
  if (!s.foldAnim) return;
  const anim = s.foldAnim;
  anim.t += dt / FOLD_SECONDS;
  s.fold[anim.id] = Math.min(1, anim.t);
  if (anim.t >= 1) {
    s.fold[anim.id] = 1;
    s.foldAnim = null;
    if (anim.onDone) anim.onDone();
  }
}

// Paper-dust burst where a panel lands, plus a few sparkles on unlocks.
export function burst(s, x, y, kind = 'dust', n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 24 + Math.random() * 110;
    s.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 36,
      life: 0.7 + Math.random() * 0.8,
      age: 0,
      size: kind === 'spark' ? 2 + Math.random() * 2.4 : 1.6 + Math.random() * 3,
      kind,
    });
  }
}

export function updateParticles(s, dt) {
  for (const p of s.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'dust' ? 46 : -18) * dt;
    p.vx *= 1 - 1.6 * dt;
  }
  s.particles = s.particles.filter((p) => p.age < p.life);
}

export function drawParticles(ctx, s) {
  for (const p of s.particles) {
    const a = 1 - p.age / p.life;
    ctx.fillStyle = p.kind === 'spark'
      ? `rgba(255,217,122,${0.9 * a})`
      : `rgba(242,234,210,${0.5 * a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- flap rendering -------------------------------------------------------
// Each flap is drawn as the panel's paper (lighter, since we see its back)
// with faint mirrored furniture silhouettes, a dashed crease and a soft
// shadow where it lies over the room. Once settled it stays translucent so
// the room underneath remains readable.

function flapPaper(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, PAL.flap);
  grad.addColorStop(1, PAL.paperHi);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // blueprint grid on the flap, finer than the sheet's
  ctx.strokeStyle = 'rgba(214,224,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = x + 24; gx < x + w; gx += 24) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
  for (let gy = y + 24; gy < y + h; gy += 24) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
  ctx.stroke();
  ctx.restore();
}

function creaseShadow(ctx, x, y, w, h, horizontal) {
  const grad = horizontal
    ? ctx.createLinearGradient(x, y, x, y + h)
    : ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, 'rgba(6,8,24,0.5)');
  grad.addColorStop(1, 'rgba(6,8,24,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

function stamp(ctx, text, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.font = '700 17px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(255,180,84,0.75)';
  ctx.lineWidth = 1.6;
  const w = ctx.measureText(text).width + 22;
  ctx.strokeRect(-w / 2, -15, w, 30);
  ctx.fillStyle = 'rgba(255,180,84,0.85)';
  ctx.fillText(text, 0, 6);
  ctx.restore();
}

// Fold 1 flap: the left panel lying over the centre of the room.
export function drawFold1Flap(ctx, s) {
  const t = s.fold.fold1;
  if (t <= 0) return;
  const crease = CREASE.fold1X;
  const panelW = crease - SHEET.x;
  const scale = foldScale(t);
  const w = panelW * Math.abs(scale);
  const x = scale >= 0 ? crease - w : crease;
  const settled = t >= 1;
  flapPaper(ctx, x, SHEET.y, w, SHEET.h, settled ? 0.20 : 0.96);
  // mirrored window + bookshelf silhouettes riding the flap
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, SHEET.y, w, SHEET.h);
  ctx.clip();
  ctx.globalAlpha = settled ? 0.35 : 0.8;
  ctx.strokeStyle = PAL.inkDim;
  ctx.lineWidth = 2;
  const winX = rideX(66, crease, t);
  const winR = rideX(206, crease, t);
  ctx.strokeRect(Math.min(winX, winR), 104, Math.abs(winR - winX), 168);
  const shelfX = rideX(66, crease, t);
  const shelfR = rideX(348, crease, t);
  ctx.strokeRect(Math.min(shelfX, shelfR), 330, Math.abs(shelfR - shelfX), 238);
  for (let i = 1; i < 4; i++) {
    const yy = 330 + i * 59;
    ctx.beginPath();
    ctx.moveTo(Math.min(shelfX, shelfR), yy);
    ctx.lineTo(Math.max(shelfX, shelfR), yy);
    ctx.stroke();
  }
  ctx.restore();
  if (settled) {
    creaseShadow(ctx, crease, SHEET.y, 30, SHEET.h, false);
    stamp(ctx, 'FOLDED · 1', crease + 74, SHEET.y + SHEET.h - 34, 0.06);
  }
}

// Fold 2 flap: the top strip lying over the upper wall. The poster's top
// digit halves are drawn by draw-room on this strip; here is just paper.
export function drawFold2Flap(ctx, s) {
  const t = s.fold.fold2;
  if (t <= 0) return;
  const crease = CREASE.fold2Y;
  const stripH = crease - SHEET.y;
  const scale = foldScale(t);
  const h = stripH * Math.abs(scale);
  const y = scale >= 0 ? crease - h : crease;
  const settled = t >= 1;
  flapPaper(ctx, SHEET.x, y, SHEET.w, h, settled ? 0.16 : 0.95);
  if (settled) {
    creaseShadow(ctx, SHEET.x, crease, SHEET.w, 26, true);
    stamp(ctx, 'FOLDED · 2', SHEET.x + 118, crease + stripH - 34, -0.05);
  }
}

// Fold 3 flap: the right panel lying over the door.
export function drawFold3Flap(ctx, s) {
  const t = s.fold.fold3;
  if (t <= 0) return;
  const crease = CREASE.fold3X;
  const panelW = SHEET.x + SHEET.w - crease;
  const scale = foldScale(t);
  const w = panelW * Math.abs(scale);
  const x = scale >= 0 ? crease : crease - w;
  const settled = t >= 1;
  flapPaper(ctx, x, SHEET.y, w, SHEET.h, settled ? 0.20 : 0.96);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, SHEET.y, w, SHEET.h);
  ctx.clip();
  ctx.globalAlpha = settled ? 0.35 : 0.8;
  ctx.strokeStyle = PAL.inkDim;
  ctx.lineWidth = 2;
  const potX = rideX(1108, crease, t);
  const potR = rideX(1216, crease, t);
  ctx.strokeRect(Math.min(potX, potR), 540, Math.abs(potR - potX), 62);
  ctx.restore();
  if (settled) {
    creaseShadow(ctx, crease - 30, SHEET.y, 30, SHEET.h, false);
    stamp(ctx, 'FOLDED · 3', crease - 74, SHEET.y + SHEET.h - 34, -0.06);
  }
}
