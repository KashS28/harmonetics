import { BASE, P, WORD_LABEL, WORD_EMOJI } from './words.js';
import { ensureAudio } from './tone-detect.js';

let recognition;
let playQueue = Promise.resolve(); // Week 10: safe queue

document.addEventListener('DOMContentLoaded', () => {
  const pad = document.getElementById('wordPad');
  pad.innerHTML = Object.keys(P)
    .filter((w) => w !== 'default')
    .map(
      (w) => `
        <button class="word-btn" data-word="${w}" aria-label="${WORD_LABEL[w]}">
          <div class="word-emoji">${WORD_EMOJI[w]}</div>
          <div class="word-label">${WORD_LABEL[w]}</div>
        </button>`
    )
    .join('');

  document.getElementById('enableAudio').addEventListener('click', () => {
    ensureAudio();
    setStatus('Ready 🎧', 'ok');
  });

  document.getElementById('startBtn').addEventListener('click', startListening);
  document.getElementById('stopBtn').addEventListener('click', stopListening);

  pad.addEventListener('click', (e) => {
    const btn = e.target.closest('.word-btn');
    if (!btn) return;
    const w = btn.dataset.word;

    // Week 10: queue playback so multiple taps do not overlap
    playQueue = playQueue.then(() => {
      const ms = playPatternAndGetMs(w);
      setTilePlaying(w, ms);
      speakAfterDelay(w, ms);
      return new Promise((r) => setTimeout(r, ms + 180));
    });
  });
});

function setStatus(text, state) {
  const el = document.getElementById('status');
  const light = document.getElementById('statusLight');
  if (el) el.textContent = text;
  if (light) {
    light.classList.remove('ok', 'off', 'warn');
    light.classList.add(state);
  }
}

function startListening() {
  if (!recognition) initASR();
  try { recognition.start(); } catch {}
  setStatus('Listening 👂', 'ok');
}

function stopListening() {
  try { recognition && recognition.stop(); } catch {}
  setStatus('Stopped ⏹️', 'off');
}

/* === Classic Tone Engine (Page 1) === */
function hzFromSemi(base, semi) {
  return base * Math.pow(2, semi / 12);
}

function playPatternAndGetMs(word) {
  const ctx = ensureAudio();
  const seq = P[word] || P.default;
  const NOTE_GAP_S = 0.035;
  let t = ctx.currentTime;
  let totalMs = 0;

  for (const [semi, durMs] of seq) {
    const freq = hzFromSemi(BASE, semi);
    const durS = durMs / 1000;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.25, t + 0.02);
    g.gain.linearRampToValueAtTime(0.18, t + durS * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + durS - 0.01);

    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + durS);

    t += durS + NOTE_GAP_S;
    totalMs += durMs + NOTE_GAP_S * 1000;
  }
  return Math.round(totalMs);
}

function speakAfterDelay(word, ms) {
  const delay = (ms || 0) + 140;
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    speechSynthesis.speak(u);
  }, delay);
}

function setTilePlaying(word, durationMs) {
  const btn = document.querySelector(`.word-btn[data-word="${word}"]`);
  if (!btn) return;
  btn.classList.add('playing');
  setTimeout(() => btn.classList.remove('playing'), Math.max(600, durationMs));
}

/* === ASR === */
function initASR() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) {
        const txt = res[0].transcript.trim().toLowerCase();
        handlePhrase(txt);
      }
    }
  };
}

function handlePhrase(txt) {
  const words = txt.split(/\s+/);
  words.reduce((p, w) => p.then(() => {
    const ms = playPatternAndGetMs(w);
    setTilePlaying(w, ms);
    speakAfterDelay(w, ms);
    return new Promise((r) => setTimeout(r, ms + 160));
  }), Promise.resolve());
}