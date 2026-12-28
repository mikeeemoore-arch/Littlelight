# Claude: Ark Interior Art Pack 02 — integration gate
**Wait until the v0.15.1 stabilization fixes pass before integrating.** Keep audio-pack-01 separate until reviewed and merge deliberately after the art checkpoint. Do NOT start M2-B/animal boarding, N05–08, Eden, new UI, or rewrite systems.

## 1. Import into a new art checkpoint branch
Branch from the approved v0.15.1 commit. Copy this pack under `assets/ark-art-v2/`. Preserve assets/m2 exactly as previously imported. Do not modify the original asset manifest; there is a separate manifest here.

In tools/m2_assets.py (and modular build equivalents), point these existing runtime keys at the new art:
- deck_animals → world/ark_animals.glb, deck_animals_mobile → world/ark_animals_mobile.glb
- deck_supplies → world/ark_supplies.glb, deck_supplies_mobile → world/ark_supplies_mobile.glb
- deck_family → world/ark_family.glb, deck_family_mobile → world/ark_family_mobile.glb
- For already shipped keys prop_bedding_bundle, prop_bedding_mat, prop_trough_empty, prop_trough_full, prop_food_bin_empty, prop_gate, prop_lantern, prop_grain_bag, prop_fruit_basket, prop_water_jug, prop_loose_basket: select this pack's props/full/<id>.glb (mobile versions included for future optional per-tier switching). Leave ledger and anything not in this pack pointing to original M2. Do not ship unused future props yet.
- Preserve all current character, animation, mission, save, phase, exterior and audio assets.
- Keep the existing lazy per-deck loads and culling. New deck GLBs have full embedded textures, materials, named ceiling groups, zone meshes, and *_lamps_* nodes. No external texture URLs. Run existing quantizer if available, verify UV repeat and materials after conversion. UVs repeat outside 0–1 intentionally; preserve sampler repeat. If quantization breaks the textured result, ship raw GLBs first and optimize separately; don't strip texture coordinates.
- Preserve original M2 layout (world/ark-layout.json here is reference only). Append entries from world/art-colliders.json to matching deck collider arrays, keeping IDs unique and all original entries unchanged. These cover only new supply stacks and family linen/room dividers. They are the same for both detail levels. Do not move any N03 fixture, gate, pickup, family NPC, portal, or future N05 storage anchors. Original gate pivot is (0,0,0), +X extends 2.08m from hinge.
- For the art model root, use the same origin as before, Y up, scale 1. Do NOT scatter copies of static pieces already baked into the decks. Dynamic mission props and gates stay independent.
- The prop bundle now has a smaller plausible hand-sized geometry; keep carry scale from the stabilized branch (adjust ONLY visual clone if needed; never scale placed/pickup geometry or change interaction radius).

## 2. Lighting & texture (required)
These were the **actual** local preview settings, using the game's current lin() helper:
```js
const bg=lin(0x806f5b);
inScene.background=bg;
inScene.fog=new THREE.Fog(bg,24,78);
inScene.add(new THREE.HemisphereLight(lin(0xfff1df),lin(0x9a8f80),1.02));
inScene.add(new THREE.AmbientLight(lin(0xf2eee5),.32));
// existing pool of four nearest lamps; no extra point lights
new THREE.PointLight(lin(0xffd5a0),1.15,17,1.35)
```
Treat them as a tested baseline, not sacred numbers. Preserve the existing 4-light cap. Do not apply the old intense orange tint or black distance fog. MeshLambertMaterial conversion must retain map, vertexColors, double-sided material, UVs, and repeat sampler. Only *_lamps_* flame nodes are unlit — all lamp bases are in detail meshes. Explicitly dispose deck-owned texture maps, materials and geometries when dropping a deck and remove stale entries from lambertCache; do not dispose shared character/prop maps or inLampMat. Test twelve+ deck transitions including textured decks and changing graphics levels, look at renderer.info.memory.textures and geometries.

## 3. Actual portal architecture (optional pieces, controlled scope)
extras/full and extras/mobile include separate portal_door (2.2m opening), portal_steps (nine 0.205m risers), portal_hatch, family_bed, supply_shelf, woven_rug and wall_lantern. These are real 3D models, not a full stairs navigation implementation and not baked into the decks. Keep the approved v0.15.1 scene transition logic. If proper portal geometry is already implemented in that branch, reuse it; do not duplicate it. Otherwise place the decorative frames at approved portals with matched collision boxes, visual orientation and unobstructed trigger landing. Steps/hatch must only go into correctly constructed stair vestibules with matching physical navigation or a scene-transition threshold; don't lay them over the current flat collision floor or make false climbable stairs. Leave optional modules uninstalled if integration would require new mechanics. Keep interaction prompts at the real entry point.

## 4. Art acceptance
- Each deck distinguishable immediately: animal pens and care supplies, cargo/shelves, family textile alcoves and eating area.
- Walk through every existing objective and room. Correct gates physically clear. No new stacks block main aisle, camera, spawn, pickup or storage socket. No duplicate popups. No clipping while carrying.
- Materials: check grain, varied plank seams, cloth and muted clay colors. No missing maps, flat orange wash, bright sign sprites covering player, black tunnel, or floating art.
- Check full/low mobile versions; the full supplies deck has more art triangles so track actual visible render triangles and device performance; don't assume a desktop renderer measures phone fps.
- Rerun M1, N03, gfx/LOD, saved-game migration, isolated fetch failure, touch, deck camera & collision, texture memory, and real phone playtest. Verify visual previews at full and minimum quality, not just test counters.
- Return source ZIP, screenshot or recording on all three decks, and actual measured stats. **Stop and wait for approval before M2-B.**

This package addresses art only; v0.15.1 bug fixes and the audio branch remain separate. Do not claim that the new visuals fix unrelated logic, audio quality, or memory without testing.
