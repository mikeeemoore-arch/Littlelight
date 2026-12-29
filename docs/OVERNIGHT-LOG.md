# Overnight run log (brief: docs/OVERNIGHT-BRIEF.md, received 2026-12-28 22:40 PT)

Rules I am holding myself to: finish and test each stage before the next; playtest addresses stay on v0.27.0; one candidate at the end; no Eden, no new missions; nothing claimed that was not run.

| Stage | Status | Version / notes |
|---|---|---|
| v0.30 valley-wide Nature 03 | done | docs/V0.30-VALLEY-NATURE.md |
| 1 Finish the valley | in progress | path edges valley-wide, village/workshop grounding, repetition |
| 2 Movement and camera | pending | |
| 3 Opening five minutes | pending | |
| 4 Ark exterior | pending | |
| 5 Ark interior | pending | |
| 6 Missions review | pending | |
| 7 Storybook and presentation | pending | |
| 8 Flood, birds, rainbow | pending | |
| 9 Performance, saving | pending | |
| 10 Delivery | pending | |

## Working notes for resuming
- Branch: nature-valley-v0.30 → continue on `overnight` branch. Build: `python3 tools/build.py` (never world_gen.py). Syntax check after build. Full tests: `bash /tmp/runall.sh` (recreate from tests/ if /tmp is gone: m1, n03, voyage, voyage-real, touch, audio, camsteer, update <old153 dist> dist/index.html, lod, tour gq0/gq3).
- Screens: tools/top.js (stopped loop; call L.n3Update a few times before L.render), tools/film2.js (stepped walk film), tools/shot.js (running loop).
- Never put a `//` comment in the middle of a one-line statement: it swallows the rest of the line. Use /* */.
- Candidate artifact: slug b75fa1cb-0bfc-489b-b52f-dd6636b4e254 (private). Playtest: Netlify site 09baa79c-…, public artifact 9c230bb8-… — both v0.27.0, do not touch.
