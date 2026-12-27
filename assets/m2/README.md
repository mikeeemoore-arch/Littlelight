# Little Light — Noah M2 Asset Pack
Prepared for the existing Little Light M1 repository. This is an original 3D content and integration pack, **not a new playable game or an integrated build**.

Start with **CLAUDE-INSTRUCTIONS.md**, then read the supplied JSON contracts.
 
| Content | Quantity |
|---|---:|
| Ark interior decks | 3 (supplies, animals, family) |
| Other world models | 4 (observation room, completed roof, flood sea, dry landing landscape) |
| Environment GLBs | 14 with full/mobile versions |
| Interactive props | 22, 44 GLBs with full/mobile variants |
| Rigged people | 7 |
| Rigged birds | 2 (dove and raven) |
| Character/bird GLBs | 18 with full/mobile versions |
| Existing ark hull reused | 1 |
| Total GLBs | 77 |
| Preview renders | 8 (Blender actually imported GLB models) |

## Files
- `CLAUDE-INSTRUCTIONS.md`: full milestone contract, integration, game logic, mission gates, testing and voice direction.
- `world/*.glb`: full/mobile geometry. `ark-layout.json`, `phase-layout.json`: scene anchors, portals, collisions, gates and prop placement metadata. Source hull in `source/m1-hull-source.glb`.
- `characters/full`, `characters/mobile`, `characters/manifest.json`: rigs, clips, bone/socket information. Existing Noah, child, sheep, goat and deer are intentionally reused from M1.
- `props/full`, `props/mobile`: interactive objects (do not weld to scenery).
- `runtime/m2-environment.mjs`: Three.js helpers for rain, animated water, rainbow, dynamic gate, terrain interpolation. Game integration and shader tests are still required.
- `runtime/m2-missions.json`: five missing mission definitions; six existing animal IDs and M1 mission logic to be plugged in at integration.
- `runtime/narration-script.json`: story text for all eight pages; no audio recordings included, narrator audition/voice approval pending.
- `source/`: editable procedural geometry generators, original extracted hull, render script.
- `previews/`: actual rendered model previews, not reference drawings; omit from runtime bundle. Lighting/scale will be adjusted in the real game.
- `asset-manifest.json`: asset paths, hashes, triangle counts, bounds, node/clip counts.
- `tests/validate.py`, `tests/validation.json`: validation and result.
 
## Rebuild
Python 3 with NumPy (no external art services needed). Run from the pack root:
```sh
python source/build_world.py
python source/build_phases.py
python source/build_characters.py
python tests/validate.py
node --check runtime/m2-environment.mjs
```
Optional Blender headless render: `blender -b -t 6 --python source/render_previews.py -- animals` (replace final arg with supplies, family, observation, characters, birds, flood, landing).
 
## Verified / still open
77 GLBs parsed; checked finite geometry, indices, normals, skin weights and keyframes; 49 static 2D navigation anchor checks passed; mission/placement references resolved. All 8 preview images rendered with Blender. JS syntax validated. This is **not** a runtime performance or mission-completion test. Animated clips and shaders need in-game review. The new family style and interiors are a first art pass, subject to Mike's side-by-side review. Physical deck layout and activity stations are designed for children, not claimed as historic exactness. Existing hull was retained, rather than inventing a conflicting hull. All new geometry was built procedurally for this project; confirm production tool and existing asset rights. Real-device tests, actual child playtest, licensed natural narration, integration and final art polish remain open before shipping.
