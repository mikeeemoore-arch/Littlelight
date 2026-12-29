**Live playtest: v0.35.1 (Netlify and public link), since 2026-12-29. Rollback is v0.27.0. See docs/V0.35-OVERNIGHT.md.**

# Development baseline: v0.29.0-env4 (branch valley-environment-04), set by Mike 2026-12-28
Playtest addresses (Netlify and public Claude link) remain on v0.27.0 until Mike approves a candidate. Private candidate page carries v0.29.0-env4.
Not to start: Eden, new missions, map redesign.

# Status

Build: **v0.23.0** on branch `polish-v0.23`: v0.22.0 plus the eight illustrated storybook pages (stage 1 of the visual and movement polish pass). On the permanent playtest page. Stage notes: `docs/V0.23-STAGE1-STORYBOOK.md`.

Polish pass, in order, one at a time with before/after: 1 storybook pages (done) · 2 character movement and the animation pack · 3 camera · 4 valley art and lighting · 5 HUD · 6 ark interior and dry land. Nothing beyond stage 1 is started. The valley art candidate is on `valley-art-01`, not approved.

Kept untouched: v0.22.0, v0.21.0, v0.16.0-audio, v0.15.3, v0.14.1, v0.13.2 (public "Little Light" page).

Legend: **Verified** = implemented and passes its test · **Partial** = playable but short of the design · **Planned** = not started · **Blocked** = needs art or a decision.

## Noah's Valley missions

| ID | Mission | Status | What exists | What is missing |
|---|---|---|---|---|
| N01 | Meet Noah | Verified in test; not yet hands-on or device-tested | Pick clover and feed a lamb (first accomplishment in seconds), three route landmarks, choice conversation with Noah (Why? / How big? / Can I help?) with a two-person camera, rope fetched from the other workbench, measuring activity at Noah's bench. Hints on tapping the goal; "Later" leaves the activity without losing anything. | Mike's playtest; final narration audio |
| N02 | Builder's Helper | Verified in test; not yet hands-on or device-tested | Three unique bundles (`wood_01..03`), then five boards with different steps (measure, saw, carry, fit, hammer pegs), inspection with Noah, then the wall moves onto the ark. Wall-on-ark is saved at the inspection itself and survives leaving at any moment. | Mike's playtest; touch feel of the three activities on a real phone |
| N03 | A Place for Everyone | Verified in test; not yet hands-on or device-tested | Unlocks after N02. Up the ramp, in through the marked way in on the top deck, onto the animal deck. Shem (Noah's son) explains. Three tasks in any order: carry bedding to the sheep stall and rake it over the floor; carry the trough to the goat stall and pour it full; find the right stall for the food bin (the deer). Wrong stall: a kind word, nothing lost. Each stall visibly changes. Tell Shem; storybook page "A Place for Everyone" (Genesis 6:19–21). Saves at every step and inside the ark. | Mike's playtest. Animal boarding is M2-B. |
| N04 | Two by Two | Verified in test (v0.14.1 approved by Mike on device) | As v0.14.1. Now opens after N03 for a new player. Saves from before v0.15 that had already reached it keep it open, with all animals and progress, and are offered N03 next. | Animals do not yet walk into the ark's stalls (M2-B). |
| N05 | Supplies for the Voyage | Planned | Nothing | Supply props, storage, gates |
| N06 | Safe Inside | Blocked | Nothing | Interior, rain, flooded exterior |
| N07 | Looking for Land | Blocked | Nothing | Interior, dove |
| N08 | The Rainbow Promise | Blocked | Nothing | Dry-land scene, Noah's family |

Eden, the Garden of Light hub and chapters 3 to 12: **Planned**.

## Systems

| System | Status | Notes |
|---|---|---|
| Ark interior | Verified in test; not device-tested | Three decks from the M2 pack (animals, supplies, family), about 104 m × 18 m each, 4.1 m ceiling. One deck in memory at a time; the valley is not drawn while inside. Each way between decks is a built staircase or floor hatch (from the pack's timber, fence and lantern models) with a picture sign; using it is still a short fade. Each deck has its own light, haze, wood tone and furnishing. Walls, columns, stall fences and open gates from the pack's 212 collision boxes. Camera shortens to stay inside the hull and out of walls; looks over the low stall fences. Lighting: warm ambient plus the four lamps nearest the child. |
| Interior assets | Verified in test | 20 of the pack's 77 files are in this build (`docs/M2A-ASSET-INVENTORY.md`). They sit beside the page as small data files and are fetched when first needed, because the single page is at its 16 MiB limit. |
| Activities | Verified in test | measure, saw, hammer (M1) plus spread and pour (new, reusable). Touch, keyboard and controller paths. |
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

## Not built (later M2 stages)

Animal boarding and stall gates (M2-B), N05 supplies, N06 flood and care, N07 observation and birds, N08 dry land and rainbow, Noah's family on the family deck, weather and water effects, recorded narration.
