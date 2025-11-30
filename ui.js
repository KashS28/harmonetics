// ui.js
// Shared UI helpers: rendering tiles, playing glow state, and status indicators.

import { WORD_LABEL, WORD_EMOJI } from './words.js';

/**
 * Render the word tiles into a target container.
 * @param {HTMLElement} container - element with id 'wordPad'
 * @param {string[]} words - array of word keys
 */
export function renderWordPad(container, words) {
  if (!container) return;
  container.innerHTML = words
    .map(
      (w) => `
      <button class="word-btn" data-word="${w}" aria-label="${w}">
        <div class="word-emoji">${WORD_EMOJI[w] || '🔸'}</div>
        <div class="word-label">${WORD_LABEL[w] || w}</div>
      </button>`
    )
    .join('');
}

/**
 * Adds a glow animation to the tile while it's playing
 */
export function setTilePlaying(word, durationMs = 600) {
  const btn = document.querySelector(`.word-btn[data-word="${word}"]`);
  if (!btn) return;
  btn.classList.add('playing');
  setTimeout(() => btn.classList.remove('playing'), durationMs);
}

/**
 * Update status light + text message
 */
export function setStatusUI(text, state = 'ok') {
  const el = document.getElementById('status');
  const light = document.getElementById('statusLight');
  if (el) el.textContent = text;
  if (light) {
    light.classList.remove('ok', 'off', 'warn');
    light.classList.add(state);
  }
}