# Harmonetics audio audit

**Scope:** the 41 word cues, five synthesized instrument choices, cue interruption, and cue-to-speech timing. Checked from source and automated tests on 26 December 2026. This is an engineering audit, not a child-recognition or clinical study.

## Findings and corrections

1. **Pitch calculation:** The fundamental for semitone offset `s` is `440 × 2^(s/12)` Hz. It is the same for a word in every instrument. Current cues span **294–698 Hz** (about D4–F5). The instrument tests verify the fundamental frequency and the speech delay. No instrument transposes a word.
2. **Instrument character:** The xylophone already used a 3× first overtone, consistent with a common xylophone tuning. The marimba previously used 2× and 3×; measured marimba bars commonly have prominent modes near **4× and 10×**. The marimba model now uses 1×, 4×, and 10×, with weaker, faster-fading overtones. Sources: [Percussive Arts Society xylophone analysis](https://pas.org/wp-content/uploads/2024/03/ressept85.48-57.pdf), [measured marimba modes](https://pub.dega-akustik.de/ISMA2019/data/articles/000040.pdf). These are still small synthesized approximations, not recordings of acoustic instruments.
3. **Loudness and timbre:** Every fundamental has level 1 and is stronger than any added overtone. The largest sum of oscillator amplitudes through the shared gain is about **0.146** before the device volume control. That is below the digital clipping ceiling for one note, but it does **not** establish safe physical loudness on a particular speaker or headphone. Start device listening at low volume. Higher partials are skipped if they would exceed half the device sample rate, as required by the [Web Audio sample-rate model](https://www.w3.org/TR/webaudio/).
4. **Rapid taps:** The old code cancelled gain automation while a note might be sounding. Web Audio specifies that this can create a discontinuity. The new code uses a separate 12 ms output fade and stops all oscillators after 15 ms, without disturbing the note envelope. Source: [Web Audio AudioParam specification](https://www.w3.org/TR/webaudio/).
5. **Cue then speech:** The music scheduler uses a 10 ms scheduling lead. Its reported duration includes the final note and, when exposed by the browser, both `baseLatency` and `outputLatency`; the app then adds a 90 ms buffer before requesting speech. Those latency values describe different stages of the audio output path. Source: [baseLatency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency), [outputLatency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/outputLatency). Speech synthesis has its own device-dependent start time, so sample-perfect synchronization is not claimed.
6. **Cue separation:** All 41 normalized pitch contours are unique. Before this audit there were **13** same-length pairs only one semitone apart in total and **19** two semitones apart. **17** word cues were adjusted. The current set has **zero** same-length pairs with total absolute pitch difference of 1 or 2 semitones. This deliberately reduces trivial near-matches; it does not prove perceptual distinctness.

### Still worth listening to side by side

The closest remaining same-length pairs have a summed pitch distance of 3 semitones: hello / play (3), eat / right (3), sleep / left (3), ball / up (3), sad / milk (3), go / mom (3), go / please (3), read / milk (3). Differences in rhythm and contour may help, but a caregiver or child should judge them by ear. We should not advertise the cues as clinically validated or universally recognizable.

## Instrument model

| Choice | Oscillator modes above the fundamental | Envelope character | What this verifies |
| --- | --- | --- | --- |
| Piano | Triangle fundamental, plus weak 2× and 3× sines | Fast attack, moderate decay | Stable pitch with a soft key-like sound; not a sampled piano |
| Xylophone | 3× sine | Fastest strike and short overtone | Bright bar-like sound with an audible fundamental |
| Flute | Weak 2× sine | Slower attack and sustained note | Smooth, steady pitch; no modeled breath noise |
| Marimba | 4× and 10× sines | Soft strike, faster overtone decay | More plausible bar-mode ratios; not a full acoustic model |
| Chime | Weak 2× and 4× sines | Gentle attack and decay | A simple bell-like option; not a physical bell simulation |

The same note frequencies are used for all five choices; only waveform, overtone mix, and envelope change. For a 44.1 kHz device, the highest 10× mode in this cue set is about 6,980 Hz, below the 22.05 kHz Nyquist limit. If a device reports a lower sample rate, the engine omits partials above its Nyquist limit while keeping the fundamental.

### Exact synthesized settings

All partials pass through a master envelope with a maximum gain of 0.12. “Sustain” is the level reached 68% into each note, as a percentage of that peak. Every note fades to zero at its scheduled end. Higher partials fade to zero at the listed fraction of note duration; most end sooner than the fundamental. Attack is capped at 20% of the note length when needed.

| Choice | Partial frequency, waveform, relative level | Attack (ms) | Sustain | Higher partial fade ends at |
| --- | --- | ---: | ---: | ---: |
| piano | 1× triangle at 1; 2× sine at 0.16; 3× sine at 0.05 | 8 | 24% | 65% |
| xylophone | 1× sine at 1; 3× sine at 0.14 | 4 | 8% | 35% |
| flute | 1× sine at 1; 2× sine at 0.07 | 40 | 78% | 100% |
| marimba | 1× sine at 1; 4× sine at 0.18; 10× sine at 0.04 | 6 | 16% | 55% |
| chime | 1× sine at 1; 2× sine at 0.12; 4× sine at 0.04 | 12 | 32% | 75% |

## Full cue inventory

Offsets are semitones from A4 = 440 Hz; each cell is **offset / note length in ms**. Frequency values are rounded to the nearest hertz. Duration includes 35 ms gaps between notes but excludes audio-output and spoken-word latency. “Changed” compares with the production mapping immediately before this audit.

| Word key | Notes (semitones / ms) | Fundamental frequencies (Hz) | Cue duration (ms) | Changed |
| --- | --- | --- | ---: | --- |
| hello | +0 / 200 · +2 / 200 · +4 / 200 | 440 → 494 → 554 | 670 | No |
| yes | -4 / 190 · +3 / 220 | 349 → 523 | 445 | Yes |
| no | +3 / 190 · +0 / 190 · -4 / 190 | 523 → 440 → 349 | 640 | Yes |
| eat | +0 / 200 · -2 / 200 | 440 → 392 | 435 | No |
| drink | -2 / 180 · +3 / 180 · -1 / 240 | 392 → 523 → 415 | 670 | Yes |
| sleep | -3 / 260 · -6 / 260 · -5 / 280 | 370 → 311 → 330 | 870 | No |
| help | +2 / 170 · +7 / 170 · +7 / 220 | 494 → 659 → 659 | 630 | Yes |
| toy | +2 / 190 · +0 / 190 · +2 / 190 | 494 → 440 → 494 | 640 | No |
| ball | +0 / 180 · +5 / 210 | 440 → 587 | 425 | No |
| color | +0 / 190 · +2 / 190 · +0 / 190 · -2 / 190 | 440 → 494 → 440 → 392 | 865 | No |
| wash | -2 / 180 · +3 / 180 · -2 / 180 · -5 / 210 | 392 → 523 → 392 → 330 | 855 | Yes |
| hug | +0 / 180 · +7 / 180 · -1 / 220 | 440 → 659 → 415 | 650 | Yes |
| happy | -3 / 190 · +0 / 190 · +4 / 230 | 370 → 440 → 554 | 680 | Yes |
| tired | -3 / 320 · -3 / 260 · -7 / 300 | 370 → 370 → 294 | 950 | Yes |
| angry | +3 / 160 · +3 / 160 · +0 / 160 | 523 → 523 → 440 | 550 | No |
| excited | +0 / 160 · +7 / 160 · +0 / 160 · +7 / 160 | 440 → 659 → 440 → 659 | 745 | Yes |
| sad | +0 / 210 · -3 / 210 · -5 / 250 | 440 → 370 → 330 | 740 | No |
| more | +0 / 190 · +2 / 190 · +0 / 190 · +4 / 220 | 440 → 494 → 440 → 554 | 895 | No |
| stop | +0 / 240 | 440 | 240 | No |
| go | +0 / 180 · +5 / 180 · +2 / 210 | 440 → 587 → 494 | 640 | No |
| open | -4 / 190 · +4 / 190 · +7 / 230 | 349 → 554 → 659 | 680 | Yes |
| close | +0 / 190 · -5 / 190 · -7 / 230 | 440 → 330 → 294 | 680 | No |
| up | +0 / 150 · +8 / 220 | 440 → 698 | 405 | Yes |
| down | -3 / 150 · -7 / 220 | 370 → 294 | 405 | Yes |
| left | -3 / 180 · -7 / 220 · -7 / 180 | 370 → 294 → 294 | 650 | Yes |
| right | +0 / 150 · +1 / 190 | 440 → 466 | 375 | No |
| mom | +0 / 170 · +7 / 170 · +3 / 220 | 440 → 659 → 523 | 630 | No |
| dad | +0 / 170 · -3 / 170 · +4 / 220 | 440 → 370 → 554 | 630 | No |
| baby | -4 / 180 · +1 / 180 · -4 / 220 | 349 → 466 → 349 | 650 | Yes |
| please | +0 / 210 · +3 / 210 · +1 / 210 | 440 → 523 → 466 | 700 | No |
| thankyou | +0 / 150 · +3 / 150 · +5 / 150 · +8 / 170 | 440 → 523 → 587 → 698 | 725 | Yes |
| sorry | +0 / 220 · -6 / 220 · +1 / 250 | 440 → 311 → 466 | 760 | Yes |
| play | +0 / 190 · +0 / 190 · +5 / 220 | 440 → 440 → 587 | 670 | No |
| read | +0 / 190 · -1 / 190 · -3 / 220 | 440 → 415 → 370 | 670 | No |
| music | +0 / 160 · +5 / 160 · +7 / 160 | 440 → 587 → 659 | 550 | No |
| dance | +2 / 160 · +0 / 160 · +2 / 160 · +5 / 160 | 494 → 440 → 494 → 587 | 745 | No |
| outside | +0 / 190 · +5 / 190 · +0 / 190 · +2 / 220 | 440 → 587 → 440 → 494 | 895 | No |
| inside | +0 / 180 · -3 / 180 · +0 / 180 · -5 / 220 | 440 → 370 → 440 → 330 | 865 | No |
| toilet | -2 / 160 · +0 / 160 · -2 / 160 | 392 → 440 → 392 | 550 | No |
| water | -3 / 170 · +5 / 170 · -3 / 210 | 370 → 587 → 370 | 620 | Yes |
| milk | +0 / 170 · +0 / 170 · -5 / 210 | 440 → 440 → 330 | 620 | No |

Across the set, cue durations are **240–950 ms**, and there are **205** word/instrument combinations. The automated checks run every one of those combinations for fundamental pitch, note spacing, and speech wait time. They also check fade on interruption, labels, unique contours, and a basic near-match rule. They do not hear the speaker output.

## Device listening protocol before using these cues with children

1. Use the public site on an actual iPad and a phone. Begin with low device volume. Try built-in speakers and, if relevant, the family's usual headphones or Bluetooth speaker.
2. In each of the five sound choices, tap **yes, no, help, stop, water, sleep, left, right**. Check that pitch stays the same across instruments, the cue is audible without harsh clicks, and the word follows only after the cue ends.
3. Compare the eight close pairs listed above in the same instrument, then switch instruments. Ask listeners to identify which word played without seeing the tile. Record confusion instead of coaching a correct answer.
4. Try two rapid taps, a tap during spoken speech, leaving and returning to the page, and a change of language. Confirm the newest choice is the only one that continues.
5. Check English, Spanish, and Hindi voices on the devices intended for use. Browser voices and online/offline behavior vary. Do not rely on a language until its words are actually spoken and understood on that device.
6. Invite caregivers, AAC users, autistic people, and speech-language professionals to review the cue mappings. If any child has learned the previous cue set, coordinate changes with their caregiver; changing a learned cue silently can undermine its meaning.

**Limit:** I could not conduct an audible iPad/phone listening session or measure physical sound pressure. The browser security gate also declined the local preview in this session. Therefore, this audit establishes code-level pitch and timing behavior, not subjective instrument fidelity or real-device accessibility.
