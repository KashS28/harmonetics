import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, WORDS } from '../words.js';
import { ensureAudio, getInstruments, INSTRUMENTS, playPattern, setInstrument, stopAudio } from '../audioEngine.js';

test('instrument tuning, speech delay, and rapid-tap fade', () => {
  const oscillators = [];
  const gains = [];
  const gainEvents = () => ({
    events: [],
    setValueAtTime(value, time) { this.events.push(['set', value, time]); },
    linearRampToValueAtTime(value, time) { this.events.push(['ramp', value, time]); },
    cancelScheduledValues(time) { this.events.push(['cancel', time]); },
  });
  class MockAudioContext {
    currentTime = 10;
    baseLatency = 0.04;
    outputLatency = 0.06;
    sampleRate = 48000;
    state = 'running';
    destination = {};
    createOscillator() {
      const oscillator = {
        frequency: { setValueAtTime(value) { oscillator.frequencyHz = value; } },
        starts: [], stops: [], connect(node) { return node; },
        start(time) { this.starts.push(time); },
        stop(time) { this.stops.push(time); },
      };
      oscillators.push(oscillator);
      return oscillator;
    }
    createGain() {
      const gain = gainEvents();
      gains.push(gain);
      return { gain, connect(node) { return node; } };
    }
  }
  globalThis.window = { AudioContext: MockAudioContext };
  try {
    assert.deepEqual(INSTRUMENTS.marimba.partials.map(([ratio]) => ratio), [1, 4, 10]);
    for (const name of getInstruments()) {
      setInstrument(name);
      const start = oscillators.length;
      const firstGain = gains.length;
      const duration = playPattern([[0, 200], [7, 220]]);
      assert.ok(duration >= 565 && duration <= 566, `${name}: allow for rendered and output latency`);
      const notes = oscillators.slice(start);
      const count = INSTRUMENTS[name].partials.length;
      assert.equal(notes.length, count * 2);
      assert.equal(notes[0].frequencyHz, BASE, `${name}: first fundamental`);
      assert.ok(Math.abs(notes[count].frequencyHz - BASE * Math.pow(2, 7 / 12)) < 0.001,
        `${name}: second fundamental`);
      assert.ok(INSTRUMENTS[name].partials[0][2] >
        Math.max(...INSTRUMENTS[name].partials.slice(1).map((partial) => partial[2])),
        `${name}: fundamental must be strongest`);
      assert.ok(0.12 * INSTRUMENTS[name].partials.reduce((sum, partial) => sum + partial[2], 0) < 0.2,
        `${name}: keep the synthesized peak below the digital ceiling`);
      stopAudio();
      assert.ok(notes.every((oscillator) => oscillator.stops.length === 2),
        `${name}: every partial must stop`);
      const cutoff = gains[firstGain + 1];
      assert.deepEqual(cutoff.events.at(-2)?.slice(0, 2), ['set', 1]);
      assert.deepEqual(cutoff.events.at(-1)?.slice(0, 2), ['ramp', 0]);
      assert.ok(!gains.slice(firstGain).some((gain) => gain.events.some(([action]) => action === 'cancel')),
        `${name}: avoid discontinuities from cancelling the envelope`);
    }
    ensureAudio().sampleRate = 8000;
    setInstrument('marimba');
    const start = oscillators.length;
    playPattern([[8, 200]]);
    assert.equal(oscillators.length - start, 2, 'skip the 10x partial above Nyquist');
    stopAudio();

    ensureAudio().sampleRate = 48000;
    for (const name of getInstruments()) {
      setInstrument(name);
      const partialCount = INSTRUMENTS[name].partials.length;
      for (const word of WORDS) {
        const first = oscillators.length;
        const duration = playPattern(word.pattern);
        const rendered = oscillators.slice(first);
        assert.equal(rendered.length, word.pattern.length * partialCount, `${name}:${word.key}`);
        for (let index = 0; index < word.pattern.length; index += 1) {
          const fundamental = rendered[index * partialCount];
          const expectedHz = BASE * Math.pow(2, word.pattern[index][0] / 12);
          assert.ok(Math.abs(fundamental.frequencyHz - expectedHz) < 0.001,
            `${name}:${word.key}:note${index + 1} pitch`);
          if (index > 0) {
            const previous = rendered[(index - 1) * partialCount];
            assert.ok(fundamental.starts[0] - previous.stops[0] >= 0.0349,
              `${name}:${word.key}: notes must remain separate`);
          }
        }
        const expectedMs = word.pattern.reduce((sum, [, ms]) => sum + ms, 0)
          + (word.pattern.length - 1) * 35 + 110;
        assert.ok(duration >= expectedMs && duration <= expectedMs + 1,
          `${name}:${word.key}: speech delay`);
        stopAudio();
      }
    }
  } finally {
    delete globalThis.window;
  }
});
