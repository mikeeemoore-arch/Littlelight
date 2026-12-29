# Overnight run log (brief: docs/OVERNIGHT-BRIEF.md, received 2026-12-28 22:40 PT)

Rules I am holding myself to: finish and test each stage before the next; playtest addresses stay on v0.27.0; one candidate at the end; no Eden, no new missions; nothing claimed that was not run.

| Stage | Status | Version / notes |
|---|---|---|
| v0.30 valley-wide Nature 03 | done | docs/V0.30-VALLEY-NATURE.md |
| 1 Finish the valley | done for this pass (v0.31) | Nature 03 valley-wide with far tier; Environment 04; firm wavering path edges everywhere; grounding skirts round buildings, fences, props; flower fields thinned by about a third. Not done: village houses' far models are still plain blocks; fences and workshop models unchanged |
| 2 Movement and camera | partly (v0.31) | Forgiving steering round trees, rocks and corners with a test (tests/assist.js: without it the child stops dead at all three). Movement/camera work from v0.24–v0.25 kept. Not done: foot sliding still about 1.25x at normal pace (needs longer-stride walk/run art); interior camera not revisited |
| 3 Opening five minutes | started (v0.32) | First-start opening view: camera opens high over the valley and settles behind the child in about 4 s. Mission flow, hints and narration unchanged |
| 4 Ark exterior | partly (v0.33) | Animation Pack 01 clips for the child and Noah now load as sidecars (11 and 10 clips, rig-checked). Noah hammers at the frame, carries the plank in a carry pose only on the way there, sets it down when the child comes, gestures while talking, and cheers with the child when a task is finished. Not done: ramp/entrance, boarding moment, animal clips from the pack |
| 5 Ark interior | partly (v0.34) | Steering help now works inside the ark (a straight push from the doorway to Shem used to stop dead at the stair foot); a person standing at the lens is left out of the picture; the mission-complete banner now clears by itself inside the ark (it used to stay over the middle of the screen until tapped: found by filming a full play-through). Not done: more animals, lighting pass, family introductions |
| 6 Missions review | pending | |
| 7 Storybook and presentation | pending | |
| 8 Flood, birds, rainbow | pending | |
| 9 Performance, saving | partly (v0.30–v0.32) | Per-cell batching, lowest-quality fallback, warmed-up cost table (docs/V0.30-VALLEY-NATURE.md). Grown-ups page: backup code and restore, with a 9-check test (tests/backup.js). Not done: Safari persistence cannot be investigated without the device |
| 10 Delivery | pending | |

## Working notes for resuming
- Branch: nature-valley-v0.30 → continue on `overnight` branch. Build: `python3 tools/build.py` (never world_gen.py). Syntax check after build. Full tests: `bash /tmp/runall.sh` (recreate from tests/ if /tmp is gone: m1, n03, voyage, voyage-real, touch, audio, camsteer, update <old153 dist> dist/index.html, lod, tour gq0/gq3).
- Screens: tools/top.js (stopped loop; call L.n3Update a few times before L.render), tools/film2.js (stepped walk film), tools/shot.js (running loop).
- Never put a `//` comment in the middle of a one-line statement: it swallows the rest of the line. Use /* */.
- Candidate artifact: slug b75fa1cb-0bfc-489b-b52f-dd6636b4e254 (private). Playtest: Netlify site 09baa79c-…, public artifact 9c230bb8-… — both v0.27.0, do not touch.

## Checkpoints
- v0.32.0 → candidate artifact version 1798529612-3553.
- v0.33.0: full suite passes (M1 82, N03 82, voyage 152, real 18, touch 22, audio 64, camsteer 34, update 7, lod 6, assist 4, backup 9, tour gq0/gq3). The run was split by a worker restart after `update`; lod, assist, backup and both tours were run again afterwards.
- v0.34.0: full suite passes, including the new tests/inside.js (4).
- v0.35.0: full suite passes (M1 82, N03 82, voyage 152, real 18, touch 22, audio 64, camsteer 34, update 7, lod 6, assist 4, backup 9, inside 4, tours clean). Camera lift over banks and near-lens cut. Summary for Mike: docs/V0.35-OVERNIGHT.md.
- v0.35.1 → candidate artifact version 1798539078-1d06. Deliverables: Little-Light-v0.35-gameplay.mp4, Little-Light-v0.35-before-after.jpg, Little-Light-v0.35.1-source-and-assets.zip. Netlify and the public link left at v0.27.0.
- 2026-12-29: on Mike's request v0.35.1 put live: Netlify deploy 6b33e5f6714d739afe456f79 and public artifact version 1798563378-1600. Rollback: v0.27.0 = artifact version 1798520503-05df, branch refine-v0.27.
