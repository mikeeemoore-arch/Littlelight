# Technical QC report

Source version: v0.14.1. No original source or active build was modified.

All exported files were checked for successful decode, duration, peak/RMS levels, and SHA-256. Speech was segmented using timed cue windows and energy-based trimming on copies. Ambience was crossfaded for decoded looping. **I could not hear playback in this session, so pronunciation, exact transcript, voice quality, effect identity and audible seam checks remain open. All recordings are candidates, not final approved VO.**

| Type | Status | Count |
|---|---|---:|
| ambience | draft_recorded | 5 |
| sfx | draft_recorded | 23 |
| voice | draft_recorded | 67 |
| voice | missing_blocked | 7 |

## Outstanding items

- `N02.wood_ready` — No completed usable recording. Keep captions and do not use browser TTS.
- `N02.inspect` — No completed usable recording. Keep captions and do not use browser TTS.
- `N02.wall` — No completed usable recording. Keep captions and do not use browser TTS.
- `N04.sheep` — No completed usable recording. Keep captions and do not use browser TTS.
- `N04.goats` — No completed usable recording. Keep captions and do not use browser TTS.
- `N04.deer` — No completed usable recording. Keep captions and do not use browser TTS.
- `N04.thanks` — No completed usable recording. Keep captions and do not use browser TTS.
- `book.noah` — Speech activity reaches cut boundary; listen before enabling.
- `book.ark` — Speech activity reaches cut boundary; listen before enabling.
- `book.animals` — Speech activity reaches cut boundary; listen before enabling.
- `guide.clover` — Speech activity reaches cut boundary; listen before enabling.
- `guide.feed` — Speech activity reaches cut boundary; listen before enabling.
- `draft.book.shelter` — Speech activity reaches cut boundary; listen before enabling.
- `draft.book.supplies` — Speech activity reaches cut boundary; listen before enabling.
- `draft.book.flood` — Speech activity reaches cut boundary; listen before enabling.
- `N02.nearly` — Speech activity reaches cut boundary; listen before enabling.
- `hint.noah` — Speech activity reaches cut boundary; listen before enabling.
- `hint.rope` — Speech activity reaches cut boundary; listen before enabling.
- `hint.measure` — Speech activity reaches cut boundary; listen before enabling.
- `hint.wood` — Speech activity reaches cut boundary; listen before enabling.
- `hint.goat_escort` — Speech activity reaches cut boundary; listen before enabling.

## Other outstanding
- Dynamic status toasts and variable counters use captions only. No speech synthesized to fill gaps.
- Storybook Ark initial take was near silent; one replacement was generated and used only if it passes technical checks.
- Distinct voice samples for Noah and storyteller and Noah's wife are candidates. Main current storyline has no wife dialogue yet; draft script is separate. Sons and other characters require their own actor casting when Claude provides final M2 text.
- Real-device playback and evaluation still required. Verify app-store/commercial rights for generated audio under applicable account terms before distribution.
- Source WAVs and matching private continuation data are retained outside the ZIP; the ZIP contains only game-ready audio files and documentation.

- Manifest integrity verified: 95 recorded files match their SHA-256 and all paths exist, no unreferenced audio. Seven blocked voice lines intentionally have no path.
- Browser adapter mock test passed: exact lookup, cancellation, missing silence, mute, explicit Listen and dispose (not an integrated browser test).
