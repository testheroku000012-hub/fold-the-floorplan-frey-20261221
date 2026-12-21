// Drawing the room: one blueprint-paper sheet, ink linework, warm lamplight.
//
// Layer order (main.js): sheet -> centre room -> fold-2 flap + poster digit
// tops -> left/right panels (flipped by their fold transforms) -> objects
// (key, drawer, safe, door, socket) -> creases and fold tabs -> UI.
// Everything is canvas 2D shapes; there are no image assets.

import {
  SHEET, CREASE, ROOM, TABS, KEYPAD, KEYPAD_KEYS, CODE, CODE_SHIFT,
  KEY_HOME, KEY_TRAY, PAL, FONT, roundRect, lerp, easeOut,
} from './config.js';
import { rideX, drawFold1Flap, drawFold2Flap, drawFold3Flap } from './folds.js';
import { socketPos } from './puzzles.js';

function label(ctx, text, x, y, { font = FONT.label, color = PAL.inkDim, align = 'center' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// --- the sheet -------------------------------------------------------------

export function drawSheet(ctx, s) {
  ctx.fillStyle = PAL.deskBg;
  ctx.fillRect(0, 0, 1280, 720);
  // drafting-table vignette
  const vg = ctx.createRadialGradient(640, 350, 240, 640, 350, 900);
  vg.addColorStop(0, 'rgba(88,72,160,0.20)');
  vg.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  const grad = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x, SHEET.y + SHEET.h);
  grad.addColorStop(0, PAL.paperHi);
  grad.addColorStop(0.55, PAL.paper);
  grad.addColorStop(1, PAL.paperLo);
  ctx.fillStyle = grad;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.restore();

  // blueprint grid
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.clip();
  ctx.lineWidth = 1;
  for (let x = SHEET.x; x <= SHEET.x + SHEET.w; x += 28) {
    ctx.strokeStyle = (x - SHEET.x) % 140 === 0 ? PAL.gridBold : PAL.grid;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y); ctx.lineTo(x, SHEET.y + SHEET.h); ctx.stroke();
  }
  for (let y = SHEET.y; y <= SHEET.y + SHEET.h; y += 28) {
    ctx.strokeStyle = (y - SHEET.y) % 140 === 0 ? PAL.gridBold : PAL.grid;
    ctx.beginPath(); ctx.moveTo(SHEET.x, y); ctx.lineTo(SHEET.x + SHEET.w, y); ctx.stroke();
  }
  // wall band + floor boards
  ctx.fillStyle = 'rgba(242,234,210,0.05)';
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, 330);
  ctx.strokeStyle = 'rgba(242,234,210,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x, 396); ctx.lineTo(SHEET.x + SHEET.w, 396); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,234,210,0.07)';
  ctx.lineWidth = 1;
  for (let y = 428; y < SHEET.y + SHEET.h; y += 32) {
    ctx.beginPath(); ctx.moveTo(SHEET.x, y); ctx.lineTo(SHEET.x + SHEET.w, y); ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(242,234,210,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  label(ctx, 'ARCHITECT’S PLAN · SHEET 1 OF 1 · DO NOT WALK — FOLD', SHEET.x + 14, SHEET.y + SHEET.h - 14,
    { font: FONT.small, color: PAL.inkFaint, align: 'left' });
}

// --- centre room -----------------------------------------------------------

function drawPoster(ctx, s) {
  const p = ROOM.poster;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#e9dfc4';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.restore();
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 5;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = 'rgba(87,51,29,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(p.x + 10, p.y + 10, p.w - 20, p.h - 20);
  label(ctx, '★ THE ARCHITECT’S NUMBER ★', p.x + p.w / 2, p.y + 26,
    { font: '700 15px Georgia, serif', color: '#6b4a26' });
  label(ctx, s.fold.fold2 >= 1 ? '— aligned at last —' : '— torn in half, like everything here —',
    p.x + p.w / 2, p.y + p.h - 20, { font: 'italic 14px Georgia, serif', color: '#8a6a3e' });

  // Bottom halves of the digits, fixed on the wall below the crease.
  const centers = digitCenters();
  ctx.font = FONT.digit;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, CREASE.fold2Y, p.w, p.y + p.h - CREASE.fold2Y);
  ctx.clip();
  ctx.fillStyle = '#33356e';
  centers.forEach((cx, i) => ctx.fillText(CODE[i], cx, CREASE.fold2Y + 6));
  ctx.restore();
  // jagged tear along the crease while unfolded
  if (s.fold.fold2 < 1) {
    ctx.strokeStyle = 'rgba(87,51,29,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = p.x; x <= p.x + p.w; x += 16) {
      const y = CREASE.fold2Y + ((x / 16) % 2 === 0 ? -3 : 3);
      if (x === p.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function digitCenters() {
  const mid = ROOM.poster.x + ROOM.poster.w / 2;
  return [mid - 144, mid - 48, mid + 48, mid + 144];
}

// Top halves of the poster digits: printed on the top strip, shifted right
// until fold 2 slides them into alignment over the bottom halves.
export function drawPosterTops(ctx, s) {
  const p = ROOM.poster;
  const shift = CODE_SHIFT * (1 - easeOut(s.fold.fold2));
  ctx.font = FONT.digit;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x - 40, p.y, p.w + 160, CREASE.fold2Y - p.y);
  ctx.clip();
  ctx.fillStyle = s.fold.fold2 >= 1 ? '#33356e' : 'rgba(51,53,110,0.72)';
  digitCenters().forEach((cx, i) => ctx.fillText(CODE[i], cx + shift, CREASE.fold2Y + 6));
  ctx.restore();
  if (s.fold.fold2 >= 1) {
    // alignment ticks so the read is unmistakable
    ctx.strokeStyle = PAL.brass;
    ctx.lineWidth = 2.5;
    digitCenters().forEach((cx) => {
      ctx.beginPath();
      ctx.moveTo(cx - 34, CREASE.fold2Y - 66);
      ctx.lineTo(cx - 34, CREASE.fold2Y + 66);
      ctx.stroke();
    });
  }
}

function drawClock(ctx, s) {
  const { x, y, r } = ROOM.clock;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#e9dfc4';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  const mins = s.time / 6; // clock runs fast: one game-minute per 6 seconds
  const ha = -Math.PI / 2 + ((11 + mins / 60) / 12) * Math.PI * 2;
  const ma = -Math.PI / 2 + ((58 + mins) / 60) * Math.PI * 2;
  ctx.strokeStyle = '#33356e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ma) * r * 0.78, y + Math.sin(ma) * r * 0.78); ctx.stroke();
  ctx.fillStyle = PAL.brass;
  ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawDesk(ctx, s) {
  const d = ROOM.desk;
  // lamp glow first, behind everything on the desk
  const glow = ctx.createRadialGradient(ROOM.lamp.x, ROOM.lamp.y, 8, ROOM.lamp.x, ROOM.lamp.y, 240);
  glow.addColorStop(0, 'rgba(255,196,96,0.34)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ROOM.lamp.x - 240, ROOM.lamp.y - 240, 480, 480);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = PAL.wood;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.restore();
  ctx.fillStyle = PAL.woodHi;
  ctx.fillRect(d.x - 8, d.y - 12, d.w + 16, 16);
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - 8, d.y - 12, d.w + 16, 16);
  // wood grain
  ctx.strokeStyle = 'rgba(60,34,16,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(d.x + 6, d.y + 18 + i * 28);
    ctx.bezierCurveTo(d.x + 90, d.y + 12 + i * 28, d.x + 180, d.y + 24 + i * 28, d.x + d.w - 6, d.y + 16 + i * 28);
    ctx.stroke();
  }
  // legs
  ctx.fillStyle = PAL.woodLo;
  ctx.fillRect(d.x + 8, d.y + d.h, 14, 26);
  ctx.fillRect(d.x + d.w - 22, d.y + d.h, 14, 26);
  // papers + mug on the desktop
  ctx.save();
  ctx.translate(742, 438);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#e9dfc4';
  ctx.fillRect(-34, -6, 68, 12);
  ctx.strokeStyle = 'rgba(87,51,29,0.5)';
  ctx.strokeRect(-34, -6, 68, 12);
  ctx.restore();
  ctx.fillStyle = PAL.red;
  roundRect(ctx, 630, 420, 24, 20, 4); ctx.fill();
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(658, 430, 7, -1.2, 1.2); ctx.stroke();

  // desk lamp
  ctx.strokeStyle = PAL.steelLo;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(856, 442);
  ctx.lineTo(850, 392);
  ctx.lineTo(ROOM.lamp.x, ROOM.lamp.y + 8);
  ctx.stroke();
  ctx.fillStyle = PAL.steelLo;
  ctx.beginPath(); ctx.ellipse(856, 444, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.brass;
  ctx.beginPath();
  ctx.moveTo(ROOM.lamp.x - 26, ROOM.lamp.y + 14);
  ctx.lineTo(ROOM.lamp.x - 10, ROOM.lamp.y - 20);
  ctx.lineTo(ROOM.lamp.x + 14, ROOM.lamp.y - 20);
  ctx.lineTo(ROOM.lamp.x + 28, ROOM.lamp.y + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(ROOM.lamp.x + 1, ROOM.lamp.y + 12, 8, 0, Math.PI * 2); ctx.fill();

  // reach tray
  const t = ROOM.tray;
  ctx.fillStyle = 'rgba(16,20,46,0.55)';
  roundRect(ctx, t.x, t.y, t.w, t.h, 8); ctx.fill();
  ctx.strokeStyle = PAL.brass;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  roundRect(ctx, t.x, t.y, t.w, t.h, 8); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'REACH TRAY', t.x + t.w / 2, t.y - 13, { font: FONT.small, color: PAL.brass });
}

function drawRug(ctx) {
  const r = ROOM.rug;
  ctx.fillStyle = '#5e2f4e';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = PAL.amber;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x + 7, r.y + 5, r.w - 14, r.h - 10, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,180,84,0.75)';
  for (let x = r.x + 36; x < r.x + r.w - 20; x += 44) {
    ctx.save();
    ctx.translate(x, r.y + r.h / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

export function drawCenter(ctx, s) {
  drawPoster(ctx, s);
  drawClock(ctx, s);
  drawRug(ctx);
  drawDesk(ctx, s);
  label(ctx, 'STUDY', 684, 356, { font: '700 15px "Courier New", monospace', color: PAL.inkFaint });
}

// --- side panels (drawn under their fold transforms) -----------------------

export function drawLeftPanel(ctx, s) {
  const folded = s.fold.fold1 >= 1;
  ctx.save();
  if (folded) ctx.globalAlpha = 0.20;
  // window with moon and stars
  const w = ROOM.window;
  ctx.fillStyle = '#141a44';
  ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.fillStyle = '#f6efcf';
  ctx.beginPath(); ctx.arc(w.x + 98, w.y + 44, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141a44';
  ctx.beginPath(); ctx.arc(w.x + 108, w.y + 38, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(246,239,207,0.9)';
  [[24, 30], [52, 66], [30, 110], [116, 120], [70, 140], [44, 148]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(w.x + dx, w.y + dy, 2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = PAL.inkDim;
  ctx.lineWidth = 4;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h);
  ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2);
  ctx.stroke();
  label(ctx, 'WINDOW', w.x + w.w / 2, w.y + w.h + 14, { font: FONT.small });

  // glass key case
  const c = ROOM.keyCase;
  ctx.fillStyle = 'rgba(16,20,46,0.6)';
  roundRect(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
  ctx.fillStyle = PAL.glass;
  roundRect(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
  ctx.strokeStyle = PAL.brass;
  ctx.lineWidth = 3;
  roundRect(ctx, c.x, c.y, c.w, c.h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(c.x + 22, c.y + c.h - 26);
  ctx.lineTo(c.x + 66, c.y + 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x + 58, c.y + c.h - 26);
  ctx.lineTo(c.x + 96, c.y + 34);
  ctx.stroke();
  label(ctx, 'BRASS KEY', c.x + c.w / 2, c.y + 24, { color: PAL.brassHi });
  label(ctx, 'OUT OF REACH', c.x + c.w / 2, c.y + c.h - 20, { font: FONT.small, color: PAL.red });

  // bookshelf
  const b = ROOM.bookshelf;
  ctx.fillStyle = PAL.wood;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  const bookColors = ['#b5524a', '#4a7ab5', '#57a06b', '#c9a24b', '#7a5aa0', '#4aa3a2', '#c97b4b'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = b.y + 12 + shelf * 57;
    let bx = b.x + 12;
    let seed = shelf * 7 + 3;
    while (bx < b.x + b.w - 30) {
      seed = (seed * 37 + 11) % 97;
      const bw = 13 + (seed % 12);
      const bh = 36 + (seed % 10);
      ctx.fillStyle = bookColors[seed % bookColors.length];
      ctx.fillRect(bx, sy + 44 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx + 2, sy + 44 - bh + 5, bw - 4, 3);
      bx += bw + 3;
    }
    ctx.fillStyle = PAL.woodLo;
    ctx.fillRect(b.x + 6, sy + 44, b.w - 12, 6);
  }
  label(ctx, 'BOOKSHELF', b.x + b.w / 2, b.y - 13, { font: FONT.small });
  ctx.restore();
}

export function drawRightPanel(ctx, s) {
  const folded = s.fold.fold3 >= 1;
  ctx.save();
  if (folded) ctx.globalAlpha = 0.20;
  // wall sconce
  const sc = ROOM.sconce;
  const glow = ctx.createRadialGradient(sc.x, sc.y, 6, sc.x, sc.y, 130);
  glow.addColorStop(0, 'rgba(255,196,96,0.30)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sc.x - 130, sc.y - 130, 260, 260);
  ctx.strokeStyle = PAL.brassLo;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sc.x, sc.y + 34); ctx.lineTo(sc.x, sc.y + 6); ctx.stroke();
  ctx.fillStyle = PAL.brass;
  ctx.beginPath();
  ctx.moveTo(sc.x - 24, sc.y + 8);
  ctx.lineTo(sc.x - 12, sc.y - 24);
  ctx.lineTo(sc.x + 12, sc.y - 24);
  ctx.lineTo(sc.x + 24, sc.y + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(sc.x, sc.y + 6, 7, 0, Math.PI * 2); ctx.fill();

  // mechanism diagram plate behind the socket
  const p = ROOM.socketPlate;
  ctx.fillStyle = 'rgba(16,20,46,0.55)';
  roundRect(ctx, p.x - 12, p.y - 44, p.w + 24, p.h + 76, 12); ctx.fill();
  ctx.strokeStyle = PAL.steelLo;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  roundRect(ctx, p.x - 12, p.y - 44, p.w + 24, p.h + 76, 12); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'CRANK SOCKET', p.x + p.w / 2, p.y - 26, { color: PAL.steel });
  label(ctx, 'drives the door bolts', p.x + p.w / 2, p.y + p.h + 20,
    { font: 'italic 13px Georgia, serif', color: PAL.inkDim });
  // arrow pointing at the door, across the crease
  ctx.strokeStyle = PAL.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - 20, p.y + p.h / 2);
  ctx.lineTo(CREASE.fold3X + 16, p.y + p.h / 2);
  ctx.stroke();
  ctx.fillStyle = PAL.amber;
  ctx.beginPath();
  ctx.moveTo(CREASE.fold3X + 4, p.y + p.h / 2);
  ctx.lineTo(CREASE.fold3X + 20, p.y + p.h / 2 - 8);
  ctx.lineTo(CREASE.fold3X + 20, p.y + p.h / 2 + 8);
  ctx.closePath(); ctx.fill();

  // plant
  const pl = ROOM.plant;
  ctx.fillStyle = '#a85f3d';
  ctx.beginPath();
  ctx.moveTo(pl.x, pl.y);
  ctx.lineTo(pl.x + 108, pl.y);
  ctx.lineTo(pl.x + 94, pl.y + 62);
  ctx.lineTo(pl.x + 14, pl.y + 62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4a2e';
  ctx.fillRect(pl.x - 4, pl.y - 10, 116, 14);
  ctx.strokeStyle = '#57a06b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  [[54, -78], [26, -58], [82, -60], [40, -92], [70, -88]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(pl.x + 54, pl.y - 8);
    ctx.quadraticCurveTo(pl.x + dx, pl.y + dy * 0.6, pl.x + dx + (dx - 54) * 0.5, pl.y + dy);
    ctx.stroke();
  });
  ctx.fillStyle = '#6fbc82';
  [[54, -82], [18, -62], [92, -64], [34, -96], [76, -92]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.ellipse(pl.x + dx, pl.y + dy, 13, 7, dx / 40, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

// --- icons (shared with the inventory bar) ---------------------------------

export function drawKeyIcon(ctx, x, y, scale = 1, angle = -0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PAL.brass;
  ctx.fillStyle = PAL.brass;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(-26, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(40, 0); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(26, 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(40, 19); ctx.stroke();
  ctx.fillStyle = PAL.brassHi;
  ctx.beginPath(); ctx.arc(-31, -6, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCrankIcon(ctx, x, y, scale = 1, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PAL.steel;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(34, 26); ctx.stroke();
  ctx.strokeStyle = PAL.woodHi;
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(34, 22); ctx.lineTo(34, 46); ctx.stroke();
  ctx.fillStyle = PAL.steelLo;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawNoteIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#e9dfc4';
  ctx.beginPath();
  ctx.moveTo(-24, -30); ctx.lineTo(14, -30); ctx.lineTo(24, -18);
  ctx.lineTo(24, 30); ctx.lineTo(-24, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(87,51,29,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(51,53,110,0.75)';
  ctx.lineWidth = 2.4;
  [-16, -4, 8, 20].forEach((dy, i) => {
    ctx.beginPath();
    ctx.moveTo(-16, dy);
    ctx.lineTo(i === 3 ? 2 : 16, dy);
    ctx.stroke();
  });
  ctx.restore();
}

// --- interactive objects ---------------------------------------------------

function lockChip(ctx, text, x, y, open) {
  ctx.font = FONT.label;
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = open ? 'rgba(46,94,58,0.92)' : 'rgba(112,42,42,0.92)';
  roundRect(ctx, x - w / 2, y - 14, w, 28, 14); ctx.fill();
  ctx.strokeStyle = open ? PAL.green : PAL.red;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x - w / 2, y - 14, w, 28, 14); ctx.stroke();
  // padlock glyph
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x - w / 2 + 15, y - 2, 5, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x - w / 2 + 9, y - 2, 12, 10);
  label(ctx, text, x + 8, y + 1, { color: PAL.ink });
}

function drawKeyObject(ctx, s, now) {
  if (s.flags.keyTaken) return;
  let x;
  let y;
  if (s.fold.fold1 < 1) {
    x = rideX(KEY_HOME.x, CREASE.fold1X, s.fold.fold1);
    y = KEY_HOME.y;
  } else {
    const fromX = 2 * CREASE.fold1X - KEY_HOME.x;
    const t = easeOut(s.keySlide);
    x = lerp(fromX, KEY_TRAY.x, t);
    y = lerp(KEY_HOME.y, KEY_TRAY.y, t) - Math.sin(t * Math.PI) * 46;
  }
  const bob = s.fold.fold1 >= 1 ? Math.sin(now / 380) * 3 : 0;
  if (s.fold.fold1 >= 1) {
    const glow = ctx.createRadialGradient(x, y + bob, 4, x, y + bob, 56);
    glow.addColorStop(0, 'rgba(255,217,122,0.5)');
    glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 56, y + bob - 56, 112, 112);
  }
  drawKeyIcon(ctx, x, y + bob, 1.25);
}

function drawDrawer(ctx, s) {
  const d = ROOM.drawer;
  const open = easeOut(s.drawerOpen);
  // drawer cavity + note inside
  ctx.fillStyle = '#2c1a0e';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  if (open > 0.25 && !s.flags.noteTaken) drawNoteIcon(ctx, d.x + d.w / 2, d.y + d.h / 2 + 4, 1.05);
  if (open > 0.25 && s.flags.noteTaken) {
    label(ctx, '(empty)', d.x + d.w / 2, d.y + d.h / 2, { font: FONT.small, color: PAL.inkFaint });
  }
  // drawer front slides down as it opens
  const fy = d.y + open * (d.h - 16);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = PAL.woodHi;
  roundRect(ctx, d.x, fy, d.w, d.h - open * 30, 6); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 2.5;
  roundRect(ctx, d.x, fy, d.w, d.h - open * 30, 6); ctx.stroke();
  roundRect(ctx, d.x + 12, fy + 10, d.w - 24, d.h - open * 30 - 20, 4); ctx.stroke();
  // handle + keyhole
  ctx.strokeStyle = PAL.brassLo;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(d.x + d.w / 2 - 34, fy + 24);
  ctx.quadraticCurveTo(d.x + d.w / 2, fy + 40, d.x + d.w / 2 + 34, fy + 24);
  ctx.stroke();
  ctx.fillStyle = PAL.brass;
  ctx.beginPath(); ctx.arc(d.x + d.w / 2, fy + (d.h - open * 30) - 16, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.dark;
  ctx.beginPath(); ctx.arc(d.x + d.w / 2, fy + (d.h - open * 30) - 18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(d.x + d.w / 2 - 1.6, fy + (d.h - open * 30) - 16, 3.2, 7);
  lockChip(ctx, s.flags.drawerUnlocked ? 'LOCK 1 · OPEN' : 'LOCK 1 · DRAWER',
    d.x + d.w / 2, d.y + d.h + 17, s.flags.drawerUnlocked);
}

function drawSafe(ctx, s, now) {
  const b = ROOM.safe;
  const shake = s.codeShake > 0 ? Math.sin(now / 24) * 4 * s.codeShake : 0;
  ctx.save();
  ctx.translate(shake, 0);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#3d466e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#232a4e';
  ctx.lineWidth = 3;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();

  const open = easeOut(s.safeOpen);
  if (open > 0.05) {
    // dark interior with the crank waiting inside
    ctx.fillStyle = '#12162e';
    roundRect(ctx, b.x + 12, b.y + 12, b.w - 24, b.h - 24, 8); ctx.fill();
    if (!s.flags.crankTaken) {
      const glow = ctx.createRadialGradient(b.x + 52, b.y + 82, 4, b.x + 52, b.y + 82, 52);
      glow.addColorStop(0, 'rgba(255,217,122,0.45)');
      glow.addColorStop(1, 'rgba(255,217,122,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(b.x, b.y + 30, 104, 104);
      drawCrankIcon(ctx, b.x + 40, b.y + 66, 1.15, -0.4 + Math.sin(now / 420) * 0.05);
      label(ctx, 'CRANK', b.x + 52, b.y + 128, { font: FONT.small, color: PAL.brassHi });
    } else {
      label(ctx, '(empty)', b.x + 52, b.y + 82, { font: FONT.small, color: PAL.inkFaint });
    }
  }

  // safe door: swings toward the left hinge as it opens, keypad rides it
  const doorW = (b.w - 16) * (1 - open * 0.62);
  const doorX = b.x + 8;
  ctx.fillStyle = '#4b5584';
  roundRect(ctx, doorX, b.y + 8, doorW, b.h - 16, 9); ctx.fill();
  ctx.strokeStyle = '#2c3460';
  ctx.lineWidth = 2.5;
  roundRect(ctx, doorX, b.y + 8, doorW, b.h - 16, 9); ctx.stroke();
  // rivets
  ctx.fillStyle = PAL.steelLo;
  [[18, 18], [18, b.h - 18]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(doorX + dx, b.y + dy, 4, 0, Math.PI * 2); ctx.fill();
  });
  // combination dial
  const dialX = doorX + 44;
  const dialY = b.y + 52;
  ctx.fillStyle = PAL.steelLo;
  ctx.beginPath(); ctx.arc(dialX, dialY, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#39406a';
  ctx.beginPath(); ctx.arc(dialX, dialY, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.steel;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + s.codeEntry.length * 0.5;
    ctx.beginPath();
    ctx.moveTo(dialX + Math.cos(a) * 15, dialY + Math.sin(a) * 15);
    ctx.lineTo(dialX + Math.cos(a) * 20, dialY + Math.sin(a) * 20);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.brass;
  ctx.beginPath(); ctx.arc(dialX, dialY, 5, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'SAFE', dialX, b.y + 102, { color: PAL.steel });
  // code display
  ctx.fillStyle = '#10142e';
  roundRect(ctx, doorX + 14, b.y + 116, 62, 26, 5); ctx.fill();
  ctx.strokeStyle = PAL.steelLo;
  ctx.lineWidth = 1.5;
  roundRect(ctx, doorX + 14, b.y + 116, 62, 26, 5); ctx.stroke();
  const shown = s.flags.safeUnlocked ? 'OPEN' : (s.codeEntry + '····').slice(0, 4);
  label(ctx, shown, doorX + 45, b.y + 130,
    { font: '700 16px "Courier New", monospace', color: s.flags.safeUnlocked ? PAL.green : PAL.amber });

  // keypad (fades as the door swings away)
  if (open < 0.6) {
    ctx.save();
    ctx.globalAlpha = 1 - open / 0.6;
    KEYPAD_KEYS.forEach((key, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const kx = KEYPAD.x + col * (KEYPAD.cell + KEYPAD.gap);
      const ky = KEYPAD.y + row * (KEYPAD.cell + KEYPAD.gap);
      ctx.fillStyle = key === '⏎' ? '#2e5e3a' : key === 'C' ? '#6e3434' : '#232a4e';
      roundRect(ctx, kx, ky, KEYPAD.cell, KEYPAD.cell, 5); ctx.fill();
      ctx.strokeStyle = PAL.steelLo;
      ctx.lineWidth = 1.4;
      roundRect(ctx, kx, ky, KEYPAD.cell, KEYPAD.cell, 5); ctx.stroke();
      label(ctx, key, kx + KEYPAD.cell / 2, ky + KEYPAD.cell / 2 + 1,
        { font: '700 14px "Courier New", monospace', color: PAL.ink });
    });
    label(ctx, 'KEYPAD', KEYPAD.x + 44, KEYPAD.y - 16, { font: FONT.small, color: PAL.steel });
    ctx.restore();
  }
  ctx.restore();
  lockChip(ctx, s.flags.safeUnlocked ? 'LOCK 2 · OPEN' : 'LOCK 2 · SAFE',
    b.x + b.w / 2, b.y + b.h + 17, s.flags.safeUnlocked);
}

function drawDoor(ctx, s, now) {
  const d = ROOM.door;
  // frame
  ctx.fillStyle = PAL.woodLo;
  ctx.fillRect(d.x - 12, d.y - 14, d.w + 24, d.h + 14);
  // doorway light behind the opening door
  const open = easeOut(s.doorOpen);
  if (open > 0.02) {
    const light = ctx.createLinearGradient(d.x, d.y, d.x + d.w, d.y + d.h);
    light.addColorStop(0, '#fff3cf');
    light.addColorStop(0.6, '#ffd97a');
    light.addColorStop(1, '#ffb454');
    ctx.fillStyle = light;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    // spill onto the floor
    ctx.fillStyle = `rgba(255,205,110,${0.30 * open})`;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y + d.h);
    ctx.lineTo(d.x + d.w, d.y + d.h);
    ctx.lineTo(d.x + d.w + 90, d.y + d.h + 40);
    ctx.lineTo(d.x - 130, d.y + d.h + 40);
    ctx.closePath(); ctx.fill();
    label(ctx, 'OUT →', d.x + d.w / 2, d.y + 44, { font: FONT.big, color: '#7a4a12' });
  }
  // door leaf, hinged on the right, compressing as it swings
  const leafW = d.w * (1 - open * 0.86);
  const leafX = d.x + d.w - leafW;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = -4;
  ctx.fillStyle = '#6e4526';
  ctx.fillRect(leafX, d.y, leafW, d.h);
  ctx.restore();
  ctx.strokeStyle = PAL.woodLo;
  ctx.lineWidth = 3;
  ctx.strokeRect(leafX, d.y, leafW, d.h);
  if (leafW > 44) {
    ctx.strokeStyle = 'rgba(60,34,16,0.65)';
    ctx.lineWidth = 2.5;
    [0.06, 0.38, 0.7].forEach((f) => {
      ctx.strokeRect(leafX + 14, d.y + d.h * f, leafW - 28, d.h * 0.24);
    });
    ctx.strokeStyle = 'rgba(60,34,16,0.3)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(leafX + (leafW / 4) * i, d.y + 4);
      ctx.lineTo(leafX + (leafW / 4) * i, d.y + d.h - 4);
      ctx.stroke();
    }
  }
  // three bolts on the left edge, retracting into the leaf
  const retract = easeOut(s.boltRetract);
  [0.16, 0.5, 0.84].forEach((f, i) => {
    const by = d.y + d.h * f;
    const drawn = s.crankTurns > i;
    const slide = drawn ? retract * 3 - i : 0;
    const boltLen = 44 * (1 - Math.min(1, Math.max(0, slide)));
    ctx.fillStyle = '#39406a';
    ctx.fillRect(d.x - 14, by - 13, 30, 26);
    ctx.strokeStyle = PAL.steelLo;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(d.x - 14, by - 13, 30, 26);
    if (boltLen > 2 && open < 0.4) {
      const grad = ctx.createLinearGradient(d.x - 14, by - 8, d.x - 14, by + 8);
      grad.addColorStop(0, PAL.steel);
      grad.addColorStop(1, PAL.steelLo);
      ctx.fillStyle = grad;
      roundRect(ctx, d.x - 12, by - 8, boltLen + 26, 16, 4); ctx.fill();
      ctx.strokeStyle = '#39406a';
      ctx.strokeRect(d.x - 12, by - 8, boltLen + 26, 16);
    }
    label(ctx, drawn ? '✓' : `${i + 1}`, d.x + 1, by + 1,
      { font: '700 12px "Courier New", monospace', color: drawn ? PAL.green : PAL.ink });
  });
  // mechanism plate where the socket lands
  const sock = socketPos(s);
  ctx.fillStyle = 'rgba(57,64,106,0.9)';
  ctx.beginPath(); ctx.arc(975, 396, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.steelLo;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(975, 396, 58, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'DOOR MECHANISM', 975, 396 + 76, { font: FONT.small, color: PAL.steel });
  // the socket itself, riding fold 3 across the crease
  const rideSockX = s.fold.fold3 < 1
    ? rideX(ROOM.socketPlate.x + ROOM.socketPlate.w / 2, CREASE.fold3X, s.fold.fold3)
    : sock.x;
  ctx.fillStyle = '#2c3460';
  ctx.beginPath(); ctx.arc(rideSockX, sock.y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = s.flags.crankAttached ? PAL.brass : PAL.steel;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(rideSockX, sock.y, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PAL.dark;
  ctx.save();
  ctx.translate(rideSockX, sock.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-11, -11, 22, 22);
  ctx.restore();
  if (s.flags.crankAttached) {
    drawCrankIcon(ctx, rideSockX, sock.y, 1.5, s.crankAngle);
  } else if (s.fold.fold3 >= 1) {
    const pulse = 0.5 + Math.sin(now / 300) * 0.3;
    ctx.strokeStyle = `rgba(255,217,122,${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rideSockX, sock.y, 46, 0, Math.PI * 2); ctx.stroke();
  }
  lockChip(ctx, s.won ? 'LOCK 3 · OPEN' : `LOCK 3 · BOLTS ${s.crankTurns}/3`,
    d.x + d.w / 2, d.y + 28, s.won);
}

export function drawObjects(ctx, s, now) {
  drawDrawer(ctx, s);
  drawSafe(ctx, s, now);
  drawDoor(ctx, s, now);
  drawKeyObject(ctx, s, now);
}

// --- creases and fold tabs -------------------------------------------------

export function drawCreases(ctx, s, now) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,122,0.85)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -now / 60;
  if (s.fold.fold1 < 1) {
    ctx.beginPath(); ctx.moveTo(CREASE.fold1X, SHEET.y); ctx.lineTo(CREASE.fold1X, SHEET.y + SHEET.h); ctx.stroke();
  }
  if (s.fold.fold2 < 1) {
    ctx.beginPath(); ctx.moveTo(SHEET.x, CREASE.fold2Y); ctx.lineTo(SHEET.x + SHEET.w, CREASE.fold2Y); ctx.stroke();
  }
  if (s.fold.fold3 < 1) {
    ctx.beginPath(); ctx.moveTo(CREASE.fold3X, SHEET.y); ctx.lineTo(CREASE.fold3X, SHEET.y + SHEET.h); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawTabs(ctx, s, now) {
  const next = s.fold.fold1 < 1 ? 'fold1' : s.fold.fold2 < 1 ? 'fold2' : s.fold.fold3 < 1 ? 'fold3' : null;
  for (const id of ['fold1', 'fold2', 'fold3']) {
    const t = TABS[id];
    const done = s.fold[id] >= 1;
    const isNext = id === next && s.started && !s.won;
    const lift = isNext ? Math.sin(now / 280) * 3 : 0;
    ctx.save();
    ctx.translate(0, lift);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const grad = ctx.createLinearGradient(t.x, t.y, t.x, t.y + t.h);
    if (done) { grad.addColorStop(0, '#5e6a94'); grad.addColorStop(1, '#414c78'); }
    else { grad.addColorStop(0, PAL.brassHi); grad.addColorStop(1, PAL.brass); }
    ctx.fillStyle = grad;
    roundRect(ctx, t.x, t.y, t.w, t.h, 12); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(0, lift);
    ctx.strokeStyle = done ? PAL.steelLo : PAL.brassLo;
    ctx.lineWidth = 2.5;
    roundRect(ctx, t.x, t.y, t.w, t.h, 12); ctx.stroke();
    if (isNext) {
      ctx.strokeStyle = `rgba(255,240,200,${0.55 + Math.sin(now / 280) * 0.35})`;
      ctx.lineWidth = 3.5;
      roundRect(ctx, t.x - 5, t.y - 5, t.w + 10, t.h + 10, 15); ctx.stroke();
    }
    const cx = t.x + t.w / 2;
    const cy = t.y + t.h / 2;
    label(ctx, done ? '✓' : '⤵', cx, cy - 16,
      { font: '700 22px Georgia, serif', color: done ? PAL.green : '#5e430c' });
    label(ctx, t.label, cx, cy + 10,
      { font: '700 15px "Courier New", monospace', color: done ? PAL.ink : '#5e430c' });
    label(ctx, done ? 'folded' : `press ${t.key}`, cx, cy + 28,
      { font: FONT.small, color: done ? PAL.inkDim : '#7a5a16' });
    ctx.restore();
  }
}

export { drawFold1Flap, drawFold2Flap, drawFold3Flap };
