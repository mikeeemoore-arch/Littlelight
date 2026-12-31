# Little Light — handoff (written 2026-12-29, end of the v0.40.2 session)

Paste this whole file as the first message of a new chat, with: "Continue Little Light from this handoff."

## Who and what

- **Mike Moore** is creative director and product owner. **ChatGPT** is design partner, asset producer and independent reviewer; Mike relays its briefs and ZIP packs. **Claude** is the developer.
- **Little Light** is a third-person Bible walkthrough game for children aged 5 to 12. Only the Noah chapter exists (missions N01 to N08). HTML/JS, three.js 0.147.
- Mike's working rules: be honest and direct, never say something is done or tested when it isn't, actually test, plain language, keep working features working, say clearly what is a headless test versus a real device.

## Where everything is

- **Repo:** GitHub `mikeeemoore-arch/Littlelight` (private). Current branch **`refine-v0.41`** (v0.41.0, from `flow-v0.40`). The repo is public on GitHub, not private as this file used to say. Attach the repo in the new chat.
- **Running log of this whole pass:** `docs/V0.36-GAMEPLAY.md` (v0.36 to v0.40.2, including what is not done). Read it first.
- **Briefs on file:** `docs/V0.36-BRIEF.md`; pack instructions in `assets/ark-animals-05/`, `assets/family-06/`, `assets/refinement-07/` (START-HERE.md, INTEGRATION.md, PLAYTEST.md, CLAUDE-PROMPT.md).
- **Build:** `python3 tools/build.py` → `dist/`. Never rerun `world_gen.py`. After building, syntax-check every `<script>` in `dist/index.html`.
- **Tests:** `bash tools/runall.sh` (about 20 minutes, headless Chrome with software rendering; do not run other Chrome jobs at the same time). The update test needs an old v0.15.3 build; see the script.
- **Live playtest (permanent link):** https://little-light-playtest.netlify.app, Netlify site id `09baa79c-9c92-4d04-ba98-76d2cc280e93`. Currently **v0.39.1**. Deploy only when Mike says so.
- **Private development candidate:** Claude artifact "Little Light development candidate", slug `b75fa1cb-0bfc-489b-b52f-dd6636b4e254`. Currently **v0.40.2**.
- **Public Claude link for Cash:** artifact "Little Light Playtest", slug `9c230bb8-9a6e-4115-abcc-38c3d12f19a5`. Still **v0.35.1**. Updating it needs `shared_live:"public"` and the title.

## Never touch

- Mike's artifact "Ev & Thor" and his Netlify project "explore-with-ev" (his son's).
- The old public artifact "Little Light" (v0.13.2 fallback).
- Do not start Eden. Do not add missions or activities just to make the game longer. No paid services, no merging to main, no secrets in Git without Mike's approval.

## State of the game at v0.40.2

Done in this pass: trap fixed at the cause plus automatic un-stick and an "I'm stuck" button; steady third-person ark camera with a soft see-through fade; 16 ambient resident animals; optional "Meet the animals" facts with picture questions; food-matching game instead of six supply deliveries; flood mission cut to one care moment; household greetings in the valley before boarding with gentle collision; deck map; new open stairs, deck runners and plaques; cream/evergreen/brass interface colours; `?playtest` separate save; developer checkpoints for N01 to N08 in the `#dev` panel.

## Still to do (Mike's approved order)

1. Refinement 07 part 3: dry-land terrain with valley trees (`dry-land/` in the pack, 549 proposed placements; validate against the current layout).
2. Refinement 07 part 4: refined family models (`family/` in the pack; rig-compatible; Family 06 models are in now behind `LL_FAMILY06`).
3. Landmark-based navigation instead of arrows through walls.
4. Camera clipping the roof railing during the ramp descent.
5. Animal sounds and distinct behaviours for the residents.
6. A real interior map when the storybook map is opened inside the ark.
7. Overlapping text in the water-pouring game (help and success messages).
8. Portrait and landscape checks of the quiz, deck map and plaques.
9. Then ask Mike before putting the combined candidate on the Netlify link.

## Known weak spots, stated honestly

- No phone or tablet testing by Claude at any point. The only real-device data is Mike's iPhone recording of v0.35.1 in the valley (60 fps). The ark with 16 animals and the camera fade are unmeasured on a device.
- The older tests (N03, voyage, camera/steering) run the old interior camera and the old carrying version of the supplies mission, behind test switches (`__LL_CAM2`, `__LL_QUIZ`). The new behaviour is covered by `tests/cam2.js` and `tests/fun.js` and the two real-loop tests.
- The pack's sheep, goat, deer, birds and "new beginning" activities are loaded but not offered in play.
- All new lines are captions only; no recordings. Education wording is approved for development only, pending parent and faith-educator review before release.
- Feet still slide slightly; far village houses are plain; the lookout camera is cramped; captions can cover the child in landscape; the M1 shy-deer check has failed intermittently in the past.
- `?playtest` and the `#dev` checkpoints were each tested but not together.


## Update, v0.41.0 (2026-12-30)

Done since this file was written: Refinement 07 parts 3 and 4, way-finding inside the ark, storybook ark map, ramp camera, pouring-game text, resident behaviours (no sounds: no recordings exist), portrait and landscape checks. See the v0.41.0 section of `docs/V0.36-GAMEPLAY.md`. Build switches: `LL_DRY7=0`, `LL_FAMILY07=0`, `LL_FAMILY06=0`, `LL_R7=0`. New tests: `tests/v041.js`, `tests/orient.js`. The update test needs branch `v0.15.3` built at `/tmp/old153/Little-Light-v0.15.3`.

## Update, v0.42.0 (2026-12-30)

Branch **`audio-v0.42`** (from `refine-v0.41`). Audio Pack 03 merged append-only, all 167 clips candidates, nothing approved. See the v0.42.0 section of `docs/V0.36-GAMEPLAY.md`, `docs/VOICE-PICKUP.tsv`, `docs/V0.42-MISSION-REVIEW.md`. To approve clips after Mike has listened: add ids to `assets/audio/approved.json`, rebuild, run `tests/audio3.js` (its 'nothing from Pack 03 is approved' check will then need changing). New test: `tests/audio3.js`.


## Update: v0.44.0 (branch `polish-v0.44`)
Polish pass from ChatGPT's review of live v0.42.1: dry-land ramp camera, no see-through characters, signs fade out of the lens' way, sheep come to the rail to be stroked, animals turn to the child, stormy flood card with line-by-line text, tree shade and sun on dry land. Details in `docs/V0.36-GAMEPLAY.md`. Live Netlify is still v0.42.1; v0.43.0 (shorter chores) and v0.44.0 are only in the private candidate until Mike says to deploy.


## Update: v0.45.0 (branch `final-v0.45`)
Noah final polish: listening page by category with play-all and group marks; all 159 Pack 03 voices matched to current lines; goals read aloud when recorded; sheep come to the child's hand; story cards fade; art slot `assets/storybook/noah/cards/`; rainbow reveal reframed; family regrouped; more planting on dry land. Still needed from outside: recordings in `docs/V0.45-VOICE-PRIORITY.tsv`, the illustrated flood picture, Mike's approval of Pack 03, and a real phone/tablet pass.
