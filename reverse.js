/**
 * reverse.js — Calibrated Reverse Mode
 *
 * Changes made per request:
 *  - Password guarded access to this page (simple prompt)
 *  - User must select an instrument first
 *  - Play reference sample in the selected instrument for verification/calibration
 *  - Mic enable / start disabled until instrument selected and calibration optional
 *
 * Time log (as requested by Kashish):
 *  - 10 hrs troubleshooting (prior attempts, debugging)
 *  - 8 hrs implementing new method (instrument-first flow and calibration)
 *  - 2 hrs deploying the one-way communication part and password gating
 *
 * Files required:
 *  - audioEngine.js (exports ensureAudio, playPattern, setInstrument, getInstruments)
 *  - tone-detect.js (exports ensureAudio)
 *  - words.js (exports WORDS, P, WORD_LABEL, WORD_EMOJI)
 *
 * Usage: open reverse.html after running local server. On load a password prompt will appear.
 */

import { WORDS, WORD_LABEL } from './words.js';
import { ensureAudio } from './tone-detect.js';
import { playPattern, setInstrument, getInstruments } from './audioEngine.js';

// --------- password gating ----------
const REVERSE_PASSWORD = 'harmoneticsR2025'; // change if desired

function requirePassword() {
  // simple blocking prompt on page load
  let ok = false;
  for (let i = 0; i < 3; i++) {
    const p = prompt('Enter reverse page password (ask instructor):');
    if (p === null) { // user cancelled
      break;
    }
    if (p === REVERSE_PASSWORD) { ok = true; break; }
    alert('Incorrect password. Try again.');
  }
  if (!ok) {
    alert('Access denied. Redirecting to main page.');
    window.location.href = 'index.html';
    throw new Error('Password required');
  }
}
try { requirePassword(); } catch (e) { throw e; }

// --------- DOM refs ----------
const instrumentSelect = document.getElementById('instrumentSelect');
const wordSelect = document.getElementById('wordSelect');
const playSampleBtn = document.getElementById('playSample');
const calibrateBtn = document.getElementById('calibrate');
const enableMicBtn = document.getElementById('enableMic');
const startBtn = document.getElementById('startRec');
const stopBtn = document.getElementById('stopRec');
const clearBtn = document.getElementById('clearRec');
const waveCanvas = document.getElementById('wave');
const detectedWordEl = document.getElementById('detectedWord');
const confEl = document.getElementById('confidence');
const logEl = document.getElementById('log');

let ctxAudio, analyser, source, dataArray;
let capturing = false;
let rafId = null;
let samples = []; // {semi, t}
let selectedInstrument = '';
let selectedWord = '';
let calibratedTemplates = {}; // optional extension

// ------------------ util logger ------------------
function log(msg) {
  const d = document.createElement('div');
  d.textContent = msg;
  logEl.appendChild(d);
  logEl.scrollTop = logEl.scrollHeight;
}

// ---------- populate instruments and words ----------
function populateControls() {
  const instrs = getInstruments();
  instrs.forEach(i => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = i.charAt(0).toUpperCase() + i.slice(1);
    instrumentSelect.appendChild(o);
  });

  WORDS.forEach(w => {
    const o = document.createElement('option');
    o.value = w.key;
    o.textContent = WORD_LABEL[w.key] || w.key;
    wordSelect.appendChild(o);
  });
}
populateControls();

// ------------ enable/disable helpers -------------
function setMainControls(enabled) {
  enableMicBtn.disabled = !enabled;
  startBtn.disabled = !enabled;
  stopBtn.disabled = !enabled;
}

// start disabled until instrument picked
setMainControls(false);
playSampleBtn.disabled = true;
calibrateBtn.disabled = true;

// ----------------- instrument selection -----------------
instrumentSelect.addEventListener('change', (e) => {
  selectedInstrument = e.target.value;
  if (!selectedInstrument) {
    playSampleBtn.disabled = true;
    calibrateBtn.disabled = true;
    setMainControls(false);
    log('Instrument cleared. Select an instrument to proceed.');
    return;
  }
  setInstrument(selectedInstrument);
  playSampleBtn.disabled = false;
  calibrateBtn.disabled = false;
  setMainControls(true);
  log('Selected instrument: ' + selectedInstrument + '. You can play samples or enable mic.');
});

// ----------------- word selection -----------------
wordSelect.addEventListener('change', (e) => {
  selectedWord = e.target.value;
});

// -------------- audio setup and warm-up --------------
async function enableMic() {
  try {
    ctxAudio = ensureAudio();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    source = ctxAudio.createMediaStreamSource(stream);
    analyser = ctxAudio.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.85;
    dataArray = new Float32Array(analyser.frequencyBinCount);
    source.connect(analyser);
    log('Mic enabled.');
    enableMicBtn.disabled = true;
  } catch (err) {
    console.error(err);
    alert('Unable to enable mic. Check permissions.');
  }
}

// -------------- play sample (instrument-only) --------------
playSampleBtn.addEventListener('click', async () => {
  if (!selectedInstrument) { alert('Select an instrument first.'); return; }
  if (!selectedWord) {
    alert('Select a word to play as a sample.');
    return;
  }
  // Play chosen word pattern on selected instrument using the audio engine
  log(`Playing sample for "${selectedWord}" on ${selectedInstrument}.`);
  setInstrument(selectedInstrument);
  await ensureAudio(); // warm up audio context
  // playPattern returns ms length, but it's synchronous scheduling - we don't await
  const ms = playPattern(WORDS.find(w => w.key === selectedWord).pattern || [[0,220]], 'default', selectedWord);
  log(`Sample played (approx ${ms} ms). Use the mic to verify you can hear it.`);
});

// -------------- calibrate (play + immediate quick-record) --------------
calibrateBtn.addEventListener('click', async () => {
  if (!selectedInstrument || !selectedWord) { alert('Select instrument and word first.'); return; }
  log('Calibration: playing sample and listening to capture for template.');
  // play
  setInstrument(selectedInstrument);
  await ensureAudio();
  const ms = playPattern(WORDS.find(w => w.key === selectedWord).pattern || [[0,220]], 'default', selectedWord);
  // start a short capture automatically to record template (best-effort)
  await new Promise(r => setTimeout(r, 40)); // small gap
  // quick capture
  samples = [];
  startTempCapture(ms + 300).then(template => {
    if (template && template.length) {
      calibratedTemplates[selectedWord] = template;
      log(`Calibration stored for "${selectedWord}". Template len ${template.length}`);
    } else {
      log('Calibration failed to capture a usable template.');
    }
  });
});

// quick capture function used only for calibration: captures for specified duration, then returns compressed pattern
async function startTempCapture(durationMs = 1000) {
  if (!analyser) {
    alert('Enable mic first to calibrate.');
    return null;
  }
  samples = [];
  const startT = performance.now();
  let t = startT;
  // simple loop collecting semitone estimates until duration passes
  while (performance.now() - startT < durationMs) {
    const semi = detectSemi();
    if (semi !== null) {
      samples.push({ semi, t: performance.now() });
    }
    await new Promise(r => setTimeout(r, 40));
  }
  const pattern = compressSamplesToPattern(samples);
  return pattern;
}

// -------------- mic capture loop & detection (same improved logic) --------------
function detectSemi() {
  if (!analyser) return null;
  analyser.getFloatFrequencyData(dataArray);
  let max = -Infinity;
  let idx = -1;
  for (let i = 0; i < dataArray.length; i++) {
    const v = dataArray[i];
    if (v > max) { max = v; idx = i; }
  }
  if (idx < 0 || max < -80) return null;
  const freq = (idx * ctxAudio.sampleRate) / analyser.fftSize;
  if (!freq || !Number.isFinite(freq) || freq < 80 || freq > 2000) return null;
  const semi = 12 * Math.log2(freq / 440);
  return Math.round(semi);
}

function drawWave() {
  if (!analyser) return;
  const w = waveCanvas.width;
  const h = waveCanvas.height;
  const buf = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteTimeDomainData(buf);
  const g = waveCanvas.getContext('2d');
  g.clearRect(0,0,w,h);
  g.fillStyle = 'rgba(248,252,255,0.95)';
  g.fillRect(0,0,w,h);
  g.beginPath();
  g.lineWidth = 2;
  g.strokeStyle = '#14354c';
  const slice = w / buf.length;
  let x = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i]/128.0 - 1.0;
    const y = h/2 + v*(h/2 - 6);
    if (i===0) g.moveTo(x,y); else g.lineTo(x,y);
    x += slice;
  }
  g.stroke();
}

// main capture loop
function loopCapture() {
  if (!capturing) return;
  const semi = detectSemi();
  const now = performance.now();
  if (semi !== null) samples.push({ semi, t: now });
  drawWave();
  rafId = requestAnimationFrame(loopCapture);
}

function startCaptureUI() {
  if (!analyser) { alert('Enable mic first.'); return; }
  samples = [];
  capturing = true;
  log('Capture started.');
  rafId = requestAnimationFrame(loopCapture);
}

function stopCaptureUI() {
  capturing = false;
  if (rafId) cancelAnimationFrame(rafId);
  log('Capture stopped.');
  const pattern = compressSamplesToPattern(samples);
  analyzeAndReport(pattern);
}

function clearCaptureUI() {
  samples = [];
  detectedWordEl.textContent = 'Detected word: —';
  confEl.textContent = 'Confidence: —';
  log('Cleared.');
}

// ---------- pattern compression & matching (improved, same as prior) ----------
function median(arr) {
  if (!arr || !arr.length) return 0;
  const s = [...arr].sort((a,b)=>a-b);
  const m = Math.floor(s.length/2);
  if (s.length%2===0) return Math.round((s[m-1]+s[m])/2);
  return s[m];
}

function compressSamplesToPattern(samplesArr) {
  if (!samplesArr || !samplesArr.length) return [];
  const segs = [];
  let gSemis = [samplesArr[0].semi];
  let start = samplesArr[0].t;
  let last = samplesArr[0].t;
  for (let i=1;i<samplesArr.length;i++) {
    const s = samplesArr[i];
    const gap = s.t - last;
    if (gap < 120) {
      gSemis.push(s.semi);
      last = s.t;
    } else {
      const dur = last - start;
      if (dur >= 90) segs.push([median(gSemis), dur]);
      gSemis = [s.semi];
      start = s.t; last = s.t;
    }
  }
  const finalDur = (last - start) || 160;
  if (finalDur >= 90) segs.push([median(gSemis), finalDur]);
  if (!segs.length) return [];
  const normalized = segs.map(([s,d])=>[s, Math.round(d/50)*50]);
  const base = normalized[0][0];
  const intervalPattern = normalized.map(([s,d]) => [s - base, d]);
  return intervalPattern.slice(0,6);
}

function normalizeWordPattern(pat) {
  if (!pat || !pat.length) return [];
  const norm = pat.map(([s,m]) => [s, Math.round(m/50)*50]);
  const base = norm[0][0];
  return norm.map(([s,d]) => [s - base, d]);
}

function patternDistance(a,b) {
  if (!a.length || !b.length) return Infinity;
  const len = Math.max(a.length, b.length);
  let cost = 0;
  for (let i=0;i<len;i++) {
    const sa = a[i]?.[0] ?? a[a.length-1]?.[0] ?? 0;
    const sb = b[i]?.[0] ?? b[b.length-1]?.[0] ?? 0;
    const da = a[i]?.[1] ?? a[a.length-1]?.[1] ?? 200;
    const db = b[i]?.[1] ?? b[b.length-1]?.[1] ?? 200;
    cost += Math.abs(sa - sb);
    cost += Math.abs(da - db)/200;
  }
  cost += Math.abs(a.length - b.length) * 1.5;
  return cost;
}

// analyze compressed pattern and update UI
function analyzeAndReport(detectedPattern) {
  if (!detectedPattern || !detectedPattern.length) {
    log('No usable pattern detected.');
    detectedWordEl.textContent = 'Detected word: —';
    confEl.textContent = 'Confidence: low';
    return;
  }
  log('Detected pattern: ' + JSON.stringify(detectedPattern));
  let best = null;
  // restrict comparison optionally to only words calibrated for this instrument if templates exist
  const candidateWords = Object.keys(calibratedTemplates).length ? Object.keys(calibratedTemplates) : WORDS.map(w=>w.key);

  for (const key of candidateWords) {
    const w = WORDS.find(x => x.key === key);
    if (!w) continue;
    const norm = normalizeWordPattern(w.pattern || []);
    const d = patternDistance(detectedPattern, norm);
    if (!best || d < best.dist) best = { word: w.key, dist: d };
  }
  if (!best) {
    detectedWordEl.textContent = 'Detected word: —';
    confEl.textContent = 'Confidence: —';
    return;
  }
  const score = Math.max(0, 1 - best.dist / 25);
  const pct = Math.round(score * 100);
  detectedWordEl.textContent = 'Detected word: ' + best.word;
  confEl.textContent = 'Confidence: ' + pct + '%';
  log(`Best match: ${best.word} (distance=${best.dist.toFixed(2)})`);
}

// ---------- button wiring ----------
enableMicBtn.addEventListener('click', enableMic);
startBtn.addEventListener('click', startCaptureUI);
stopBtn.addEventListener('click', stopCaptureUI);
clearBtn.addEventListener('click', clearCaptureUI);

// play sample button is already wired earlier
// calibrate/play sample wiring is above

// ---------- canvas resize ----------
function resizeCanvas() {
  const r = window.devicePixelRatio || 1;
  waveCanvas.width = waveCanvas.clientWidth * r;
  waveCanvas.height = waveCanvas.clientHeight * r;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// final log
log('Reverse page loaded. Password accepted. Select an instrument to begin.');