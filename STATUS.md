# Status

Build: **v0.14.1** on branch `v0.14.1` (M1 stabilisation: N01, N02, N04 gameplay). **Awaiting Mike's hands-on approval on a real device.** M1 is not signed off. M2 is not started in the game: the M2 asset pack sits unloaded on its own branch `m2-noah-complete` and nothing from it is imported or activated here.

Fallbacks kept untouched: **v0.13.2** (`baseline/v0.13.2-performance`, also the public "Little Light" page) and the **v0.14 checkpoint** (`checkpoint/v0.14-dev-2026-12-27`, commit 5be0a55).

All test results below come from headless Chrome with software rendering. v0.14 gameplay has not yet been played by a person or on a phone. The narration is still the browser voice; replacement narration is being produced by ChatGPT and is not part of this build.

Legend: **Verified** = implemented and passes its test · **Partial** = playable but short of the design · **Planned** = not started · **Blocked** = needs art or a decision.

## Noah's Valley missions

| ID | Mission | Status | What exists | What is missing |
|---|---|---|---|---|
| N01 | Meet Noah | Verified in test; not yet hands-on or device-tested | Pick clover and feed a lamb (first accomplishment in seconds), three route landmarks, choice conversation with Noah (Why? / How big? / Can I help?) with a two-person camera, rope fetched from the other workbench, measuring activity at Noah's bench. Hints on tapping the goal; "Later" leaves the activity without losing anything. | Mike's playtest; final narration audio |
| N02 | Builder's Helper | Verified in test; not yet hands-on or device-tested | Three unique bundles (`wood_01..03`), then five boards with different steps (measure, saw, carry, fit, hammer pegs), inspection with Noah, then the wall moves onto the ark. Wall-on-ark is saved at the inspection itself and survives leaving at any moment. | Mike's playtest; touch feel of the three activities on a real phone |
| N03 | A Place for Everyone | Planned (M2) | Nothing in the game | Art supplied in the M2 pack, not imported |
| N04 | Two by Two | Verified in test; not yet hands-on or device-tested | Six animals with stable IDs (`N04-sheep-01/02`, `N04-goat-01/02`, `N04-deer-01/02`). Sheep: feed and pet for trust, then they follow. Goats: follow hay, wander off to look at things and return. Deer: slow approach fills trust; running startles them a few steps. Followers left behind or stuck are brought back. | Mike's playtest; deer trust speed (about 4 to 10 s) may need tuning |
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
