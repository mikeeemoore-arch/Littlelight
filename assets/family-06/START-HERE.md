# Little Light — Family & UI 06 (candidate)
For Claude. This is a **visual refinement and narrative handoff**, not a new game build. The available source was v0.22.0, not the current playtest. Preserve all current fixes, save format, player, Noah, missions, art packs, audio, controls, and stable URL. Do not publish until Mike approves comparison.

## 1. Family art
- models/full and models/mobile contain seven paired GLBs: Shem, Ham, Japheth, Noah's wife, and the three sons' wives. They refine the original M2 geometry and vertex colors with warmer distinct clothes, subtle facial proportions, and painted folds. Original mesh topology, skeleton, bind matrices, animations, weight data, and existing triangle budgets are preserved.
- Copy into a new asset folder, not over source M2 assets; select via a candidate flag. Match the existing char_shem / char_shem_mobile etc. names through the existing converter/loader pipeline. The v0.22 implementation uses famPlace in src/voyage.js; compare current branch before changing anything. Preserve current bone names, clip names, collision, locations, and mission scheduling.
- The original and candidate actual Blender render lineups are in review/. These are not in-game screenshots. Judge the style next to the existing player and Noah in current game lighting. Don't silently replace the newer models if Claude has already improved them.
- Mobile variants retain existing mobile triangle counts. Test idle/walk/talk/wave/reach/celebrate, feet grounded, no fabric clipping, material colors in actual Three.js, and iPhone/iPad frame rate. Do not claim runtime verification from a static render.
- Do not change the child or Noah. The full character art is stylized, not cinematic. No generated biographies, mandatory tasks, or unsupported historical claims.

## 2. Introduce people naturally
The child should recognize Noah's household **before** entering the ark. Keep N01 through N08 and their existing completion conditions. Gradually introduce Shem at his existing task, Ham and Japheth near the work yard or supplies, Noah's wife and the three wives in a small family scene while preparing the ark. An optional greeting is enough. No seven extra chores; a player who misses them can meet them naturally aboard. Use the existing conversation camera and exact approved voice routing. New short dialogue is caption-only until reviewed and recorded. The Bible names Noah's three sons; Genesis does not supply the women's names. Use relationship labels only. Their game-specific tasks are imagined, not biblical claims.
- Shem: "I'm Shem, one of Noah's sons. I'm helping make room for the animals."
- Ham: "I'm Ham, Noah's son. We're getting things ready together."
- Japheth: "I'm Japheth, Noah's son. We're helping our family prepare."
- Noah's wife: "Welcome, little helper. I'm Noah's wife."
- Wives: "I'm Shem's wife." / "I'm Ham's wife." / "I'm Japheth's wife." Follow with one friendly contextual line, not a quest.
Use existing saves/mission flags for the optional journal; if a new flag is necessary, migrate with safe defaults, never reset progress.

## 3. UI design system
Open ui/index.html locally. It is an interactive *visual prototype*, not the game. Title, HUD, storybook, adventures, people, map, finds, pause and grown-ups are represented. Demo story and state are illustrative only; no gameplay, real map, voice, progression or saves are implemented. ui/theme.css provides scoped palette/spacing/button styles. Existing story illustration and valley staged art are visual references from the project's earlier pack; substitute the approved full storybook pages and current scenery. Family portraits are actual candidate GLB renders.
- Use existing game HTML and IDs, not a wholesale replacement. Add scoped styles to the current shell after checking specificity; preserve handlers, captions, progress, all settings, title/version, safe-area handling, and navigation. Preserve existing map, story, replay, finds, accessibility and grows-ups settings. Use existing assets and exact captions.
- Map old IDs: #title, #bPlay, #bGrown, #book, #bookTabs, #bookBody, #bBookBack, #pause, #bResume, #grown, #goal, #bBook, #bPause, #cap, #capWho, #capText, #act, #jump, #sprint, #stick, #knob, #mc. Do not change touch hitboxes, camera, or action routing while skinning UI. Keep current sprint functionality even where demo doesn't depict it.
- Readability: one short goal, separate optional hint, one contextual action, clear readable caption. Paper cream, dark evergreen, soft brass, subdued borders. Min 44–48 CSS px tap target; respect safe-area-inset top/bottom/left/right. Story pages portrait stacked and landscape split, scrollable with always-reachable close. Use meaningful names for screen-reader controls. Keep real settings and parent gate; prototype switches do not persist.
- People journal optional: unlock after introductions. Use existing save-compatible flags. Don't gate missions, repeat introductions, or add new mandatory UI.
- Use current storybook wording/art, not prototype placeholder wording. Retain Scripture citations and grown-up make-believe distinctions.

## 4. Acceptance (in order)
1. Create separate branch from latest approved live build. Review screenshots with Mike, full/mobile, valley and interior. No main-page deployment until approval.
2. Verify all assets import; compare triangle counts, animations, collision and save migration. No regressions in real-loop and existing tests, especially N01-N08, replay, touch, Safari reopening, older saves. Verify mobile frame rate on actual phone.
3. Add optional household introductions; real-device child playtest. No busywork. Prompt should say what to do without needing to read a long paragraph.
4. Add UI in small steps, first storybook, then HUD/pause/title. Real touch in both orientations. Keep existing play/pause/control behavior and stable URL.
5. On completion deliver side-by-side screenshots, short gameplay video, change list, device test status and known issues. Don't move to Eden yet.
