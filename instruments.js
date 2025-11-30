import { P, WORD_EMOJI, WORD_LABEL } from './words.js';
import { playPattern, setInstrument, getInstruments, ensureAudio } from './audioEngine.js';
import { initASR, startASR, stopASR } from './asr.js';
import { loadLanguage, getTranslation } from './i18n/i18n.js';
import { WORD_CATEGORY as C } from './words.js';

let currentLang = 'en';
let recognition;
let sayMatch = false;
let playQueue = Promise.resolve(); // Week 10: safe queue

document.addEventListener('DOMContentLoaded', async () => {
  ensureAudio();

  const pad = document.getElementById('wordPad');
  pad.innerHTML = Object.keys(P)
    .filter(k => k !== 'default')
    .sort()
    .map(w => `
      <button class="word-btn" data-word="${w}">
        <div class="word-emoji">${WORD_EMOJI[w] || '🔸'}</div>
        <div class="word-label">${WORD_LABEL[w] || w}</div>
      </button>`
    ).join('');

  // Tile click → queued playback
  pad.addEventListener('click', (e)=>{
    const btn = e.target.closest('.word-btn'); 
    if(!btn) return;
    const w = btn.dataset.word;
    const cat = (C && C[w]) || 'default';

    playQueue = playQueue.then(() => {
      const ms = playPattern(P[w] || [[0,220]], cat, w);
      setPlaying(btn, ms);
      speakAfterGap(w, ms);
      return new Promise(r => setTimeout(r, (ms || 0) + 180));
    });
  });

  const instSel = document.getElementById('instrumentSelect');
  getInstruments().forEach(i => {
    const o = document.createElement('option');
    o.value=i; o.textContent = i.charAt(0).toUpperCase()+i.slice(1);
    instSel.appendChild(o);
  });
  instSel.addEventListener('change', e => setInstrument(e.target.value));

  const langSel = document.getElementById('languageSelect');
  ['en','es','hi'].forEach(code => {
    const o=document.createElement('option');
    o.value=code; o.textContent=code.toUpperCase();
    langSel.appendChild(o);
  });
  langSel.addEventListener('change', async (e)=>{
    currentLang = e.target.value;
    await loadLanguage(currentLang);
    updateLabels();
  });

  document.getElementById('nightToggle').addEventListener('click', ()=>{
    const dark = document.body.getAttribute('data-theme') === 'dark';
    document.body.setAttribute('data-theme', dark ? 'light' : 'dark');
  });
  document.getElementById('contrastToggle').addEventListener('click', ()=>{
    document.body.classList.toggle('hc');
  });

  document.getElementById('sayMatch').addEventListener('click', ()=>{
    sayMatch = !sayMatch;
    if(sayMatch) startSayMatch(); else stopSayMatch();
  });

  await loadLanguage('en');
});

function speakAfterGap(word, toneMs){
  const text = getTranslation(word, currentLang);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = currentLang==='hi' ? 'hi-IN' : currentLang==='es' ? 'es-ES' : 'en-US';
  setTimeout(()=> speechSynthesis.speak(u), (toneMs||0)+140);
}

function setPlaying(btn, ms){
  btn.classList.add('playing');
  setTimeout(()=> btn.classList.remove('playing'), Math.max(600, (ms||0)));
}

function updateLabels(){
  document.querySelectorAll('.word-label').forEach(el=>{
    const word = el.closest('.word-btn').dataset.word;
    el.textContent = getTranslation(word, currentLang);
  });
}

// Say & Match: uses queue as well
function startSayMatch(){
  recognition = initASR(words=>{
    playQueue = words.reduce((p,w)=> p.then(()=>{
      if(!P[w]) return;
      const btn = document.querySelector(`.word-btn[data-word="${w}"]`);
      const cat = (C && C[w]) || 'default';
      const ms  = playPattern(P[w], cat, w);
      if(btn) setPlaying(btn, ms);
      speakAfterGap(w, ms);
      return new Promise(r=> setTimeout(r, (ms||0)+180));
    }), playQueue);
  });
  startASR();
}
function stopSayMatch(){ stopASR(); }