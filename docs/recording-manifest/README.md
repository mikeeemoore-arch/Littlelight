# Little Light · Noah · consolidated recording manifest (game v0.46.1)

Everything still to record for the Noah chapter, in three lists. The key is **speaker + exact caption**: the game matches a recording to a line character for character, emoji and punctuation included. Put the caption in `text`; a different reading script (for example "sheep picture" for 🐑) goes in `spoken_text`, as in Pack 04. `suggested_id` is only a suggestion (`r05.` = the next pack).

## 1-NOAH-SHEM-ALL-LINES.tsv — 55 lines (Noah 37, Shem 18)
Every line Noah or Shem can say in ordinary play, for a complete recast. `existing_recording_id` and `existing_state` show what each line has today; all of them would be replaced so each character has one voice. Lines in the game now keep playing until a replacement is approved.

- Noah, in the game now: 17
- Noah, none: 9
- Noah, none (an earlier batch was blocked): 7
- Noah, recorded, trial only (not approved): 4
- Shem, none: 18

## 2-ESSENTIAL-INSTRUCTIONS.tsv — 31 lines
Storyteller instructions and hints a child who cannot read needs, with no recording at all. Mostly the N03 stall jobs.

## 3-LEARNING-CARDS-NO-AUDIO.tsv — 36 lines
Learning-card questions, facts, kind corrections and praise with no recording, plus one family greeting. "Two <animals>, side by side." is written out once per animal.

## Left out on purpose
Developer, loading, backup and grown-up screens. Chores that ordinary play no longer has (three-press stroking, goat water and deer bin in the flood, the loose basket). One old Shem line only the older automated checks can reach. Notices and storybook lines already covered by Packs 03 and 04.

## To deliver
One MP3 per line, a `manifest.patch.json` in the Pack 04 shape (entries + exactTextIndex, `path`, `sha256`), and a `SHA256SUMS.txt`. Nothing is approved on arrival; every clip goes behind the trial switch until Mike has listened.
