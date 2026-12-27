# Status

Build: **v0.13.2** on branch `v0.14-perf` (exterior world quality and performance; awaiting review by Mike and ChatGPT). M1 is not signed off; M2 not started.

Legend: **Verified** = implemented and passes its test · **Partial** = playable but short of the design · **Planned** = not started · **Blocked** = needs art or a decision.

## Noah's Valley missions

| ID | Mission | Status | What exists | What is missing |
|---|---|---|---|---|
| N01 | Meet Noah | Verified in test; not yet device-tested | Three route landmarks (junction, stream bridge, work yard), Noah's greeting and the Genesis premise, rope fetched from the other workbench in the yard (authored PickUp clip) and placed on Noah's bench, mission card, storybook page. Reload mid-mission keeps landmarks; a carried rope returns to where it was found | No voice acting; landmarks are toasts, not illustrated markers |
| N02 | Builder's Helper | Verified in test; not yet device-tested | Three unique bundles (`wood_01..03`) carried to the marked spot, then five boards from the benches into the door wall, then inspection with Noah. Authored CarryIdle / CarryWalk / Place clips. Reload never duplicates a bundle | Noah does not physically saw the bundles into boards (the boards appear on the benches) |
| N03 | A Place for Everyone | Blocked | Nothing | Ark interior art |
| N04 | Two by Two | Verified in test; not yet device-tested | Six animals with stable IDs (`N04-sheep-01/02`, `N04-goat-01/02`, `N04-deer-01/02`). Sheep follow clover; goats follow once petted but stop if you run; deer must be won by standing still and bolt if rushed. Each animal is counted only when it reaches the staging area by the ark itself; lost followers recover; reload never double-counts | Animals stage beside the ark and do not board (boarding needs the ark interior, N03). Escorting more than one species at once is possible but not required |
| N05 | Supplies for the Voyage | Planned | Nothing | Supply props, storage, gates |
| N06 | Safe Inside | Blocked | Nothing | Interior, rain, flooded exterior |
| N07 | Looking for Land | Blocked | Nothing | Interior, dove |
| N08 | The Rainbow Promise | Blocked | Nothing | Dry-land scene, Noah's family |

Eden, the Garden of Light hub and chapters 3 to 12: **Planned**.

## Systems

| System | Status | Notes |
|---|---|---|
| Movement, jump, run | Verified in headless test; walking confirmed by Mike on an iPhone at 60 fps | Jump is a hop in place; no climbing |
| Frame-rate independence | Verified in test | 6.48 / 6.48 / 6.45 / 6.44 m in 2 s at 15 / 30 / 60 / 120 fps |
| Camera with collision | Partial | Pulls in for ark, houses, tree leaves; no fade of the character when very close |
| Navigation and collision | Verified in test | Uses the art pack's navigation adapter |
| Followers | Verified in test | Walk the player's trail, hurry when behind, recover if lost |
| Environment | Corrected export integrated; rendered and inspected in headless test at five areas; **not yet seen on a real device** | One world file (the mobile export) is embedded for every device because the single-file play page has a 16 MB limit; the full-detail export is kept in `assets/world/source/` for the app build. Drawing load is up about 35 to 60 percent over v0.11.1 in test views because the valley's vegetation is now actually visible |
| Wind and river motion | Verified moving, roots fixed, pauses with the game, in test | Not judged on a real device |
| Missions | Partial | Stable IDs N01 / N02 / N04 and data tables for landmarks, bundles, staging spots and animals; completion rules are still functions in `game.js`, not the design's full event model |
| Interaction | Partial | One context action chosen by distance; no registry with stable IDs |
| Carrying | Verified in test and by screenshot | Authored PickUp, CarryIdle, CarryWalk, Place clips; the item rides between the two hand bones; no jumping with full hands; anything can be put down |
| Saving | Partial | One local save, versioned; v0.10 saves migrate (tested: finished and half-way saves); no profiles, no per-objective checkpoints |
| Storybook, map, journal | Verified in test | Pictures are photographs of the 3D world |
| Fireflies, little lights | Verified in test | 34 fireflies, 8 lights |
| Automatic graphics quality | Implemented, untested on a slow device | |
| Test mode | Verified in test | Tap the version label five times; ten jump points across N01, N02, N04 |
| Touch controls | Confirmed working by Mike on an iPhone (portrait) | iPad and landscape untested |
| Keyboard | Verified in test | |
| Game controller | Implemented, untested on real hardware | |
| Sound | Implemented, never heard | Synthesized effects, river and wind |
| Guided / Explorer modes, dialogue portraits, tiered hints, reduced motion, left-handed layout | Planned | |
| Offline / app-store packaging | Planned | three.js and fonts still load from CDNs |

## Real-device evidence so far

- iPhone (model not recorded), portrait, v0.8: 60 fps in the ark yard. Reported by Mike with a screenshot.
- Everything else was tested in a cloud browser with software rendering.

## Next

1. Integrate the M1 assets: explorer carry clips, goat and deer, measuring rope, wood bundles, mission anchors.
2. Bring N01, N02 and N04 up to the design and re-verify, including save and reload at each stage.
3. Split `game.js` into modules and move missions into data.

## M2 (branch `m2-noah-complete`) — started 27 Dec 2026, M2-A step 1 only

- Asset pack copied to `assets/m2/` unchanged. Pack validator: PASS (77 GLBs, 49 navigation anchor checks, mission references). Independent hash check against `asset-manifest.json`: 77 of 77 match, none missing.
- Nothing from the pack is loaded by the game yet. No interiors, missions N03/N05–N08, weather, family or birds are implemented.
- The contract says M2 branches from the *approved* M1 commit. M1 (v0.14-dev checkpoint 5be0a55) is not approved yet, so this branch will be moved onto the approved M1 commit before any game code is written on it.
