# Noah chapter sound map
Use existing Pack 01 cues unchanged unless Mike approves a replacement. All listed additions are candidates, not verified human-listened audio.

| When | New cue | Routing |
|---|---|---|
| N02 praise (4 exact captions) | N02.praise.* | Noah voice; priority 0 for notices, 3 in dialogue; strip prefix only from spoken words |
| N03 Shem talks | N03.shem.* | unavailable, caption only; no voice borrowing |
| N03 rake tool movement | rake.straw | one short stroke at most every 0.65 sec; not every frame |
| N03 water pour | pour.trough | begin at gesture hold; stop on release; no stacking |
| N03 deer food bin | grain.scoop | play once at grain fill |
| N03 storybook | book.shelter | exact current page, add BOOKCUE for A Place for Everyone after audition |
| N01–N04 guidance, first pair status, replay, trust | guide.* | exact caption mapping; preserve existing priority; no speech for changing counters |
| grass footfall | footstep.grass.v2 | single-footstep candidate; compare Pack 01 and set new slice only after listening |
| nearby rabbit motion | rabbit.rustle | soft rustle, no imaginary squeal; reuse rabbit call only if approved |
| forest | amb_forest | gradual crossfade with valley, not additive full-volume |
| N05 ledger / supplies | ledger.page, grain.scoop, jug.place | paper turn, grain, clay jug set down; existing basket cue for fruit; avoid repetitive voice on every delivery |
| N05 secure gates | latch.wood | play once at latch animation, or approved Pack 01 gate |
| N06 inside ark during rain | amb_ark_storm | sheltered storm mix; use instead of amb_ark, not both at full gain |
| N06 outside water/rain | amb_rain, amb_flood_water (Pack 01) | phase-appropriate; crossfade; no scary thunder |
| N06 animal care | existing sheep/goat/deer, pour.trough, grain.scoop, basket | calm calls with distance and cooldown |
| N07 opening window | hatch.open | one shot on actual opening |
| N07 raven/dove | raven.call, existing dove and wings, leaf.return | one bird call, launch/return animations synchronized; no repeated looping bird call |
| N08 dry hillside | amb_dry_land | replace storm beds gradually |
| N08 seedling | seed.dig, seed.plant, seed.water | play at corresponding actions, not on reward toast |
| approved optional exploration score | music_noah_explore | music bus, loop quietly; fade and duck under dialogue |
| approved optional rainbow moment | music_noah_hope | music bus, single play on celebration, do not loop |

## Future speech
- Pack 01 already includes six Noah's-wife draft clips. Reuse only if final lines exactly match and actor is approved.
- Pack 02 adds four distinct storybook drafts and eleven future guide cues. All retained in repository as drafts, no current gameplay bindings.
- The N06 draft is a gentler summary of Genesis 7 for the younger audience; it omits the explicit loss-of-life sentence from the M2 design data. This is a proposed editorial decision, not an automatic rewrite of the game. Keep a parent-selectable fuller text/summary if approved. Verify final caption/script exactness.
- N07 includes the raven, both dove returns and the final departure in correct order. N08 refers to God's covenant and rainbow; the seedling is explicitly framed as game activity.
- No final dialogue is available for N05–N08 or any unimplemented family NPCs. Do not invent final lines or borrow character voices. Send the final script list for a follow-up recording pass.
