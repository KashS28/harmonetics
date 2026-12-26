import { WORDS, WORD_CATEGORY } from './words.js';
import { ensureAudio, getInstruments, playPattern, setInstrument, stopAudio } from './audioEngine.js';
import { getTranslation, loadLanguage } from './i18n/i18n.js';

const $ = (id) => document.getElementById(id);
const keys = new Set(WORDS.map((word) => word.key));
const speechLang = { en: 'en-US', es: 'es-ES', hi: 'hi-IN' };
const copy = {
  en: { title: 'Tap a picture', hint: 'Hear its sound, then its word.', ready: 'Ready to talk' },
  es: { title: 'Toca una imagen', hint: 'Escucha su sonido y después su palabra.', ready: 'Listo para hablar' },
  hi: { title: 'चित्र पर टैप करें', hint: 'पहले उसकी धुन, फिर उसका शब्द सुनें।', ready: 'बात करने के लिए तैयार' },
};
function readSettings() {
  try {
    const value = JSON.parse(localStorage.getItem('harmonetics-settings') || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }
  catch { return {}; }
}
const saved = readSettings();
const state = {
  language: speechLang[saved.language] ? saved.language : 'en',
  instrument: getInstruments().includes(saved.instrument) ? saved.instrument : 'piano',
  contrast: Boolean(saved.contrast),
  visible: Array.isArray(saved.visible) && saved.visible.some((key) => keys.has(key))
    ? new Set(saved.visible.filter((key) => keys.has(key)))
    : new Set(keys),
};
let playToken = 0;
let speechTimer;
let activeTile;
let lastWordKey;
let speechCheckTimer;
let cueFailed = false;

function persist() {
  try {
    localStorage.setItem('harmonetics-settings', JSON.stringify({
      language: state.language,
      instrument: state.instrument,
      contrast: state.contrast,
      visible: [...state.visible],
    }));
  } catch { /* Local storage may be disabled; the board still works. */ }
}
function label(key) { return getTranslation(key, state.language); }
function setLastWord(word) {
  lastWordKey = word.key;
  const bar = $('lastWord');
  bar.replaceChildren();
  const emoji = document.createElement('span');
  emoji.setAttribute('aria-hidden', 'true');
  emoji.textContent = word.emoji;
  const text = document.createElement('span');
  text.textContent = label(word.key);
  bar.append(emoji, text);
  bar.classList.add('has-word');
}
function cancelPlayback() {
  playToken += 1;
  clearTimeout(speechTimer);
  clearTimeout(speechCheckTimer);
  stopAudio();
  if ('speechSynthesis' in window) {
    try { speechSynthesis.cancel(); } catch { /* Continue to the next cue. */ }
  }
  activeTile?.classList.remove('active');
}
function warnAudio(message) {
  $('audioWarning').textContent = message;
  $('audioWarning').hidden = false;
}
function primeSpeech() {
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
  if (!navigator.vendor?.includes('Apple') || navigator.maxTouchPoints < 2) return;
  // Begin the first speech request during the tap gesture. iPad Safari can
  // suppress the real word if the first speak() call happens after the cue.
  try {
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    speechSynthesis.speak(silent);
  } catch { /* The spoken-word check reports an error if speech fails. */ }
}
function speakWord(word, token) {
  if (token !== playToken) return;
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) {
    warnAudio('Spoken words are unavailable in this browser. The selected word is shown above.');
    activeTile?.classList.remove('active');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(label(word.key));
  utterance.lang = speechLang[state.language];
  utterance.rate = 0.85;
  let started = false;
  utterance.onstart = () => {
    if (token !== playToken) return;
    started = true;
    if (!cueFailed) $('audioWarning').hidden = true;
  };
  utterance.onend = () => { if (token === playToken) activeTile?.classList.remove('active'); };
  utterance.onerror = () => {
    if (token !== playToken) return;
    activeTile?.classList.remove('active');
    warnAudio('The word could not be spoken. Check the device sound and installed voices.');
  };
  try { speechSynthesis.speak(utterance); }
  catch {
    warnAudio('The word could not be spoken. Check the device sound and installed voices.');
    activeTile?.classList.remove('active');
    return;
  }
  speechCheckTimer = setTimeout(() => {
    if (token === playToken && !started && !speechSynthesis.speaking) {
      warnAudio('The word did not play. Check the device sound and try the tile again.');
      activeTile?.classList.remove('active');
    }
  }, 2500);
}
async function activate(word, tile) {
  cancelPlayback();
  cueFailed = false;
  $('audioWarning').hidden = true;
  primeSpeech();
  const token = playToken;
  activeTile = tile;
  tile.classList.add('active');
  setLastWord(word);
  let duration = 0;
  try {
    const context = ensureAudio();
    if (context.state === 'suspended') await context.resume();
    if (token !== playToken) return;
    duration = playPattern(word.pattern);
  } catch {
    cueFailed = true;
    warnAudio('The musical cue is unavailable on this device. The word will still be spoken.');
  }
  speechTimer = setTimeout(() => speakWord(word, token), duration + 90);
}
function renderBoard() {
  const board = $('wordPad');
  board.replaceChildren();
  for (const word of WORDS) {
    if (!state.visible.has(word.key)) continue;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'word-tile';
    tile.dataset.category = WORD_CATEGORY[word.key] || 'actions';
    tile.setAttribute('aria-label', label(word.key));
    const emoji = document.createElement('span');
    emoji.className = 'word-emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = word.emoji;
    const text = document.createElement('span');
    text.className = 'word-label';
    text.textContent = label(word.key);
    tile.append(emoji, text);
    tile.addEventListener('click', () => activate(word, tile));
    board.append(tile);
  }
}
function renderWordSettings() {
  const list = $('wordSettings');
  list.replaceChildren();
  for (const word of WORDS) {
    const item = document.createElement('label');
    item.className = 'word-option';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = state.visible.has(word.key);
    input.setAttribute('aria-label', `Show ${label(word.key)}`);
    const text = document.createElement('span');
    text.textContent = `${word.emoji} ${label(word.key)}`;
    input.addEventListener('change', () => {
      if (input.checked) state.visible.add(word.key);
      else if (state.visible.size > 1) state.visible.delete(word.key);
      else input.checked = true;
      renderBoard();
      persist();
    });
    item.append(input, text);
    list.append(item);
  }
}
function updateLanguage() {
  document.documentElement.lang = state.language;
  $('boardTitle').textContent = copy[state.language].title;
  $('boardHint').textContent = copy[state.language].hint;
  if (lastWordKey) setLastWord(WORDS.find((word) => word.key === lastWordKey));
  else $('lastWord').lastChild.textContent = copy[state.language].ready;
  renderBoard();
  renderWordSettings();
}
async function init() {
  $('languageSelect').value = state.language;
  $('contrastToggle').checked = state.contrast;
  document.documentElement.classList.toggle('high-contrast', state.contrast);
  for (const name of getInstruments()) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name[0].toUpperCase() + name.slice(1);
    $('instrumentSelect').append(option);
  }
  $('instrumentSelect').value = state.instrument;
  setInstrument(state.instrument);
  await loadLanguage(state.language);
  updateLanguage();
  $('languageSelect').addEventListener('change', async (event) => {
    cancelPlayback();
    const selected = event.target.value;
    state.language = selected;
    await loadLanguage(selected);
    if (state.language !== selected) return;
    updateLanguage();
    persist();
  });
  $('instrumentSelect').addEventListener('change', (event) => {
    state.instrument = event.target.value;
    setInstrument(state.instrument);
    persist();
  });
  $('contrastToggle').addEventListener('change', (event) => {
    state.contrast = event.target.checked;
    document.documentElement.classList.toggle('high-contrast', state.contrast);
    persist();
  });
  $('showAllWords').addEventListener('click', () => {
    state.visible = new Set(keys);
    renderBoard();
    renderWordSettings();
    persist();
  });
  $('resetSettings').addEventListener('click', async () => {
    cancelPlayback();
    state.language = 'en';
    state.instrument = 'piano';
    state.contrast = false;
    state.visible = new Set(keys);
    lastWordKey = undefined;
    const readyIcon = document.createElement('span');
    readyIcon.setAttribute('aria-hidden', 'true');
    readyIcon.textContent = '◉';
    $('lastWord').replaceChildren(readyIcon, document.createTextNode(' Ready to talk'));
    $('lastWord').classList.remove('has-word');
    $('audioWarning').hidden = true;
    $('languageSelect').value = 'en';
    $('instrumentSelect').value = 'piano';
    $('contrastToggle').checked = false;
    setInstrument('piano');
    document.documentElement.classList.remove('high-contrast');
    try { localStorage.removeItem('harmonetics-settings'); } catch { /* Storage may be blocked. */ }
    await loadLanguage('en');
    updateLanguage();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelPlayback();
  });
}
init();
