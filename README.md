# Harmonetics

Harmonetics is a touch communication board for toddlers who connect with music. A child taps a picture and hears its familiar short musical cue, followed by the spoken word. The cue helps the child check that they chose what they meant; the spoken word tells a caregiver what they want to communicate.

The toddler screen is deliberately simple: large picture tiles, one action per tap, and no search or message building. All 41 current words appear by default. Caregivers can choose a smaller set of visible tiles, change the word language (English, Spanish, or Hindi), select an instrument sound, and turn on high contrast in **Caregiver settings**. These preferences are stored on the device when browser storage is available.

## Run locally

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) on a phone, tablet, or computer browser. ES modules and translation files require HTTP, so opening the HTML file directly is not supported.

## Browser behavior

- Music uses Web Audio and starts after a tile tap. Tapping another tile stops the previous cue and speech.
- Words use the browser's speech synthesis voices. Available voices and pronunciation vary by device and language.
- The main board does not use the microphone or send words to a server.
- The older `instruments.html` and experimental `reverse.html` pages remain available. Their original styling is preserved in `styles.legacy.css`. Optional microphone features on those pages may use a browser speech service.

## Changing words

The words and their existing tone patterns are in `words.js`. To add a word, add its key, emoji, and pattern there, then add its translated label to each JSON file in `i18n/locales/`. The main screen displays every word by default.
