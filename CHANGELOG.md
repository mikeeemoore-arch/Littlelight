# Changelog

- **v0.11.2 (M1 environment correction)** Replaced the valley with the corrected terrain-and-foliage export (new ground painting, new grass clumps and shrubs) and the gentler wind settings (bush 0.035 m / 0.83, grass 0.025 m / 1.35). **Fixed a Claude bug present since v0.6:** the code that hides far-away plant tiles also mistook the plants themselves for far-away tiles, so every tree, rock, bush, flower and grass clump north of the starting meadow strip was never drawn (their collisions were still there). The whole valley's vegetation now shows. Also fixed: the "Grass" setting and low-quality mode never actually found the grass. Integration fixes on the delivered plants, with nothing added or re-modelled: 26 of 1,066 clumps set onto the ground at their own spot; leaf cards lit evenly on both sides. To pay for the extra drawing: small plants switch off beyond 70 m and plant tiles outside the camera's view are skipped.
- **v0.11.1** The measuring rope now waits on the other workbench in the yard instead of back at the spawn (Mike's playtest: the walk back was far too long). Order is now: walk the road, meet Noah, fetch the rope from the other bench, put it on Noah's bench. Startled deer drift back to their own spot.
- **v0.11 (M1)** N01 Meet Noah: measuring rope, three road landmarks, delivery to Noah's bench. N02 Builder's Helper: three wood bundles first, then the five-piece door wall, then Noah inspects. N04 Two by Two: sheep, goat and deer pairs with different approaches, counted one by one at a staging area beside the ark. New goat and deer models; explorer uses the authored pick-up, carry and place clips. Mission IDs are now N01 / N02 / N04. Changed on purpose: sheep now gather by the ark instead of the old sheep pen; the shy rabbit pair is optional wildlife; Two by Two reopens on older saves because it now needs goats and deer (sheep already led home stay counted). Jumping is off while carrying with both hands.
- **v0.10** Illustrated storybook with turnable pages, valley map, firefly trails, animal journal, Noah works at the wall and cheers, wild rabbits can be tamed, automatic graphics quality, sub-stepped updates for frame-rate independence, test mode.
- **v0.9.1** Timber sits on the real bench tops; three tall boards lie side by side.
- **v0.9** Timber is taken from visible piles on the workbenches; boards are held with both hands; clover in the right hand; portrait HUD fix.
- **v0.8** Smooth acceleration, animation speed tied to real speed, camera sensitivity, mission system with completion cards and replay, butterflies, river and wind sound.
- **v0.7** Wind and river motion from the environment-motion pack.
- **v0.6** Whole world replaced by the 250 x 200 m open valley with the full-size ark; navigation from the placement file; followers walk the player's footsteps.
- **v0.5** First art valley (68 x 54 m) with heightfield ground. Superseded by v0.6.
- **v0.4** Rigged, animated characters.
- **v0.3** Static character models.
- **v0.2** First "fun test": kid explorer, sheep, rabbits, boards, hidden lights. Simple shapes.
- **v0.1** "Build the Ark": a quiz-gated building game. Replaced.
