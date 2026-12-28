# Little Light — Audio Pack 01

A standalone original audio asset pack for the Noah chapter, **not a new game build**. Based on v0.14.1 source plus the M2 master design outline.

- `assets/audio/manifest.json`: stable cue IDs, expected transcript, relative paths, durations, hashes, technical status, draft-script flag.
- `assets/audio/voices/`: mono MP3 character lines, storybook pages and guidance.
- `assets/audio/sfx/`: short mono WAV effects.
- `assets/audio/ambience/`: crossfaded mono WAV loop candidates.
- `runtime/little-light-audio.mjs`: optional reusable browser audio adapter.
- `docs/CLAUDE-INTEGRATION.md`: implementation order and acceptance criteria.
- `docs/SOUND_MAP.md`: existing game event -> sound IDs.
- `qa/QA.md`, `qa/clip-metrics.csv`: technical test results and remaining review.

**Start with the integration contract.** Do not overwrite Claude's in-progress M2 work. These are recorded audition candidates. Exact text and effects MUST be listened to by Mike/Claude before public use, and M2 draft text approved. Missing recordings remain caption-only; never revert to robotic TTS. Other family voices will be cast after their final scripts are available. No music is included; the music bus is reserved for a later optional original score.
