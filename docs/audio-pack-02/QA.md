# Technical QA — Audio Pack 02
**Not human-audited.** The session did not provide audible playback (voice preview audio was omitted by the runtime). Waveform timing, signal level, and file format are not evidence that speech says the correct words or sounds natural.

- 56 candidate audio files successfully decoded; SHA-256 verified for each.
- 37 voice clips: 22 current-build additions (including the exact N03 page) and 15 future-script draft clips.
- 14 effects, three ambience beds, two optional original music cues.
- 8 Shem cue entries have no recording because the Sound service blocked that batch. 7 previously blocked Pack 01 lines remain unavailable. No retry, alternative actor, or synthetic fallback was attempted for blocked content.
- 33 exported cue windows flagged for closer boundary review (23 speech, 10 effects). Some signals reach a scheduled endpoint; an extended nonoverlapping gap was retained where possible. These flags are not proof of clipping; listen before enabling.
- Existing source recordings used as continuation references for Noah and storyteller. Voice identity and delivery still need audible confirmation.
- Gain normalization on copies only. Loop beds use an overlap crossfade; check seams by ear. The soundtrack is optional, not core game content.
- Merge checked against the v0.15.0-audio ZIP manifest, dry-run, apply in disposable copy, and repeat dry-run. All 56 new hashes matched, 102 original entries preserved; merged manifest contains 166 entries (including missing and draft records). No active repo, deployment or existing build was changed.
- Commercial rights, device playback, performance, encoded loop seams, and words/pronunciation not verified.

## Required audition (on Duo)
1. Storybook: listen to the three older pages, then new `book.shelter`; no cut-off ends, no incorrect syllables, no unexplained speaker changes. 
2. Noah praise: four lines must sound like Noah, not a different actor or a robotic reader.
3. Guide: every current-build cue matches exact text. Check all 23 flagged speech boundaries and the 10 flagged effect windows listed in clip-metrics.csv.
4. Rake, water, grain and gate: do they sound like the named activity? No excessive volume or background hiss; don't play every frame.
5. Forest, safe storm, dry land: listen through a loop seam and while speech is playing. Check phones/tablets at moderate volume, muted, with Bluetooth, on pause and after tab switch.
6. Optional music: approve style, volume and fade. If unwanted, don't ship.
7. Read future story scripts against final captions and Bible story design before approval.
8. Flag a specific cue ID if heard clipping, wrong word, unexpected voice, or wrong sound. Do not mark an unlistened clip approved.

## Remaining spoken cues
The eight Shem lines are in the manifest as `missing_blocked`, with exact captions, including his two praise notices. Original blocked Pack 01 cues: N02.wood_ready, N02.inspect, N02.wall, N04.sheep, N04.goats, N04.deer, N04.thanks. No robotic fallback. Final M2 family dialogue cannot be recorded accurately until Claude provides the actual approved captions.
