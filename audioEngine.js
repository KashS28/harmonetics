// audioEngine.js — Instrument engine with robust scheduling + normalization + mobile tweaks
let audioCtx = null;
let currentInstrument = 'piano';
const activeNotes = new Set();
const baseFreq = 440;

export function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)({
      latencyHint: 'interactive',
    });
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Short silent warmup to “unlock” audio on iOS / Android after a gesture
export function warmupAudio() {
  const ctx = ensureAudio();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.05);
}

export const INSTRUMENTS = {
  piano:     { type: 'sine',     env: { attack: 0.03,  decay: 0.20, sustain: 0.60, release: 0.20 } },
  xylophone: { type: 'square',   env: { attack: 0.01,  decay: 0.15, sustain: 0.50, release: 0.15 }, filter: { type: 'highpass', freq: 600 } },
  flute:     { type: 'sine',     env: { attack: 0.05,  decay: 0.30, sustain: 0.80, release: 0.30 }, filter: { type: 'lowpass',  freq: 2500 } },
  square:    { type: 'square',   env: { attack: 0.02,  decay: 0.25, sustain: 0.50, release: 0.25 } },
  marimba:   { type: 'triangle', env: { attack: 0.005, decay: 0.12, sustain: 0.40, release: 0.20 }, filter: { type: 'bandpass', freq: 1000 } },
};

const CATEGORY_SETTINGS = {
  emotions: { volume: 1.0, envScale: 1.2 },
  actions:  { volume: 0.9, envScale: 1.0 },
  objects:  { volume: 0.85, envScale: 1.0 },
  needs:    { volume: 0.7, envScale: 1.3 },
  sleep:    { volume: 0.6, envScale: 1.4 },
  default:  { volume: 0.8, envScale: 1.0 },
};

function hzFromSemi(semi) {
  return baseFreq * Math.pow(2, semi / 12);
}

function normalizePattern(pattern, wordKey = '?') {
  if (!Array.isArray(pattern)) {
    console.warn(`[audio] Pattern for "${wordKey}" not array → default`);
    return [[0, 220]];
  }
  const out = [];
  for (const n of pattern) {
    if (!Array.isArray(n) || n.length < 2) {
      console.warn(`[audio] Bad note in "${wordKey}":`, n);
      continue;
    }
    const semi = Number(n[0]);
    const ms   = Number(n[1]);
    if (!Number.isFinite(semi) || !Number.isFinite(ms)) {
      console.warn(`[audio] Non-numeric note in "${wordKey}":`, n);
      continue;
    }
    out.push([semi, ms]);
  }
  return out.length ? out : [[0, 220]];
}

function createNodeAtTime(freq, durS, category, startTime) {
  const ctx = ensureAudio();
  const pack = INSTRUMENTS[currentInstrument];
  const cs   = CATEGORY_SETTINGS[category] || CATEGORY_SETTINGS.default;

  const a = pack.env.attack * cs.envScale;
  const d = pack.env.decay  * cs.envScale;
  const s = pack.env.sustain;
  const r = pack.env.release* cs.envScale;
  const vol = cs.volume * 0.22;

  const osc = ctx.createOscillator();
  const g   = ctx.createGain();
  osc.type = pack.type;
  osc.frequency.setValueAtTime(freq, startTime);

  const t0 = startTime;
  g.gain.setValueAtTime(1e-4, t0);
  g.gain.linearRampToValueAtTime(vol,     t0 + a);
  g.gain.linearRampToValueAtTime(vol * s, t0 + a + d);

  const stopAt = t0 + Math.max(durS, a + d + r) + 0.005;
  g.gain.linearRampToValueAtTime(1e-4, stopAt - 0.005);

  let src = osc;
  if (pack.filter) {
    const f = ctx.createBiquadFilter();
    f.type = pack.filter.type;
    f.frequency.value = pack.filter.freq;
    osc.connect(f);
    src = f;
  }
  src.connect(g).connect(ctx.destination);

  osc.start(t0);
  osc.stop(stopAt);
  const note = { osc, gain: g };
  activeNotes.add(note);
  osc.onended = () => activeNotes.delete(note);
}

// A new tile replaces the previous cue, including notes scheduled in the future.
export function stopAudio() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  for (const note of activeNotes) {
    try {
      note.gain.gain.cancelScheduledValues(now);
      note.gain.gain.setTargetAtTime(0, now, 0.01);
      note.osc.stop(now + 0.04);
    } catch { /* The note may already have ended. */ }
  }
  activeNotes.clear();
}

// Sequential scheduler with baseLatency compensation and small gaps
export function playPattern(pattern, category = 'default', wordKey = '') {
  const ctx = ensureAudio();
  const seq = normalizePattern(pattern, wordKey);
  const gapS = 0.035;

  let t = ctx.currentTime + (ctx.baseLatency || 0); // Week 10: jitter-friendly start
  let totalMs = 0;

  for (const [semi, durMs] of seq) {
    const durS = durMs / 1000;
    const freq = hzFromSemi(semi);
    createNodeAtTime(freq, durS, category, t);
    t += durS + gapS;
    totalMs += durMs + gapS * 1000;
  }
  return Math.round(totalMs);
}

export function setInstrument(name) {
  if (INSTRUMENTS[name]) currentInstrument = name;
}
export function getInstruments() {
  return Object.keys(INSTRUMENTS);
}
