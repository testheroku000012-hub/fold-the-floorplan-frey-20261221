// Keyboard + mouse input. Translates events into puzzle actions and plays
// the matching sound. Also exposes the scripted action hooks the headless
// playtest drives (window.__fold in main.js).

import { activate, doFold, askHint, pressKeypad, turnCrank, toast } from './puzzles.js';
import {
  ensureAudio, toggleMute, foldSound, clickSound, pickupSound, unlockSound,
  deniedSound, keypadSound, crankSound, boltSound, winSound,
} from './audio.js';

const SOUNDS = {
  fold: foldSound,
  click: clickSound,
  pickup: pickupSound,
  unlock: unlockSound,
  denied: deniedSound,
  keypad: keypadSound,
  bolt: boltSound,
  win: () => { boltSound(); winSound(); },
};

export function playResult(result) {
  if (result && SOUNDS[result]) SOUNDS[result]();
}

export function attachInput(canvas, game, hooks) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    game.mouse = p;
    const s = game.state;
    s.hover = null;
    for (let i = s.hotspots.length - 1; i >= 0; i--) {
      const h = s.hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        s.hover = h.id;
        break;
      }
    }
    canvas.style.cursor = s.hover || !s.started || s.won ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toGame(event);
    const s = game.state;
    if (!s.started) { hooks.start(); return; }
    if (s.won) { hooks.restart(); return; }
    for (let i = s.hotspots.length - 1; i >= 0; i--) {
      const h = s.hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        if (h.id === 'mute') { toast(s, toggleMute() ? 'Sound off.' : 'Sound on.'); clickSound(); return; }
        const before = s.crankTurns;
        const result = activate(s, h.id);
        if (h.id === 'socket' && s.crankTurns > before) crankSound(s.crankTurns);
        playResult(result);
        return;
      }
    }
    clickSound();
  });

  window.addEventListener('keydown', (event) => {
    const s = game.state;
    const key = event.key;
    if (key === 'm' || key === 'M') {
      ensureAudio();
      toast(s, toggleMute() ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (key === 'r' || key === 'R') { ensureAudio(); hooks.restart(); return; }
    if (!s.started) {
      if (key === 'Enter' || key === ' ') { ensureAudio(); hooks.start(); }
      return;
    }
    if (s.won) return;
    ensureAudio();
    // Digits 1-3 fold the plan — except while the safe code is being
    // entered (fold 2 done, safe still locked), when they type the code.
    const typingCode = s.fold.fold2 >= 1 && !s.flags.safeUnlocked;
    if (typingCode && /^[0-9]$/.test(key)) playResult(pressKeypad(s, key));
    else if (key === '1') playResult(doFold(s, 'fold1'));
    else if (key === '2') playResult(doFold(s, 'fold2'));
    else if (key === '3') playResult(doFold(s, 'fold3'));
    else if (key === 'h' || key === 'H') playResult(askHint(s));
    else if (key === 'ArrowRight' || key === 'ArrowUp') {
      const before = s.crankTurns;
      const result = turnCrank(s);
      if (s.crankTurns > before) crankSound(s.crankTurns);
      playResult(result);
    } else if (/^[0-9]$/.test(key)) playResult(pressKeypad(s, key));
    else if (key === 'Backspace' || key === 'c' || key === 'C') playResult(pressKeypad(s, 'C'));
    else if (key === 'Enter') playResult(pressKeypad(s, '⏎'));
  });
}
