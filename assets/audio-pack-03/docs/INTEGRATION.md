# Integration plan

## Stage A — verify and append only

- Work from the most recent candidate, not public Netlify. Save a rollback commit.
- Inspect the game's actual current audio implementation, existing manifest and candidate approval switches. Existing v0.22 manifest schema: `entries` keyed by ID, `exactTextIndex` keyed by speaker + "|" + exact caption. Adapt schema if necessary, never overwrite current entries.
- Verify SHA-256 for every file. Copy ONLY the newly named files under assets/audio. All new entries use the p03. namespace. Treat `manifest.patch.json` as a patch; do not ship it as the active manifest.
- Merge only unused keys, reject different content at an existing path or key; retain existing exact-text mappings on any collision. Confirm every referenced file exists. No blanket replacement of the current manifest or edits to previous packs.
- Every new entry has status draft_recorded; voice entries additionally have draft_script=true. This is not an activation indication. Candidate OFF by default and available in grown-ups auditions only.
- Use a separate approval gate per cue. If the current game has a different approval system, adapt the new patch to it. Do not assume a draft_script flag alone prevents playback. Keep previously approved choices and existing voice/SFX settings.
- Existing 15 blocked lines and the seven new blocked Noah lines remain captions; no retry, no alternate voice or rewritten attempts for those lines.
- Verify current caption string literally, including punctuation, commas and capitalization. Do not use approximate / substring matching or change the caption to fit a recording. Story card elements can each use their own cue and sequence. The audio is not finished until approved by ear.
- The original voice sources were matched against already-existing in-game audio. Storyteller new clips are continuations from the existing voice reference; they can still drift over a long take, so check. New family greetings are separate role candidates. Other family/Noah/Shem cues need a final exact script export.
- Book N05, N07 and N08 already have draft recordings in earlier packs (draft.book.n05,n07,n08); check exact page wording and audition rather than replacing. N06 has a prior draft calm recording; check punctuation, calm/full text, and do not use the calm recording for the full story. The full storybook page record remains a separate task.

## Stage B — education and dialogue

- Use docs/EDUCATION-AUDIO-MAP.tsv for all 147 cue rows; identical caption strings may deliberately reuse a recording. Connect only rows with a matching current caption and approved clip.
- Read question aloud as the card opens, then allow replay. Each answer option can play its spoken label on a separate speaker tap (not a selection); wrong choices may play a gentle hint after a tap; correct plays its feedback and never blocks Next. Do not automatically narrate all options back-to-back.
- One voice at a time. Stop current line on next page, close, pause, exit, replay and scene transition. Avoid multiple speech overlays or a narration loop.
- Do not expose private diagnostics or approval controls to children. Keep every caption visible, support mute, replay and skip. Never block progression waiting for a recording or download.
- Parent/faith review remains required for Scripture paraphrases and educational wording. Source claims are candidate game language, not citations to a particular Bible translation.
- Voice/SFX controls independent. Browser first interaction unlocks audio; gracefully continue with captions when autoplay is denied or a file is missing. Respect safe areas in portrait, landscape.
- After dialogue changes are done, export final exact captions from the current repo, including speaker, cue ID, context, current audio id and approval state, to one TSV. This is the next voice pickup sheet, not a list inferred from old cue docs.

## Stage C — animal sound behavior

Read SOUND-MAP.md. Keep the new sounds off until approved. Connect them to actual resident species. Existing sheep/goat/deer/bird sounds are not replaced. No fictitious tortoise talking: this is quiet movement through straw. No loud/spooky lion roar. Never make ambient calls necessary to win.

## Stage D — regression and acceptance

- Test candidate auditioner plays, stops, marks and exports a choice list for every new candidate. Confirm default audio doesn't play any of the new files before approval.
- For a small set of owner-approved cues, verify exact lookup, play/skip/replay, transitioning during playback, overlapping SFX avoidance, muted play, first tap Safari and reload.
- Test all education cards: replay without answer selection, wrong choice, retry, right choice, close/reopen, speech interrupted, disabled voices, persistent mission state. Make sure navigation is usable without reading and no mandatory audio is required.
- On animal deck: species lookup, nearest audible pen, cooldown, no repeated triggers in fixed camera, no sounds after leaving deck, pause, reload and N06 calmer-flood mode.
- RPG save format stays the same; if approvals/settings are persisted use compatible defaults and do not modify mission data. Keep ?playtest save separate.
- Run actual animation-frame tests and existing N01–N08, steering, touch, portrait/landscape, save migration/rollback suites. Report desktop synthetic vs actual physical device separately.
- Do not deploy public link without Mike's approval. Provide one numbered report with verified counts, actual missing line list, clips approved or not, and any untested hardware behavior. No claim of listened quality from code or waveform checks alone.
