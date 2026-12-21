// The puzzle chain and every clickable hotspot.
//
// Chain: FOLD 1 drops the cased brass key into the reach tray -> key opens
// the desk drawer (LOCK 1) -> torn note points at the poster -> FOLD 2
// aligns the torn digits -> code opens the safe (LOCK 2) -> crank handle
// -> FOLD 3 brings the crank socket onto the door -> attach crank, turn it
// three times, bolts draw back (LOCK 3) -> door opens.
//
// Actions return a short result string; input.js turns it into sound.

import { ROOM, TABS, KEYPAD, KEYPAD_KEYS, CODE, CRANK_TURNS, CREASE } from './config.js';
import { startFold, burst, mirrorX } from './folds.js';
import { hintText } from './state.js';

export function toast(s, text, seconds = 3.4) {
  s.toast = { text, t: seconds };
}

// Socket centre: on the right panel before fold 3, mirrored onto the door
// mechanism plate afterwards.
export function socketPos(s) {
  const home = { x: ROOM.socketPlate.x + ROOM.socketPlate.w / 2, y: ROOM.socketPlate.y + ROOM.socketPlate.h / 2 };
  if (s.fold.fold3 >= 1) return { x: mirrorX(home.x, CREASE.fold3X), y: home.y };
  return home;
}

export function doFold(s, id) {
  if (!s.started || s.won) return null;
  const landed = {
    fold1: () => { burst(s, 560, 420, 'dust', 34); toast(s, 'The key case folded onto the desk — the key slid into the reach tray.'); },
    fold2: () => { burst(s, 684, 300, 'dust', 30); toast(s, 'The torn halves line up. The poster reads a four-digit code.'); },
    fold3: () => { burst(s, 960, 396, 'dust', 30); toast(s, 'The crank socket now sits squarely on the door mechanism.'); },
  };
  if (startFold(s, id, landed[id])) return 'fold';
  if (s.fold[id] >= 1) { toast(s, 'That panel is already folded flat.'); return 'denied'; }
  return null;
}

export function takeKey(s) {
  if (s.flags.keyTaken || s.fold.fold1 < 1) {
    if (s.fold.fold1 < 1) toast(s, 'Behind glass, on the far panel — your hand cannot reach it. Fold the plan.');
    return 'denied';
  }
  s.flags.keyTaken = true;
  burst(s, 746, 428, 'spark', 18);
  toast(s, 'Brass key taken. It looks like a drawer key.');
  return 'pickup';
}

export function openDrawer(s) {
  if (s.flags.drawerUnlocked) {
    if (!s.flags.noteTaken) return takeNote(s);
    toast(s, 'The drawer is empty now, apart from dust and a paperclip.');
    return 'click';
  }
  if (!s.flags.keyTaken) {
    toast(s, 'LOCK 1 — the desk drawer is locked. It wants a small brass key.');
    return 'denied';
  }
  s.flags.drawerUnlocked = true;
  burst(s, 742, 530, 'spark', 22);
  toast(s, 'LOCK 1 open. Inside: a torn note. Click it to read.');
  return 'unlock';
}

export function takeNote(s) {
  if (!s.flags.drawerUnlocked || s.flags.noteTaken) return null;
  s.flags.noteTaken = true;
  toast(s, 'Note: “The poster is torn. Fold the top strip down and read what lines up.”', 5);
  return 'pickup';
}

export function pressKeypad(s, key) {
  if (s.fold.fold2 < 1) {
    toast(s, 'The keypad is live, but the code is still torn across the poster. Fold the top strip first.');
    return 'denied';
  }
  if (s.flags.safeUnlocked) { toast(s, 'The safe is already open.'); return 'click'; }
  if (key === 'C') { s.codeEntry = ''; return 'keypad'; }
  if (key === '⏎') return submitCode(s);
  if (s.codeEntry.length >= 4) return 'denied';
  s.codeEntry += key;
  if (s.codeEntry.length === 4) return submitCode(s);
  return 'keypad';
}

function submitCode(s) {
  if (s.codeEntry === CODE) {
    s.flags.safeUnlocked = true;
    s.codeEntry = '';
    burst(s, 492, 520, 'spark', 26);
    toast(s, 'LOCK 2 open. Inside the safe: a crank handle.');
    return 'unlock';
  }
  s.codeEntry = '';
  s.codeShake = 0.45;
  toast(s, s.fold.fold2 < 1
    ? 'Buzz. Wrong code — and the poster digits are still torn apart.'
    : 'Buzz. Wrong code. Read the aligned poster digits again.');
  return 'denied';
}

export function takeCrank(s) {
  if (!s.flags.safeUnlocked) {
    toast(s, 'LOCK 2 — a safe with a keypad. Four digits, says the display.');
    return 'denied';
  }
  if (s.flags.crankTaken) return null;
  s.flags.crankTaken = true;
  burst(s, 492, 520, 'spark', 18);
  toast(s, 'Crank handle taken. Somewhere there is a socket for this.');
  return 'pickup';
}

export function useSocket(s) {
  if (s.fold.fold3 < 1) {
    toast(s, 'A crank socket, stranded on the far panel. The door mechanism is over there…');
    return 'denied';
  }
  if (!s.flags.crankAttached) {
    if (!s.flags.crankTaken) {
      toast(s, 'The socket is on the door now, but you have no crank handle.');
      return 'denied';
    }
    s.flags.crankAttached = true;
    burst(s, socketPos(s).x, socketPos(s).y, 'spark', 18);
    toast(s, 'Crank attached. Turn it — click the crank or press →.');
    return 'unlock';
  }
  return turnCrank(s);
}

export function turnCrank(s) {
  if (!s.flags.crankAttached || s.won) return null;
  s.crankTurns += 1;
  const left = CRANK_TURNS - s.crankTurns;
  if (left > 0) {
    toast(s, `A bolt draws back with a clunk. ${left} more turn${left > 1 ? 's' : ''}.`);
    return 'bolt';
  }
  s.won = true;
  burst(s, 975, 420, 'spark', 60);
  toast(s, 'The last bolt slides home. The door swings open…', 6);
  return 'win';
}

export function askHint(s) {
  if (!s.started) return null;
  toast(s, `Hint: ${hintText(s)}`, 5);
  s.hintLevel += 1;
  s.hintsUsed += 1;
  return 'click';
}

// Clickable regions for the current state. Rebuilt every frame; input.js
// hit-tests topmost-last, draw-ui.js highlights the hovered one.
export function buildHotspots(s) {
  const hs = [];
  if (!s.started) return hs;
  const sock = socketPos(s);
  if (!s.flags.keyTaken) {
    const k = s.fold.fold1 >= 1 ? { x: 746, y: 428 } : { x: 291, y: 216 };
    hs.push({ id: 'key', x: k.x - 52, y: k.y - 34, w: 104, h: 68, label: 'Brass key' });
  }
  hs.push({ id: 'drawer', ...ROOM.drawer, label: 'Desk drawer · LOCK 1' });
  if (s.flags.drawerUnlocked && !s.flags.noteTaken) {
    hs.push({ id: 'note', x: 668, y: 500, w: 150, h: 56, label: 'Torn note' });
  }
  hs.push({ id: 'safe', x: ROOM.safe.x, y: ROOM.safe.y, w: 92, h: ROOM.safe.h, label: 'Safe · LOCK 2' });
  KEYPAD_KEYS.forEach((key, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    hs.push({
      id: `pad:${key}`,
      x: KEYPAD.x + col * (KEYPAD.cell + KEYPAD.gap),
      y: KEYPAD.y + row * (KEYPAD.cell + KEYPAD.gap),
      w: KEYPAD.cell, h: KEYPAD.cell,
      label: `Keypad ${key}`,
    });
  });
  if (s.flags.safeUnlocked && !s.flags.crankTaken) {
    hs.push({ id: 'crank', x: 420, y: 478, w: 140, h: 92, label: 'Crank handle' });
  }
  hs.push({ id: 'door', ...ROOM.door, label: 'Door · three bolts' });
  hs.push({ id: 'socket', x: sock.x - 56, y: sock.y - 56, w: 112, h: 112, label: 'Crank socket · LOCK 3' });
  hs.push({ id: 'fold1', ...TABS.fold1, label: 'Fold the left panel' });
  hs.push({ id: 'fold2', ...TABS.fold2, label: 'Fold the top strip' });
  hs.push({ id: 'fold3', ...TABS.fold3, label: 'Fold the right panel' });
  hs.push({ id: 'hint', x: 1092, y: 12, w: 76, h: 40, label: 'Hint (H)' });
  hs.push({ id: 'mute', x: 1176, y: 12, w: 68, h: 40, label: 'Sound (M)' });
  return hs;
}

export function activate(s, id) {
  if (id === 'fold1' || id === 'fold2' || id === 'fold3') return doFold(s, id);
  if (id === 'key') return takeKey(s);
  if (id === 'drawer') return openDrawer(s);
  if (id === 'note') return takeNote(s);
  if (id === 'safe' || id === 'crank') return takeCrank(s);
  if (id.startsWith('pad:')) return pressKeypad(s, id.slice(4));
  if (id === 'socket') return useSocket(s);
  if (id === 'door') {
    toast(s, s.won ? 'Open. Daylight, and the smell of real paper.'
      : 'Three heavy bolts. No handle — only the crank mechanism drives them.');
    return 'click';
  }
  if (id === 'hint') return askHint(s);
  return null;
}
