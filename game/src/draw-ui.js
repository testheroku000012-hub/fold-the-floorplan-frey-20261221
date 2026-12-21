// Screen furniture: top bar (title, objective, timer, buttons), inventory
// bar, toast line, hover highlight, title card and win card.
//
// The title and win cards are deliberately small and translucent: the room,
// its three locks, the keypad and the inventory stay visible behind them.

import { VIEW, INVENTORY, SLOTS, PAL, FONT, roundRect, fmtTime } from './config.js';
import { objective } from './state.js';
import { drawKeyIcon, drawCrankIcon, drawNoteIcon } from './draw-room.js';
import { isMuted } from './audio.js';

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, s) {
  ctx.fillStyle = 'rgba(13,11,32,0.92)';
  ctx.fillRect(0, 0, VIEW.w, 58);
  ctx.strokeStyle = 'rgba(232,179,75,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(VIEW.w, 58); ctx.stroke();

  text(ctx, 'FOLD THE FLOORPLAN', 36, 22, '700 21px Georgia, serif', PAL.brassHi);
  text(ctx, 'an escape room on one sheet of paper', 36, 44,
    'italic 12.5px Georgia, serif', PAL.inkDim);

  // objective, centred
  const obj = objective(s);
  ctx.font = '700 16.5px Georgia, serif';
  const w = Math.min(640, ctx.measureText(obj).width + 44);
  ctx.fillStyle = 'rgba(35,42,94,0.85)';
  roundRect(ctx, 640 - w / 2, 9, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(242,234,210,0.35)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, 640 - w / 2, 9, w, 40, 20); ctx.stroke();
  text(ctx, obj, 640, 30, '700 16.5px Georgia, serif', PAL.ink, 'center');

  // timer + folds
  text(ctx, `⏱ ${fmtTime(s.time)}`, 1006, 21, '700 18px "Courier New", monospace', PAL.ink, 'center');
  text(ctx, `folds ${s.foldsUsed}/3 · locks ${locksOpen(s)}/3`, 1006, 43,
    '12px "Courier New", monospace', PAL.inkDim, 'center');

  // hint + mute buttons (hotspots live in puzzles.buildHotspots)
  button(ctx, 1092, 12, 76, 40, 'HINT', 'H', s.hover === 'hint');
  button(ctx, 1176, 12, 68, 40, isMuted() ? 'MUTED' : 'SOUND', 'M', s.hover === 'mute');
}

function locksOpen(s) {
  return (s.flags.drawerUnlocked ? 1 : 0) + (s.flags.safeUnlocked ? 1 : 0) + (s.won ? 1 : 0);
}

function button(ctx, x, y, w, h, labelText, key, hovered) {
  ctx.fillStyle = hovered ? '#39448c' : '#232a5e';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = hovered ? PAL.brassHi : 'rgba(242,234,210,0.4)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 9); ctx.stroke();
  text(ctx, labelText, x + w / 2, y + h / 2 - 7, '700 13px "Courier New", monospace', PAL.ink, 'center');
  text(ctx, `key ${key}`, x + w / 2, y + h / 2 + 10, '10.5px "Courier New", monospace', PAL.inkDim, 'center');
}

const SLOT_ICONS = { key: drawKeyIcon, note: drawNoteIcon, crank: drawCrankIcon };

export function drawInventory(ctx, s) {
  const inv = INVENTORY;
  ctx.fillStyle = 'rgba(13,11,32,0.92)';
  roundRect(ctx, inv.x, inv.y, inv.w, inv.h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, inv.x, inv.y, inv.w, inv.h, 12); ctx.stroke();
  text(ctx, 'INVENTORY', inv.x + 20, inv.y + inv.h / 2, '700 14px "Courier New", monospace', PAL.brass);

  const owned = { key: s.flags.keyTaken, note: s.flags.noteTaken, crank: s.flags.crankTaken };
  SLOTS.forEach((slot, i) => {
    const x = inv.x + 170 + i * 252;
    const y = inv.y + 7;
    const w = 236;
    const h = inv.h - 14;
    const has = owned[slot.id];
    ctx.fillStyle = has ? 'rgba(57,68,140,0.75)' : 'rgba(35,42,94,0.35)';
    roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = has ? PAL.brass : 'rgba(242,234,210,0.22)';
    ctx.lineWidth = has ? 2 : 1.2;
    if (!has) ctx.setLineDash([5, 5]);
    roundRect(ctx, x, y, w, h, 9); ctx.stroke();
    ctx.setLineDash([]);
    if (has) {
      SLOT_ICONS[slot.id](ctx, x + 44, y + h / 2 - (slot.id === 'crank' ? 8 : 0), slot.id === 'crank' ? 0.5 : 0.62, slot.id === 'key' ? -0.4 : 0.3);
      text(ctx, slot.label, x + 92, y + h / 2, '700 15px "Courier New", monospace', PAL.ink);
    } else {
      text(ctx, '· empty ·', x + w / 2, y + h / 2, '13px "Courier New", monospace', PAL.inkFaint, 'center');
    }
  });

  text(ctx, '1/2/3 fold · H hint · R restart', inv.x + inv.w - 20, inv.y + inv.h / 2,
    '12.5px "Courier New", monospace', PAL.inkDim, 'right');
}

export function drawToast(ctx, s) {
  if (!s.toast) return;
  const alpha = Math.min(1, s.toast.t / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'italic 600 17px Georgia, serif';
  const w = Math.min(980, ctx.measureText(s.toast.text).width + 52);
  const x = 640 - w / 2;
  const y = 606;
  ctx.fillStyle = 'rgba(13,11,32,0.9)';
  roundRect(ctx, x, y, w, 38, 19); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.65)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 38, 19); ctx.stroke();
  text(ctx, s.toast.text, 640, y + 20, 'italic 600 17px Georgia, serif', PAL.ink, 'center');
  ctx.restore();
}

export function drawHover(ctx, s, mouse) {
  if (!s.hover || !s.started || s.won) return;
  const hs = s.hotspots.find((h) => h.id === s.hover);
  if (!hs) return;
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  roundRect(ctx, hs.x - 3, hs.y - 3, hs.w + 6, hs.h + 6, 10); ctx.stroke();
  ctx.setLineDash([]);
  if (mouse && hs.label) {
    ctx.font = '700 13px "Courier New", monospace';
    const w = ctx.measureText(hs.label).width + 22;
    const x = Math.min(1268 - w, Math.max(12, mouse.x - w / 2));
    const y = Math.max(66, mouse.y - 44);
    ctx.fillStyle = 'rgba(13,11,32,0.92)';
    roundRect(ctx, x, y, w, 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,122,0.6)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, 28, 8); ctx.stroke();
    text(ctx, hs.label, x + w / 2, y + 15, '700 13px "Courier New", monospace', PAL.ink, 'center');
  }
}

export function drawTitleCard(ctx, s, now) {
  const x = 420;
  const y = 322;
  const w = 470;
  const h = 142;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(16,18,44,0.93)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAL.brass;
  ctx.lineWidth = 2.2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, 'FOLD THE FLOORPLAN', x + w / 2, y + 34, '700 31px Georgia, serif', PAL.brassHi, 'center');
  text(ctx, 'You are locked in the architect’s study — drawn on one sheet of paper.',
    x + w / 2, y + 64, '15px Georgia, serif', PAL.ink, 'center');
  text(ctx, 'You cannot walk. But you can fold: three folds, three locks, one door.',
    x + w / 2, y + 86, '15px Georgia, serif', PAL.ink, 'center');
  const pulse = 0.65 + Math.sin(now / 320) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, '▶  CLICK TO START  ·  mouse + keys 1 2 3, H hint', x + w / 2, y + 118,
    '700 16px "Courier New", monospace', PAL.amber, 'center');
  ctx.restore();
}

export function drawWinCard(ctx, s) {
  const x = 402;
  const y = 318;
  const w = 476;
  const h = 168;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(16,18,44,0.94)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAL.green;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, '✦ YOU ESCAPED ✦', x + w / 2, y + 40, '700 34px Georgia, serif', PAL.green, 'center');
  text(ctx, 'Three folds, three locks — and the plan lies flat behind you.',
    x + w / 2, y + 74, '15px Georgia, serif', PAL.ink, 'center');
  text(ctx, `time ${fmtTime(s.time)}   ·   folds ${s.foldsUsed}/3   ·   hints ${s.hintsUsed}`,
    x + w / 2, y + 104, '700 18px "Courier New", monospace', PAL.brassHi, 'center');
  text(ctx, 'press R or click to fold a fresh sheet', x + w / 2, y + 136,
    '700 15px "Courier New", monospace', PAL.amber, 'center');
}
