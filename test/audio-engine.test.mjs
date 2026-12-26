import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE } from '../words.js';
import { getInstruments, INSTRUMENTS, playPattern, setInstrument, stopAudio } from '../audioEngine.js';

test('every instrument keeps the intended cue pitch and finishes before speech', () => {
  const oscillators = [];
  const gainEvents = () => ({
    setValueAtTime() {}, linearRampToValueAtTime() {},
    cancelScheduledValues() {}, setTargetAtTime() {},
  });
  class MockAudioContext {
    currentTime = 10;
    baseLatency = 0;
    state = 'running';
    destination = {};
    createOscillator() {
      const oscillator = {
        frequency: { setValueAtTime(value) { oscillator.frequencyHz = value; } },
        stops: [], connect(node) { return node; }, start() {},
        stop(time) { this.stops.push(time); },
      };
      oscillators.push(oscillator);
      return oscillator;
    }
    createGain() { return { gain: gainEvents(), connect(node) { return node; } }; }
  }
  globalThis.window = { AudioContext: MockAudioContext };
  try {
    for (const name of getInstruments()) {
      setInstrument(name);
      const start = oscillators.length;
      const pattern = [[0, 200], [7, 220]];
      const duration = playPattern(pattern);
      assert.ok(duration >= 455, `${name}: speech must wait for the final note`);
      const notes = oscillators.slice(start);
      const count = INSTRUMENTS[name].partials.length;
      assert.equal(notes.length, count * pattern.length);
      assert.equal(notes[0].frequencyHz, BASE, `${name}: first fundamental`);
      assert.ok(Math.abs(notes[count].frequencyHz - BASE * Math.pow(2, 7 / 12)) < 0.001,
        `${name}: second fundamental`);
      assert.ok(INSTRUMENTS[name].partials[0][2] >
        Math.max(...INSTRUMENTS[name].partials.slice(1).map((partial) => partial[2])),
        `${name}: fundamental must be the strongest partial`);
      stopAudio();
      assert.ok(notes.every((oscillator) => oscillator.stops.length === 2),
        `${name}: a new tap must stop every partial`);
    }
  } finally {
    delete globalThis.window;
  }
});
