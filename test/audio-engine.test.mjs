import test from 'node:test';
import assert from 'node:assert/strict';
import { playPattern, stopAudio } from '../audioEngine.js';

test('cue duration covers every note and a new tap can stop scheduled notes', () => {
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
        type: '', frequency: { setValueAtTime() {} }, stops: [],
        connect(node) { return node; }, start() {},
        stop(time) { this.stops.push(time); },
      };
      oscillators.push(oscillator);
      return oscillator;
    }
    createGain() { return { gain: gainEvents(), connect(node) { return node; } }; }
  }
  globalThis.window = { AudioContext: MockAudioContext };
  const pattern = [[0, 200], [3, 220], [5, 240]];
  const duration = playPattern(pattern, 'default', 'test');
  assert.equal(oscillators.length, 3);
  assert.ok(duration >= 730, 'speech must wait until the final note ends');
  stopAudio();
  assert.ok(oscillators.every((oscillator) => oscillator.stops.length === 2));
  delete globalThis.window;
});
