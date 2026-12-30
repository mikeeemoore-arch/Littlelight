# Little Light — Noah Refinement 07
**Art and education integration candidate | Dec 29, 2026**

For Mike and Claude. This is a self-contained delivery of artwork, source assets and educational content for Noah. It is not a game build and has not been published. Continue from the latest working Little Light branch (v0.39.1 or later); preserve the stable public playtest URL, all existing progress, current camera fixes, all eight missions, and older builds. Do not start Eden. Mike's goal: a coherent, beautiful, responsive game that's fun and educational, not more errands.

## What's included
| Folder | Contents | Status |
|---|---|---|
| education/ | 45 original individual WebP cards; 5 master atlases; 15 activities / 19 questions; interactive local preview; narration cue sheet | Ready to trial; parent/faith educator wording approval pending |
| ark/full, ark/mobile | 2 replacement portal meshes per quality, 3 deck runners, 3 matching plaques | GLB imports rendered; no movement/collision changes intended |
| family/full, family/mobile | 7 rig-compatible actors, two detail levels | Real draped garment geometry and trim; modest hair/scarf shaping. Still relatively simple stylized actors |
| dry-land/full, dry-land/mobile | 2 terrain candidates with original geometry, new colors and repeating detail; old baked foliage excluded from active scene | Based on older v0.22 data, verify latest layout; requires paired placements below |
| dry-land/foliage/ | 16 Valley Environment 04 assets in full/mobile variants | Reused prior valley art, for continuity |
| dry-land/placements.json | 549 deterministic proposed placements with existing tree collider references and clear quest route margins | Candidate; validate latest map and cull/instance |
| review/ | Actual Blender previews, model inventory and audit results | NOT game screenshots |
| tools/ | Generation and verification scripts | Shipped GLBs/images need no generator to integrate |

All 3D assets are glTF 2 binary: meters, Y up, compatible origin conventions. Do not ship the master atlases or demo in game; use the individual WebP files. No audio recordings included. Narration cue sheet uses stable IDs for recording once wording is approved.

## Sequence
1. Claude's gameplay brief first: shorten chores, add optional discoveries, keep child-friendly controls and understandable goals. N06 should be two meaningful care moments, not a checklist. No timers or failure punishment. No mandatory talking to every animal/family member.
2. Integrate educational cards and verify existing N05/Meet-animal flows independently of gameplay redesign. Trial candidate flood/bird activities only if approved. Keep watched event order and Bible story.
3. Trial open stairs/hatches and deck identity, then family candidates. Preserve current camera/collision fixes. Make deck identity clear by visual color and activity, not labels alone.
4. Trial dry-land on a separate candidate. Ground heights, ending anchors, rainbow, release routes, saves and replay must not change for artwork.
5. Deliver one checkpoint with all approved changes, not a succession of live experiments. Keep rollback, regression-test and inspect actual gameplay. Promote to permanent playtest link after Mike's approval.

Open **education/preview.html** locally; use the activity menu. It contains all text inline (no server). No save writes. See INTEGRATION.md and PLAYTEST.md; inspect the actual GLB renders under review. All files are hashed in manifest.json.
