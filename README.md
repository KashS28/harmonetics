Harmonetics

A compact, toddler-friendly AAC prototype that maps simple words to short musical tone patterns plus TTS. Designed for quick demos and testing on desktop/mobile browsers.

Two pages
- `index.html` — Classic tiles: tone pattern + TTS, plus a Chrome-only Listen (ASR) mode.
- `instruments.html` — Instrument packs, language selection (EN/ES/HI), Say & Match (ASR highlights), and accessibility themes.

Quick start

```bash
# from the `Harmonetics` folder
python3 -m http.server 8000
# open in a browser:
http://localhost:8000
```

Notes: ES modules require `http://` (not `file://`). Microphone access (ASR) works on `localhost` or HTTPS.

Project structure (high level)

`/harmonetics/` contains:
- `index.html`, `instruments.html`
- `styles.css`, `styles.instruments.css`
- `app.js`, `instruments.js`, `audioEngine.js`
- `asr.js`, `ui.js`, `words.js`
- `i18n/` (loader + `locales/{en,es,hi}.json`)
- `assets/` (favicon, etc.)

Quick demo checklist (2–3 minutes)
- Page 1: enable sound, tap tiles to hear tones then TTS; start Listen (Chrome) and speak a short phrase — tones play per recognized word.
- Page 2: change instrument and language, toggle Night/High-Contrast, try Say & Match and watch the matched tile glow and speak.

Main features
- Multiple instrument timbres
- Adaptive tone intensity by category (sleep vs emotions)
- Multilingual labels + TTS (EN/ES/HI)
- Say & Match (ASR highlights tiles)
- Night mode and high-contrast accessibility

Editing & configuration

- Add a word: edit `words.js` and add an object:

```js
WORDS.push({
  key: 'cookie',
  label: 'Cookie',
  emoji: '🍪',
  category: CATEGORIES.objects,
  pattern: [[0,180],[3,180],[5,200]]
});
```

- Add/modify instruments: change `INSTRUMENTS` in `audioEngine.js`.
- Adjust adaptive intensity in `audioEngine.js` `CATEGORY_SETTINGS`.

Speech notes
- ASR: Chrome Web Speech API (Chrome-only). Requires `localhost` or HTTPS and microphone permission.
- TTS: `speechSynthesis` with `utter.lang` (e.g., `en-US`, `es-ES`, `hi-IN`). Browser fallback applies if a voice is absent.

Accessibility & UX
- High-contrast: toggle adds `.hc` class.
- Night mode: toggles `data-theme="dark"`.
- Large responsive tap targets; animations respect `prefers-reduced-motion`.

Troubleshooting
- If modules fail to load, ensure you opened the site via `http://localhost:8000`.
- If the mic is blocked, enable it in site permissions and reload.

Privacy
- Client-side only: no audio or usage data is sent to any server.

Deploy
- Any static host works. Microphone features require HTTPS in production.

Roadmap (suggested)
- Visual polish: active waveform, clearer Say & Match feedback.
- Learning modes: guided find-the-tile games.
- Caregiver tools: JSON import/export for custom words and saving preferences.

Notes
- Tested primarily on latest Chrome (macOS/Windows). Run locally with any static server for development.

If you want, I can also add a short `CONTRIBUTING.md` or run a quick smoke test now — which would you like next?
