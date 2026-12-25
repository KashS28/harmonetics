# Harmonetics

Harmonetics is a small, browser based AAC prototype for children and caregivers. Tap a picture to hear a word and add it to a message. Play the full message when it is ready.

## Try it locally

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). The app has no build step or package dependencies. ES modules and translation files need an HTTP server, so opening `index.html` as a local file is not supported.

## Main experience

- 41 picture words with category filters and search.
- A message bar with speak, undo, and clear controls.
- Word labels and speech in English, Spanish, or Hindi.
- Optional synthesized tones and a choice of five instrument sounds.
- Dark and high contrast modes, keyboard focus styles, reduced motion support, and responsive touch targets.
- Optional speech recognition for a single matching word when the browser supports it on localhost or HTTPS.
- Appearance, language, and sound preferences saved on the device when local storage is available.

The primary page is `index.html`. The older `instruments.html` and experimental `reverse.html` pages remain available. Their original styling is kept in `styles.legacy.css`.

## Browser behavior and privacy

Word speech uses the browser's `speechSynthesis` voices. Voice quality and availability vary by device and language. Tones use Web Audio after a user action. The app itself has no backend and does not upload messages or store them between visits. Settings are stored only in browser local storage.

The optional **Listen for a word** feature uses the browser's speech recognition implementation. Some browsers may process microphone audio through an external speech service. The microphone button is shown only when speech recognition is available in a secure context. All other features work without microphone access.

## Files

- `app.js`: main communication flow and settings.
- `words.js`: word list and existing tone patterns.
- `audioEngine.js`: optional tone synthesis and instruments.
- `i18n/locales/`: translated word labels.
- `instruments.js`, `reverse.js`: older experimental experiences.

To add a word, add its key, emoji, and tone pattern to `words.js`, then add the translated labels to each locale JSON file. Add its key to one or more category groups in `app.js`.
