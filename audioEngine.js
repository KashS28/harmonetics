import { BASE } from './words.js';

let audioCtx = null;
let currentInstrument = 'piano';
const activeNotes = new Set();

// Each sound keeps the cue's fundamental as its strongest partial.
// Quieter harmonics change the character without changing its pitch.
export const INSTRUMENTS = {
  piano: {
    attack: 0.008, sustain: 0.24,
    partials: [[1, 'triangle', 1], [2, 'sine', 0.16], [3, 'sine', 0.05]],
  },
  xylophone: {
    attack: 0.004, sustain: 0.08,
    partials: [[1, 'sine', 1], [3, 'sine', 0.14]],
  },
  flute: {
    attack: 0.04, sustain: 0.78,
    partials: [[1, 'sine', 1], [2, 'sine', 0.07]],
  },
  marimba: {
    attack: 0.006, sustain: 0.16,
    partials: [[1, 'sine', 1], [2, 'sine', 0.18], [3, 'sine', 0.06]],
  },
  chime: {
    attack: 0.012, sustain: 0.32,
    partials: [[1, 'sine', 1], [2, 'sine', 0.12], [4, 'sine', 0.04]],
  },
};

export function ensureAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio is not supported');
    audioCtx = new AudioContextClass({ latencyHint: 'interactive' });
  }
  return audioCtx;
}

function normalizePattern(pattern) {
  if (!Array.isArray(pattern) || pattern.length === 0) throw new Error('Cue has no notes');
  return pattern.map(([semi, ms]) => {
    if (!Number.isFinite(semi) || !Number.isFinite(ms) || ms <= 0) {
      throw new Error('Cue has an invalid note');
    }
    return [semi, ms];
  });
}

function createNote(frequency, duration, startTime) {
  const ctx = ensureAudio();
  const instrument = INSTRUMENTS[currentInstrument];
  const master = ctx.createGain();
  const attack = Math.min(instrument.attack, duration * 0.2);
  const peak = 0.12;
  master.gain.setValueAtTime(0, startTime);
  master.gain.linearRampToValueAtTime(peak, startTime + attack);
  master.gain.linearRampToValueAtTime(peak * instrument.sustain, startTime + duration * 0.68);
  master.gain.linearRampToValueAtTime(0, startTime + duration);
  master.connect(ctx.destination);

  const oscillators = [];
  for (const [harmonic, type, level] of instrument.partials) {
    const oscillator = ctx.createOscillator();
    const partialGain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency * harmonic, startTime);
    partialGain.gain.setValueAtTime(level, startTime);
    oscillator.connect(partialGain).connect(master);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
    oscillators.push(oscillator);
  }
  const note = { oscillators, master };
  activeNotes.add(note);
  oscillators[0].onended = () => activeNotes.delete(note);
  return startTime + duration;
}

// Stop both audible and future-scheduled notes when another tile is tapped.
export function stopAudio() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  for (const note of activeNotes) {
    try {
      note.master.gain.cancelScheduledValues(now);
      note.master.gain.setTargetAtTime(0, now, 0.01);
    } catch { /* A note may already have ended. */ }
    for (const oscillator of note.oscillators) {
      try { oscillator.stop(now + 0.04); }
      catch { /* Keep stopping the other partials. */ }
    }
  }
  activeNotes.clear();
}

// Returns the full cue duration so speech begins only after the final note.
export function playPattern(pattern) {
  const ctx = ensureAudio();
  const sequence = normalizePattern(pattern);
  const gap = 0.035;
  let time = ctx.currentTime + (ctx.baseLatency || 0);
  let lastStop = time;
  for (const [semi, ms] of sequence) {
    lastStop = createNote(BASE * Math.pow(2, semi / 12), ms / 1000, time);
    time = lastStop + gap;
  }
  return Math.ceil((lastStop - ctx.currentTime) * 1000);
}

export function setInstrument(name) {
  if (INSTRUMENTS[name]) currentInstrument = name;
}

export function getInstruments() {
  return Object.keys(INSTRUMENTS);
}
