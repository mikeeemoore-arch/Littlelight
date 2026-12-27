# LITTLE LIGHT
## Master Game Design Document
**Version:** 1.0 — design baseline for approval  
**Date:** December 27, 2026  
**Owner:** Mike Moore | Creative direction: Mike + ChatGPT | Implementation partner: Claude  
**Audience:** Game designers, developers, artists, testers and family playtesters  
**Status:** Design specification, not a claim that the planned content has been implemented.

> **ONE SENTENCE:** Little Light is a beautiful, welcoming third-person adventure in which a child explores the stories of the Bible, helps people and animals, solves meaningful challenges, and builds a personal storybook of faith, kindness, courage and hope.

---

# 0. How Claude must use this document

This is the single source of truth for the game's design. Read it before adding new features. The full roadmap is intentional, but **do not attempt to ship all chapters in one update**. Work in small, playable, independently testable releases. New ideas belong in the backlog, not in unrelated code branches or random additions to the live game.

The latest build inspected by ChatGPT before this document was Noah's Valley v0.8. Loading, camera rotation, basic walking/jumping, compass, pause/resume, the grass toggle and storybook navigation were observed. The storybook listed Meet Noah, Builder's Helper and Two by Two as available; their full completion was not independently verified. Five other Noah missions were marked unfinished. Cloud-browser FPS was very low and is not a physical-device benchmark.

**Immediate next priority:** Preserve the Noah prototype, existing full/mobile GLBs, animated character assets and environment-motion integration. Verify the three advertised mission paths end-to-end; implement missing interactions as reusable systems; then complete Noah's chapter. Eden is the intended first experience in the released game, not a requirement to throw away the current Noah work.

When a requirement conflicts with current behavior, document the discrepancy and migrate carefully. Do not silently reset saves, change asset identity or rescale the ark. Decisions marked **PROPOSED** are defaults to review with Mike; they are not permission to claim he already approved them.

### Required developer deliverables for every build
1. A versioned, playable build or source branch with reproducible startup.
2. A short list of completed mission/feature IDs, test evidence, known issues and intentionally deferred items.
3. Screenshots or short videos of major visual changes where practical.
4. Updated task/status manifest showing planned, in progress, blocked, verified or shipped. Never confuse a working UI label with a working feature.
5. A regression check against the previous build; retain the last known-good playable version.
6. A specific next milestone. Do not add new chapters until the exit criteria for the current milestone are satisfied.

---

# 1. Vision, audience and pillars

| Attribute | Design |
|---|---|
| Title | Little Light (working title; check trademark/availability before commercial release) |
| Genre | Story-driven, family-friendly third-person exploration adventure |
| Audience | Children 5–12 and families who want Bible-based learning |
| Platforms | Mobile-first iPhone/iPad; desktop web development and keyboard/mouse; controller when supported |
| World | A curated sequence of biblical adventures plus a persistent Garden of Light hub |
| Core fantasy | Be a small, helpful traveler encountering big stories and making a positive difference |
| Session | 5–15 minutes for a mission or short exploration; longer sessions encouraged only by choice |
| Completion model | Chapters, replayable activities, discovery journal and durable cosmetic/home rewards |
| Experience | Welcoming, adventurous, funny, peaceful, emotionally meaningful; never a school worksheet |
| Launch scope | PROPOSED: Eden, Noah's Valley and the Garden of Light polished end-to-end |
| Long-term scope | 12 story worlds including Eden, 73 story missions, optional discoveries and activities |

## Five design pillars

1. **Fun first, learning through doing.** Each mission creates an action, a visible consequence and a meaningful moment. A quiz is never the main gameplay loop.
2. **Wonder and scale.** Beautiful landscapes, memorable landmarks, movement, wildlife and detailed nearby scenery. The world should reward curiosity even off the critical path.
3. **Kindness without punishment.** No combat, deaths, lives, fear-based pressure or shame. Mistakes are chances to try again. Courage can be expressed by helping, trusting, speaking up and persevering.
4. **Scriptural integrity.** The player is an imagined helper, not the cause of canonical events or a substitute for God or biblical people. Biblical narrative and fictional gameplay are explicitly distinguished.
5. **Finish before expanding.** Reuse systems, art direction and interaction conventions. A chapter is shipped only when its complete gameplay loop, accessibility and performance are verified.

## Not in scope
- Open-world multiplayer, chat with strangers, public user profiles, trading, gambling, paid random rewards, energy timers, streak penalties, competitive leaderboards, ads or pay-to-win.
- Religious debate or claiming one denomination's interpretation is the only possible one.
- Graphic or playable depictions of violence, death, drowning, execution, enslavement, abuse or persecution.
- A literal simulation of every biblical event or a definitive historical reconstruction.
- Using protected game assets, copied interfaces, copyrighted recordings or non-cleared scripture translations.

## Success criteria
A child can understand what to do without an adult reading the screen, play on a normal touch device with minimal frustration, describe a meaningful part of the story afterward, choose to explore again, and return to their saved progress without confusion. Use family testing, not just a developer's opinion, to judge fun.

---

# 2. Narrative and player identity

## Framing story
The player enters a welcoming, imagined adventure world inspired by biblical stories. A small original visual motif — a golden light or illustrated page — leads them between chapters. The player chooses a child adventurer and discovers stories through scenes, creative helping activities and a storybook. The garden hub is an imaginative game space outside the biblical timeline. It is not the Garden of Eden, Heaven or a claim about spiritual status.

Eden serves as a short interactive tutorial. Creation and the garden are presented as a retelling. The child learns walking, looking, interacting, simple puzzles and how to open the storybook. A gentle transition introduces the Garden of Light and unlocking Noah.

## Narrative guardrails
- A story moment tells what Scripture describes in original, child-friendly paraphrase. Do not use unlicensed contemporary translation text; if including verbatim quotations later, select and document a permitted translation/edition and use appropriate attribution.
- Gameplay is fictional enrichment; mark chapter summaries with a simple note such as “The story is retold from Genesis. The helping activities are imagined for this game.”
- Do not add doctrinal claims, invented prophecies, player-made miracles or fabricated direct quotes presented as Scripture.
- Don't sanitize difficult events into false claims. Where needed, explain briefly and gently; allow a parent to preview or skip a sensitive scene while retaining the learning context.
- Don't make a game outcome suggest divine favor depends on points, collecting every token or player skill. Light tokens are exploration collectibles, never merit or salvation.
- Jesus and biblical figures are portrayed respectfully. Character artwork is an interpretation, not a claim of exact appearance. Ancient cultures have varied people, clothing and architecture; avoid caricatures.
- Before commercial release, review each chapter with a qualified biblical educator and a parent/child-safety reviewer. Confirm references, chronology where relevant, sensitivity and age-appropriate paraphrase. The roadmap is a curated story sequence, not comprehensive coverage of the Bible.

## Age support
Use one game with a reversible guidance mode (selected by parent or player, not by collecting a birthdate).

| Guidance mode | Helpful Explorer (roughly ages 5–8) | Independent Explorer (roughly ages 9–12) |
|---|---|---|
| Readability | Short sentences, icons, optional voice | Same main story plus optional context |
| Navigation | Glowing breadcrumbs, early hint, clearer markers | Compass/map; discovery and optional exploration |
| Puzzles | Larger targets, fewer steps, forgiving snapping | More steps, optional challenging variants |
| Mistakes | Immediate encouraging retry; simplified option | Retry, hint stages, optional mastery challenges |
| Rewards | Same access to story and essential content | Same access; optional noncompetitive mastery badge |

No required timer on story-critical tasks. No age-gating through punitive assessments; assist mode can be changed during play.

---

# 3. World structure and player progression

## 3.1 Boot and first session
1. Start menu: Play/Continue, storybook (after unlocked), settings, grown-up information.
2. On first play, choose avatar appearance and optional read-aloud. No mandatory sign-in, date of birth or personal name. Generated display names are local-only.
3. Start Eden (E01). Teach one action at a time inside the world. No long setup screen.
4. Finish Eden, receive the first illustrated page, reach Garden of Light, and unlock Noah.
5. Return to the hub from completed chapters; optionally resume a chapter checkpoint directly from Continue.
6. The hub is a menu made physical: chapter gateways, storybook library, collection cabinet, garden and animal sanctuary. A simple menu alternative must exist for children who don't want to walk across it.

## 3.2 Main adventure loop
Explore → spot or receive a goal → approach a character/prop → interact → perform a meaningful action → observe a world change → short story beat → earn discovery/page/cosmetic → continue or freely explore.

A chapter contains a start, escalating tasks, an emotionally meaningful finale and a return-to-hub transition. Every mission should present a different **verb** or combine previously taught verbs in a new way; don't make every objective “walk to ten orbs.”

## 3.3 Progress rules
- One main active story mission at a time. Side discoveries may be completed anytime their area is reachable.
- Main missions unlock in order within a chapter. Later chapters unlock upon completing the previous chapter; future unreleased gateways are clearly labeled coming later and do not pretend to be playable.
- Completed levels can be revisited in free roam or replayed as an isolated mission session. Replay cannot erase or duplicate permanent campaign rewards.
- Required objectives never require all hidden collectibles, perfect performance, buying anything, or reading long text.
- Unlock storybook entries from story milestones, not arbitrary currency. Optional discoveries unlock illustrated facts and decorative rewards.
- Keep player role fictional; story milestones are canonical where applicable, while player tasks are clearly fictional.
- If scenes require different states (before rain, aboard ark, after storm), use checkpointed world phases or separate scene segments. Preserve exploration rewards without duplicating incompatible NPCs/water.

## 3.4 Garden of Light persistent home
**Proposed layout:** small accessible courtyard, home, light garden, open animal meadow, storybook pavilion, chapter arcade and collection workshop. No maze or forced commute. 

| Feature | Mechanics | Unlock |
|---|---|---|
| Home exterior/interior | Snap decorative items to designated slots; preview, confirm and undo | Eden completion |
| Personal garden | Plant seeds, water, watch simple growth tied to accomplishments (no real-time waiting requirement) | Eden |
| Chapter gateways | Illustrated stone arch/door per released chapter; accessible menu shortcut; completion state | Story unlock |
| Animal sanctuary | Friendly, non-captive decorative companions; pet/feed/play with ones discovered; no hunger clock or neglect penalty | First animal discovery |
| Storybook pavilion | Illustrated entries, scripture references, optional narration; replay a story moment | Every story milestone |
| Collection cabinet | Show discovered landmarks, creatures and crafts; no paid randomness | Eden |
| Appearance | Mix and preview unlocked tunics, colors, packs, accessories; no gameplay stats | Eden |
| Family area | Parent preview, sensitive-content options, read-aloud, control and data settings | Start |

**HUB completion test:** after E05 the user can place one decoration (undo), view first page, pet one companion, open Noah gate, return to garden after a chapter, and resume their profile after a reload. None of the collectibles disappear on replay.

---

# 4. Core control and interaction specification

## 4.1 Character controller (MECH-MOVE)
Use existing player rig and animation assets. Third-person camera and analog movement relative to camera yaw. Feet remain planted at idle; ground probe, slope and step handling; terrain/prop collision, smooth rotation when changing direction. Do not let the camera determine collision or alter the game world's scale.

| Action | Touch | Keyboard/mouse | DualSense-style controller |
|---|---|---|---|
| Move | Left virtual stick, visible on touch/focus | WASD / arrows | Left stick |
| Look | Drag right side; optional sensitivity/invert | Drag mouse; optional pointer lock only after consent | Right stick |
| Jump | Large Jump action in applicable scenes | Space | Cross (bottom button) |
| Interact | Contextual gold action with icon/short verb | E | Square (left button) |
| Run | Toggle run or hold with accessible setting | Shift | R2 or left-stick click (configurable) |
| Book/map | Top-right book and map | Tab / M | Controller menu shortcut; don't hide touch equivalent |
| Pause | Top-right pause | Esc | Options |
| Back | On-screen back | Esc/Back | Circle (right button) |

**Tuning defaults (proposed, iterate through playtesting):** walk about 3 m/s, run about 5–6 m/s, quick but gentle acceleration/deceleration, jump height ~0.7–1 m, capsule-based walkable slopes and auto-steps on small obstacles. Keep units meters, animations matched to actual travel distance. Provide input deadzone, comfortable camera distance and optional camera auto-align. Input release or blur must clear movement; pause, modal and backgrounding stop input/physics. Stable timestep for physics with bounded catch-up; simulation velocity should not depend on rendered FPS. Limit severe lag safely; do not teleport through obstacles.

Camera follows with spring smoothing, obstruction ray/shape test, pitch clamp, character fade if too close, no floor penetration. Use reduced-motion camera mode (lower bob/shake, no forced fast spins); avoid fast camera effects for young players.

**Acceptance:** walk/run/turn/jump using each supported input; same measured travel over 10 seconds at 30 and 60 FPS within tolerances; no foot skating at gait transitions, no stuck key, no falling through bridge/terrain, no camera clipping into wall, no unwanted page scrolling on mobile. Controller support is verified only on actual hardware or an explicitly labeled emulation.

## 4.2 Interaction framework (MECH-INTERACT)
Every interactive object has a stable ID, tag, radius, priority, state, icon, short verb and valid-use condition. Nearby objects can highlight softly. Choose the nearest usable, visible target with sensible priority; show one action at a time. Tap/interact to perform task. In a modal, no movement input. A successful action produces sound/visual confirmation and updates mission state. Invalid actions give kind feedback, not a silent failure.

For navigation, compass points to active target; accessibility mode optionally displays waypoints. Map can show distinct objective, discovery and hub icons. “I need help” presents a tiered hint after waiting or on request: general clue → landmark → explicit marker. Do not permanently force route following.

## 4.3 Dialogue and story beats (MECH-DIALOGUE)
Character turns toward player, gestures naturally, and uses 1–2 short sentences per dialogue screen. Show speaker portrait/name, optional read-aloud, continue/back/skip, replay transcript. Separate canonical retelling from imagined dialogue. No branching choices that rewrite biblical events. Choices may change task order or optional help, not sacred outcomes. If read-aloud is unavailable, display text and mark narration unavailable; never trap progression on a speech API.

## 4.4 Shared gameplay mechanic catalog
These are reusable modules, not one-off mini-game scripts. Every module must allow reset/retry, save-safe completion, input parity, guidance adjustments, an observable success condition and reversible exit where possible.

| Mechanic ID | What the child does | System & success criteria |
|---|---|---|
| MECH-EXPLORE | Follow a trail, landmark or optional clue | Reveal discovered zone once; safe checkpoints; discover radius rather than pixel hunt |
| MECH-COLLECT | Pick up named object with interact, carry/show count | Stable collectible ID; visual pickup; capacity where relevant; no repeated reward exploit |
| MECH-CARRY | Carry basket, log, water or provisions to marked zone | Attach prop at hand/socket; drop or return; delivery accepted only at correct destination |
| MECH-BUILD | Place boards, stones or crafted parts in matching slots | Ghost preview, generous snap, rotation if appropriate, correct pieces stay; completed structure visibly changes |
| MECH-ANIMAL | Observe, approach, pet, offer food, guide or settle | Idle/wander/follow/settled state, nav-aware movement; gentle retreat if approached badly; no lasting loss |
| MECH-MATCH | Pair animals, colors, shapes, objects or symbols by cue | Visual/audio hints; matching confirmation; no punishment/memorization requirement |
| MECH-SORT | Put supplies in bins by type, quantity or icon | Drag/drop or interact-select; large targets; clear slots; all required categories complete |
| MECH-ROUTE | Guide an NPC/group/cart along safe marked route | Follow distance; wait/recall; obstacle detours; destination state with recovery if pathing fails |
| MECH-PATH | Clear a safe trail or assemble a crossing | Place/select obstacles/rocks/bridge pieces; never destructive combat; traversable navigation updates |
| MECH-PUZZLE | Pattern, spatial, sequence or visual logic | Small step counts; hints; optional advanced variants; deterministic solvability, retry |
| MECH-GARDEN | Plant, water, harvest or arrange garden area | Defined slots; no irreversible mistakes, offline growth not punitive; visible change |
| MECH-CRAFT | Assemble simple item from selected parts | Original simple child-safe motions, no realistic dangerous procedures; output prop or cosmetic |
| MECH-SAIL | Steer a slow boat through calm checkpoints | Auto-stabilize, no capsizing/death; gentle waves; recover at last buoy |
| MECH-OBSERVE | Look, listen, inspect object, constellation or landmark | Clear viewpoint confirm; accessible alternative; facts unlocked once |
| MECH-CARE | Help with water, food, rest, lost item or welcome | NPC responds to confirmed help, no distress bar; outcome visual and narrative |
| MECH-CHOOSE | Select a kind/wise response in a fictional scenario | Feedback supports reflection; retry freely; no shame; not a theology test |
| MECH-STORY | Watch or read an important narrative beat | Trigger after task state; short script, optional narration/skip, replay in storybook |
| MECH-DECORATE | Place cosmetic or plant in hub | Slot validation, preview, undo, profile persistence |
| MECH-JOURNAL | Reveal illustrated page / species / landmark | Stable discovery IDs and chapter citation, supports voice and replay |
| MECH-REWARD | Receive cosmetic, seed or page | Idempotent reward ledger; no gambling/paywall; story progression independent of extras |
| MECH-REPLAY | Retry puzzle, story mission or optional activity | Isolated replay state; preserves campaign, discovery and settings; no duplicated rewards |

**Variant rule:** A typical mission uses 2–4 modules. Add new module only if several planned activities can reuse it and it improves the core loop. Do not copy near-identical code per chapter.

## 4.5 Collectibles and rewards
- **Little lights:** fixed authored optional exploration collectibles; first world may have a small set (existing Noah v0.8 shows 8, preserve IDs/earned state if still in use). Discoveries are not spiritual scores. No random draws, repeat-purchase bonuses or scarcity pressure.
- **Storybook pages:** key narrative moments; illustrated; short age-appropriate retelling and Bible passage reference; essential pages unlock by completing story.
- **Wildlife journal:** illustrated name, habitat/behavior fact (verify before content release), optionally hear original/cleared animal sound; discovery does not require collecting every animal.
- **Cosmetics:** non-statistical appearance and garden decorations. Curated rewards are visible in advance or directly obtainable through play. No premium currencies.
- **Optional challenges:** replayable, use same mechanics; personalized hints; no mandatory speed, leaderboards or frustration-based resets.

## 4.6 Failure and recovery
No lives, lethal failure or losing all supplies. If player enters unsafe/out-of-bounds space, fade to safe point with a friendly message. If animal cannot reach player, offer recall/escort retry. If item is lost, respawn at original or nearby recovery marker with stable ID. If a scene is skipped, complete only the narrative step and preserve required gameplay tasks. If a mission state becomes invalid, present a recovery checkpoint, not “start over” as the only option. A reset of the whole profile requires grown-up confirmation and warns what is lost.


# 5. Complete campaign: chapter and mission specifications

The following 73 required missions are the campaign backlog, not a claim that they are implemented. Each mission is a playable sequence with a clear objective, not merely a dialogue or a scavenger hunt. Chapter order and IDs are stable. Bible references identify the source passage; dialogue, invented helpers, props, puzzles and player participation are adaptation material, never new Scripture. Use an accessible original retelling (not a copied modern Bible translation). Have a knowledgeable Christian educator review the retellings before release. The selected stories are not a comprehensive Bible survey.

**Mission convention:** “Play” = interaction sequence; “Done” = observable completion criterion; “Page” = storybook takeaway. Each chapter begins with a brief arrival establishing time and place, ends with a reflection and unlocked portal in the Garden of Light, and is replayable afterward. Quantities below are proposed tuning defaults; change only with playtest justification. Optional activities cannot gate the story.

## Chapter 1 — Eden: The Beginning (5 missions)
**Source:** Genesis 1–3. **Purpose:** Wonder at creation, care for living things, God's generosity, human choice and consequences. A lush river valley with flower meadows, waterfalls, shady trees, changing daylight and clear paths. Eden is a story world, not the persistent hub. Adam and Eve appear as respectfully designed adult characters; modest stylized clothing throughout. The child is a visitor/witness, not Adam or Eve. Creation is shown through a narrated, illustrated sequence; children do not create the universe or replace God's role. The Fall is narrated gently and truthfully; the player cannot choose an alternate biblical ending.

### E01 — The World Wakes
- **Play:** Wake on a soft hill at dawn. Learn camera movement and walking via three nearby landmarks (flower patch, flowing spring, overlook); jump over a shallow log; interact with a shimmering story marker. A short interactive panorama introduces creation without claiming the player's actions caused it.
- **Done:** Each movement tutorial registers once; all three landmarks visited; panorama acknowledged or intentionally skipped.
- **Page:** God created the world; creation is good (Genesis 1).

### E02 — Every Living Thing
- **Play:** Meet Adam, follow animal tracks, discover four distinct animals in different habitats, match illustrated animal silhouettes to the animals observed, and hear their calls. Let animal companions approach without trapping or chasing them.
- **Done:** Four discovery IDs recorded and all animal matches resolved, with hints available.
- **Page:** The abundance and variety of creation (Genesis 1:20–25; 2:19–20).

### E03 — Care for the Garden
- **Play:** Meet Eve; collect a water jar at the spring, carry it to three dry seedlings, plant two seeds in marked soil, and restore a small path by moving loose fallen branches. Watch leaves and flowers respond visibly; garden changes persist within the mission.
- **Done:** All three seedlings watered, both seeds planted, two branches moved to designated locations.
- **Page:** We can care for what God has made (Genesis 2:15; garden chores are invented).

### E04 — What Choices Mean
- **Play:** Follow a scenic route with miniature practice choices: return a lost basket, ask before borrowing a tool, and listen when a garden path is marked off. Then watch the fixed, gentle story of Adam and Eve's disobedience and consequences. Do not turn the forbidden tree into a collectible or reward disobedience; no child impersonates the serpent or makes the biblical choice.
- **Done:** Three practice encounters resolved (no morality score; mistaken options receive explanation and retry); story beat viewed or skipped with summary.
- **Page:** Choices have consequences; Genesis 3 also describes God caring for Adam and Eve as they leave the garden.

### E05 — A New Journey
- **Play:** Go on a farewell nature trail, find two previously discovered animals, prepare a travel basket, then assemble the five creation illustrations in the storybook. Walk through the chapter exit to the Garden of Light and learn the chapter map.
- **Done:** Two revisits, basket filled, illustrations arranged with accessible hints, portal reached; hub tutorial completed.
- **Page:** The story continues beyond Eden (Genesis 3:21–24).
**Optional replay:** Butterfly observation trail; arrange a miniature flower bed. **Unlock:** Noah world and garden starter decorations.

## Chapter 2 — Noah's Valley: The Ark (8 missions)
**Source:** Genesis 6–9. **Purpose:** Faith, patience, caring for animals, preparation, covenant/hope. Keep the scenic valley wide enough to feel like a real location: river, rolling terrain, forest and clearing, Noah's home/work yard, enormous ark, animal paths, shelter areas, and distant hills. Use the existing valley/ark art direction; the scriptural ark dimensions are 300 × 50 × 30 cubits (Genesis 6:15). Existing model uses an approximate cubit conversion, not the sole possible historical measurement. Noah and his family are kind, busy adults; the child helps without claiming to construct the ark alone. Explain the flood honestly without portraying drowning or destruction graphically; the rainbow follows the flood, not a gamified magic reward.

### N01 — Meet Noah
- **Play:** Spawn with a clear view of the ark in the distance. Follow three natural landmarks (path junction, stream bridge, work yard), greet Noah, hear the story's premise, and help deliver a measuring rope to his bench. This establishes exploration, navigation and interaction.
- **Done:** Noah dialogue, rope delivery and arrival at the work bench confirmed; target marker disappears on delivery, N02 opens. Current “Meet Noah” prototype should map here after audit.
- **Page:** Noah listens to God (Genesis 6:9–22).

### N02 — Builder's Helper
- **Play:** Find three accessible wood bundles around the yard, carry one at a time to marked stations, rotate/snap three pre-cut pieces into a small workbench demonstration frame, then help Noah inspect the finished section. Each piece fits a distinctive silhouette. The ark's overall size and silhouette remain intact; the player assists rather than magically erects it.
- **Done:** Three unique bundles delivered, three build sockets correctly occupied; completion survives save/reload. Current “Builder's Helper” maps here.
- **Page:** Preparing and working faithfully (Genesis 6:14–22).

### N03 — A Place for Everyone
- **Play:** Enter the ark's accessible preparation deck; see three clearly different habitat needs (bedding, trough, food bin). Collect easy-to-carry supplies, sort them by pictograms, and place three habitat fixtures. Doors/openings feel spacious and readable.
- **Done:** Three fixture/supply categories supplied with correct IDs; player can traverse all open stalls without clipping or getting trapped.
- **Page:** Noah prepares food and shelter (Genesis 6:19–21).

### N04 — Two by Two
- **Play:** Find three pairs of animals across meadow, riverside and wooded trail (e.g., sheep, goats, deer). Observe a missing partner cue, gently lure/escort each animal along safe routes, reunite pairs at the staging paddock, then guide each pair toward the ark. Expand wildlife in later optional side activities, not compulsory grinding.
- **Done:** Six individual animal IDs registered, three correct pair IDs checked in at staging/entry, no lost companion or duplication after reload. Current “Two by Two” maps here.
- **Page:** God tells Noah to bring living creatures aboard (Genesis 6:19–20; avoid implying all Genesis animal-count details are only pairs).

### N05 — Supplies for the Voyage
- **Play:** Check illustrated supply ledger, collect baskets of grain/fruit and water containers from three stations, route items to appropriate storage, then close a few designated stall gates after animals are safely inside. A short optional navigation fork offers an easy route or exploratory path; neither is timed.
- **Done:** Six uniquely identified supply deliveries and three gate interactions completed; no redundant pickups required.
- **Page:** Preparing for the days ahead (Genesis 6:21).

### N06 — Safe Inside
- **Play:** Once aboard, rain starts in a brief calm transition; the exterior valley swaps to a water-surrounded ark scene. Visit three interior stations, refill water, settle nervous animals with proximity and calm interaction, secure a loose basket to its rack. Thunder is optional/reduced for sensitive players. No flood victims or simulated disasters.
- **Done:** Three care stations and basket secured; narrated flood passage available; no external roaming during the canonical flood.
- **Page:** The flood comes and those on the ark are safe (Genesis 7).

### N07 — Looking for Land
- **Play:** Use an observation platform, follow Noah's bird story through illustrated time transitions, examine the waterline and floating branches, sort three observation clues, and help prepare the landing ramp when Noah announces the waters have receded. The dove and olive leaf are presented as biblical story beats rather than controlled miracles.
- **Done:** All three clues observed/sorted and ramp safety task resolved; story sequence preserves order.
- **Page:** Waiting, watching, and the dove's olive leaf (Genesis 8:6–12).

### N08 — The Rainbow Promise
- **Play:** Arrive on a new dry-land scene; guide three animal pairs out along a path, plant a seedling beside Noah's family, and climb a safe overlook. A story moment reveals the rainbow as the sign of God's covenant; use soft color, water, sunlight and familiar animals.
- **Done:** Six animals checked out exactly once, planting complete, rainbow scene acknowledged; chapter complete and progress saved.
- **Page:** God's covenant and rainbow (Genesis 9:8–17).
**Optional replay:** Photograph/discover additional animals using in-game observation icons (no real camera access); build three small wooden objects at the workbench. **Unlock:** Abraham, ark miniature, animal-themed hub decorations.

## Chapter 3 — Abraham: A Journey of Trust (6 missions)
**Source:** Genesis 12–13, 15, 18, 21. **Purpose:** Trust, hospitality, hope and patience. Wide grassland and dry hills, tents, wells, caravans, oak grove and expansive night sky. Abraham, Sarah, Lot (short appearance) and fictional camp helpers. Exclude the binding of Isaac from this curated young-child campaign; do not imply the selection covers every event.

### A01 — Leave the Familiar
- **Play:** Meet Abraham and Sarah; find a water skin, tent roll and food basket; pack each on the correct caravan station. Follow the caravan out of camp on a gentle route through two landmarks.
- **Done:** Three items packed and two travel checkpoints reached; orderly departure story acknowledged.
- **Page:** Abraham follows God's call (Genesis 12:1–5).

### A02 — A Long Road
- **Play:** Navigate by distant hills and trail markers, choose among two safe routes, help a donkey cross a shallow ford, repair a slipped pack strap, and set up a rest stop.
- **Done:** Route reached, donkey at camp, strap repaired, camp kit placed; route choice never changes the biblical story.
- **Page:** Trust during a journey (Genesis 12; travel tasks imagined).

### A03 — Make Room
- **Play:** Observe two groups of flocks needing pasture; escort them to separate, equally usable grazing areas and help set out water stations. Abraham and Lot's decision is narrated in a fixed scene.
- **Done:** Each flock reaches its assigned region and two water stations supplied.
- **Page:** Abraham offers Lot a peaceful choice (Genesis 13:5–12).

### A04 — Count the Stars
- **Play:** Climb a safe hill at dusk, align three illustrated constellations as an invented observation puzzle, then watch stars appear across the sky. Abraham describes God's promise; no scoring of the promise.
- **Done:** Three silhouettes matched and star scene acknowledged.
- **Page:** God's promise to Abraham (Genesis 15:5–6).

### A05 — Welcome the Visitors
- **Play:** Fetch water and bread ingredients, sort table supplies, prepare seating under a shady tree, deliver food to visiting guests, then listen to the story of the promised child.
- **Done:** Water delivered, three table sockets filled, food served, story heard or read.
- **Page:** Hospitality and the promise to Sarah (Genesis 18:1–15).

### A06 — A Joyful Home
- **Play:** Help prepare a family celebration: hang fabric decoration, place baskets of gifts and food, guide a returning flock, and assemble a storybook timeline from departure to Isaac's birth.
- **Done:** Three celebration tasks and timeline completed; family celebration scene concludes.
- **Page:** Isaac is born (Genesis 21:1–7).
**Optional replay:** Tent-pattern construction; follow a nighttime observation trail. **Unlock:** Joseph; camp rug and lantern cosmetics.

## Chapter 4 — Joseph: Dreams and Forgiveness (7 missions)
**Source:** Genesis 37, 39–45, 46–50. **Purpose:** Resilience, wise stewardship and forgiveness. Distinct countryside and Egyptian granary/palace/camp phases with visual time transitions. Joseph appears as young person and later adult. Narrate jealousy, sale into slavery, false accusation and imprisonment truthfully in age-adjusted, non-graphic summaries. Never imply forgiving requires returning to an unsafe situation.

### J01 — A Coat of Many Stories
- **Play:** Meet Joseph in family country; reunite sheep, collect cloth swatches, assemble a patterned textile on a board, deliver a family basket. The special garment and brothers' jealousy are told in story, not manufactured by the child.
- **Done:** Flock gathered, four pattern pieces placed, basket delivered; story scene available.
- **Page:** Joseph and his brothers (Genesis 37:1–11).

### J02 — Dreams and Their Meaning
- **Play:** Explore two short illustrated dream gardens, match sheaf and star/sun/moon imagery, assemble picture sequence; watch the narration of Joseph's journey to Egypt after his brothers betray him. The child is not asked to betray or rescue Joseph from the canonical event.
- **Done:** Two picture sequences solved and transition story acknowledged.
- **Page:** Joseph's dreams and difficult journey (Genesis 37).

### J03 — Keep Going
- **Play:** In Egypt, assist with an invented household organization task: sort jars by symbol, deliver water, repair a storage shelf. A separate respectful narration covers Joseph's wrongful imprisonment and interpretation of dreams.
- **Done:** Three jar groups sorted, water delivered, shelf sockets complete; fixed story transition.
- **Page:** Joseph's hardships and continued trust (Genesis 39–40).

### J04 — Pharaoh's Dreams
- **Play:** Enter a hall containing symbolic dream boards. Match seven plentiful and seven scarce symbols into two seasons, then arrange the correct chronological sequence. Joseph explains the dream's meaning; guessing is a picture puzzle, not divine revelation by the player.
- **Done:** Both seven-symbol sets and timeline complete; Joseph's plan narrated.
- **Page:** Preparing for years of famine (Genesis 41).

### J05 — Store the Harvest
- **Play:** Harvest or collect grain from three nearby farms, load transport baskets, guide the cart along an easy route, fill labeled granary bays. Storage level rises visibly; reserve planning is taught without a punishing economy.
- **Done:** Three loads delivered, three bays filled, one cart route completed.
- **Page:** Wisdom and preparation (Genesis 41:47–49).

### J06 — Share What We Have
- **Play:** Greet three travelers, read simple request pictograms/numbers, assemble matching grain baskets and guide them to the distribution counter. A short narrated scene introduces Joseph recognizing his brothers and the family reunion sequence.
- **Done:** Three orders delivered correctly with unlimited attempts; reconciliation story beat available.
- **Page:** Food is shared during famine (Genesis 42–45).

### J07 — A Family Reunited
- **Play:** Prepare a welcome camp, guide a caravan toward the meeting place, restore a broken family keepsake with snap pieces, then watch Joseph reveal himself and welcome his family. The final reflection offers a non-scored choice about making amends.
- **Done:** Camp, caravan and keepsake tasks complete; reunion scene and reflection acknowledged.
- **Page:** Reconciliation and care for family (Genesis 45; 50:15–21).
**Optional replay:** Granary sorting and supply cart route; cloth pattern studio. **Unlock:** Moses; colorful cloth and grain-basket hub décor.

## Chapter 5 — Moses: The Journey to Freedom (8 missions)
**Source:** Exodus 1–4, 5–16, 19–20. **Purpose:** Courage, freedom, listening, community. River reeds, settlement, mountain wilderness and open desert route. Treat enslavement as wrong and painful; no slave-role simulation, combat, killing, or playable plague attacks. The plagues, Passover and sea crossing are fixed story events with gentle narration; acknowledge loss where the passage does, without graphic depictions. Do not reduce Passover or miracles to loot challenges. Moses, Miriam and Aaron are important adult figures with respectful designs.

### M01 — Along the River
- **Play:** Learn the river habitat; find three reeds, weave an illustrated practice basket at a craft table, move across safe stepping stones, then observe the narrated story of baby Moses, his family and Pharaoh's daughter.
- **Done:** Reeds collected, basket puzzle completed, river checkpoint reached; story event witnessed without controlling the infant or putting a baby at risk.
- **Page:** Moses is rescued as a baby (Exodus 2:1–10).

### M02 — The Shepherd's Path
- **Play:** Help adult Moses guide three sheep through a mountain path, clear a fallen obstruction, and find a safe overlook. Narrate the burning bush in a respectful scene; no collection of sacred objects or portrayal of God as a controllable avatar.
- **Done:** Sheep reunited, obstruction cleared, story cue triggered.
- **Page:** God calls Moses (Exodus 3–4).

### M03 — Speak With Courage
- **Play:** Deliver a message to Aaron, visit three community stations and help organize travel necessities; a fixed scene explains Moses asking Pharaoh to let the people go and Pharaoh's refusal.
- **Done:** Message delivered and three task stations acknowledged; narrated encounter complete.
- **Page:** Speaking up for freedom (Exodus 5–6).

### M04 — Ready to Leave
- **Play:** Prepare travel bundles, place a water container on a family cart, help neighbors gather belongings. Illustrated narration explains the plagues and Passover with age-sensitive presentation, never tasks that cause harm. Select simple mode for younger children.
- **Done:** Three family packs assembled and cart ready; story milestone complete.
- **Page:** God leads the people out of Egypt (Exodus 7–13).

### M05 — Through the Sea
- **Play:** Gather with travelers on a safe approach; see the sea open in the fixed story event. Follow familiar markers on a broad, dry passage, help two lagging traveling companions find their group, and reach the far shore. No drowning view, no chase timer, no frightening wall collision.
- **Done:** Two companions guided, four path checkpoints reached, everyone in the task group at safe exit; crossing success recorded.
- **Page:** The crossing of the sea (Exodus 14).

### M06 — Daily Provision
- **Play:** In wilderness camp, observe the narrated arrival of manna; collect a small illustrated family portion and match it to a basket, distribute water and help a neighbor. Do not turn Sabbath/obedience into a penalty system.
- **Done:** Portion puzzle, two deliveries, one neighbor interaction complete.
- **Page:** God provides in the wilderness (Exodus 16).

### M07 — A Community on the Mountain
- **Play:** Help establish camp: locate shade, place water jars, assemble route markers. Approach a marked respectful observation area, hear the story of Moses receiving God's commandments; do not play as God or generate commandments.
- **Done:** Three camp stations prepared; fixed story milestone complete.
- **Page:** God gives the Ten Commandments (Exodus 19–20).

### M08 — Living Together
- **Play:** Practice three imagined community situations: return a lost item, tell the truth about a broken prop, help a tired neighbor. Resolve through action or dialogue; review the journey map from river to mountain.
- **Done:** All three situations resolved with explanation and map sequence finished.
- **Page:** Love, trust and community responsibility; storybook references Exodus 20, without claiming the practice scenarios are the biblical events.
**Optional replay:** Camp organization puzzle; wilderness animal discovery. **Unlock:** David; woven basket and mountain model.

## Chapter 6 — David: Courage and Humility (6 missions)
**Source:** 1 Samuel 16–18, 24; 2 Samuel 5 (selected). **Purpose:** Courage, music, patience and restraint. Shepherd hills, stream valley, village, royal courtyard. David appears in youth and later adulthood. Tell the confrontation with Goliath and its result without showing violence; the child never attacks Goliath or practices weapon targeting. Original instruments and lullabies only.

### D01 — The Shepherd's Hills
- **Play:** Meet David; locate three wandering sheep by tracks and bleats, shepherd them to a pen, refill water and check a gate.
- **Done:** Each sheep in pen, trough filled, gate checked.
- **Page:** David the shepherd and God's choice of David (1 Samuel 16).

### D02 — A Song of Peace
- **Play:** Follow a courtyard route, find three illustrated rhythm symbols, trigger an original gentle instrument pattern by matching sequence cues (visual-only mode available), help prepare a quiet space. David's musical service is narrated.
- **Done:** Three accessible pattern rounds completed and space prepared; no musical accuracy required in reduced-assistance alternative.
- **Page:** David plays music for Saul (1 Samuel 16:14–23).

### D03 — The Delivery
- **Play:** Pack bread and other provisions for David's brothers, carry them along a hillside path, find their camp station, deliver all items and watch the narrated setup of Goliath's challenge.
- **Done:** Three provisions delivered to correct station and story cue triggered.
- **Page:** David goes to his brothers (1 Samuel 17:12–23).

### D04 — Courage Is Not Size
- **Play:** Help calm a frightened fictional camp helper, cross a stepping-stone trail, match symbols representing trust, courage and helping others. A fixed illustrated, non-graphic story explains David defeating Goliath; acknowledge the story's conflict simply, without simulating it.
- **Done:** Companion reassured, trail crossed, symbol exercise completed; narrated story acknowledged.
- **Page:** David's trust and courage (1 Samuel 17).

### D05 — Choose Mercy
- **Play:** Find safe trail clues around a hillside/cave entrance, guide companions to a quiet meeting point, and solve invented choices about walking away from arguments. David choosing not to harm Saul is told separately.
- **Done:** Three clues and companion escort complete; choice exercise resolved; non-graphic story beat recorded.
- **Page:** David spares Saul (1 Samuel 24).

### D06 — A Steady Heart
- **Play:** Help prepare a welcoming village courtyard: fix a gate, carry bread, assemble an original music pattern and connect chapter story images. Narration marks David becoming king without claiming he was flawless.
- **Done:** Three village tasks, story sequence and closing scene complete.
- **Page:** David becomes king (2 Samuel 5:1–5); leaders need humility.
**Optional replay:** Sheep route challenge without time pressure; original rhythm board. **Unlock:** Solomon; sheep figure and instrument model.

## Chapter 7 — Solomon: Wisdom and Building (5 missions)
**Source:** 1 Kings 3, 5–8, 10. **Purpose:** Wisdom, discernment, generosity and craftsmanship. Jerusalem-inspired palace, garden, workshop, temple approach and marketplace. The temple is a sacred story location; no racing, climbing its sacred fixtures or treating them as prizes. Use reference-informed stylization, not claims of a definitive historical reconstruction.

### S01 — What Matters Most
- **Play:** Meet Solomon; solve three everyday fictional choices through simple action: share building materials, help a child find a lost toy, and listen to both sides of a disagreement. Then hear the fixed scene of Solomon asking God for wisdom.
- **Done:** Three exercises resolved and story scene acknowledged.
- **Page:** Solomon asks for wisdom (1 Kings 3:5–14).

### S02 — Think Before You Choose
- **Play:** Investigate a misplaced basket via three environmental clues, compare two people's observations, reconstruct the route on a picture board, and return the basket. No dangerous enactment of the biblical judgment involving a child.
- **Done:** Three clues gathered, inference puzzle resolved with hints, basket returned.
- **Page:** Wise judgment means listening and understanding (1 Kings 3; invented case).

### S03 — The Craftspeople
- **Play:** Visit three work stations, sort wood and stone supplies by shape, deliver them, and assemble a simplified scale-model column and arch. View the larger building site from a safe overlook.
- **Done:** Three correct deliveries and two model objects assembled; temple construction is narrated.
- **Page:** Solomon organizes construction (1 Kings 5–6).

### S04 — A Place of Prayer
- **Play:** Prepare a welcoming public courtyard by guiding guests, placing nonsacred seating and tidying the path; respectfully observe the dedication in a fixed scene. No player ritual grading or manipulation of sacred objects.
- **Done:** Two guest groups guided, three public-space props placed, dedication story acknowledged.
- **Page:** The temple is dedicated (1 Kings 8).

### S05 — Visitors With Questions
- **Play:** Welcome the Queen of Sheba's group, deliver hospitality items, solve three playful invented riddles using visual clues, and organize illustrations of wisdom and building in the journal.
- **Done:** Welcome and deliveries completed, riddles resolved, storybook completed.
- **Page:** The Queen of Sheba visits Solomon (1 Kings 10).
**Optional replay:** Wooden mosaic workshop; marketplace logic puzzles. **Unlock:** Jonah; decorative arch and mosaic.

## Chapter 8 — Jonah: A Second Chance (5 missions)
**Source:** Jonah 1–4. **Purpose:** Compassion, responsibility, listening, second chances. Coastal harbor, sailing ship, gently abstract great-fish transition, Nineveh streets and a shaded hillside. A great fish, as in the text, not a zoological assertion that it was a whale. Do not portray drowning, child entrapment, forced confinement or disaster as play.

### V01 — The Busy Harbor
- **Play:** Meet Jonah near the dock, discover three harbor landmarks, load two cargo objects on a stationary ship, help a sailor organize rope. Hear Jonah's decision to travel away from Nineveh.
- **Done:** Three landmarks, two cargo placements and rope task complete; story cue recorded.
- **Page:** Jonah runs from God's call (Jonah 1:1–3).

### V02 — The Storm at Sea
- **Play:** Use a stationary safe-deck task to secure cargo and match sail/rope symbols while a gentle storm is shown; optional reduced weather. A fixed, non-graphic story tells of the sailors, Jonah going into the sea and the great fish. No steering into danger or throwing any character overboard.
- **Done:** Three cargo anchors and two rope puzzles complete; fixed story transition.
- **Page:** Jonah's storm and rescue by the great fish (Jonah 1).

### V03 — Another Chance
- **Play:** An illustrated reflective scene conveys Jonah's prayer and release without a playable enclosed fish interior. On the beach, find three colorful landmarks, assemble a safe route toward Nineveh, help a traveler retrieve their bag.
- **Done:** Three markers, route puzzle and returned bag complete.
- **Page:** Jonah prays and is given another chance (Jonah 2–3:2).

### V04 — The City Listens
- **Play:** Navigate Nineveh's streets using three landmark clues; deliver harmless supplies to a community station, talk with townspeople, and witness Jonah's message and the people's response. The visitor does not preach in Jonah's place or compel obedience.
- **Done:** All landmarks, two supplies and three conversations completed; story beat acknowledged.
- **Page:** Nineveh responds to the warning (Jonah 3).

### V05 — Compassion for Others
- **Play:** Join Jonah on a shaded hillside, observe the plant story in a fixed vignette, help restore a nearby fictional traveler shade area and share water. Finish a three-image story sequence about second chances and compassion.
- **Done:** Shade task, water delivery and sequence complete.
- **Page:** God cares about Nineveh (Jonah 4).
**Optional replay:** Harbor cargo puzzle; coastal wildlife and shell trail. **Unlock:** Daniel; ship model and coastal flowers.

## Chapter 9 — Daniel: Faithfulness (5 missions)
**Source:** Daniel 1–2, 6. **Purpose:** Integrity, courage, wisdom and persistence in faith. Babylon-inspired walled city with shaded courtyards, gardens, library rooms and palace. Daniel and his friends appear in respectful narrative; no player forced into persecution simulation, no lions as enemies or combat. Daniel's rescue from the lions is a fixed story.

### DN01 — Far From Home
- **Play:** Arrive with a guided caravan, meet Daniel and friends, assign packs to their lodging, explore three distinctive city landmarks, and help prepare a simple welcome meal.
- **Done:** Three packs, three discoveries and meal station ready.
- **Page:** Daniel and friends arrive in Babylon (Daniel 1).

### DN02 — Stand by Your Choices
- **Play:** Deliver ingredients to a kitchen, match food images to a respectful request, help communicate the request politely, then assemble a shared meal arrangement. The biblical diet story is not a health challenge, real-life food prescription, or nutritional judgment.
- **Done:** Ingredients placed, request scripted event and table complete.
- **Page:** Daniel resolves to remain faithful (Daniel 1:8–16).

### DN03 — A Curious Dream
- **Play:** Explore a palace study; reconstruct the statue's dream imagery from picture pieces; sort four material tiles and listen as Daniel describes the dream. Treat actual interpretation as narrated revelation, not puzzle-earned spiritual insight.
- **Done:** Four pieces matched and story sequence completed.
- **Page:** Daniel interprets the king's dream (Daniel 2).

### DN04 — Keep Your Promise
- **Play:** Help a fictional student retrieve a journal and complete a promised delivery despite a scenic detour; observe a quiet prayer space. Narrate the decree against prayer and Daniel continuing his practice.
- **Done:** Journal returned, delivery complete, fixed story beat.
- **Page:** Daniel remains faithful despite pressure (Daniel 6:1–15).

### DN05 — Morning Brings Hope
- **Play:** Hear the lions' den story through gentle illustrations and a morning reveal of Daniel safe; no playable imprisonment. Visit a separate wildlife observation area from a safe distance, identify three lion facts after verification, then help friends prepare a welcome meal.
- **Done:** Story beat acknowledged, three observation cards collected, three table supplies placed.
- **Page:** Daniel is delivered from the lions (Daniel 6:16–28).
**Optional replay:** Palace pattern tiles; wildlife observation trail. **Unlock:** Bethlehem; lion figure and ceramic tiles.

## Chapter 10 — Bethlehem: The Arrival (5 missions)
**Source:** Luke 1–2; Matthew 1–2. **Purpose:** Hope, joy, hospitality and welcome. Nazareth and Bethlehem travel represented by scene transitions, hillside shepherd country, warm modest lodging, later visitor scene. Mary, Joseph, baby Jesus, shepherds, and visitors are respectful. The angel announcement, birth, and visits belong to the biblical story; the child cannot cause them. Keep the shepherd visit (Luke) and later wise-men account (Matthew) distinct rather than presenting a single scene as exact Scripture.

### B01 — Good News
- **Play:** Visit a quiet village, greet Mary and a fictional neighbor, find three travel preparation items, and observe the angel announcement as a narrated vignette (no angel impersonation).
- **Done:** Three travel items collected and annunciation story acknowledged.
- **Page:** The angel brings news to Mary (Luke 1:26–38).

### B02 — The Road to Bethlehem
- **Play:** Walk a route alongside the travelers, assist with a slipped bundle, replenish water, and find lodging signs near a bustling but navigable village. Loading transitions represent travel rather than overcompressing geography.
- **Done:** Three checkpoints, bundle assistance, water and arrival tasks complete.
- **Page:** Mary and Joseph travel to Bethlehem (Luke 2:1–5).

### B03 — A Quiet Night
- **Play:** Help fictional neighbors prepare a welcoming area: place clean bedding, a water jar, and a small lantern away from hazards; settle a gentle donkey at a nearby pen. A separate reverent story beat depicts Jesus' birth and the manger.
- **Done:** Three preparations, animal station and birth scene complete.
- **Page:** Jesus is born (Luke 2:6–7).

### B04 — Shepherds Hear the News
- **Play:** Guide sheep to a safe pasture, follow the shepherds' lantern-lit path with two landmarks, then arrive at a respectful observation space as the story of the angel announcement and joyful visit is told.
- **Done:** Flock and two landmarks completed; visit story acknowledged.
- **Page:** The shepherds hear good news and visit (Luke 2:8–20).

### B05 — Follow the Star
- **Play:** In a separate later story scene, follow distant star/landmark cues through a night trail, match three illustrated gifts to the storybook, and greet arriving wise men. Do not claim the exact number of visitors or present the star as something the player controls.
- **Done:** Three landmarks and gift-image matches complete; fixed visit story witnessed.
- **Page:** Wise men visit Jesus and offer gifts (Matthew 2:1–12).
**Optional replay:** Nighttime sheep search; village lantern color workshop. **Unlock:** Walking with Jesus; lantern and star-shaped garden ornament.

## Chapter 11 — Walking With Jesus (8 missions)
**Source:** Selected Gospel episodes and parables. **Purpose:** Love of neighbor, welcoming children, compassion, trust, service and learning Jesus' teachings. Lakeshore, fishing village, meadow, hillside path, hospitality courtyard, parable-themed story spaces. Jesus is a dignified, consistently designed adult teacher, not a companion pet, player avatar, vending machine, or source of power-ups. Miracles occur in fixed stories, not as player abilities. Parable reenactments use distinctly framed illustrative spaces.

### G01 — Come and See
- **Play:** Meet lakeside fishermen; help sort nets, deliver two baskets, repair a simple illustrated net pattern, and follow the lakeshore route as the calling of disciples is narrated.
- **Done:** Two deliveries, net puzzle and shoreline arrival complete.
- **Page:** Jesus calls disciples (Luke 5:1–11).

### G02 — The Hillside Teacher
- **Play:** Help visitors find a place to sit, deliver water at a community station, discover three hillside landmarks, and listen to short illustrated teachings about kindness, peace and loving others. Include captions and replay.
- **Done:** Two visitor groups guided and three landmarks discovered; teaching scene available.
- **Page:** Selected teachings from the Sermon on the Mount (Matthew 5–7).

### G03 — The Lost Sheep
- **Play:** Enter a clearly labeled parable illustration. Count a small stylized flock, identify one missing sheep, follow clues around a gentle trail to find it, escort it safely home and celebrate without implying God values children by completion.
- **Done:** Missing sheep ID reunited with flock; checkpoints and safe route recorded.
- **Page:** The parable of the lost sheep (Luke 15:3–7); simplified flock count is gameplay abstraction.

### G04 — A Neighbor in Need
- **Play:** Enter the Good Samaritan parable illustration, whose injury is gently implied. Find safe clean supplies, bring water to a resting traveler, signal an adult helper, and guide them to a welcoming inn. Child is not asked to administer medical treatment or decide a victim's worth.
- **Done:** Three supplies and adult-helper/inn tasks completed.
- **Page:** Loving your neighbor (Luke 10:25–37).

### G05 — Enough to Share
- **Play:** Help three groups find places in the meadow, locate a small basket of food, deliver it to a preparation station, watch the fixed story of the feeding miracle, then assist with distributing food and gathering leftover baskets.
- **Done:** Three groups seated, starting basket delivered, three distribution and three cleanup stations complete; miracle cannot be activated or repeated as an ability.
- **Page:** Jesus feeds the multitude (Mark 6:30–44; John 6:1–14).

### G06 — Peace on the Water
- **Play:** Help prepare a boat at the dock, install two rope/seat props, board a safe guided boat sequence; hear the story of Jesus calming the storm. After the fixed story beat, follow lake markers back to shore. Reduced-motion option, no waves that can harm player.
- **Done:** Two prep tasks and three guide markers; story event acknowledged, boat arrives at safe dock.
- **Page:** Jesus calms the storm (Mark 4:35–41).

### G07 — Let the Children Come
- **Play:** Meet families near a gathering spot, help a younger fictional child find their grown-up, place a blanket for visitors, and play a short cooperative matching activity with friendly NPCs. Watch the story of Jesus welcoming children.
- **Done:** Child reunited with grown-up, blanket placed, matching activity resolved, story acknowledged.
- **Page:** Jesus welcomes children (Mark 10:13–16).

### G08 — Love in Action
- **Play:** Choose the order of three neighborhood acts of service (return a borrowed item, help carry food, invite a lonely child to a group activity); return to the lakeshore and assemble the storybook's lesson pictures.
- **Done:** Three service tasks, picture sequence and closing reflection complete; actions are examples, not a system to earn salvation.
- **Page:** Love God and love your neighbor (Matthew 22:34–40).
**Optional replay:** Fishing-net pattern puzzle (no required hooking/killing animals); trail of kindness encounters. **Unlock:** Resurrection; lake boat model and gathering blanket.

## Chapter 12 — Resurrection: Hope Lives (5 missions)
**Source:** Luke 22–24; John 19–21; Matthew 28 (selected). **Purpose:** Central Christian themes of Jesus' death, resurrection, forgiveness, hope and sharing good news. Jerusalem-inspired guest room, quiet garden pathways, tomb overlook, road and lakeshore. Explain Jesus' crucifixion and death honestly in a gentle illustrated/narrated sequence; never reenact the torture, execution or make it the child's failure. Optional brief retelling and content note for grown-ups; do not erase the death or make it simply a disappearance. Carefully represent resurrection as biblical testimony, not something the player accomplishes.

### R01 — A Meal Together
- **Play:** Help prepare a nonsacred guest space and place three ordinary hospitality items. Listen as the Last Supper is told in a fixed scene; do not turn communion into cooking bonuses, scoring or ritual simulation.
- **Done:** Hospitality props placed and story beat acknowledged.
- **Page:** Jesus shares a last meal with disciples (Luke 22:7–23).

### R02 — A Difficult Day
- **Play:** Walk a quiet garden path with slow-paced ambient sound, help a fictional neighbor retrieve a lantern, find a safe place to sit. An age-sensitive story scene explains Jesus' arrest, crucifixion, death and burial without graphics. Player can pause, choose a brief text/audio version or exit; return later without losing progress.
- **Done:** Optional comfort tasks offered without gating the biblical testimony; story summary acknowledged and safe checkpoint saved.
- **Page:** Jesus dies and is buried (Luke 23; John 19).

### R03 — The Empty Tomb
- **Play:** At sunrise, follow a garden trail and join an observation point as the biblical account of the empty tomb is told. Discover three morning landmarks, then witness the announcement of resurrection. The tomb opening is a fixed story event, never a lock puzzle or player rescue.
- **Done:** Three landmarks and story announcement acknowledged.
- **Page:** Jesus is risen (Luke 24:1–12; Matthew 28:1–10).

### R04 — Good News on the Road
- **Play:** Walk a short scenic route toward a village, help prepare a welcoming seat and meal space; hear the road-to-Emmaus story. Revisit the lakeshore via transition and hear the appearance to disciples; preserve their distinction in storybook.
- **Done:** Route checkpoints, two hospitality tasks, both story beats acknowledged.
- **Page:** Jesus appears to followers after the resurrection (Luke 24:13–35; John 21:1–14).

### R05 — Carry the Light
- **Play:** Help the neighborhood with three previously learned interactions chosen from care, delivery and navigation. Return through the final portal into the Garden of Light, where the completed chapter illustrations are arranged along the path. Finish with an optional reflection, replay invitation and a meaningful ending.
- **Done:** Three chosen service tasks, return portal, completed storybook and final scene. New calendar/time does not reset completion. All chapters remain replayable.
- **Page:** Hope, love and sharing good news (Matthew 28:16–20; Acts 1:8 may be referenced as a subsequent story, not silently merged into this scene).
**Optional replay:** Sunrise wildlife walk; garden memory wall arrangement. **Unlock:** Full campaign celebration, replay library, all earned decoration slots; future stories remain separately scoped expansions.

## 5.13 Chapter completion rules
Every chapter must have a distinct landmark visible within the first minute, main interaction cycle introduced before optional exploration, at least one meaningful environmental change, at least one memorable scripted story sequence, a calm reflection, a hub return and a collectible storybook page set. Earlier chapters must stay playable after later additions. Show chapter progress by completed missions, not a spiritual meter. A player doesn't need a perfect collection, quiz grade, or all side activities to finish the story.

# 6. World, characters, animation and sound

## 6.1 Visual target
A warm, hand-crafted 3D adventure with rounded forms, appealing proportions, expressive characters, painterly materials, readable silhouettes, varied vegetation and natural terrain. It must feel like an intentional illustrated world, not block characters scattered across a flat plane. Original designs and human/animal models; never copy a proprietary game's assets, exact appearance, levels or music. Color and lighting are warm and welcoming, but each region has its own palette. Avoid magical neon clutter, noisy HUD, repeating props visibly in grids, hard plastic default material, empty flat green ground, primitive-only NPCs, and oversized text labels hovering everywhere.

- **Eden:** layered meadow, moss, clear streams, water sparkle, flower-filled groves.
- **Noah:** rolling green valley, timber and stone, earth paths, substantial timber ark, open animal paddocks, river, conifers and warm sky.
- **Abraham:** ochre soil, grass pockets, cloth tents, well, trees, starry desert sky.
- **Joseph:** Nile-inspired greenery, clay, warm stone, shaded market and granaries.
- **Moses:** reeds, dry canyons, layered desert rock, warm camp fabric, broad shore and mountain.
- **David:** hillside limestone, short meadow grasses, sheep trails, stone village.
- **Solomon:** carved stone, cedar, shaded gardens, tile patterns, dignified civic spaces.
- **Jonah:** blue coastal palette, rope/wood docks, sail silhouettes, sandstone city.
- **Daniel:** earth-tone brick, blue accent tile, gardens, courtyards and shaded halls.
- **Bethlehem:** limestone village, golden lanterns, dry meadow, night skies.
- **Jesus:** lake reeds, fishing docks, olive trees, stone paths, wildflowers.
- **Resurrection:** soft dawn, quiet gardens, warm light, lake morning and restful village.

## 6.2 Scale and composition
Use meters consistently in data, character controller and collision. Human scale and terrain scale must agree. The existing Noah ark was designed at approximately 137 m long (300 biblical cubits with an approximate conversion); confirm model units and bounding box before scene integration. Never scale the whole world to fit a camera shot or squeeze it into an empty yard. The supplied valley is approximately 250 × 200 m; validate actual bounds from imported scene metadata. Use broad outdoor sightlines, near/middle/far detail layers, at least two distinguishable routes and authored landmarks. Keep gameplay routes comfortably short: landmarks 15–35 m apart around tutorials, with exploratory paths longer when appropriate. Use visual perspective, hills, trees and mist to reveal the scale; don't make movement artificially fast. The full campaign uses connected chapters loaded separately instead of one enormous scene.

- Place interactables near a plausible source or destination; no randomly floating piles.
- Ground contact: props and grass root into terrain, feet follow slopes, boats align to water, shadows visually ground actors.
- Use dense foreground clusters and pockets of negative space, instead of uniform grass.
- Include safe walkable boundaries disguised as terrain, fences or rivers; offer a visible route back.
- Do not route player through decorative props, deep water, inaccessible interiors or locked story areas. Every required mission anchor has a reachable collision-safe route.

## 6.3 Character model specification
Create a coherent character family using original, rounded stylized meshes: expressive eyes and brows, clean facial silhouette, soft stylized hands, human proportions rather than cubes, period-inspired varied fabrics and earth-tone dyes. Distinguish age and role with silhouette/clothing/voice rather than stereotyped features. Player character should look child-like but represent a fictional traveler; choose several skin tones, hairstyles and modest clothing variants, all functionally equal. Do not require name, birthday, photo or identity data.

Reusable human rig: root, hips, spine/chest, neck/head, upper/lower arms/hands, upper/lower legs/feet; optional face blend shapes. In-place locomotion with animation blend drive from actual movement; author foot planting and hand socket offsets. Named clips: idle, walk, run, jump_start, jump_air, jump_land, turn, wave, talk, pick_up, carry_idle, carry_walk, place, build, sit, happy, inspect. Blend transitions with short fades. NPCs have idle variants, breathing, head look, subtle gestures, walk, seated and task-specific animations. Player must remain the same scale across worlds. Support age-stage variants for Joseph, Moses and David where chapter phases require them. Respectful designs for Jesus and all sacred characters; do not depict God as a controllable humanoid.

## 6.4 Animals
Use coherent, distinct animal silhouettes (sheep, goats, deer, donkeys, birds, cattle, camels and others as needed). Each has an original rig appropriate to anatomy, idle/walk/trot, look, graze, rest, alert and gentle interaction; birds include perch and flight (scripted where required). Animals must animate continuously near player, use terrain contact, have believable acceleration/turning, avoid piling, and remain distinct individually through stable IDs. Limit simultaneous simulation by distance and chapter needs. Each pair has a stable pair ID and member IDs, not just species count. Gameplay companions follow a target/waypoint chain rather than teleporting every frame. Gentle recovery teleport only out of sight, or an explicit friendly recall. Wildlife remains untamed and observed from safe distance; tame animals can be gently escorted. No catching, injuring or weapon mechanics.

## 6.5 Environment motion
Living environments are required, not a cosmetic stretch goal. Layer coherent wind and weather movement.
- Water: moving texture/normals or shader, shoreline highlights, subtle foam around rocks, waterfall UV scroll and spray; water movement follows the visually downhill direction. Low tier uses simplified animated surface. No physics simulation required for decorative water.
- Trees: trunks stable; foliage/canopy use lightweight wind deformation, branches subtly sway; vegetation must not sway as one synchronized rigid field.
- Grass: instanced patches, vertex wind with base anchored; distance fading/density tiers; realistic variation and silhouettes.
- Clouds, birds, insects and falling leaves: sparse motion with sensible travel and distance culling. Avoid visual clutter.
- Rain/storm: optional audio/visual intensity, sheltered interior sequence, no unnecessary flashes. Maintain navigation contrast in night, dusk and rain.
- Lighting: baked/ambient lighting and one primary directional light preferred for mobile; selective shadows and limited postprocessing. Scene transitions for long biblical durations instead of real-time waits.
- Reduced motion: disable camera shake, intense weather, screen effects and heavy particles; cap vegetation movement if requested while keeping cues readable.

## 6.6 Existing Noah art package — integration rules
Retain the existing full/mobile world if already imported, and examine the actual project and delivered assets first. Previous package naming, subject to verifying presence and paths:
- `noahs-valley-world.glb` and `noahs-valley-world-mobile.glb`
- `world-placement.json`
- `world-navigation.mjs`
- `three-world-loader.mjs`
- `environment-motion.mjs`

The existing environment motion module may expose an installer such as `installValleyMotion` with `update(dt)`; inspect its exports, expected scene/material names and cleanup requirements before integration. Use a single delta-time update per animation frame, clamped after tab switches; dispose motion system on scene exit. Never animate duplicate scenery or rescale until verifying source bounds. Preserve separate quality profiles. Do not claim files are loaded or functions work without checking the actual current source and runtime. If files are missing, tell Mike which ones are required, then request them; do not silently replace the designed visual assets with primitive placeholders.

## 6.7 Asset pipeline and source control
Organize by reusable versus chapter-specific:
`assets/shared/characters/`, `animals/`, `props/`, `materials/`, `audio/`; `assets/worlds/eden/`, `noah/` etc.; `content/chapters/`; `systems/`; `tests/`.
Each model/scene package includes GLB, preview screenshot, units, bounding boxes, pivot/orientation, animation clip list, collision/navigation specification, material/texture count, LOD/mobile variant, usage/license notes and tested import instructions. Prefer glTF 2.0. Export meters, scene roots at declared transforms, meaningful node names; consistent up/forward axis after exporter/engine conversion. Atlas textures and share materials, exact collision simplified separately. Keep source models so edits remain possible. Reject missing textures, inverted normals, incorrect rigs, broken animations, floating feet or excessive triangles before integration. Use original or properly licensed material only, document source/license. Claude should not invent assets simply because existing ones haven't loaded.

## 6.8 Audio and reading support
Original instrumental score with distinct chapters, calm loopable ambience (water, birds, wind, wood, village life), soft action feedback and voice/narration with captions. No copyrighted recordings, themes or distinctive melodies. Voice should be kind, clear, unhurried, not condescending; no forced spoken prayer. Optional narration of all objectives and story text; original writing using accurate references. Separate volume controls for narration/music/effects; mute and no-autoplay handling. Audio never the only mission cue. No audio collected from child or microphone access. Verify copyright/permissions and content appropriateness of any chosen Bible translation before quoting text; original paraphrases and reference labels are default.

# 7. Interface, settings and accessibility

## 7.1 Screens and navigation
| Screen | Required behavior |
|---|---|
| Title | Warm chapter vista with Continue (if save exists), New Adventure (otherwise), Settings and Grown-up Area. No lengthy opening menu tree. |
| Profile selection | Optional local profile slots with preset icons and names/nicknames. No mandatory online identity. |
| First-start | Choose Guided or Explorer assistance with example; both have the same stories. Preview narration/subtitle and movement settings. |
| Chapter map | Garden portal and illustrated timeline of all 12 chapters; completed, available and locked clear through icon + label, not color alone. Locked chapter shows prerequisite. |
| In-world HUD | Compact current objective, interaction prompt, minimal direction cue, pause; optional compass and map; touch controls only where appropriate. No persistent panels blocking view. |
| Journal | Storybook chapter pages, Bible references, wildlife discoveries and optional collection list. Show unlocked/total with no guilt-inducing missed marks. |
| Dialogue | Portrait or character focus, very short readable lines, continue, captions, replay voice and optional skip summary. Remain readable over bright/dark scenery. |
| Pause | Resume, objectives, storybook/map, settings, return to Garden, save/exit. No puzzle timer advances while paused. |
| Chapter result | A calm celebratory view, unlocked page/decor item, Return to Garden or replay activities. Avoid reward storms/loot animation. |
| Garden decoration | Select permitted position, preview/rotate/place, move/remove and undo; no in-app purchase prompts or randomized prizes. |
| Grown-up area | Explain chapter references, content notes, controls, assistance, privacy, optional local reset with confirmation. Adult-oriented settings separated from gameplay. |

## 7.2 HUD and feedback rules
Current task is one concise sentence followed by meaningful counter, e.g., “Bring wood to Noah — 2 / 3.” Next objective updates immediately; show completed feedback once. Direction markers appear only for active goals/explicit guidance; point along navigation route when straight-line path is blocked. Clear target highlight when far or unavailable; accessible color + shape/icon. Touch targets generously sized and spaced, not under the device safe area or near system navigation gestures. World text has readable contrast, scale limits and no permanent floating clutter. During a cutscene hide or disable movement intentionally and restore it afterward, including after skipping or app resume.

## 7.3 Accessibility and assistance
- Guided: prominent route breadcrumbs, fewer simultaneous choices, explicit narration, automatic hint after inactivity, larger interaction distance when safe, optional puzzle simplification. Explorer: more landmarks, fewer hints, richer optional puzzles. No difference in unlocks.
- Independent settings: captions size, text scaling/readable font, volume sliders, hold versus toggle interaction, inverted camera, sensitivity, left/right-handed touch layout, reduced motion, simplified weather, auto-camera gentle assist, high-contrast marker shapes, hint reset.
- Don't rely on red/green, reading alone, precision jumping, speed, loud noises, drag-only gestures, or a specific controller. Keyboard and pointer, virtual joystick and touch, and standard gamepad input should work via one action abstraction. Every menu can be dismissed using the same input device.
- Resume tutorials, story narration and pause after app focus/visibility changes. Portrait layouts may recommend rotation without trapping user in an unusable page; landscape is primary.
- No required precision timing, dialogue countdown, lives, forced competition, public leaderboards or punishment for assistance. Accessibility is a release criterion, not post-launch polish.

# 8. System architecture and content contract

This document is engine-agnostic at the design level; preserve the existing web/Three.js pipeline if confirmed. Do not migrate to another engine or rebuild the project merely to satisfy a new design document. Establish modular boundaries before adding dozens of mission objects. Separate authored content from scene/rendering code.

## 8.1 Required systems
| System | Contract / responsibilities |
|---|---|
| App/Scene manager | Startup, main menu, hub, chapter scene load/unload, phase transitions, loading/error/retry, safe spawn, pause/visibility. One live world simulation; unload resources. |
| Input actions | device-independent move, look, jump, interact, confirm, back/pause, map, journal; remap/deadzone; input focus arbitration. |
| Controller/camera | fixed-rate collision-aware locomotion, grounded state, slopes/steps, jump, camera occlusion avoidance/follow distance, no input leakage into menus. |
| Interaction registry | Stable interactable IDs, world anchor, radius, prompt, eligibility, type, event and mission link. Resolve nearest eligible/aimed target; ignore unreachable targets and repeated input. |
| Mission manager | Load data definitions, evaluate prerequisites, start/activate/checkpoint/complete mission, evaluate objective predicates, persist idempotently and emit UI events. |
| Inventory and carry | Lightweight mission-bound item IDs, carry state, sockets, delivery ownership, item respawn and duplicate prevention. Not a loot grind. |
| Animal AI | Stable animal/pair IDs, states idle/wander/alert/follow/wait/settle/arrived, navigation, avoid congestion, valid checkpoints, recall/recovery. |
| Navigation | Traversable region graph/navmesh or waypoint routes, terrain height and collision; accept reachable objective anchors; map markers and safe travel. |
| Activity controller | Reusable matching/sorting/building/timeline/dialogue/choice/garden/craft/boat activities; UI independent of story mission logic. |
| Narrative | Ordered story beats, age variants, illustrations/voice/captions, skip summary; never mutate canonical event sequence from gameplay branch. |
| Chapter progression | All required mission completions, chapter finish scene, portal access, hub page/decor rewards, independent replay data. |
| World simulation | Weather/lighting presets, wind/water motion, animal/NPC schedules, environmental task state; scene-time and narrative phases separated. |
| Save | Versioned local storage, validated snapshots, rollback if write fails/corrupt, explicit migrated IDs, checkpoints, per-profile slots. |
| UI and accessibility | Objective/hint updates, settings, focus, control schemes, captions/read-aloud, touch safe areas, storybook/map. |
| Audio | Shared sound mixer, looping crossfades, optional narration and sound alternatives, pause/cleanup. |
| Diagnostics | Developer-only FPS/frame timing, load time, memory/asset stats when available, mission event log, navigation checks and checkpoint test tools. No hidden tracking of children. |

## 8.2 Mission definitions and event model
Use a data-driven manifest rather than one long conditional script. IDs in this document are the stable design vocabulary. Example schema (illustrative, adapt to existing engine):
```json
{
  "id": "N02",
  "chapterId": "noah",
  "title": "Builder's Helper",
  "prerequisites": ["N01"],
  "phase": "before_flood",
  "startAnchor": "noah_bench",
  "objectives": [
    {
      "id": "N02-collect-deliver",
      "kind": "deliver_unique",
      "requiredIds": ["wood_01", "wood_02", "wood_03"],
      "target": "bench_supply_zone",
      "hint": "Look around Noah's work yard for wood bundles."
    },
    {
      "id": "N02-build",
      "kind": "fill_sockets",
      "requiredIds": ["frame_socket_01", "frame_socket_02", "frame_socket_03"],
      "hint": "Match each piece to the shape on the frame."
    },
    {
      "id": "N02-inspect",
      "kind": "interact",
      "target": "noah_bench_inspect"
    }
  ],
  "mechanics": ["MECH-COLLECT", "MECH-CARRY", "MECH-BUILD", "MECH-INTERACT"],
  "storyPageId": "noah_building",
  "completion": "all_required_objectives",
  "checkpoint": "noah_work_yard",
  "nextMissionId": "N03"
}
```
This is the target format and a specific N02 example, not a command to assume those anchors are in current assets. Author/verify their actual placements. All definitions must validate required IDs, stage order, world/phase, interaction targets, prerequisites, unlock cycles, chapter references, checkpoint location, asset references and text/narration keys. Mission objectives are short and visible when active. Side objectives separate from required.

**Event examples:** `interact`, `dialogueFinished`, `landmarkEntered`, `itemPicked`, `itemDelivered`, `socketFilled`, `animalArrived`, `pairCheckedIn`, `activitySolved`, `storyBeatAcknowledged`, `missionCompleted`, `checkpointReached`, `chapterCompleted`. Events carry actor/target ID, mission/phase, stable event or completion key and optional payload. Evaluate against current objective and current world. If repeated after save/resume, they must not award pages twice or skip tasks. Avoid raw counters that can be farmed by clicking one item repeatedly. Validate events that depend on actual state (e.g., animal physically arrives at correct zone).

## 8.3 Mission and chapter state
Mission: `locked → available → active → objectives_in_progress → completion_scene → completed`. Active state may pause or recover without forgetting completed objectives. Terminal completion is immutable for story; replay uses separate session state. A task can be marked complete only when its predicate succeeds or a designed accessible equivalent succeeds. Story skip acknowledges the same narrative milestone and summary but never automatically completes unrelated gameplay. Use explicit transitions for worlds/eras; Noah's flood, Joseph's transition to adulthood, Moses' desert travel and other fixed events are phase-scene changes with saved snapshots, not uncontrolled time progression.
Chapter: unlocked when previous chapter complete (Eden initially available), completed when all required missions and finale recorded. Returning to hub never loses progress. Replaying earlier chapters does not roll back later story.

## 8.4 Save model and recovery
Minimum persisted data: schema version, profile ID, settings, active chapter/phase, active mission/objective IDs and completed item/pair/socket sets, checkpoint, chapter unlocks/completion, storybook page IDs, wildlife discoveries, decoration inventory and layout, completion reward IDs. Save atomically after each objective, chapter result and explicit exit; debounce high-frequency state, no per-frame writes. Position snapshots validated against bounds; repair invalid positions to checkpoint. Save migration table maps existing named missions to stable N01/N02/N04; inspect the old schema before migrating; preserve a backup, never wipe unrelated progress. Avoid making planned-only N03 an impossible prerequisite in a migrated N04: record known completed missions and provide N03 opportunity when N02 valid, while allowing verified previous N04 progress to remain. In new profiles use intended order N01→N08.

Test reload in every objective stage, after carrying item, after placing, while animal follows, after mission completion, during scene transition, after a skipped scene, after a corrupted or unavailable storage response. When storage is unavailable, communicate local save limitation and offer safe supported alternatives; do not claim persistence if not observed. No required account, online service or personal data in v1. Cross-device/cloud saves only if future parental controls/privacy architecture is explicitly approved.

## 8.5 Scene and world manifests
Each phase scene specifies bounds, quality variants, spawn/checkpoint anchors, colliders, routes and walkable regions, mission anchor IDs, NPC/animal IDs, world landmarks, portals, hazards/recovery, lighting/weather preset, audio zones, interaction sockets and story trigger volumes. All required targets validated at load and through traversal tests. Keep narrative anchor placement independent of display mesh names where possible. Scene loading must be cancellable/retryable; remove event subscriptions, audio, textures/models and animation resources at exit, and ensure returning to a world doesn't duplicate actors.

# 9. Performance, packaging and platform requirements

**Development targets (proposed, measured and revised on actual devices):** smooth 60 FPS on capable target devices, stable 30 FPS on supported lower tier, with responsive input and stable frame pacing. Never advertise targets as measured results. Initial diagnostics use actual load times, frame-time percentiles and median FPS, test in real Safari/iPhone and iPad, Chrome/desktop, plus gamepad if supported. Cloud/software browser FPS is a development diagnostic only. Choose and document a minimum supported device set with Mike after physical tests.

## 9.1 Practical budgets and optimization plan
- Start from existing full/mobile Noah asset; capture current geometry counts, draw calls, GPU/CPU frame cost, JS size, textures, shader compile, compression, network/download and peak scene memory where available. Do not blindly substitute simple scenery to improve a counter.
- LODs: mobile variant on appropriate hardware, foliage instancing and distance falloff, distant props use inexpensive geometry/materials, reduce shadow casters, particle density, reflection complexity, pixel ratio and water shader cost. Keep essential navigation and interactive actors visible in every tier.
- Initial working targets (not guaranteed): mobile active visible geometry on order of 150k–300k triangles, draw calls around 100–150 or less, mobile texture atlases mostly 512–1024, selective 2048 where visible, cap mobile pixel ratio adaptively, use one main shadowed light. Adjust based on measured real-device performance; counts alone are not a pass.
- Batch static props with compatible materials; instanced grass/trees where possible; distance-throttle AI and inactive animation updates, retain exact simulation state. Avoid temporary vectors/arrays and garbage allocation in per-frame paths. Use pooled effects, compressed compatible assets, cached path routes, and staged loading. Don't solve performance by removing all environment motion.
- Warm shaders during loading where possible; avoid jarring first interaction compilation. Stage audio/animation loading; show useful progress indicators for large scenes. Keep main thread responsive.
- Verify controller/camera movement at variable frame rates; use delta time correctly with clamping, fixed physics step where needed, no faster movement on high-FPS screens. Pause frame work when app hidden, resume safely.
- Quality levels Auto/High/Medium/Low with manual override and individual vegetation/weather options. Adaptive quality must avoid oscillation and not reset objects or scene scale.

## 9.2 Packaging
Build releases using versioned source and assets, consistent dependencies, asset inventory, reproducible build/start commands, release notes and test manifest. Retain previous known-good versions. Web prototype first; installable app or app-store release is a separate milestone requiring platform adaptation, physical device testing, child privacy review, accessibility review and appropriate store submissions. No false claim of native build or multiplayer capability. Offline capability should be tested before describing it: prefer downloadable/core cached assets and local saves, but clearly indicate required downloads when applicable.

# 10. Content safety, child privacy and player wellbeing

- Core v1 requires no online chat, multiplayer, direct messaging, ads, behavioral tracking, paid loot, real-world purchase prompts, or public profiles. No collection of photos, voice, precise location, contacts, age/birthdate or school.
- If future premium purchase, store integration, analytics or cloud account is proposed, require Mike's separate approval, adult gate and appropriate qualified privacy/compliance and platform review before development/release. No external links or purchases in child-facing play. Do not make legal-compliance claims merely from this design.
- Do not use a virtual “relationship with God” score, spiritual currency, divine judgment for mistakes, pressure to pray, or rewards framed as salvation. Optional reflections are invitations, not a quiz about a child's beliefs. The actual Biblical story is not editable by player choices.
- Avoid gore, graphic harm, weapons/combat, frightening forced camera sequences, gambling mechanics, manipulative streaks and timed scarcity. No child role in harming characters, running dangerous errands, or recreating traumatic biblical events. Sensitive story beats have brief alternatives and grown-up notes; never erase central meaning.
- Respect different Christian traditions; this is Christian Scripture-based storytelling, not a statement that all traditions agree on every interpretation. Do not present speculative architecture, exact character appearance, geography or invented activity as historical fact. Storybook clearly labels passage and adaptation. Include review checkpoints for Bible education, respectful representation and age appropriateness.

# 11. Development roadmap and definition of done

This is a product-sized roadmap with incremental playable deliverables, not a multi-year all-or-nothing task. Estimates depend on existing code/assets and are deliberately not invented. Mike approves scope changes; Claude implements and reports. We ship one polished vertical slice ahead of broad content.

| Milestone | Scope | Exit gate |
|---|---|---|
| M0 — Baseline audit | Preserve current Noah v0.8; inspect code, actual loaded assets, mission/interaction implementation, save, controls, performance. Capture known-good link/build; assign status to N01–N08. | Reproducible baseline, real observed behavior vs planned, issue list, evidence that no working features were destroyed. |
| M1 — Noah playable slice | N01, N02, N04 (existing labels), reliable walk/run/jump, camera/interaction, carry/build/animal follow/pair check-in, objective HUD, mission checkpoint saves. Add temporary development-only ability to test N04 directly, not exposed in campaign. | Start/complete these 3 from clean and resumed states, proper collision and animation, no duplicate counts, no stranded animals, accessible hint/skip. Noah visual quality preserved. |
| M2 — Noah full chapter | Add N03, N05–N08; implement phases, interior, rain, animal departure, rainbow, storybook and chapter result. | All eight missions in intended sequence, save/reload, complete-to-result and replay; performance testing on real iPhone/iPad/desktop; biblical retelling review. |
| M3 — Eden + Garden | Implement Garden of Light hub, E01–E05, first-start tutorial and chapter portal/unlocks; Noah world reached naturally from Eden. | A child can start clean, complete Eden and reach Noah with no adult technical help; persistent hub, reliable chapter switching and book progress; replay works. |
| M4 — Foundations polish | Stabilize shared mechanics; improve character and world assets, accessibility, narration, performance and controller support, all loaded scenes. | Playtest ages 5–8 and 9–12, accessibility pass, stable target device performance, full two-chapter regression; resolve priority blockers. |
| M5 — Old Testament expansion A | Abraham, Joseph, Moses. Build and verify one entire chapter at a time, not 21 unfinished missions. | A01–A06, J01–J07, M01–M08 verified; new reuse mechanics regression-tested. |
| M6 — Old Testament expansion B | David, Solomon, Jonah, Daniel. | D01–D06, S01–S05, V01–V05, DN01–DN05 verified, content and controls tested. |
| M7 — Gospel chapters | Bethlehem, Walking with Jesus, Resurrection. | B01–B05, G01–G08, R01–R05 verified; sensitive and theological content review; complete ending. |
| M8 — Full release QA | 12 chapters, all 73 missions; storybook, replay, gardens, options and save migration, platform/privacy/rights checks. | No critical blockers, tested on agreed real devices, all required accessibility and mission acceptance checks passed, Mike approves release. |
| Future, not v1 | Optional more Bible stories/chapters, local co-op, native distribution or new creative features. | Requires independent proposal, child safety design, product approval and regression plan. No scope creep now. |

## 11.1 Acceptance matrix for every mission
Use one test case for each mission ID in §5; each must meet its unique **Done** criterion plus the following universal tests. Record Pass/Fail/Not Tested and evidence, device/build version, input, quality profile and steps to reproduce.
1. Fresh profile: mission becomes available only when prerequisites satisfied; start anchor is visible/reachable.
2. Objective sequence: prompts match current task, all required IDs exist, every required interaction reachable, completed actions count once.
3. Navigation: visible route, no clip/stuck, correct camera/prompt, safe recovery for fall or misplaced object.
4. Story: intended chapter/phase, correct order, reference, accessible captions/summary, no unreviewed claim or undesired graphic content.
5. Save/reload: before objective, halfway through unique requirements, immediately after completion; state consistent and no duplicates.
6. Alternate assistance: Guided and Explorer each complete; audio muted and reduced-motion options do not block required tasks.
7. Input: touch, keyboard/pointer and supported gamepad with no menu/gameplay input conflicts.
8. Completion: objective list clears correctly, page reward exactly once, next mission allowed, final chapter transition when appropriate.
9. Replay: repeat without undoing cross-chapter progress or duplicating unique reward; optional task remains optional.
10. Regression: previous chapter remains playable; no new blocker or material performance decline without documented acceptance.

## 11.2 Project test matrix
| Area | Required cases |
|---|---|
| Movement/camera | slopes, stairs/bridges, corner wall, ark doorway, narrow trail, jump land, edge recovery, camera behind tree/walls, pause/resume, gamepad deadzone, varying FPS. |
| Touch UI | iPhone and iPad landscape safe areas, both thumbs, accidental touch, orientation, pause/menu scrolling, readable labels, resume after OS/browser interruption. |
| Animal systems | 6 distinct Noah animals, separated pair, obstacle detour, lost path, multiple followers, arrival debounce, wrong pair, restart mid-escort, re-enter scene. |
| Carry/build | two items same species/type with unique IDs, repeated clicks, invalid socket, drop/recover, reload while carrying, full target state. |
| World loading | full/mobile files, missing asset error, scene transition, repeated hub returns, room exits, resource disposal, shader warmup and device memory. |
| Narrative | every fixed story event, optional brief version, captions, reduced weather, skip and replay, exact reference, sensitive content checked; no player-controlled miracles. |
| Progression | E01 first, Eden unlocks Noah, all chapters in order, locked chapter handling, valid old Noah progress migration, independent replay, final ending. |
| Quality/performance | 5-minute and 20-minute sessions, busy animal yard, grass/water max motion, rainy ark, dense town, touch movement, pause and repeated scenes; record measured median/low FPS and frame times and distinguish device from browser emulation. |
| Human playtest | younger children identify controls without adult operating; older children enjoy exploration and problem solving; observation with guardian consent, age-appropriate setting, no collection of personal data in build. |

**Design playtest questions:** Can the child figure out what to do within roughly a minute? Are they playing within the opening 20–30 seconds after loading? Do they voluntarily explore or return to a chapter? Can they explain one story takeaway without a forced quiz? Does a 10-minute session feel rewarding? Are they confused by a marker, bored by errands, or frustrated by control/camera? Record anonymized, guardian-approved observations; improve the task design before multiplying content.

# 12. Claude's immediate implementation brief (copy and paste with this file)

> **Claude — read this document in full and treat it as the design source of truth.**
>
> We are building Little Light for ages 5–12. Eden opens the finished campaign; Noah is our first playable production slice. There are 12 chapters and 73 required story missions defined here, but do not attempt to build them all in this release.
>
> Start by auditing the actual current Noah's Valley project. Keep its existing full/mobile environment and character assets, camera and controller, working UI, and saves. Capture the last known working build before making changes. Inspect actual browser/runtime and code behavior, then label each mission/feature ID as verified, partial, planned or blocked. A mission listed in the storybook is not proof it is playable.
>
> **This build's priority:** M0 and M1. Complete and test N01 Meet Noah, N02 Builder's Helper and N04 Two by Two. Implement reusable movement, interaction, delivery, socket-building, animal escort/pair registration and checkpoint systems if missing. Use the existing developed world geometry and motion modules when actually present; verify paths/exports/imports. Preserve ark scale and the spacious valley, extend appropriate landscaping instead of squeezing it. Make water, grass and trees move efficiently on every supported quality tier. Do not add or redesign the world at random. Build one mechanic once, then reuse it for future chapters.
>
> For N04 allow direct development-only testing while N03 is unfinished. The actual campaign will use N01 through N08 in order. Keep incomplete future missions clearly separate from completed content. Do not unlock all chapters, wipe saves, fake completion or substitute boxes for missing authored assets.
>
> Ensure keyboard, touch controls and supported gamepad feed the same actions; verify camera follow and collision, smooth character locomotion, animal pathfinding, objective UI, hints and save/reload. Measure on available real devices if possible, clearly distinguish any software-renderer tests, and report unsupported targets as unverified.
>
> Deliver a versioned playable build, exact mission/feature IDs changed, acceptance results (including unique IDs and reload), known issues, before/after visual evidence if possible, and a precise prompt for the next milestone. Before moving to M2 (all eight Noah missions), show that N01/N02/N04 genuinely work. If additional art, source or design decisions are needed, tell Mike specifically what is missing and why. Do not change the game direction without approval.

# 13. Scope and decision register

## Set in this design baseline
- Intended age group 5–12; original exploration-first 3D adventure with real gameplay and gentle Christian teachings.
- Start released journey in Eden; finish prototype work in Noah first.
- 12 story worlds, 73 required story missions, hub outside Scripture timeline, optional activities and replay.
- No graphic combat, ads, gambling/loot boxes, public multiplayer, child accounts or forced theology scoring in v1.
- Consistent visual, animation, mission and technical rules, with Mike + ChatGPT creative direction and Claude implementation.

## Proposed decisions for Mike to confirm (not locked by earlier conversation)
- Little Light as working public title; verify naming/branding rights before distribution.
- Campaign selection and 73 mission titles/counts, exact side activities, lesson wording, Guided/Explorer labels, Garden décor/reward quantities and profile design.
- Exact art designs, music/voices, source translation for any actual quotes, portrayal of sacred figures and final educational reviewer.
- Public release format, pricing (if any), minimum physical device support and launch chapter count; this GDD defines full campaign, not a promise that launch must include every chapter.
- No financial expenditure, additional cloud accounts, public deployment, or new purchases authorized by this document.
- Targets/asset dimensions and performance budgets are engineering starting points; Claude must validate them and propose changes if they conflict with real assets or playtests.

## Change control
Each proposed change gets a short ID, reason, affected chapters/mechanics, visual/content or performance impact, test plan and Mike's approval status. Update version/date and affected requirements together. Maintain a prioritized backlog and an implementation status manifest. New ideas can be saved without interrupting the current milestone. Do not relabel the entire game “complete” until every chapter and relevant acceptance gate has been tested.

**End of v1.0.**
