# Little Light — M1 actual 3D asset integration

**Target:** Claude's reported v0.10, not the previously audited v0.8. This delivery provides actual binary models, not conceptual illustrations. No changes have been made to Claude's v0.10 source or live Artifact.

## Decisions for Mike to approve

1. GitHub first: create a private repository under Mike's account and connect Claude using the supported GitHub integration. Preserve a tag/branch of the working v0.10 build before refactoring. Keep secrets out of Git; use static asset files, Git LFS or agreed asset hosting rather than one huge HTML file. Do not publish a repository or create a paid service without Mike's approval.
2. N02: **keep the existing 5-piece door-wall** as the tangible building puzzle. Add three distinct wood-bundle pickup/delivery steps and final inspection with Noah. This is a proposed revision to the GDD's 3-piece model, not a requirement to destroy a functional puzzle. Require all five unique wall sockets and one inspection. Update the design document/change register after Mike confirms.
3. No expansion into M2 until N01, N02 and N04 work, survive save/reload and are playtested.

## Package layout

- world/: the actual original 250 x 200 m Noah valley standard/mobile GLB, materials, navigation metadata, optional Three.js world loader and GPU wind/water motion module. Its existing 137 m approximate ark remains a real walkable model with open construction deck; it does **not** yet have the finished interior and upper/lower enclosed decks required for M2.
- models/: existing Noah, sheep, rabbit rigs; updated explorer with 4 additional carry clips; actual original skinned goat/deer GLBs. No placeholder cube meshes or drawings. Use the included animation controller as an integration example, not as a replacement for the existing controller.
- source/: editable world/animal/explorer .blend files plus generation and reimport verification scripts.
- previews/: renders of actual world/model geometry, not concept art.
- model-manifest.json, reimport-verification.json, navigation-verification.txt, motion-verification.txt: evidence for the delivered files, not for Claude's live project.
- world/m1-mission-anchors.json: proposed additional mission anchors, tied to this GLB's existing coordinate system, with standability tests.
- ASSET-PROVENANCE.md: current asset provenance and remaining commercial rights checks.

## Step 1: preserve the world already in v0.10

If v0.10 already imports these exact GLBs, do not import a duplicate. Use the existing geometry, controller, map, storybook, test mode, automatic graphics and frame-rate work. Compare hashes and layout. If it instead renders manually placed simplified objects or a background drawing, replace only that environment with the actual GLB at origin, scale 1 and yaw 0. Keep current game systems. Both world variants include actual geometry and embedded textures/materials.

The world origin is Y-up in glTF, meters, +X east, -Z north. Use one quality variant at a time. The player, Noah and animals face +Z in glTF; align controller yaw accordingly, no additional scale correction. The sample world module assumes a browser URL, not a ZIP attached inside a chat.

```js
import { loadNoahsValley } from './world/three-world-loader.mjs';
const level = await loadNoahsValley({
  THREE, GLTFLoader, scene, renderer,
  baseURL: './assets/world/', mobile: isMobile
});
// Only add this light group if you remove the old lighting.
// scene.add(level.lights);
level.update(dt, camera.position); // once per render/logic frame, seconds
```

Do not call both the new update and direct wind update twice. Keep existing automatic quality logic; the helper can be adapted to preserve your quality/tile switching. Use level.nav for terrain, ramp/deck and bridge support if the project isn't already using it. The adapter handles grounded traversal, not complete jumping, camera collision or dynamic AI navigation. See world/ORIGINAL-WORLD-NOTES.md and MOTION-NOTES.md for detail. On scene unload, call level.motion.dispose() and release scene resources.

## Step 2: N04 — goat and deer

Both new animals share the sheep's exact clip names and 19-joint naming structure: Idle, Walk, Trot, Graze, React. Use GLTFLoader, cache each GLB once, then SkeletonUtils.clone for each individual. Each needs independent AnimationMixer, animal ID and pair ID. Set feet to terrain height; move through collision/nav, not animated root motion. No extra skin retargeting required for these clips. Source geometry is new custom procedural Blender artwork, first-pass game assets rather than an exact visual match to the earlier generated sheep. Test them together and refine if needed.

Assign six animals: N04-sheep-01/02, N04-goat-01/02, N04-deer-01/02; pairs sheep/goat/deer. Rabbits remain optional wildlife. Escort one animal or pair at a time; don't require the player to manage six simultaneous followers. Each pair registers once only when both unique members enter assigned staging positions near the ark. Use recovery/recall if stuck, prevent duplicate counts after save/reload. Do not check in by pressing a button while the animal is elsewhere. The staging anchors are a suggested playable exterior solution and not the unfinished interior.

## Step 3: four explorer carry clips

Replacement explorer.glb retains the existing static shape, rig and all seven original clips: Idle, Walk, Run, Jump, Pet, Reach, Wave. Adds **PickUp, CarryIdle, CarryWalk, Place**; clip names are case-sensitive. PickUp and Place are 1.2 s one-shot, CarryIdle 2.4 s loop, CarryWalk ~0.867 s loop. Character is still in-place; the controller owns movement. Do not make the clip move root world position.

Carry clips are a first-pass authored gesture, not terrain-aware hand/foot IK. Use actual animation completion events, keep object identity separate from mesh state, and use a small lightweight wooden plank or bundle matching the visual grip. Contact timing: pickup approx 48%, place approx 52%. For a floor pickup, place the interaction target on a low bench or use a visual assistance offset until full IK is implemented; verify grip height visually. Do not attach a giant plank to a player's face or overlap the backpack.

The sample adapter supports attaching a prop to a midpoint of the two Hand bones. On the pickup contact callback, validate still eligible and item ID, then attach. If invalid, return to non-carry state. During CarryWalk, use existing actual speed and suppress ordinary arm swing. While carrying, disable jump/sprint if necessary or use an approved compatible animation. On placement contact, validate the actual target socket before releasing, then clear carrying state. On cancellation/reload, restore the item as held or recover it at its known anchor instead of duplicating it. Call attachment update **after** the mixer/pose update.

```js
import {createAnimatedActor,createCarryAttachment} from './models/animation-controller.js';
const actor = createAnimatedActor(THREE, SkeletonUtils.clone, loadedExplorer, 'explorer');
playerVisualRoot.add(actor.visual);
const attach = createCarryAttachment(THREE,actor.visual);
actor.once('PickUp', {onContact:()=> { /* validate item; attach prop */ actor.setCarrying(true); }});
// Each update: actor.update(dt, actualGroundSpeed, false);
// If holding a prop, attach(prop) after updating the mixer.
// On valid placement: actor.once('Place',{onContact:()=> { /* validate socket, place prop */ actor.setCarrying(false); }});
```

If keeping v0.10's own animation manager, add names and transitions instead of creating a second mixer. Preserve old save format during migration. Test contact position, hand clipping, object orientation, item loss and camera readability in the actual game.

## Step 4: N01 and N02

N01: three route checkpoints (junction, bridge, yard), measuring rope pickup/Noah's bench delivery using existing carry and interact systems. N02: three unique bundles to bench, then preserve the five existing door-wall sockets, then inspect with Noah. This is a proposed documented change to the GDD, pending Mike confirmation. Never allow one bundle to count three times. N01 and N02 should share the same delivery system and stable IDs.

## Step 5: acceptance

Run the supplied navigation/motion tests from world/; verify model reloads and actual names; log visual bone animations in the game. Then verify:
- N01 route + rope, N02 bundles + all door wall pieces + inspection.
- N04 six unique animals, three correct pairs, actual staging arrival, no duplicate count, no lost animal.
- Pick up, stand, walk, place; repeat, cancel and resume; no item duplicates or bad save.
- Keyboard, iPhone/iPad touch, camera, FPS, automatic quality, west/main bridge, ark deck, grass/water wind animation.
- All legacy map/storybook/test mode/graphics/frame-rate features remain functional.

Report profile/device, exact changed feature IDs, test result, and known limitations. Package tests do not equal a game test. Do not proceed to M2 until these M1 tests pass. Deferred: M2 interior, Noah family, dove, full flood/rain/after-flood art and story phase, then Eden and Garden hub. All 12 worlds remain the long-term master roadmap, not this build.

## Small carry props
Two new physical prop GLBs are included: measuring-rope.glb and wood-bundle.glb. Use the measuring rope for N01 and reuse three independent wood-bundle instances for N02. They use meters, Y-up export and embedded basic PBR materials. Place each with the existing loader and collision placement anchors; treat them as ordinary interactables. The bundle is approximately 0.46 m long. Rotate the visual child so it fits the character's grip, adjusting local prop orientation independently from player yaw. They are decorative meshes, not skinned/animated actors; the carry system controls their movement. Do not attach them to a character before contact.
