// Fold the Floorplan — shared geometry, palette and tuning.
//
// The whole game is one architect's floorplan drawn on a single sheet of
// blueprint paper (1280x720). The player cannot walk anywhere; the only way
// to reach things is to fold the sheet along its three creases. Every
// rectangle the renderer, the hit-tester and the screenshot scenes need is
// declared here so the modules never disagree about where things are.

export const VIEW = { w: 1280, h: 720 };

// The sheet of paper the room is drawn on.
export const SHEET = { x: 36, y: 66, w: 1208, h: 576 };

// Creases. Fold 1 flips the left panel rightward over the centre, fold 2
// flips the top strip downward, fold 3 flips the right panel leftward.
export const CREASE = {
  fold1X: 376, // vertical crease, left panel is SHEET.x..fold1X
  fold2Y: 214, // horizontal crease, top strip is SHEET.y..fold2Y
  fold3X: 1055, // vertical crease, right panel is fold3X..SHEET.x+SHEET.w
};

// Room furniture, in sheet coordinates.
export const ROOM = {
  window: { x: 66, y: 104, w: 140, h: 168 },
  keyCase: { x: 228, y: 118, w: 126, h: 196 }, // glass case, brass key inside
  bookshelf: { x: 66, y: 330, w: 282, h: 238 },
  poster: { x: 468, y: 92, w: 432, h: 222 }, // torn digits straddle fold2Y
  clock: { x: 975, y: 138, r: 40 },
  safe: { x: 404, y: 438, w: 176, h: 162 }, // LOCK 2, keypad on its door
  desk: { x: 606, y: 452, w: 272, h: 148 },
  drawer: { x: 630, y: 492, w: 224, h: 78 }, // LOCK 1, inside the desk
  tray: { x: 648, y: 408, w: 196, h: 40 }, // reach tray on the desk
  lamp: { x: 838, y: 356 },
  rug: { x: 430, y: 600, w: 560, h: 34 },
  door: { x: 900, y: 262, w: 150, h: 340 }, // LOCK 3, three bolts
  socketPlate: { x: 1122, y: 348, w: 96, h: 96 }, // crank socket, right panel
  sconce: { x: 1170, y: 150 },
  plant: { x: 1108, y: 540 },
};

// Where the brass key rests: inside the glass case before fold 1, in the
// reach tray afterwards.
export const KEY_HOME = { x: 291, y: 216 };
export const KEY_TRAY = { x: 746, y: 428 };

// The safe code, torn across the poster. The top halves of the digits sit
// on the top strip, shifted right; folding the strip down aligns them.
export const CODE = '4173';
export const CODE_SHIFT = 118; // px the top halves are offset before fold 2

export const CRANK_TURNS = 3; // turns needed to retract the door bolts

// Fold tabs: the brass handles the player clicks (or presses 1 / 2 / 3).
export const TABS = {
  fold1: { x: CREASE.fold1X - 34, y: 300, w: 68, h: 96, label: 'FOLD 1', key: '1' },
  fold2: { x: 906, y: CREASE.fold2Y - 30, w: 112, h: 60, label: 'FOLD 2', key: '2' },
  fold3: { x: CREASE.fold3X - 34, y: 470, w: 68, h: 96, label: 'FOLD 3', key: '3' },
};

// Keypad grid on the safe door (3 columns x 4 rows: 1-9, C, 0, enter).
export const KEYPAD = { x: 486, y: 470, cell: 26, gap: 5 };
export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];

// Inventory bar along the bottom of the screen.
export const INVENTORY = { x: 36, y: 652, w: 1208, h: 56 };
export const SLOTS = [
  { id: 'key', label: 'BRASS KEY' },
  { id: 'note', label: 'TORN NOTE' },
  { id: 'crank', label: 'CRANK HANDLE' },
];

// Palette: deep indigo blueprint paper, cream ink, brass and amber accents.
export const PAL = {
  deskBg: '#141126',
  paper: '#232a5e',
  paperHi: '#2c3570',
  paperLo: '#1b2150',
  flap: '#39448c',
  grid: 'rgba(214,224,255,0.10)',
  gridBold: 'rgba(214,224,255,0.18)',
  ink: '#f2ead2',
  inkDim: 'rgba(242,234,210,0.62)',
  inkFaint: 'rgba(242,234,210,0.34)',
  brass: '#e8b34b',
  brassHi: '#ffd97a',
  brassLo: '#9a6f22',
  amber: '#ffb454',
  wood: '#7a4a2b',
  woodHi: '#9c6338',
  woodLo: '#57331d',
  red: '#e4574f',
  green: '#7fd08a',
  steel: '#aeb8d8',
  steelLo: '#6b76a3',
  dark: '#10142e',
  glass: 'rgba(170,220,255,0.16)',
};

export const FONT = {
  title: '700 44px Georgia, "Times New Roman", serif',
  big: '700 30px Georgia, serif',
  mid: '700 19px Georgia, serif',
  label: '700 13px "Courier New", monospace',
  small: '12px "Courier New", monospace',
  digit: '700 118px Georgia, serif',
};

// Small helpers shared by the draw modules.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

export function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
