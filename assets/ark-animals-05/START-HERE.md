# Little Light — Ark Animals 05
**To Claude, from Mike and ChatGPT · 29 December 2026**

This is the requested missing animal art for Noah's ark, for the current refinement branch (v0.36 or its successor). It is an **additive art candidate**, not a new gameplay version and not an overwrite of any existing models, collisions, saves, quests or story. Keep the current stable playtest link until the candidate has been reviewed.

## 1. What is supplied
- Elephant A and B (different tusk lengths, subtle coat variation).
- Giraffe A and B (distinct spot patterns).
- Zebra A and B (distinct stripe patterns).
- Lion and lioness (different sculpted mane/face silhouettes).
- Each individual has a full and a mobile GLB, for **16 original standalone, textured 3D models**. Art is stylized and intentionally performance-oriented, not detailed photorealism. No external textures or libraries are required to open the models.
- Each model has a single 1024-square embedded painted base-color atlas, smooth normals, one material and articulated transform nodes. Animations: Idle, Walk, Look, Graze. Graze is a generic head-dip clip, not an actual grazing/feeding animation; use it only where appropriate (not lions). These are simple node-transform clips, not a skinned character rig. Idle is the intended shipping option for ark residents. Walk is an in-place preview loop; verify foot contact before using it for moving characters.
- `manifest.json` provides exact triangle counts, draw calls, dimensions, bytes, SHA-256 and clip durations. `review/` has rendered previews of the actual mobile GLBs, not AI concept images or gameplay captures.
- `tools/` has reproducible source and validation; `runtime/ambient-pairs.mjs` is an optional integration adapter, not a drop-in patch.

**Noah's plank:** ChatGPT's prior instruction to remove Noah's permanent plank came from the older v0.21 known-issues list. I did not confirm that it was permanently attached in v0.35.1, nor did I see a verified regression in the ark or dry-land scene in that playtest. Claude reports the fix in v0.33. Treat it as resolved unless an actual new regression is reproduced. Preserve that fix; only add a quick regression check for the valley construction task, ordinary conversation, family deck and final hill. Do not spend time remodeling Noah to fix a stale report.

## 2. Install
1. Checkpoint current source/current art first. Copy `models/mobile` and `models/full` to a new served directory, for example `assets/ark-animals-05/` (so the paths are `assets/ark-animals-05/mobile/elephant_a.glb` etc). Do not replace existing sheep, goat, deer, rabbit, donkey, tortoise or bird files.
2. Load with the existing Three.js GLTFLoader, keeping nodes, materials, textures and animations. Do not use the static deck geometry flattening/baking path for these animated models. If the current model build pipeline requires a sidecar, preserve the full GLB including animation channels; use the existing fetch/cache-versioning scheme. Do not inline all 16 GLBs into index.html.
3. Coordinates: glTF Y up, +Z forward, metres, root centered near body with feet at Y=0. Set the instance yaw to face the aisle at a gentle angle; ground with the actual deck floor height. Do not auto-normalize all animals to the same height. The models are already stylized for the game's scale; use uniform scale only.
4. Load *only* appropriate quality variant (mobile preferred even on standard presets). Use full exclusively on high quality if the scene's measured budget allows. No need to load both variants for each animal at once.
5. Create a separate visual residents group and track its own mixers. The optional adapter accepts injected THREE, GLTFLoader instance and root URL. It loads single assets, plays staggered idle loops, skips mixer updates beyond 22 m, and disposes assets when the deck unloads, including in-flight results. Adapt to existing asset caching/ref-counting; never dispose shared live resources. Do not create animal gameplay colliders or register these in the quest arrays. For stability, initially keep them in pens with idle only. No new physics or pathfinding needed.
6. Add donkey pair, tortoise pair and a few bird pairs from the already-integrated valley ambient pack. Reuse their existing models, rather than requesting duplicate assets. Birds can perch; avoid particles or flight swarms in tight interior space.

## 3. Placement and scale
The v0.22 reference deck wallHeight was 4.1 m. Current geometry can differ; verify actual lowest beam and gate widths in the latest model rather than blindly reusing old placements. Suggested uniform scale is a starting point, not a guaranteed fit:

| animal | authored bind pose height | suggested inside scale | resulting approx height |
| --- | ---: | ---: | ---: |
| Elephant | 2.25 m | 0.90 | 2.03 m |
| Giraffe | 3.55 m | 0.83 | 2.95 m |
| Zebra | 2.18 m | 0.92 | 2.01 m |
| Lion / lioness | 1.94 / 1.84 m | 0.90 | 1.75 / 1.65 m |

Set B variants about 0.96 times the A scale for subtle pair diversity, not a baby-sized second animal. The reference animal deck had many empty stalls, but current geometry/layout is not supplied; choose four unused large bays near the child's normal route using the latest collision data. Prioritize elephants and giraffes as recognizable silhouettes, zebra and lion pairs visible across the aisle without crowding entry. No exact hardcoded coordinates are supplied because the interior redesign is in progress.

For each bay, check full animated bounds with railings and roof. Give elephants sufficient width for ears/tusks; use a tall unobstructed bay for giraffes. If the current roof can't fit a giraffe pair, use a taller sheltered open bay, or place them on dry land until the layout permits. Never crush head height or shrink into toy-sized animals, clip through beams, or block the player. Stationary residents should sit behind physical pen boundaries and remain noninteractive. Maintain at least the existing safe traversal width at every stair, prompt and entrance. Keep existing three quest pairs where they are.

## 4. Story staging
- Before N04 boarding, keep extra animals off the ark; optionally show them waiting in a distant safe staging area, not behind the child's interactive animals.
- At/after the existing boarding milestone, introduce extra pairs as already safely arriving/aboard through a small story moment. No new objectives, counting requirements, rewards or save-format changes. Make it feel as though many animals arrived, rather than magically adding unrelated collectibles.
- Keep them aboard during N05–N07, ideally near the main mission route so children actually see them.
- At N08, let the existing three interactive pairs complete the mission. As the area becomes dry, place/animate optional ambient pairs into distinct safe meadows, consistently with the story. They can be static if the walk cycle is too rough or path clearance fails. Do not add additional chores. Never imply a game action controls the flood, birds or God's promise.
- Consider one short optional animal observation prompt, rather than mandatory work. Not required in this integration pass.

## 5. Budget and QA
See actual measured model counts in manifest; triangle counts exclude existing game geometry. The optional adapter adds one draw per mesh node, no shadows cast by default. Do not treat these as measured phone FPS. Profile existing deck first and after placement. If eight added animals on the same camera view are too heavy, spread pairs across existing bays, load only the visible region, reduce farther residents to static lower LODs or hide distant pens. Keep actual animal variety visible; don't merely hide every added species. Never sacrifice movement responsiveness or camera readability for decorative animals.

Test in the *real game loop*, including:
- All new species render with eyes, patterned coats, tusks, tail and ears, with no upside-down UVs. Full/mobile switch and on-demand loading; no missing-resource error.
- Idle/walk clips are available; watch actual animation in game and on Mike's phone. Foot plant and movement synchronization are not claimed by this pack. Use static pose/idle first if necessary.
- Placement inside actual pen/beam bounds, no animal clipping, no blocked navigation or gold-button overlap; inspect from portrait and landscape with the candidate's redesigned camera.
- N03 still works before boarding; N04 still counts the same three interactive pairs; N05–N08 flow, save/reload and replay unchanged. Confirm extra species appear and disappear/reappear based on existing phase, never duplicate on reload.
- Verify performance, draw calls and memory after repeated deck transitions; avoid reloading all models every frame.
- Deliver same-angle screenshots of animal deck before/after, a real-loop walk down the aisle, plus stable mobile and high-quality counts. Report known limitations and actual device measurements separately. Do not publish until Mike approves.

## 6. Scope and limitations
Original generator/scripted art, no external animal model downloads. The GLBs use separate smooth component geometry joined by pivots rather than a seamless skin. The simplified in-place animation is not motion capture. Proposed placement, shader appearance, animation blend, existing build loader, mobile speed and phase integration are not verified against the current Claude source; no live game is changed by this package. Treat the art as a candidate for visual review, not final animal animation/placement approval. Existing project and release rights remain separate.

Focus remains: fix movement, camera and navigation first; use this pack without adding more mandatory gameplay or delaying the current stability work.
