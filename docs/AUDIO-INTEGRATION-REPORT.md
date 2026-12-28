# Audio Pack 01 integration report (branch `audio-pack-01`, build v0.15.0-audio, 27 Dec 2026)

Status: **development checkpoint, awaiting approval.** Built on the v0.15.0 M2-A checkpoint (commit ff5ae27). The M2-A branch, v0.14.1 and v0.13.2 are untouched.

**Nobody has listened to this.** The workspace has no loudspeaker. Everything below is about what is played, when, and at what level it is asked to play. Whether a recording says the right words, sounds good, or is the right kind of sound is unverified for every one of the 82 shipped files. The pack's own QA says the same. Treat every recording as a candidate until Mike has heard it on the Duo.

## What was done, in the order asked
1. **Storybook narration.** The Listen button plays the storyteller's recording of the page (`book.noah`, `book.ark`, `book.animals`). It becomes Stop while playing; turning the page, changing tab or closing the book stops it. It works even when automatic voices are off. The N03 page has no approved recording (the pack's `draft.book.shelter` is a draft of different text), so its button reads "No recording yet" and the text stays.
2. **Noah's dialogue, instructions and hints.** The first conversation uses the stable cue IDs `N01.hello/ark/menu/why/big/help`. Every other caption is matched by speaker and exact text through the pack's index. Noah's lines play as Noah, guidance as the storyteller; no character borrows another's voice. A caption stays up at least as long as its recording plus 0.4 s; tapping moves on at once and stops the voice. A hint the child asks for (tapping the goal) is spoken if recorded.
3. **Animal sounds and effects.** Every generated tone is gone. Each game sound now plays a recording from the pack (table below). Animal calls are quieter with distance and silent beyond their reach, with a wait before the same call can repeat.
4. **Ambience.** A valley bed, the river by how near it is (silent at the meadow, full on the bridge), and the ark's own bed inside. Beds cross-fade over about a second and duck under a voice. **Forest:** the pack has no forest bed (its valley bed already has birds), so the forest uses the valley bed plus the occasional songbird. **Rain and flood water** are in the repo but not shipped or wired, because those scenes do not exist yet.
5. **Volume controls.** Pause screen: separate sliders for Voices, Sounds, Valley-and-ark, and Music (shown, disabled, no music supplied), under the existing global Sound on/off. Saved with the game.
6. **Stopping and transitions.** Pause and switching away from the app suspend all sound; coming back restores the ambience only. Skipping dialogue, opening the book, going in or out of the ark, changing deck, replaying a mission, leaving test mode and Start over all stop the current voice.
7. **Robotic voice removed.** There is no `speechSynthesis` call and no oscillator left in the source (checked by the test), and a spy in the test confirms the browser's speech was never called during play. A line with no recording shows its caption and is silent.
8. **Draft M2 dialogue not integrated.** The build tool ships only cues that are recorded and not marked draft. The 11 `draft.*` files stay in the repo, unshipped. Shem's lines in N03 keep their own text and are caption-only. Noah's wife has no lines in the game.
9. **Gameplay, world, progression, saves unchanged.** Older saves load as before. One setting changes meaning, see "Decision for Mike".

## Sound map as built
| Game event | Cue | Notes |
|---|---|---|
| walking | `footstep.grass` / `.dirt` / `.wood` | one step per stride walked (0.82 m walking, 1.35 m running), never in the air; wood on the ark, ramp, bridges and inside; dirt within 1.9 m of a road line; grass elsewhere |
| landing from a jump | same, quieter | no jump sound, as the pack specifies |
| pick up | `pickup` | |
| set down, fit board | `place.wood` | |
| measuring ticks, raking ticks | `rope` | at most one per 0.3 s |
| sawing | `saw` | one stroke, at most one per 0.24 s |
| hammer hit | `hammer` | one impact |
| wrong try | `nudge` | quiet |
| chimes (lights, fireflies, trust, small successes) | `discovery` | at most one per 0.7 s, slightly higher each time in a streak |
| mission complete, pair home, big success | `task.complete` | |
| activity gold star | `star` | |
| hint | `hint` | |
| Play button | `ui.tap` | |
| sheep / goat / rabbit / deer | `sheep` / `goat` / `rabbit` / `deer` | by distance |
| doves | `dove`, `wings` | |
| occasional bird | `songbird` | quiet, at most one per 6 s |
| not used yet | `gate`, `basket` | gates do not move and supplies are not carried until later missions |

**Trimming.** Several effect files hold more than one sound (three footsteps, three hammer hits, two saw strokes, three bleats). The pack asks for these to be trimmed by ear. They were instead located by measuring loudness over time (`python3 tools/audio_assets.py --measure`) and recorded in `assets/audio/slices.json`; the game plays one slice, varying which. `footstep.grass` has no separate steps in its waveform (one continuous sound), so four short windows are taken from it: **this one most needs a listen.** `rabbit` is very quiet (peak 0.06).

## How it ships
82 files, 9.9 MB, beside the page in `audio/` (single-file build) or `assets/audio/` (modular), fetched the first time each is played and then kept decoded. A handful are fetched in the background after Play. In the full test run 31 of 82 files were fetched. A file that fails to load is simply silent. Sound starts only after the Play tap; nothing plays on the title screen.

## Decision for Mike
The old switch was "Read to me", **off unless chosen**, and it drove the robot voice. That voice is gone. The switch is now "Voices: on/off" and recorded voices **start on for everyone, including older saves**, because an old "off" was the untouched default rather than a choice. Sound on/off is preserved exactly. If you would rather older saves keep voices off, it is a one-line change.

## Tests
| Suite | Build | Result |
|---|---|---|
| `tests/audio.js` (new, 51 checks) | single file and modular | 51 of 51 on both |
| M1 `tests/m1.js` | single file | 78 of 78 |
| M1 `tests/m1.js` | modular | 77 of 78: "goats stop without hay, follow again with it" failed once. The same check passed on the single-file build and in every earlier run; it depends on where the two goats happen to be grazing. Not caused by audio, not yet made robust. |
| M2-A `tests/n03.js` | single file and modular | 65 of 65 on both |
| developer panel, automatic graphics, distance versions, valley tour (steps 0 and 3) | single file | all passed |

Not tested: any real device; real loudness balance; audible loop seams; iOS silent switch and interruptions (calls, other apps); Bluetooth latency; long-session memory; playing with the network off after first load.

## Known gaps
- Mobile audio start is implemented the standard way (context created and resumed inside the Play tap) but has only run in desktop Chrome.
- Voices are decoded on first use, so the very first time a line is spoken it may start a fraction of a second late. Noah's first three lines are fetched ahead.
- The dialogue camera and other fixes requested for v0.15.1 are not in this branch.
- Licence for generated audio is unverified (the pack says so too).

# Voice coverage

Taken from every line the game tried to speak during the full M1 and M2-A play-through tests.

## A. Lines that have a recording and were heard being requested in the play-through tests (20)

| Cue | Speaker | Line |
|---|---|---|
| `N01.ark` | Noah | God asked me to build this great big boat. It is called an ark. |
| `N01.big` | Noah | God said 300 cubits long! A cubit is from your elbow to your fingertips. |
| `N01.hello` | Noah | Hello, little friend! I am Noah. |
| `N01.help` | Noah | Yes, please! My measuring rope is on the other bench. Bring it here and we will measure a board. |
| `N01.measured` | Noah | Four cubits. Just right! Now we can build. |
| `N01.menu` | Noah | What would you like to know? |
| `N01.why` | Noah | A great flood is coming. The ark will keep my family and the animals safe. |
| `N02.last` | Noah | That is the last one! Come and show me. |
| `guide.friend` | Storyteller | 🐑 You made a friend! |
| `guide.hammer` | Storyteller | Lift the mallet, then bring it down |
| `guide.measure` | Storyteller | Pull the rope to the gold flag |
| `guide.measure3` | Storyteller | Pull the rope to 3 cubits |
| `guide.measure4` | Storyteller | Pull the rope to 4 cubits |
| `guide.n01` | Storyteller | Mission complete! Meet Noah. |
| `guide.n02` | Storyteller | Mission complete! Builder's Helper. |
| `guide.n04` | Storyteller | Mission complete! Two by Two. |
| `guide.saw` | Storyteller | Slide back and forth to saw |
| `guide.win` | Storyteller | Strong and tight! |
| `guide.win3` | Storyteller | A perfect 3 cubits! |
| `guide.win4` | Storyteller | A perfect 4 cubits! |

## B. Character lines with NO recording — captions only (9)

These are the recordings still needed. Nothing is substituted for them.

| Speaker | Line | Note |
|---|---|---|
| Noah | God said to put a door in the side of the ark. Watch: your wall will hold it! | pack lists this as `N02.wall`: recording blocked |
| Noah | Let me look… Straight and strong! | pack lists this as `N02.inspect`: recording blocked |
| Noah | Three bundles! Now we make boards. Come to my bench. | pack lists this as `N02.wood_ready`: recording blocked |
| Shem | Bedding for the sheep 🐑, water for the goats 🐐, and a food bin for the deer 🦌. Look for the pictures! | new in v0.15 (N03), not in Audio Pack 01 |
| Shem | Every stall is ready! Come and tell me. | new in v0.15 (N03), not in Audio Pack 01 |
| Shem | Hello! I am Shem, Noah's son. | new in v0.15 (N03), not in Audio Pack 01 |
| Shem | Now there is a place for everyone. Go and find the animals in the valley! | new in v0.15 (N03), not in Audio Pack 01 |
| Shem | Soft bedding, fresh water and a place for food. Well done! | new in v0.15 (N03), not in Audio Pack 01 |
| Shem | The animals are coming soon. Each kind needs a place to rest. | new in v0.15 (N03), not in Audio Pack 01 |

## C. Narrator / guidance lines with no recording (24 fixed lines)

| Line |
|---|
| A firefly! They light the way along the roads. |
| Cut clean through! |
| Fresh, cool water! |
| Hold to pour. Let go at the line. |
| Mission complete! A Place for Everyone. |
| Noah: Good, strong work! |
| Noah: That fits just right! |
| Noah: Well done! |
| Noah: You are a fine builder! |
| One deer is at the ark. Now its partner! |
| One goat is at the ark. Now its partner! |
| One sheep is at the ark. Now its partner! |
| Playing "A Place for Everyone" again! |
| Playing "Builder's Helper" again! |
| Rake the straw over the floor |
| Shem: A soft bed for the sheep! |
| Shem: Fresh water for the goats! |
| Shh… rabbits are shy. Come close, then stand very still. |
| Soft and cosy! |
| The door wall is part of the ark now! |
| The rabbits are watching you. Stand very still… |
| ⛵ The door wall is part of the ark now! |
| 🐇 The rabbits trust you now! They will hop along behind you. |
| 🦌 The deer trust you. They will follow you now. |

16 further notices contain counters or change with play (for example "A little light! 3 of 8"); as the pack instructs these stay caption-only and are not listed one by one.

## D. Recorded lines that ship but were not requested during the test play-throughs (36)

Usually a hint for a step the scripted run never asked about. They are wired by exact text and will play when that hint or line comes up.

`N01.rope_bench`, `N01.rope_other`, `N02.board0`, `N02.board1`, `N02.board2`, `N02.board3`, `N02.board4`, `N02.nearly`, `N02.need_wood`, `book.animals`, `book.ark`, `book.noah`, `guide.clover`, `guide.feed`, `guide.m1_finished`, `guide.road`, `guide.star`, `hint.board_carry`, `hint.board_measure`, `hint.deck`, `hint.deer`, `hint.escort`, `hint.fit`, `hint.goat_escort`, `hint.goat_hay`, `hint.goat_lure`, `hint.hammer`, `hint.inspect`, `hint.lights`, `hint.measure`, `hint.noah`, `hint.rope`, `hint.saw`, `hint.sheep_clover`, `hint.sheep_pet`, `hint.wood`

## E. In the pack but not shipped

- Recording blocked (7): `N02.wood_ready`, `N02.inspect`, `N02.wall`, `N04.sheep`, `N04.goats`, `N04.deer`, `N04.thanks`.
- Draft script, not approved (11): `draft.book.shelter`, `draft.book.supplies`, `draft.book.flood`, `draft.book.dove`, `draft.book.rainbow`, `draft.wife.welcome`, `draft.wife.bedding`, `draft.wife.supplies`, `draft.wife.rain`, `draft.wife.care`, `draft.wife.land`.
- Scene not built yet (2): `amb_rain`, `amb_flood_water`.
- The pack flags 21 voice files where speech runs up to the cut point (possible clipped endings), including all three storybook pages: listen to those first.
