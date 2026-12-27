# Status

Build: **v0.10** (27 December 2026). Milestone in progress: **M1, Noah playable slice** (N01, N02, N04).

Legend: **Verified** = implemented and passes its test · **Partial** = playable but short of the design · **Planned** = not started · **Blocked** = needs art or a decision.

## Noah's Valley missions

| ID | Mission | Status | What exists | What is missing |
|---|---|---|---|---|
| N01 | Meet Noah | Partial | Spawn with the ark in view, find Noah, three short lines, mission card, storybook page | Three route checkpoints; measuring rope pickup and delivery to the bench |
| N02 | Builder's Helper | Partial | Take boards from two benches, two-handed carry, five ghost slots in the door wall, Noah cheers | Three unique wood bundles delivered first; final inspection with Noah; authored carry clips |
| N03 | A Place for Everyone | Blocked | Nothing | Ark interior art |
| N04 | Two by Two | Partial | Sheep pair led with clover, rabbit pair won by standing still, followers walk the player's footsteps to pens | Goat and deer pairs; six stable animal IDs and three pair IDs; staging positions by the ark |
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
| Wind and river motion | Verified compiling and moving in test | Not judged on a real device |
| Missions | Partial | Hard-coded in `game.js`; not yet data-driven with the design's event model |
| Interaction | Partial | One context action chosen by distance; no registry with stable IDs |
| Carrying | Partial | Arms are steered in code; authored carry clips delivered but not integrated |
| Saving | Partial | One local save, versioned, old saves migrate; no profiles, no per-objective checkpoints |
| Storybook, map, journal | Verified in test | Pictures are photographs of the 3D world |
| Fireflies, little lights | Verified in test | 34 fireflies, 8 lights |
| Automatic graphics quality | Implemented, untested on a slow device | |
| Test mode | Verified in test | Tap the version label five times |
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
