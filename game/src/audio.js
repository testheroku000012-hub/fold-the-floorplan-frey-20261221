// Procedural WebAudio: paper folds, clicks, clunks, beeps, a win chord.
// No audio files, no network. The context is created lazily on the first
// user gesture, and every sound is a few oscillators / a noise buffer.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, from = 400, to = 2400, delay = 0, q = 0.8 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

// The signature sound: a sheet of paper flipping over, whoosh + soft slap.
export function foldSound() {
  noise(0.55, { gain: 0.32, from: 500, to: 3200 });
  noise(0.3, { gain: 0.14, from: 2400, to: 700, delay: 0.34 });
  tone(90, 0.18, { type: 'triangle', gain: 0.1, slide: -30, delay: 0.5 });
}

export function clickSound() {
  tone(1400, 0.05, { type: 'square', gain: 0.05 });
  noise(0.04, { gain: 0.06, from: 3000, to: 5000 });
}

export function pickupSound() {
  tone(880, 0.12, { gain: 0.12 });
  tone(1318, 0.18, { gain: 0.12, delay: 0.08 });
}

export function unlockSound() {
  tone(220, 0.14, { type: 'triangle', gain: 0.22, slide: -80 });
  noise(0.09, { gain: 0.16, from: 900, to: 300 });
  tone(660, 0.16, { gain: 0.1, delay: 0.1 });
  tone(990, 0.22, { gain: 0.1, delay: 0.18 });
}

export function deniedSound() {
  tone(160, 0.16, { type: 'sawtooth', gain: 0.09 });
  tone(150, 0.2, { type: 'sawtooth', gain: 0.09, delay: 0.14 });
}

export function keypadSound() {
  tone(1046, 0.07, { type: 'square', gain: 0.045 });
}

export function crankSound(turn) {
  for (let i = 0; i < 4; i++) {
    noise(0.05, { gain: 0.12, from: 700 + i * 160, to: 400, delay: i * 0.09 });
    tone(180 + turn * 40 + i * 24, 0.07, { type: 'triangle', gain: 0.08, delay: i * 0.09 });
  }
}

export function boltSound() {
  noise(0.22, { gain: 0.2, from: 1600, to: 500 });
  tone(140, 0.24, { type: 'triangle', gain: 0.2, slide: -50 });
}

export function winSound() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, { gain: 0.13, delay: i * 0.13 }));
  noise(0.8, { gain: 0.05, from: 3000, to: 6000, delay: 0.2 });
}
