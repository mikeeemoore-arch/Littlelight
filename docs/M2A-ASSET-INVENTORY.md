# M2 asset inventory (v0.15, M2-A)

The pack is stored unchanged in `assets/m2/`. Its own validator passes (77 GLBs, 49 navigation anchor checks, mission references) and all 77 files match the SHA-256 values in `asset-manifest.json`.

**In v0.15: 20 of 77 files.** Everything else is stored for the later Noah missions and is neither loaded nor shipped. Nothing was replaced by a hand-made shape. Two things in the interior are not from the pack because the pack has no model for them: the round picture signs above the three stalls and the gold ring that marks the current target (both are flat markers, as used in the valley).

How they ship: static models are re-encoded with standard glTF quantisation (same triangles and colours, smaller files; `tools/quantize_m2.mjs`). The rigged character is shipped untouched. Graphics steps 0 and 1 load the full deck, steps 2 and 3 the pack's mobile deck. One deck is in memory at a time; the valley is not drawn while inside.

Layout contract used from `world/ark-layout.json`: deck bounds, floor height, wall height, 212 collision boxes, anchors (entry, exit, stairs, stall gates, fixtures, fixture stand points, helper), placements, gate hinges and open angle, lamp positions.

| File | Triangles | Size in pack | Status | Why not yet |
|---|---:|---:|---|---|
| `characters/full/dove.glb` | 2620 | 131 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/ham.glb` | 10948 | 424 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/ham_wife.glb` | 10268 | 398 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/japheth.glb` | 11808 | 455 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/japheth_wife.glb` | 10268 | 398 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/noahs_wife.glb` | 10268 | 398 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/raven.glb` | 2620 | 131 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/full/shem.glb` | 11808 | 455 KB | **in v0.15** as `char_shem` (455 KB shipped) |  |
| `characters/full/shem_wife.glb` | 10268 | 398 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/dove.glb` | 2488 | 125 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/ham.glb` | 5024 | 214 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/ham_wife.glb` | 5206 | 220 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/japheth.glb` | 5402 | 228 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/japheth_wife.glb` | 5206 | 220 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/noahs_wife.glb` | 5206 | 220 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/raven.glb` | 2488 | 125 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `characters/mobile/shem.glb` | 5402 | 228 KB | **in v0.15** as `char_shem_mobile` (228 KB shipped) |  |
| `characters/mobile/shem_wife.glb` | 5206 | 220 KB | stored, not loaded | family and birds appear in later missions; only the N03 helper (Shem) is loaded |
| `props/full/ark_miniature.glb` | 152 | 6 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/bedding_bundle.glb` | 156 | 12 KB | **in v0.15** as `prop_bedding_bundle` (6 KB shipped) |  |
| `props/full/bedding_mat.glb` | 297 | 20 KB | **in v0.15** as `prop_bedding_mat` (10 KB shipped) |  |
| `props/full/folded_blanket.glb` | 240 | 19 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/food_bin_empty.glb` | 108 | 9 KB | **in v0.15** as `prop_food_bin_empty` (5 KB shipped) |  |
| `props/full/food_bin_full.glb` | 848 | 29 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/fruit_basket.glb` | 1136 | 33 KB | **in v0.15** as `prop_fruit_basket` (19 KB shipped) |  |
| `props/full/gate.glb` | 104 | 7 KB | **in v0.15** as `prop_gate` (4 KB shipped) |  |
| `props/full/grain_bag.glb` | 224 | 6 KB | **in v0.15** as `prop_grain_bag` (4 KB shipped) |  |
| `props/full/lantern.glb` | 104 | 4 KB | **in v0.15** as `prop_lantern` (2 KB shipped) |  |
| `props/full/ledger.glb` | 186 | 6 KB | **in v0.15** as `prop_ledger` (4 KB shipped) |  |
| `props/full/loose_basket.glb` | 512 | 17 KB | **in v0.15** as `prop_loose_basket` (10 KB shipped) |  |
| `props/full/olive_branch.glb` | 84 | 4 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/planting_soil.glb` | 128 | 4 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/ramp_brace.glb` | 36 | 3 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/rope_coil.glb` | 1210 | 29 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/seedling.glb` | 84 | 4 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/supply_crate.glb` | 396 | 31 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/full/trough_empty.glb` | 108 | 9 KB | **in v0.15** as `prop_trough_empty` (5 KB shipped) |  |
| `props/full/trough_full.glb` | 120 | 10 KB | **in v0.15** as `prop_trough_full` (5 KB shipped) |  |
| `props/full/water_jug.glb` | 492 | 13 KB | **in v0.15** as `prop_water_jug` (8 KB shipped) |  |
| `props/full/waterline_gauge.glb` | 84 | 7 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `props/mobile/ark_miniature.glb` | 152 | 6 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/bedding_bundle.glb` | 120 | 9 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/bedding_mat.glb` | 126 | 9 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/folded_blanket.glb` | 240 | 19 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/food_bin_empty.glb` | 108 | 9 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/food_bin_full.glb` | 400 | 17 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/fruit_basket.glb` | 500 | 15 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/gate.glb` | 104 | 7 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/grain_bag.glb` | 176 | 5 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/lantern.glb` | 104 | 4 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/ledger.glb` | 186 | 6 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/loose_basket.glb` | 260 | 9 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/olive_branch.glb` | 84 | 4 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/planting_soil.glb` | 128 | 4 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/ramp_brace.glb` | 36 | 3 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/rope_coil.glb` | 810 | 20 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/seedling.glb` | 84 | 4 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/supply_crate.glb` | 396 | 31 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/trough_empty.glb` | 108 | 9 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/trough_full.glb` | 120 | 10 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/water_jug.glb` | 306 | 8 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `props/mobile/waterline_gauge.glb` | 84 | 7 KB | stored, not loaded | props are tiny; the full version serves every graphics step |
| `source/m1-hull-source.glb` | 64326 | 2287 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/ark_animals.glb` | 30700 | 2155 KB | **in v0.15** as `deck_animals` (812 KB shipped) |  |
| `world/ark_animals_mobile.glb` | 18365 | 1287 KB | **in v0.15** as `deck_animals_mobile` (390 KB shipped) |  |
| `world/ark_completed_roof.glb` | 6530 | 316 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/ark_completed_roof_mobile.glb` | 3266 | 159 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/ark_family.glb` | 35728 | 2223 KB | **in v0.15** as `deck_family` (854 KB shipped) |  |
| `world/ark_family_mobile.glb` | 23224 | 1431 KB | **in v0.15** as `deck_family_mobile` (460 KB shipped) |  |
| `world/ark_observation.glb` | 1260 | 91 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/ark_observation_mobile.glb` | 1260 | 91 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/ark_supplies.glb` | 55563 | 2921 KB | **in v0.15** as `deck_supplies` (1229 KB shipped) |  |
| `world/ark_supplies_mobile.glb` | 34579 | 1939 KB | **in v0.15** as `deck_supplies_mobile` (723 KB shipped) |  |
| `world/dry_land.glb` | 155780 | 4912 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/dry_land_mobile.glb` | 62655 | 1842 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/flood_sea.glb` | 12800 | 976 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
| `world/flood_sea_mobile.glb` | 3200 | 244 KB | stored, not loaded | later Noah missions (N05–N08), not M2-A |
