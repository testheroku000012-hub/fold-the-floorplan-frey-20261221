// Game state: one plain object, reset by newGame(), advanced by puzzles.js.
//
// Fold progress values run 0 (flat) -> 1 (folded). `foldAnim` holds the
// in-flight fold so the renderer can flip the panel; `flags` is the puzzle
// chain. Nothing here touches the DOM, so the logic test can drive it.

export function newGame() {
  return {
    started: false, // title card dismissed
    won: false,
    time: 0, // seconds since start, counts up
    foldsUsed: 0,
    hintsUsed: 0,
    hintLevel: 0,
    fold: { fold1: 0, fold2: 0, fold3: 0 }, // settled progress 0..1
    foldAnim: null, // { id, t } while a fold is flipping
    keySlide: 0, // 0 in the case, 1 in the reach tray
    drawerOpen: 0, // 0..1 slide
    safeOpen: 0, // 0..1 door swing
    doorOpen: 0, // 0..1 door swing
    boltRetract: 0, // 0..1, follows crank turns
    crankAngle: 0, // radians, spins while turning
    crankTurns: 0,
    flags: {
      keyTaken: false,
      drawerUnlocked: false,
      noteTaken: false,
      safeUnlocked: false,
      crankTaken: false,
      crankAttached: false,
    },
    codeEntry: '', // digits typed on the keypad
    codeShake: 0, // seconds of shake left after a wrong code
    toast: null, // { text, t } transient message line
    particles: [], // paper dust / sparkles: { x, y, vx, vy, life, kind }
    hover: null, // hotspot id under the mouse
    hotspots: [], // rebuilt every frame by puzzles.buildHotspots
    shot: 0, // deterministic screenshot scene, 0 = normal play
  };
}

// The current objective, always shown in the top bar. Derived from the
// furthest puzzle flag so it can never disagree with the room.
export function objective(s) {
  if (s.won) return 'You folded your way out.';
  if (!s.started) return 'Click to start — then fold the plan.';
  if (s.fold.fold1 < 1) return 'The brass key is out of reach. Fold the left panel (FOLD 1).';
  if (!s.flags.keyTaken) return 'The key landed in the reach tray. Take it.';
  if (!s.flags.drawerUnlocked) return 'Unlock the desk drawer with the brass key. (LOCK 1)';
  if (s.fold.fold2 < 1) return 'A torn poster… fold the top strip down to line it up. (FOLD 2)';
  if (!s.flags.safeUnlocked) return 'Read the aligned digits and enter the code on the safe. (LOCK 2)';
  if (!s.flags.crankTaken) return 'Take the crank handle from the safe.';
  if (s.fold.fold3 < 1) return 'Fold the right panel so the crank socket meets the door. (FOLD 3)';
  if (!s.flags.crankAttached) return 'Attach the crank to the socket on the door.';
  return 'Turn the crank three times to draw the bolts. (LOCK 3)';
}

// Progressive hints for the H key / hint button, per puzzle stage.
export function hintText(s) {
  const stage = !s.flags.keyTaken && s.fold.fold1 < 1 ? 0
    : !s.flags.drawerUnlocked ? 1
    : s.fold.fold2 < 1 ? 2
    : !s.flags.safeUnlocked ? 3
    : !s.flags.crankTaken ? 4
    : s.fold.fold3 < 1 ? 5
    : !s.flags.crankAttached ? 6
    : 7;
  const hints = [
    ['You cannot walk in this room — but paper folds.',
      'The brass FOLD 1 tab (or key 1) flips the left panel over the desk.',
      'Fold 1 drops the cased key into the reach tray on the desk.'],
    ['Something in your inventory fits the desk drawer.',
      'Click the drawer: the brass key opens LOCK 1.',
      'The drawer holds a torn note about the poster.'],
    ['The poster digits are torn in half — top halves shifted right.',
      'FOLD 2 (key 2) flips the top strip down and aligns the halves.',
      'After the fold, read the four digits left to right.'],
    ['The safe keypad wants the poster code.',
      'Click the keypad digits, or type them. C clears.',
      'The code is the aligned poster number, first digit 4.'],
    ['The safe is open — take what is inside.',
      'Click the crank handle to put it in your inventory.'],
    ['The crank socket is on the far right panel, away from the door.',
      'FOLD 3 (key 3) flips the right panel onto the door mechanism.'],
    ['The socket now sits on the door. It wants a handle.',
      'Click the socket to attach the crank from your inventory.'],
    ['The bolts are driven by the crank.',
      'Click the crank (or press →) three times to draw all three bolts.'],
  ];
  const list = hints[stage];
  return list[Math.min(s.hintLevel, list.length - 1)];
}
