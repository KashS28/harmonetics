import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORDS } from '../words.js';

test('all 41 words have distinct, short musical cues', () => {
  assert.equal(WORDS.length, 41);
  assert.equal(new Set(WORDS.map((word) => word.key)).size, WORDS.length);
  const contours = new Set();
  for (const word of WORDS) {
    assert.ok(word.emoji, `Missing picture for ${word.key}`);
    assert.ok(word.pattern.length >= 1 && word.pattern.length <= 5, word.key);
    const duration = word.pattern.reduce((total, [pitch, ms]) => {
      assert.ok(Number.isInteger(pitch) && pitch >= -12 && pitch <= 12, word.key);
      assert.ok(ms >= 120 && ms <= 350, word.key);
      return total + ms;
    }, 0) + (word.pattern.length - 1) * 35;
    assert.ok(duration <= 1200, `${word.key} cue is too long`);
    const root = word.pattern[0][0];
    const contour = word.pattern.map(([pitch]) => pitch - root).join(',');
    assert.ok(!contours.has(contour), `Cue contour repeated for ${word.key}`);
    contours.add(contour);
  }
  // This is a basic screening rule, not evidence that children can tell the
  // cues apart. Compare actual pitches for cues with the same note count.
  for (let first = 0; first < WORDS.length; first += 1) {
    for (let second = first + 1; second < WORDS.length; second += 1) {
      const a = WORDS[first];
      const b = WORDS[second];
      if (a.pattern.length !== b.pattern.length) continue;
      const distance = a.pattern.reduce((sum, [pitch], index) =>
        sum + Math.abs(pitch - b.pattern[index][0]), 0);
      assert.ok(distance >= 3, `${a.key} and ${b.key} have nearly identical pitches`);
    }
  }
});

test('every visible word has a nonempty label in every language', async () => {
  const expected = new Set(WORDS.map((word) => word.key));
  for (const language of ['en', 'es', 'hi']) {
    const file = new URL(`../i18n/locales/${language}.json`, import.meta.url);
    const labels = JSON.parse(await readFile(file, 'utf8'));
    assert.deepEqual(new Set(Object.keys(labels)), expected, language);
    for (const key of expected) assert.ok(labels[key]?.trim(), `${language}:${key}`);
  }
});
