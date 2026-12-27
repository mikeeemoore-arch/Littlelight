# Little Light

A family-friendly third-person Bible adventure for ages 5 to 12. This repository holds the **Noah's Valley** production slice.

- **Design source of truth:** `docs/Little-Light-Master-Game-Design-Document.md`
- **What is actually built and tested:** `STATUS.md`
- **What changed in each version:** `CHANGELOG.md`

## Play it

The current build is published as a single file to the Claude play link. To build that file yourself:

```
python3 tools/build.py        # writes dist/index.html (about 12 MB, everything embedded)
```

Open `dist/index.html` through any local web server. It needs an internet connection the first time, because the 3D engine (three.js 0.147) and two fonts load from public CDNs. Bundling those for offline and app-store use is planned work, not done.

## Test it

```
npm install
python3 tools/build.py
npm test                      # scripted playthrough in headless Chrome
```

The test plays all three built missions with real walking, checks saving, replay, the storybook, fireflies, frame-rate independence and test mode. It runs on software rendering, so it proves logic, **not** real-device performance.

## Layout

| Path | What it is |
|---|---|
| `src/game.js` | The game: movement, camera, missions, animals, storybook, map, saving. One file for now; splitting it into modules with data-driven missions is the next engineering step. |
| `src/shell.html` | The page, styles and screens. |
| `src/navigation.js` | Where feet can go: terrain, bridges, ramp, deck, colliders. From the world art pack, unchanged. |
| `src/environment-motion.js` | Wind and river motion on the GPU. From the motion pack, unchanged. |
| `assets/world/` | The valley (mobile model, textures shrunk for phones) and its placement data. |
| `assets/models/` | The four rigged characters in the game today: explorer, Noah, sheep, rabbit. |
| `assets/m1-incoming/` | Delivered for milestone M1 but **not in the game yet**: goat, deer, explorer with carry clips, measuring rope, wood bundle, mission anchors. |
| `tools/` | Build script and the asset shrinking tools. |
| `tests/` | The scripted playthrough. |
| `versions/` | Source snapshots of every earlier version, v0.1 to v0.10. |
| `docs/` | Design document, asset instructions and provenance notes. |

## Rules of the road

- The world is in meters. The ark is 300 cubits long (about 137 m). Do not rescale it.
- Nothing is called done until it is implemented and tested. `STATUS.md` is the honest list.
- No ads, purchases, accounts, tracking or data collection.
- Storybook text is an original retelling with verse references. Gameplay chores are make-believe and labeled that way.
- Asset rights still need a commercial review before any release. See `docs/ASSET-PROVENANCE.md`.

## v0.13 additions

- `tools/world_gen.py` generates the rebuilt shrubs (`assets/veg/`), the extra ground cover (`assets/world/scatter.json`) and the validated prop placement (`assets/world/dressing.json`).
- `assets/kit91/` holds all 91 World Kit models, full and mobile. `docs/ASSET-INVENTORY.md` says which are in use.
- `assets/world/source/` holds the kit's full and mobile worlds and the ark interior exactly as delivered. The play build uses a compressed copy of the mobile world.
- `docs/V0.13-REPORT.md` has the measurements, what was tested, and what is still wrong.
- Developer panel in the game: five taps on the version label, the ` key, or `#dev` in the address.

## v0.15 additions (M2-A)

- `assets/m2/` is the M2 Noah asset pack exactly as delivered (77 GLBs, hashes match its manifest). `tools/m2_assets.py` prepares the files this version ships; `docs/M2A-ASSET-INVENTORY.md` lists what is used and what is stored for later.
- `src/interior.js` is the inside of the ark (decks, collision, camera, stairs, N03 actions). The build places it into the game script where `src/game.js` says INTERIOR.
- The single-file build is now `dist/index.html` **plus the folder `dist/m2/`** beside it (20 small data files, 7 MB). Serve or publish them together. The modular build carries the same models as `.glb` files.
- `npm run test:n03` is the M2-A acceptance run; `npm test` is still the M1 run and now passes through N03 on its way to N04.
