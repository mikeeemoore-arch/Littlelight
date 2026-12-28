# Little Light — Ark Interior Art Pack 02
**Art-only revision for the v0.15 M2-A interior contract.** An original, editable, meter-scale 3D art pack. It does not replace the game, missions, audio, saves, or exterior. This is an interpretive storybook wooden vessel, not a claim about historical construction.

## What is included
- **Six** deck meshes: animals, supplies, family, each standard and mobile.
- **26** replacement prop meshes (13 items × 2 detail levels): straw bedding bundle and spread mat, clay water jug, fruit and loose baskets, grain sack, crate, empty and full trough, empty and full food bin, gate, oil lamp.
- **14** optional modular meshes (7 items × 2 detail levels): arched doorway, stair flight, hatch/ladder surround, oil lamp, woven rug, curtained bed and shelf. These are not installed in the deck models and require explicit placement and collision/navigation integration.
- Original layout reference, additive collision patch, generator source, manifest, integration instructions, and screenshots from a local copy of v0.15.

Total: **46 actual binary GLB files**. Texture is embedded in each deck; props use painted vertex colors. No external image/model downloads used. The child, characters and animals used in screenshots are from Mike's existing game, not new assets in this pack.

## Art direction
Muted natural cedar with staggered narrow floorboards, painted wood grain, carved structural timber ribs, discreet ceiling braces and wall openings, peg details, low oil lamps, tack ropes, individual stall bedding and fixtures, packed supply racks and clay vessels, colored woven rugs, curtained bedding and privacy partitions separating family alcoves. Clear central walking aisles. The wide ship geometry is preserved, so true room transitions, populated pens and full gameplay dressing belong to later integration. The preview uses a neutral warm lighting adjustment; importing geometry alone will not change the old orange lighting.

## Use
Follow CLAUDE-INSTRUCTIONS.md. Do not overwrite or delete the original M2 pack. The original layout is included solely as a contract reference. Append the art colliders to the latest stabilized v0.15.1 layout; do not replace its gameplay anchors. Preview build was on v0.15.0 with the art swaps and recommended lighting, independent of Claude's ongoing v0.15.1 and audio branches.

Regenerate from source using Python 3 + numpy, Pillow and scipy:
```sh
python source/build.py
python source/validate.py
```
The generator writes world, props, extras, and art-colliders.json. Previews are actual game screenshots, not concept art. 
