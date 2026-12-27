# Exterior world integration report (v0.12, branch `m1-noah-world-polish`)

Baseline: `m1-noah-slice` at 5b4cf75 (v0.11.2). three.js 0.147.0. Review build: the Little Light play link.

## Assets
| File | SHA-256 (first 12) |
|---|---|
| Kit mobile world, as delivered | 90fe02cff498 (matches the kit manifest; its base edc1c9f13ee4 matched the repo) |
| Kit full world, as delivered | 4c92ccad31be (kept in `assets/world/source/`, not loaded by the play build) |

The play build embeds ONE world file for every device: the mobile export, with normals, colours and texture coordinates
compressed and positions untouched. Reason: the single-file play page has a 16 MB limit (page is now 14.4 MB).

## What was integrated
1. Assembled exterior world swapped in (base hashes matched, so a straight swap). Placement map, colliders, anchors, navigation unchanged.
2. Ground micro-detail (`noah-polish` module, adapted for three.js 0.147: texture encoding name only). 20 terrain chunks patched.
3. Wind module: byte-identical to the one already installed, so nothing was installed twice.
4. Lighting: the old two-light rig was removed and replaced by the kit's single sun and sky light. Intensities were
   retuned for three.js 0.147 (sky 0.8, sun 1.6; the kit's 1.25 / 2.1 assume newer light units and washed the scene out).
5. Real shadows at the top quality step only: structures, rocks and characters cast; trees also cast on non-touch devices.
   When automatic quality steps down, shadows switch off and the soft blob shadows return.
6. Fourteen individual kit props placed as set dressing (yard, animal gathering area, village market), each off the roads,
   solid ones with a small collider.

## Drawing load, same camera, same settings (headless Chrome, software renderer, 844x390)
| Stop | Draw calls before | after | Triangles before | after |
|---|---|---|---|---|
| spawn | 394 | 426 | 541146 | 523753 |
| village | 274 | 315 | 422242 | 422895 |
| orchard | 174 | 186 | 248198 | 246762 |
| meadow | 350 | 347 | 499604 | 449889 |
| forest | 251 | 294 | 449264 | 449350 |
| main bridge | 287 | 341 | 437688 | 440309 |
| village bridge | 188 | 240 | 357618 | 370096 |
| river | 332 | 403 | 501940 | 514883 |
| work yard | 147 | 197 | 258808 | 301333 |
| ark ramp | 196 | 215 | 340254 | 353583 |
| animal area | 165 | 185 | 314532 | 327999 |
| sheep pen | 137 | 210 | 286272 | 339020 |

"After" was measured with all six mission animals standing at the ark; "before" could not place them (older test hook), so the
ark-side rows favour "before" slightly. The shadow pass is NOT included in these counts.
Frame times from the software renderer were not stable enough to report. **No real phone, iPad or desktop GPU was measured.**
Cold load in the headless browser: 796 ms before, 887 ms after (local file, not a network load).

## Not done / not verified
- No real-device frame rate, memory or thermal measurement. No gameplay video.
- The full-detail world is not used by the play build.
- 77 of the 91 individual models are not placed individually (many are inside the assembled world already).
- Ark interior untouched (next stage, after review).
