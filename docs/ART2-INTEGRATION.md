# Ark Interior Art Pack 02 — integration inventory and measurements (build v0.15.2-art, 27 Dec 2026)

Branch `ark-art-v2`, from v0.15.1 (commit 5cb2ef4). **Awaiting review.** Audio is not merged. M2-B is not started.

The pack is stored unchanged in `assets/ark-art-v2/` (46 GLBs; all 46 match the SHA-256 values in its manifest). The original M2 pack in `assets/m2/` is untouched, and the pack's reference copy of `ark-layout.json` is byte-identical to the one already in use.

## What was replaced
- The six deck models (animals, supplies, family; full and mobile) now come from this pack.
- Eleven props already in the game now come from this pack: bedding bundle, bedding mat, empty trough, full trough, empty food bin, gate, lantern, grain bag, fruit basket, water jug, loose basket. The ledger and Shem still come from the M2 pack (`prop_ledger`, `char_shem`, `char_shem_mobile`).
- The stairs and floor hatches I assembled in v0.15.1 from beams are replaced by the pack's own `portal_steps` and `portal_hatch` at the same places, with the same solid footprint and the same gold-button-and-fade way through. They are still not climbed. The way in on the ark's top deck uses `portal_hatch` too.
- The furnishing I scattered on the supplies and family decks in v0.15.1 is removed: the new decks carry their own.
- The four M2 props that only served those two things (`ramp_brace`, `supply_crate`, `rope_coil`, `folded_blanket`) are no longer shipped.

## Collision
All 212 original boxes are unchanged. The pack's 28 extra boxes (12 supplies, 16 family, none on the animal deck) are appended at build time with unique IDs. No anchor, gate, pickup, fixture or portal was moved.

## Lighting and materials
The pack's tested baseline is used as given for all three decks: background and haze `0x806f5b` from 24 to 78 m, hemisphere `0xfff1df / 0x9a8f80` at 1.02, ambient `0xf2eee5` at 0.32, the four nearest lamps `0xffd5a0` at 1.15, range 17, decay 1.35. The v0.15.1 per-deck tints, six-lamp setting and vertex-colour "wood variation" are switched off for these decks (the textures do that job properly now). Each lamp still has a small glow.
The converted material keeps the wood texture, vertex colours, both faces and repeat wrapping. When a deck is left, its geometry, materials and texture are disposed and removed from the material cache.

## Shipping form
The decks pass through the same standard quantiser as before. It leaves the repeating texture coordinates as they are (it reports skipping them because they run outside 0–1) and keeps the embedded texture and its repeat sampler; the result was checked by eye on all three decks.

| Graphics step | Deck file | Size fetched | Fetch + build time here |
|---|---|---:|---:|
| 0 | `deck_animals.json` | 1,578 KB | 4506 ms |
| 0 | `deck_supplies.json` | 2,166 KB | 3362 ms |
| 0 | `deck_family.json` | 1,206 KB | 1749 ms |
| 3 | `deck_animals_mobile.json` | 1,237 KB | 1318 ms |
| 3 | `deck_supplies_mobile.json` | 1,655 KB | 1311 ms |
| 3 | `deck_family_mobile.json` | 1,010 KB | 702 ms |

Whole interior fetched in one visit to all three decks: 5,714 KB at step 0, 4,365 KB at step 3 (was about 3,300 / 2,200 KB with the old decks).

## Measurements
Counts from the game's own renderer statistics. **No frame rates:** this workspace has no graphics chip. Triangles are the most seen when turning through twelve directions at each spot.

| Graphics step | Where | Triangles (most seen, 12 directions) | Draw calls | Geometries in memory | Textures in memory |
|---|---|---:|---:|---:|---:|
| 0 | valley, on the ark top deck | 485,277 | 466 | 197 | 13 |
| 0 | animals deck at 0,2.4 | 54,060 | 50 | 236 | 22 |
| 0 | animals deck at -26,0 | 64,656 | 69 | 236 | 22 |
| 0 | animals deck at 30,-1 | 65,572 | 70 | 236 | 22 |
| 0 | supplies deck at 0,2.4 | 68,976 | 48 | 240 | 19 |
| 0 | supplies deck at -26,0 | 93,856 | 64 | 240 | 19 |
| 0 | supplies deck at 30,-1 | 94,844 | 65 | 240 | 19 |
| 0 | family deck at 0,2.4 | 51,840 | 42 | 240 | 19 |
| 0 | family deck at -26,0 | 68,270 | 57 | 240 | 19 |
| 0 | family deck at 30,-1 | 69,258 | 58 | 240 | 19 |
| 3 | valley, on the ark top deck | 274,575 | 293 | 178 | 11 |
| 3 | animals deck at 0,2.4 | 41,129 | 50 | 217 | 20 |
| 3 | animals deck at -26,0 | 49,501 | 69 | 217 | 20 |
| 3 | animals deck at 30,-1 | 50,329 | 70 | 217 | 20 |
| 3 | supplies deck at 0,2.4 | 51,537 | 48 | 221 | 17 |
| 3 | supplies deck at -26,0 | 67,565 | 64 | 221 | 17 |
| 3 | supplies deck at 30,-1 | 68,465 | 65 | 221 | 17 |
| 3 | family deck at 0,2.4 | 39,170 | 42 | 221 | 17 |
| 3 | family deck at -26,0 | 50,436 | 57 | 221 | 17 |
| 3 | family deck at 30,-1 | 51,336 | 58 | 221 | 17 |

For comparison the v0.15.0 animal deck drew about 48,000 triangles (full) and 32,000 (mobile). The new supplies deck is the heaviest at about 95,000 (full) and 68,000 (mobile), still roughly a fifth of the valley seen from the ark. Texture count returns to its starting value after twenty deck changes including changes of graphics step (`tests/n03.js`).

## Every file in the pack
| File | Triangles | Size in pack | Status | Why not |
|---|---:|---:|---|---|
| `extras/full/family_bed.glb` | 1452 | 48 KB | stored, not shipped | optional furnishing piece; the decks already carry beds, shelves, rugs and lamps, so no copies are placed |
| `extras/full/portal_door.glb` | 96 | 8 KB | stored, not shipped | optional furnishing piece; the decks already carry beds, shelves, rugs and lamps, so no copies are placed |
| `extras/full/portal_hatch.glb` | 156 | 13 KB | **in this build** as `extra_portal_hatch` (7 KB shipped) |  |
| `extras/full/portal_steps.glb` | 204 | 16 KB | **in this build** as `extra_portal_steps` (8 KB shipped) |  |
| `extras/full/supply_shelf.glb` | 288 | 23 KB | stored, not shipped | optional furnishing piece; the decks already carry beds, shelves, rugs and lamps, so no copies are placed |
| `extras/full/wall_lantern.glb` | 280 | 8 KB | stored, not shipped | optional furnishing piece; the decks already carry beds, shelves, rugs and lamps, so no copies are placed |
| `extras/full/woven_rug.glb` | 240 | 19 KB | stored, not shipped | optional furnishing piece; the decks already carry beds, shelves, rugs and lamps, so no copies are placed |
| `extras/mobile/family_bed.glb` | 772 | 31 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/portal_door.glb` | 96 | 8 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/portal_hatch.glb` | 156 | 13 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/portal_steps.glb` | 204 | 16 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/supply_shelf.glb` | 288 | 23 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/wall_lantern.glb` | 280 | 8 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `extras/mobile/woven_rug.glb` | 240 | 19 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/full/bedding_bundle.glb` | 188 | 10 KB | **in this build** as `prop_bedding_bundle` (6 KB shipped) |  |
| `props/full/bedding_mat.glb` | 236 | 19 KB | **in this build** as `prop_bedding_mat` (10 KB shipped) |  |
| `props/full/food_bin_empty.glb` | 108 | 9 KB | **in this build** as `prop_food_bin_empty` (5 KB shipped) |  |
| `props/full/food_bin_full.glb` | 720 | 26 KB | stored, not shipped | future prop (N06); not shipped yet, as instructed |
| `props/full/fruit_basket.glb` | 1194 | 30 KB | **in this build** as `prop_fruit_basket` (18 KB shipped) |  |
| `props/full/gate.glb` | 496 | 17 KB | **in this build** as `prop_gate` (10 KB shipped) |  |
| `props/full/grain_bag.glb` | 396 | 10 KB | **in this build** as `prop_grain_bag` (6 KB shipped) |  |
| `props/full/lantern.glb` | 280 | 8 KB | **in this build** as `prop_lantern` (5 KB shipped) |  |
| `props/full/loose_basket.glb` | 714 | 18 KB | **in this build** as `prop_loose_basket` (11 KB shipped) |  |
| `props/full/supply_crate.glb` | 204 | 16 KB | stored, not shipped | already part of the new decks' own cargo; not scattered again |
| `props/full/trough_empty.glb` | 156 | 13 KB | **in this build** as `prop_trough_empty` (7 KB shipped) |  |
| `props/full/trough_full.glb` | 204 | 16 KB | **in this build** as `prop_trough_full` (8 KB shipped) |  |
| `props/full/water_jug.glb` | 500 | 13 KB | **in this build** as `prop_water_jug` (8 KB shipped) |  |
| `props/mobile/bedding_bundle.glb` | 152 | 8 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/bedding_mat.glb` | 124 | 10 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/food_bin_empty.glb` | 108 | 9 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/food_bin_full.glb` | 408 | 17 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/fruit_basket.glb` | 627 | 16 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/gate.glb` | 496 | 17 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/grain_bag.glb` | 252 | 7 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/lantern.glb` | 280 | 8 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/loose_basket.glb` | 387 | 10 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/supply_crate.glb` | 204 | 16 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/trough_empty.glb` | 156 | 13 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/trough_full.glb` | 204 | 16 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `props/mobile/water_jug.glb` | 340 | 9 KB | stored, not shipped | mobile variant kept for later per-step switching; the full version is tiny and serves every step |
| `world/ark_animals.glb` | 39234 | 2671 KB | **in this build** as `deck_animals` (1183 KB shipped) |  |
| `world/ark_animals_mobile.glb` | 30397 | 2129 KB | **in this build** as `deck_animals_mobile` (928 KB shipped) |  |
| `world/ark_family.glb` | 57588 | 2710 KB | **in this build** as `deck_family` (904 KB shipped) |  |
| `world/ark_family_mobile.glb` | 39666 | 2210 KB | **in this build** as `deck_family_mobile` (757 KB shipped) |  |
| `world/ark_supplies.glb` | 78712 | 3354 KB | **in this build** as `deck_supplies` (1624 KB shipped) |  |
| `world/ark_supplies_mobile.glb` | 52333 | 2663 KB | **in this build** as `deck_supplies_mobile` (1241 KB shipped) |  |
