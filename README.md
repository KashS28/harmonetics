# Harmonetics

Harmonetics is a touch communication board for toddlers who connect with music. A child taps a picture and hears its repeatable short musical cue, followed by the spoken word. The cue helps the child check that they chose what they meant; the spoken word tells a caregiver what they want to communicate.

The toddler screen is deliberately simple: large picture tiles, one action per tap, and no search or message building. All 41 current words appear by default. Their pitch contours are distinct so no two words play the same cue. Caregivers can choose a smaller set of visible tiles, change the word language (English, Spanish, or Hindi), select an instrument sound, and turn on high contrast in **Caregiver settings**. These preferences are stored on the device when browser storage is available.

## Run locally

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) on a phone, tablet, or computer browser. ES modules and translation files require HTTP, so opening the HTML file directly is not supported.

## Browser behavior

- Musical cues use Web Audio and start after a tile tap. The five instrument choices are soft synthesized approximations; each keeps the same note pitches, with the fundamental louder than its overtones. Tapping another tile fades out the previous cue and stops its speech. The app waits for the estimated device output latency before speaking the word.
- Words use the browser's speech synthesis voices. Available voices and pronunciation vary by device and language.
- The main board does not use the microphone or send tile choices to an app server. Browser speech voices may be local or online, depending on the device. See [Privacy and audio](privacy.html).
- The previous experimental microphone pages were removed from the deployed app. One of them included a password in public JavaScript, which cannot secure a static page. Do not reuse that password elsewhere.
- The Vercel deployment sets a restrictive Content Security Policy and disables camera, microphone, and location access. Local development with `python3 -m http.server` does not send those deployment headers.

For real-world use, test the cue and spoken word on the actual iPad or phone, in each chosen language. Browser speech voices and iOS audio behavior vary across devices. This prototype is a communication aid, not a clinical assessment tool.

## Before sharing a public demo

1. On an iPad and a phone, tap a tile and confirm its cue finishes before the word is spoken. Check with the device sound on and with the languages you plan to show.
2. Tap two tiles quickly. Confirm that only the second selection continues and that the caregiver can read it in the selected-word bar.
3. Check all 41 tiles at the intended screen size, including scrolling to the bottom. Try caregiver settings and reset.
4. Use the public production link from a signed-out browser. Pull-request previews may require a Vercel sign-in.

Run the automated cue and label checks with `node --test test/*.test.mjs`. These checks cannot confirm that a device has working speech voices or that a child recognizes the cues. Ask families, AAC users, and speech-language professionals for usability feedback before recommending the board for everyday communication.

The [audio audit](docs/audio-audit.md) lists all 41 pitch patterns, instrument behavior, timing checks, and the remaining listening tests.

## Changing words

The words and their tone patterns are in `words.js`. To add a word, add its key, emoji, and pattern there, then add its translated label to each JSON file in `i18n/locales/`. The main screen displays every word by default. A code test screens for duplicate and very close same-length pitch sequences, but that does not establish that a child can recognize each cue. Once a child learns a cue, coordinate any change to it with their caregiver rather than silently replacing it.
