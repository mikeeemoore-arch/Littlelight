# Audio mapping

| Existing event / phase | Cue ID | Implementation |
| --- | --- | --- |
| walking on grass | footstep.grass | Play on foot contact; if cue has multiple footsteps, choose or cut single footstep after listening |
| walking on road | footstep.dirt | Same |
| walking inside/on deck | footstep.wood | Same |
| pick object / plant | pickup | Single at carry animation grab |
| set down or fit board | place.wood | Single at placement |
| activity tick / measure | rope | Only discrete pulls, not every pointermove |
| activity saw | saw | Use one stroke/trimming after listening, rate-limit |
| activity hammer / hammer peg | hammer | Use single impact after listening |
| open/close stall gate | gate | One sound on animation |
| basket/supply placement | basket | One sound |
| baa / animal voice | sheep | Local and cooldown |
| bleat | goat | Local and cooldown |
| deer observes/trust | deer | Subtle, optional |
| rabbit nearby | rabbit | Subtle, optional |
| coo | dove | Only when nearby |
| flap | wings | At flight |
| chirp | songbird | Optional rare supplementary cue; valley bed already contains birds |
| chime / met / light | discovery | Rate-limit, optional gentle gain |
| fanfare / mission complete | task.complete | Single mission completion; avoid repeats |
| mini star | star | Single |
| hint button | hint | Quiet |
| wrong attempt / nope | nudge | Quiet, never punitive |
| menu UI | ui.tap | Optional |
| valley & dry-land | amb_valley | Loop at low gain, crossfade |
| near stream | amb_river | Separate distance-based loop; fade smoothly |
| interior | amb_ark | Crossfade from exterior; stop exterior river |
| rain while inside | amb_rain | Muffled gentle roof rain |
| calm flooded scene | amb_flood_water | Gentle lapping, never use storm effects |
| jump | no dedicated clip | Leave quiet; landing can reuse a single footstep adapter |
| BGM | none | Separate optional future score, keep music bus off |

Only use cue IDs actually present in the manifest with an audio path; other entries are deliberately silent. If a one-shot sheet segment contains multiple impacts, listen and trim to a single suitable impact for frame-accurate footsteps/saw/hammer. Do not play a multi-footstep sheet segment for every step.
