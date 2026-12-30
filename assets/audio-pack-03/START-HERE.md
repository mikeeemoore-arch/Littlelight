# Little Light — Noah Audio Pack 03

**One candidate-only audio delivery for Claude.** The existing game, two earlier audio packs, its saved progress and the live Netlify release are not changed by this ZIP.

## What to do first

1. Read `PROMPT-TO-CLAUDE.txt` and `docs/INTEGRATION.md`.
2. Verify `docs/SHA256SUMS.txt`, inspect `docs/summary.json` and run the merge logic in a private branch/candidate.
3. The files in `assets/audio/voices/` are isolated MP3 clips, and `assets/audio/sfx/` are individual mono PCM WAV animal sounds. `assets/audio/manifest.patch.json` is an append-only patch, NOT a replacement manifest.
4. Open `audition.html` locally after extracting the ZIP, or add these candidates to the existing grown-ups audition page. Listen to every clip against its displayed caption. A generated clip can miss a word or sound different even with a clean waveform. No listening approval was performed.
5. `docs/CUE-STATUS.tsv` lists generated, held and blocked cues. `docs/EDUCATION-AUDIO-MAP.tsv` maps the Refinement 07 captions to the new audio IDs. Review the final current captions before connecting any file to automatic playback.

The earlier 15 blocked cues remain caption-only. An additional standalone Noah take covering seven new cues was blocked too; its seven lines remain caption-only and were not retried. The current source after v0.40 was not available to this pack builder. The new family greetings use independently selected distinct role voices, except Noah's wife (whose previous draft casting is preserved) and Shem (awaiting the final script). The storyteller continuations use the verified original storybook audio reference. Candidate names are unique. This is not a release-ready audio approval.

The family and story cues reflect supplied v0.21 and v0.38 text; the 147 educational cue rows reflect Refinement 07. The new simplified flood/supply dialogue may have changed. Do not force audio to fit changed captions. No music, music changes or synthesized fallback speech are included. No private model-reference files are shipped.
