# Valley Complete Art 02: where it stands (27 Dec 2026)

Branch `valley-art-02`, on v0.23.0. **A candidate for comparison only. Not approved, not on either playtest address.** It supersedes `valley-art-01`.

Done:
- Installer check-only: 194 ready, 0 conflicts. Then applied (asset files only; no source, layout, collision, save or mission changes).
- `world_gen.py` was NOT run (the pack's three world files are kept as delivered). Built with `tools/build.py` directly.
- With the new valley inside the page the page was 17,931,804 bytes: 1,154,588 over the 16 MiB ceiling. The valley is now fetched as its own file (`world/valley.json`, 9.8 MB), the same way the decks are. The page itself is 8.1 MB.
- Valley mission test 82/82; tour at best and lightest graphics, six animals at the ark, no errors; far-model test passes. No loader errors (software rendering).
- Seven matched views, old on the left: `docs/review/valley-art-02-before-after-1.jpg` and `-2.jpg` (landscape only).

Not done (from the pack's return list):
- None of the optional extras is enabled: sky panorama and material helper, hero trees and mossy stones, the 25 village props, six ambient creatures, character colour refinements, the cascade.
- Portrait screenshots; the 30-60 s real-loop movement clip; triangle and draw-call deltas; disposal check; the full test suites on this branch; anything on a device.
- Noah's plank: the pack points out it is a runtime prop (`noah.pl`). Showing it only while he works is a small fix that belongs on the main branch.

Version label on this build: 0.23.0-valley2.

## v0.23.0-valley3 — extras switched on (candidate only)
- Painted sky panorama (`art/sky.jpg`, 171 KB) replaces flat blue + ball clouds in the valley; falls back to the old sky if the file fails to load. Fog colour from the pack.
- Five landmark pieces (mobile versions, ~127 KB each, separate files): olive and oak framing the first view, mossy rocks by the junction, willow by the river, acacia on the way to the ark. Each has a round collider.
- Noah's plank no longer shown aboard the ark or on dry land.
- NOT enabled: surface textures, macro terrain paint, ambient animals, character albedo, cascade.
- Checked (headless Chrome, software rendering): M1 82/82, tour gq0 six animals no errors, lod pass, voyage n06 pass. Not rerun: full suites, portrait, device.
