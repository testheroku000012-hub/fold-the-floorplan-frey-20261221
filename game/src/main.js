// Fold the Floorplan — entry point: canvas, game loop, layer order,
// deterministic screenshot scenes (?shot=1..4) and playtest hooks.
//
// An escape room drawn on one sheet of blueprint paper. You cannot walk;
// you fold the plan. Three folds bring the key, the code and the crank
// socket within reach, opening three locks on the way to the door.

import { VIEW, CREASE } from './config.js';
import { newGame, objective } from './state.js';
import { updateFolds, updateParticles, drawParticles, foldScale } from './folds.js';
import { buildHotspots, activate, doFold, pressKeypad, turnCrank, askHint, toast } from './puzzles.js';
import {
  drawSheet, drawCenter, drawLeftPanel, drawRightPanel, drawPosterTops,
  drawObjects, drawCreases, drawTabs,
  drawFold1Flap, drawFold2Flap, drawFold3Flap,
} from './draw-room.js';
import { drawTopBar, drawInventory, drawToast, drawHover, drawTitleCard, drawWinCard } from './draw-ui.js';
import { attachInput, playResult } from './input.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const game = { state: newGame(), mouse: null };

function start() {
  const s = game.state;
  if (s.started) return;
  s.started = true;
  toast(s, 'The door is bolted shut. The plan, however, folds. Start with FOLD 1.', 4.5);
}

function restart() {
  const shot = game.state.shot;
  game.state = newGame();
  game.state.shot = shot;
  game.state.started = true;
  toast(game.state, 'A fresh sheet. Same room. Fold smarter this time.', 3.5);
}

// --- deterministic screenshot scenes ---------------------------------------
// ?shot=1 title over the room · 2 fold 1 done, drawer open ·
// 3 fold 2 aligned, safe open · 4 fold 3 done, door open, escaped.
function applyShot(n) {
  const s = game.state;
  s.shot = n;
  if (n === 1) { s.time = 0; return; }
  s.started = true;
  s.fold.fold1 = 1;
  s.foldsUsed = 1;
  s.keySlide = 1;
  s.flags.keyTaken = true;
  s.flags.drawerUnlocked = true;
  s.flags.noteTaken = true;
  s.drawerOpen = 1;
  s.time = 74;
  if (n === 2) return;
  s.fold.fold2 = 1;
  s.foldsUsed = 2;
  s.flags.safeUnlocked = true;
  s.flags.crankTaken = true;
  s.safeOpen = 1;
  s.time = 138;
  if (n === 3) return;
  s.fold.fold3 = 1;
  s.foldsUsed = 3;
  s.flags.crankAttached = true;
  s.crankTurns = 3;
  s.crankAngle = Math.PI * 2 * 3 + 0.6;
  s.boltRetract = 1;
  s.doorOpen = 1;
  s.won = true;
  s.hintsUsed = 1;
  s.time = 196;
}

const shotParam = Number(new URLSearchParams(location.search).get('shot'));
if (shotParam >= 1 && shotParam <= 4) applyShot(shotParam);

// --- update ------------------------------------------------------------------

const approach = (value, target, rate, dt) =>
  value + Math.sign(target - value) * Math.min(Math.abs(target - value), rate * dt);

let lastObjective = '';
function update(dt) {
  const s = game.state;
  if (s.started && !s.won && !s.shot) s.time += dt;
  updateFolds(s, dt);
  updateParticles(s, dt);
  if (s.fold.fold1 >= 1) s.keySlide = approach(s.keySlide, 1, 1.5, dt);
  s.drawerOpen = approach(s.drawerOpen, s.flags.drawerUnlocked ? 1 : 0, 2.2, dt);
  s.safeOpen = approach(s.safeOpen, s.flags.safeUnlocked ? 1 : 0, 1.8, dt);
  s.doorOpen = approach(s.doorOpen, s.won ? 1 : 0, 0.9, dt);
  s.boltRetract = approach(s.boltRetract, s.crankTurns / 3, 1.6, dt);
  s.crankAngle = approach(s.crankAngle, s.crankTurns * Math.PI * 2, 7, dt);
  if (s.codeShake > 0) s.codeShake = Math.max(0, s.codeShake - dt);
  if (s.toast) {
    s.toast.t -= dt;
    if (s.toast.t <= 0) s.toast = null;
  }
  const obj = objective(s);
  if (obj !== lastObjective) {
    lastObjective = obj;
    s.hintLevel = 0;
    if (statusEl) statusEl.textContent = obj;
  }
  s.hotspots = buildHotspots(s);
}

// --- draw --------------------------------------------------------------------

function drawPanelFlipped(drawFn, creaseX, t) {
  const scale = foldScale(t);
  if (Math.abs(scale) < 0.02) return;
  ctx.save();
  ctx.translate(creaseX, 0);
  ctx.scale(scale, 1);
  ctx.translate(-creaseX, 0);
  drawFn(ctx, game.state);
  ctx.restore();
}

function draw(now) {
  const s = game.state;
  drawSheet(ctx, s);
  drawCenter(ctx, s);
  drawFold2Flap(ctx, s);
  drawPosterTops(ctx, s);
  drawFold1Flap(ctx, s);
  drawPanelFlipped(drawLeftPanel, CREASE.fold1X, s.fold.fold1);
  drawFold3Flap(ctx, s);
  drawPanelFlipped(drawRightPanel, CREASE.fold3X, s.fold.fold3);
  drawObjects(ctx, s, now);
  drawCreases(ctx, s, now);
  drawTabs(ctx, s, now);
  drawParticles(ctx, s);
  drawTopBar(ctx, s);
  drawInventory(ctx, s);
  drawHover(ctx, s, game.mouse);
  drawToast(ctx, s);
  if (!s.started) drawTitleCard(ctx, s, now);
  if (s.won) drawWinCard(ctx, s);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

attachInput(canvas, game, { start, restart });

// Playtest hooks: the headless test drives the full solution through these
// (and through real dispatched clicks/keys) and reads the state back.
window.__foldState = () => {
  const s = game.state;
  return {
    started: s.started,
    won: s.won,
    time: Math.round(s.time * 10) / 10,
    foldsUsed: s.foldsUsed,
    fold: { ...s.fold },
    flags: { ...s.flags },
    crankTurns: s.crankTurns,
    codeEntry: s.codeEntry,
    objective: objective(s),
    hotspots: s.hotspots.map((h) => h.id),
  };
};
window.__fold = {
  start,
  restart,
  fold: (id) => playResult(doFold(game.state, id)),
  activate: (id) => playResult(activate(game.state, id)),
  keypad: (key) => playResult(pressKeypad(game.state, key)),
  turn: () => playResult(turnCrank(game.state)),
  hint: () => playResult(askHint(game.state)),
};
