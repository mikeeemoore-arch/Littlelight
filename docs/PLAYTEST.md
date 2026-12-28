# The permanent playtest page

One private page, always the latest tested build: **"Little Light Playtest"**, https://claude.ai/artifact/LHGS7d1A3KN3fP6RPdtRkG (slug `9c230bb8-9a6e-4115-abcc-38c3d12f19a5`). Mike switched link sharing on (27 Dec 2026): anyone with the link can open it. Updates need `shared_live: public` and the title.

## Releasing a build to it

1. Full regression passes (see STATUS.md), including `node tests/update.js <previous build's dist folder>`.
2. Update the SAME page: publish `dist/index.html`, `dist/m2/*`, `dist/audio/**` to that slug with the live version as base. Never create a new page for the playtest. Models first, audio in a second call (size limit per call).
3. Files that no longer exist in the new build must be listed for removal.
4. The title screen shows the version (`VER` in src/game.js). Bump it for every build that goes to the page.

## Why progress survives an update

- The save lives in the browser's storage for that page's address. The address never changes, so the new build reads the old save.
- Save format v4 is only ever added to. `applySave()` fills in anything a newer build needs (`migrate`, `migrate014`, `migrate015`, `voyMigrate`).
- The first time a build opens a save made by another build, the save as it was is copied once to `little-light-save-prev`.
- Models and sounds are fetched with `cache: 'no-cache'`: the browser asks the server each time whether its copy is still current.

## Rollback

Every earlier build stays as its own private page (v0.13.2 public "Little Light", v0.14.1, v0.15, v0.15.1, v0.15.2 art, v0.15.3, v0.16 audio), as a git branch, and as a source ZIP. The playtest page also keeps its own version history. To roll back: publish the older build's files to the playtest slug. An older build ignores save fields it does not know.

## Not verified

Tested here: Chrome, old build then new build at one address, browser fully closed in between (`tests/update.js`). **Not tested: Safari, an iPhone, or the Claude page itself.** Whether Safari keeps this page's storage between visits (and for how long) can only be seen on the phone. If it does not, the fallback is a plain hosted address (for example Netlify, which is connected), which needs Mike's approval because the address would be reachable by anyone who has it.
