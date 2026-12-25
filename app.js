import { WORDS, WORD_CATEGORY } from './words.js';
import { ensureAudio, getInstruments, playPattern, setInstrument } from './audioEngine.js';
import { getTranslation, loadLanguage } from './i18n/i18n.js';

const $ = (id) => document.getElementById(id);
const wordByKey = new Map(WORDS.map((word) => [word.key, word]));
const groups = [
  { key: 'all', label: 'All words' },
  { key: 'quick', label: 'Quick', keys: ['hello', 'yes', 'no', 'help', 'more', 'stop', 'please', 'thankyou'] },
  { key: 'needs', label: 'Needs', keys: ['eat', 'drink', 'water', 'milk', 'sleep', 'tired', 'toilet', 'help', 'more', 'hug'] },
  { key: 'feelings', label: 'Feelings', keys: ['happy', 'sad', 'angry', 'excited', 'tired'] },
  { key: 'actions', label: 'Actions', keys: ['go', 'stop', 'play', 'read', 'wash', 'open', 'close', 'dance', 'up', 'down', 'left', 'right'] },
  { key: 'people', label: 'People', keys: ['mom', 'dad', 'baby'] },
  { key: 'things', label: 'Things', keys: ['toy', 'ball', 'color', 'music'] },
  { key: 'places', label: 'Places', keys: ['outside', 'inside'] },
];
const speechLang = { en: 'en-US', es: 'es-ES', hi: 'hi-IN' };
const ui = {
  en: { intro: 'Tap a picture to say a word and build a message.', message: 'Your words', empty: 'Your message starts here. Choose a picture below.', say: 'Say message', undo: 'Undo last', clear: 'Clear', choose: 'Choose a picture', find: 'Find a word', noResults: 'No matching words. Try another search or category.', count: (n) => `${n} ${n === 1 ? 'word' : 'words'}`, results: (n) => `${n} ${n === 1 ? 'picture' : 'pictures'}` },
  es: { intro: 'Toca una imagen para decir una palabra y crear un mensaje.', message: 'Tus palabras', empty: 'Tu mensaje empieza aquí. Elige una imagen abajo.', say: 'Decir mensaje', undo: 'Deshacer', clear: 'Borrar', choose: 'Elige una imagen', find: 'Buscar palabra', noResults: 'No hay palabras. Prueba otra búsqueda o categoría.', count: (n) => `${n} ${n === 1 ? 'palabra' : 'palabras'}`, results: (n) => `${n} ${n === 1 ? 'imagen' : 'imágenes'}` },
  hi: { intro: 'शब्द बोलने और संदेश बनाने के लिए चित्र चुनें।', message: 'आपके शब्द', empty: 'आपका संदेश यहाँ शुरू होता है। नीचे एक चित्र चुनें।', say: 'संदेश बोलें', undo: 'पिछला हटाएँ', clear: 'साफ़ करें', choose: 'चित्र चुनें', find: 'शब्द खोजें', noResults: 'कोई शब्द नहीं मिला। दूसरी खोज करें।', count: (n) => `${n} शब्द`, results: (n) => `${n} चित्र` },
};
const chrome = {
  en: {
    title: 'What would you like to say?', header: 'A little voice for big thoughts.',
    pageKicker: 'COMMUNICATION, MADE PLAYFUL', messageKicker: 'MY MESSAGE', browseKicker: 'EXPLORE WORDS',
    search: 'Search words', groups: { all: 'All words', quick: 'Quick', needs: 'Needs', feelings: 'Feelings', actions: 'Actions', people: 'People', things: 'Things', places: 'Places' },
  },
  es: {
    title: '¿Qué te gustaría decir?', header: 'Una pequeña voz para grandes ideas.',
    pageKicker: 'COMUNICARSE JUGANDO', messageKicker: 'MI MENSAJE', browseKicker: 'EXPLORAR PALABRAS',
    search: 'Buscar palabras', groups: { all: 'Todas', quick: 'Rápidas', needs: 'Necesidades', feelings: 'Emociones', actions: 'Acciones', people: 'Personas', things: 'Cosas', places: 'Lugares' },
  },
  hi: {
    title: 'आप क्या कहना चाहेंगे?', header: 'बड़े विचारों के लिए एक छोटी आवाज़।',
    pageKicker: 'खेलते हुए संवाद', messageKicker: 'मेरा संदेश', browseKicker: 'शब्द खोजें',
    search: 'शब्द खोजें', groups: { all: 'सभी', quick: 'जल्दी', needs: 'ज़रूरतें', feelings: 'भावनाएँ', actions: 'काम', people: 'लोग', things: 'चीज़ें', places: 'जगहें' },
  },
};

function readSettings() {
  try { return JSON.parse(localStorage.getItem('harmonetics-settings') || '{}'); }
  catch { return {}; }
}
const saved = readSettings();
const state = {
  language: speechLang[saved.language] ? saved.language : 'en',
  instrument: getInstruments().includes(saved.instrument) ? saved.instrument : 'piano',
  tones: Boolean(saved.tones),
  dark: Boolean(saved.dark),
  contrast: Boolean(saved.contrast),
  group: 'all',
  message: [],
  listening: false,
};
let pendingSpeech;
let recognition;

function saveSettings() {
  try { localStorage.setItem('harmonetics-settings', JSON.stringify({
    language: state.language, instrument: state.instrument,
    tones: state.tones, dark: state.dark, contrast: state.contrast,
  })); } catch { /* The app still works when storage is blocked. */ }
}

function label(key) { return getTranslation(key, state.language); }
function setStatus(message) { $('status').textContent = message; }
function speak(text) {
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) {
    setStatus('Speech is unavailable in this browser.');
    return;
  }
  clearTimeout(pendingSpeech);
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang[state.language];
  utterance.rate = 0.88;
  utterance.onerror = () => setStatus('Could not play speech. Check your device audio.');
  speechSynthesis.speak(utterance);
}
function playWord(word, button) {
  const text = label(word.key);
  setStatus(`Selected ${text}`);
  if (button) {
    button.classList.remove('playing');
    void button.offsetWidth;
    button.classList.add('playing');
    setTimeout(() => button.classList.remove('playing'), 700);
  }
  clearTimeout(pendingSpeech);
  if (!state.tones) { speak(text); return; }
  try {
    ensureAudio();
    const duration = playPattern(word.pattern, WORD_CATEGORY[word.key] || 'default', word.key);
    pendingSpeech = setTimeout(() => speak(text), duration + 80);
  } catch {
    speak(text);
  }
}
function renderMessage() {
  const container = $('messageWords');
  container.replaceChildren();
  if (!state.message.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-message';
    empty.textContent = ui[state.language].empty;
    container.append(empty);
  } else {
    for (const key of state.message) {
      const word = wordByKey.get(key);
      const chip = document.createElement('span');
      chip.className = 'message-chip';
      chip.textContent = `${word.emoji} ${label(key)}`;
      container.append(chip);
    }
  }
  $('wordCount').textContent = ui[state.language].count(state.message.length);
  for (const id of ['speakMessage', 'backspace', 'clearMessage']) $(id).disabled = !state.message.length;
}
function renderGroups() {
  const container = $('categories');
  container.replaceChildren();
  for (const group of groups) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button';
    button.textContent = chrome[state.language].groups[group.key];
    button.setAttribute('aria-pressed', String(state.group === group.key));
    button.addEventListener('click', () => { state.group = group.key; renderGroups(); renderWords(); });
    container.append(button);
  }
}
function renderWords() {
  const search = $('wordSearch').value.trim().toLocaleLowerCase();
  const group = groups.find((item) => item.key === state.group);
  const filtered = WORDS.filter((word) =>
    (!group.keys || group.keys.includes(word.key)) &&
    (!search || label(word.key).toLocaleLowerCase().includes(search) || word.key.includes(search))
  );
  const pad = $('wordPad');
  pad.replaceChildren();
  for (const word of filtered) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'word-card';
    button.setAttribute('aria-label', label(word.key));
    const emoji = document.createElement('span');
    emoji.className = 'word-emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = word.emoji;
    const caption = document.createElement('span');
    caption.className = 'word-label';
    caption.textContent = label(word.key);
    button.append(emoji, caption);
    button.addEventListener('click', () => {
      state.message.push(word.key);
      renderMessage();
      playWord(word, button);
    });
    pad.append(button);
  }
  $('resultsCount').textContent = ui[state.language].results(filtered.length);
  $('noResults').hidden = filtered.length !== 0;
}
function updateLanguage() {
  document.documentElement.lang = state.language;
  const copy = ui[state.language];
  const shell = chrome[state.language];
  $('pageTitle').textContent = shell.title;
  $('headerNote').textContent = shell.header;
  $('pageKicker').textContent = shell.pageKicker;
  $('messageKicker').textContent = shell.messageKicker;
  $('browseKicker').textContent = shell.browseKicker;
  $('searchLabel').textContent = shell.search;
  $('introText').textContent = copy.intro;
  $('messageTitle').textContent = copy.message;
  $('speakMessage').querySelector('span').textContent = copy.say;
  $('backspace').querySelector('span').textContent = copy.undo;
  $('clearMessage').querySelector('span').textContent = copy.clear;
  $('browseTitle').textContent = copy.choose;
  $('wordSearch').placeholder = copy.find;
  $('noResults').textContent = copy.noResults;
  renderGroups();
  renderMessage();
  renderWords();
}
function applyAppearance() {
  document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
  document.documentElement.classList.toggle('high-contrast', state.contrast);
}
function setupListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition || !window.isSecureContext) return;
  const toggle = $('listenToggle');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (state.listening) { recognition?.stop(); return; }
    recognition = new SpeechRecognition();
    recognition.lang = speechLang[state.language];
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => { state.listening = true; toggle.textContent = '■ Stop listening'; setStatus('Listening for a word…'); };
    recognition.onend = () => { state.listening = false; toggle.textContent = '🎙 Listen for a word'; };
    recognition.onerror = (event) => setStatus(`Listening stopped: ${event.error}`);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLocaleLowerCase().trim();
      const found = WORDS.find((word) => [word.key, label(word.key).toLocaleLowerCase()].includes(transcript));
      if (!found) { setStatus(`No matching picture for “${transcript}”.`); return; }
      state.message.push(found.key);
      renderMessage();
      setStatus(`Added ${label(found.key)}`);
    };
    try { recognition.start(); } catch { setStatus('Could not start listening.'); }
  });
}

async function init() {
  $('languageSelect').value = state.language;
  $('tonesToggle').checked = state.tones;
  $('darkToggle').checked = state.dark;
  $('contrastToggle').checked = state.contrast;
  for (const instrument of getInstruments()) {
    const option = document.createElement('option');
    option.value = instrument;
    option.textContent = instrument[0].toUpperCase() + instrument.slice(1);
    $('instrumentSelect').append(option);
  }
  $('instrumentSelect').value = state.instrument;
  setInstrument(state.instrument);
  applyAppearance();
  await loadLanguage(state.language);
  updateLanguage();
  setupListening();
  $('settingsToggle').addEventListener('click', () => {
    const show = $('settingsPanel').hidden;
    $('settingsPanel').hidden = !show;
    $('settingsToggle').setAttribute('aria-expanded', String(show));
    if (show) $('languageSelect').focus();
  });
  $('wordSearch').addEventListener('input', renderWords);
  $('speakMessage').addEventListener('click', () => speak(state.message.map(label).join(' ')));
  $('backspace').addEventListener('click', () => { state.message.pop(); renderMessage(); setStatus('Last word removed.'); });
  $('clearMessage').addEventListener('click', () => { state.message = []; renderMessage(); setStatus('Message cleared.'); });
  $('languageSelect').addEventListener('change', async (event) => {
    state.language = event.target.value;
    await loadLanguage(state.language);
    updateLanguage();
    saveSettings();
  });
  $('instrumentSelect').addEventListener('change', (event) => {
    state.instrument = event.target.value;
    setInstrument(state.instrument);
    saveSettings();
  });
  for (const [id, key] of [['tonesToggle', 'tones'], ['darkToggle', 'dark'], ['contrastToggle', 'contrast']]) {
    $(id).addEventListener('change', (event) => {
      state[key] = event.target.checked;
      applyAppearance();
      saveSettings();
    });
  }
}
init();
