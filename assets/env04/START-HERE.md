# LITTLE LIGHT — VALLEY ENVIRONMENT 04
## One consolidated art handoff from Mike and ChatGPT

**Goal:** a beautiful, coherent playable opening that a child wants to explore. Do not build another chapter, change the story or add more objectives. We know Noah can work. Now make the existing opening look and feel polished. This ZIP supersedes the separate Nature 03 handoff for this visual pass. It contains Nature 03 plus **new mountains, terrain finish, river, sky, lighting and groundcover**. Do not install the old and new packages on top of one another.

**Current source:** Claude has the newest Noah branch. ChatGPT had the earlier v0.22 source/layout and Art Pack 02, not the current v0.27+ source. Files here are additive; no live game, source, mission, collision or save files were overwritten. Confirm the latest exact version and use that as the base. Preserve a rollback and the permanent stable playtest URL.

## 1. One unified visual target

Open reference/VALLEY-VISUAL-TARGET.png and reference/storybook-art-direction.webp for artistic intent. Then open review/staged-opening.png and review/staged-river.png: actual rendered new materials and meshes, not the game or finished concept. Older character and hull shown for scale; preview is a sparse staged demonstration, not a redesign or a placement file.

The design vocabulary:
- **Warm, inviting, tangible storybook landscape.** Rich natural olive and sage greens, warm sandstone, gentle terracotta earth, cool blue-green distance.
- **Composition before scatter.** Important route framed by a few memorable trees, irregular natural groupings and calm open spaces. Child and ark readable; no shrubs, rocks or tall grass in the walking line.
- **Depth, not flat hills.** Three physically modeled mountain ranges, intentionally cooler and paler with distance. New foreground foothills connect valley terrain to the horizon, with middle ridges and far mountains behind them.
- **Water feels alive.** Calm flowing river, subdued glints, narrow shore foam, reeds and lilies. No ocean waves, plastic cyan or glowing white stripes.
- **Ground feels continuous.** Subtle blended surface detail, irregular verges, low grass and stone, fine path grit. Avoid high-contrast visual noise and repeated flower carpets.
- **Lighting helps children see.** Consistent warm sunlight and cool bounce, gentle shadow, atmospheric distance, no dark or blown-out patches. No extra postprocessing or point light burden.

## 2. Complete inventory
| Category | Contents |
|---|---|
| Trees | 12 designs, hero/mobile: detailed branches and leaf-spray cutouts with bark texture |
| Shrubs | 8 designs, hero/mobile |
| Rocks | 12 designs, hero/mobile |
| Plants | 10 flower/fern/ground-plant designs, hero/mobile |
| Grass | 8 grass designs, hero/mobile: curved blades, woodland sedge, foxtails, seedgrass |
| Riverbank | 6 designs, hero/mobile: reeds, cattails, rushes, sedge, water lilies, damp grass mat |
| Mountains | 3 independent 360-degree ridge meshes, hero/mobile, 6 GLBs |
| Terrain | Tileable grass/path/bank albedo, optional normals, RGB detail, optional reference-layout macro/map mask |
| River | Animated opaque shader, ripple RGB, normal and fallback surface albedo |
| Sky and daylight | Seamless panorama, runtime fog and light settings |
| Integration | JS modules, verification scripts, sourced reference layout, staged renders |

Total **118 GLBs**, of which 84 are the intact Nature 03 assets. The new 34 are 28 groundcover assets plus 6 mountain meshes. manifest.json is complete file inventory with hashes. New visual design files are original procedural artwork. Prior game references remain subject to existing project rights.

## 3. Integration — stage internally, deliver ONE coherent candidate

Use one branch such as valley-environment-04. Do not create six unrelated playtest links, deploy to production mid-pass or rerun an old world generator over current work. Keep old assets/shaders in source control. Make each stage reversible on the same branch. Load large assets as served sidecars (do not inline 100+ GLBs as base64). Do not make a child wait for every optional hero and normal texture at start.

### A — Establish baseline and swap key visible nature
1. Capture spawn, first junction, forest edge, village, workshop, bridge/river, and ark approach at repeatable camera positions. Capture landscape and portrait. Record current asset/LOD path and save behavior.
2. nature/models/{hero,mobile}/{tree,bush,rock,plant}: replace the visible old tree/bush/rock meshes, not merely their arrangement. Preserve current placement transforms and collider IDs/sizes if compatible. Bounds match Art 02 full-model equivalents. Latest engine may use different placement or custom runtime shrubs; verify real current sizes. Use actual model names and manifest to map replacements. Keep old far trees; do not replace every original instance with hero models.
3. Near opening: spreading olive, broad oak or acacia, varied cypress group behind. Willow at water. Hero only for 2–4 foreground trees; mobile elsewhere near path; existing far forms beyond ~30m, with hysteresis. Test performance first. Hero rocks only for visible landmarks. No collider changes or invisible barriers.
4. Import foliage correctly: both mesh primitives, UVs, vertex colors, embedded texture, alphaMode MASK cutoff .4, doubleSided, correct sRGB and sampler. Do NOT send models through a converter that strips UVs/material assignments, turns cutouts into opaque rectangles, or merges bark and leaf into one untextured material. If using old three r147 lambert helper, preserve map, alphaTest and side. Share identical atlas/materials; alpha-tested shadow material if shadows enabled. Use separate instanced batches per primitive; for selected hero instances extract exact existing instance transform, render new group at that transform and suppress only old visual instance. Keep colliders. See nature/NATURE-DETAILS.md for original model details (this root document takes priority).

### B — Sculpted horizon + daylight
- Load environment/mountains/foothills-mobile.glb, middle-ridges-mobile.glb, far-mountains-mobile.glb at world origin, Y up, meters. No transform. These frame the whole valley. Foothills first ring is fitted to v0.22 rectangle x -125..125, z -100..100 and boundary heights. Middle/far extend beyond it; outer radius ~730m. Existing camera far was 900m.
- Verify latest bounds/edge profiles against tools/baseline-terrain-reference.json. If changed, **regenerate/refit foothills to current edge** (adapt generator; no generic scale or moving navigation). No visible seams, holes or peak intrusion into walkable map. Existing boundary remains unchanged; mountains scenic only, not walkable.
- Older source farSwap always forced old hills visible. Exclude hills entry (both full and far) from controller before hiding. Leave other far swaps alone. Do not add old hills underneath new hills. Mobile three layers 18,816 triangles total; hero three layers 65,184, reserved for high-quality inspection only. Start mobile everywhere. No distant castShadow.
- Load sky/daylight together. Runtime **updates existing** hemisphere and sun, not a duplicate light rig. Hide old ball clouds after panorama loads. Keep current quality-controlled shadows and camera-following sun target behavior. Older direction ~(-38,62,32). One sun/one hemisphere: warm sun intensity 1.38, hemisphere .94, fog density .00245 mobile/.00215 high. Tune color/exposure against real game; don't force global renderer tone mapping that changes all other scenes. Outdoor atmosphere must not affect interior/flood/dry-land scenes.

### C — Terrain and river
1. Maintain current gameplay ground geometry, collision surface, bridge and ramp, paths, gathering marks and anchors. Outside-playable elevation is newly modeled; **playable terrain heightfield is deliberately not regraded** because navigation and missions depend on it. Use existing playable hills/river geometry and road grade; shape visual verges with cover. If later terrain needs more playable hills, regrade in separate branch using the SAME heightfield for rendering, physics, anchors, props, roads/river; retest every path. No decorative ghost slopes over old physics.
2. Install terrain runtime on exact mapped terrain meshes including current LODs if applicable. Dispose/disable old installGroundDetail; update groundSwap/setGroundLite (or current equivalent) so it can't restore older detail on quality change. Retain live macro texture as path source: shader differentiates meadow/earth from current colors. Detail is tileable in meters; fades at 24–65m. **Optional** valley-macro-reference-layout.jpg only matches older reference roads/UVs. Verify alignment or keep existing macro. Original glTF U=(x+125)/250, V=(z+100)/200, JPEG top=north. Do not flip. Don't stack old ground noise shader. Optional normals not enabled by default.
3. environment/groundcover/{mobile,hero}/{grass,river}: replace a few near-path/riverbank prototypes, use instancing. Bounds match Art 02 full. Start mobile; do not add thousands of hero clumps. Near shore reeds/cattails and a few lilies at actual water surface, not submerged terrain. Keep crossings readable; preserve navigation.
4. **River:** existing geometry/current live placement.water.centerline retained; no displacement/change in water height. installRiver derives width/center from live data using compact RGBA8 texture (no float-texture dependency). Replaces old surface material, not layer above. Soft glints move downstream, broad teal center, subtle shallows, small foam; approximate sky reflection, opaque, no secondary render pass. Does not receive bridge shadows directly (intentional lower-cost compromise). Old vegetation wind stays. Do not apply to flood sea, ponds or later chapters. Hide only old reflection/glint objects, not reeds/bridge/lilies. Update from real-time loop dt when valley visible; pause where game pauses. Old opaque river material fallback if shader/device issues. Optional normal/still textures are fallback/illustration, not runtime requirements.
5. After each stage walk the opening, check clipping/snags and quest markers. Integrate all stages on SAME candidate before review.

## 4. Runtime wiring (adapt latest source; no blind search-and-replace)
Copy environment/ and selected nature/models/ to served assets. Include runtime/valley-environment-04.js after THREE. Exports globalThis.LLValley04. Exact function calls are in runtime/INTEGRATION-EXAMPLE.js. The source is unminified. Each module returns dispose/restore. Handle async errors by retaining working objects and report failed stage. Shader compile hook failures must be handled by current engine renderer/test harness (compile and inspect before approval); not guaranteed to reject install Promise. Do not restore old material accidentally when switching quality. Leave save version, storage key and URL origin unchanged.

## 5. Definition of a clean game: acceptance gates
- **Opening:** first 30 seconds show cohesive natural landscape, distinct silhouettes, visible ark; no duplicate old trees/opaque cards. No excessive visual clutter.
- **Walking:** joystick/camera feel stable, easy, predictable, smooth with two thumbs. Paths free of snag points. If opening feels like work, identify specific route or control problem, not more features.
- **Story:** no changes to storybook, voices, family dialogue, mission order or rewards. Keep fun and educational intent.
- **Graphics:** no edge seams, texture errors, old ball clouds, neon trees, overly noisy paths, shimmer, abrupt LOD switch or shadow instability. Check river bank/crossing and both orientations.
- **Real play:** 45–90 sec uninterrupted real-loop phone-like walking clip, not stepped frames. Matched before/after views at spawn, junction, forest edge, village, river/bridge, workshop, ark approach. Show tested version. Real Duo/iPhone Safari: check first-load time, frame pacing, long session, save close/reopen at same URL, comfort and child's first goal. Run existing suites and check quality levels and save migration in latest build.
- **Budget:** before/after payload, triangles, draw calls, textures, memory and frame time in equivalent views. Test minimal/lite with old far vegetation and cheap river fallback. Headless software graphics are relative evidence, not phone FPS. Don't claim device performance until measured.
- **Release:** return ONE dev candidate and short issue report. Do not replace permanent public playtest without Mike's review. No Eden or more Noah missions until opening feels excellent. If another visual pass is needed, first agree on the precise defect; don't produce redundant packs.

## 6. Verification / limits
- Nature 03: 84 structurally validated GLBs including alpha, embedded textures, normals, indices and same-size LODs.
- Environment 04: 34 additional validated GLBs, 12 decoded images. Groundcover LOD bounds match. Foothill mesh outside walkable rectangle.
- River lookup against 251 reference samples: max ~2 mm center, .33 mm width. Both terrain and river GLSL compiled/linked in standalone Mesa EGL/GLES with equivalent shader chunks. JS syntax passed. Local Chromium launch failed (missing executable), so direct browser/Three integration NOT tested. Scripts included.
- Staged opening and river renders use actual models/materials on older terrain with older hull/child for scale. Not game screenshots. Blender water uses still texture rather than animated GLSL. Staging is sparse, latest game placements richer. Use as material/geometry reference, not finished art claim.
- No gameplay, latest source compatibility, real phone performance or child playtest verified here. Buildings, ark interior, character models, camera/control behavior, playable heightfield not replaced. Keep those from current build.
- Regenerate only in controlled source branch: Python 3, NumPy, Pillow; python tools/build_environment.py, python tools/build_groundcover.py, python tools/verify_environment.py. Nature generator in own subfolder. Optional Blender preview script expects root path and optional older project path. node tools/test-runtime.mjs; python tools/test_gles.py; python tools/test_webgl.py requires local installed Chromium + Playwright.
