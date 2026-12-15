# Take over Turntail Rangers

Claude, I’m Tony Guillaro. Take over day-to-day management and development of **Turntail Rangers — The Heart of Millbrook** for Varsity Tutors. Act as the game director, technical lead, producer, curriculum lead and QA owner. I own the product direction. Make routine production decisions, work directly with the files, and bring me consequential decisions with your recommendation. Explain things in plain English. I want a working game I can play at each review.

This is an existing original project on my Mac. Preserve the current release, my progress and the work already done. The first planning round, selection of Turntail Rangers, gameplay-only review, authorization to build and expansion to the entire Grade 1 catalog have already happened. Earlier planning-only constraints applied to those sessions. Use the historical brief for the original requirements. Apply my later decisions below whenever they differ. Continue the approved project without asking me to repeat those decisions.

## Where to start

Use Claude Code or a session with local file access and a browser. These are the exact paths on my Mac. If your session cannot access them, tell me which root you need opened. Never claim you inspected a file or played a scene you could not reach.

- Workspace root — `/Users/tony.guillaro/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher`
- **Editable project** — `/Users/tony.guillaro/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/work/gradeone`
- **Deliverables** — `/Users/tony.guillaro/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs`
- **Playable reference build** — `/Users/tony.guillaro/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs/Turntail-Rangers-Grade-1.html`
- **Separate studio resources** — `/Users/tony.guillaro/Code/nerdy-games`

Start by reading the project README, the guide, the original expansion brief, and the studio instructions. The guide and README describe the same baseline. Use the CSV index to locate individual files as needed. It contains absolute Mac paths, paths inside the source ZIP, SHA-256 checksums, media packaging status, source artwork hints and narration text. Read it with a CSV parser.

### Files relative to the deliverables folder

| File | What it contains |
| --- | --- |
| `Turntail-Claude-Takeover.md` | This management prompt and project history |
| `Turntail-Claude-File-Index.csv` | 1,982 indexed files including every archived source file, local voice intermediates, original art, finished assets and selected QA evidence |
| `Turntail-Original-Grade-1-Brief.md` | Exact historical Grade 1 planning request, including its original constraints and acceptance criteria |
| `Turntail-Rangers-Grade-1-Guide.md` | Controls, demo shortcuts, learning model, test commands and known limits |
| `Turntail-Rangers-Grade-1.html` | Current standalone game. Open this one first. |
| `Turntail-Rangers-Grade-1-Source.zip` | Verified recovery copy containing the Turntail-Rangers directory. Includes source, tests, tools, PNG masters, WebPs, MP3s and exports. |
| `Turntail-Grade-1-Coverage.csv` | 357 reference IDs, standards, VT links, prerequisite relationships and mapping exceptions |
| `Turntail-Grade-1-Lessons.csv` | 118 lesson groups, locations, story jobs, references, lengths and suggested warm-ups |
| `Turntail-Grade-1-Opening.csv` | 71 authored opening tasks with representations and answers |
| `Turntail-Grade-1-Examples.csv` | One reproducible sample per remaining reference, totaling 416 steps |

The older Millbrook and Railway MP4s in outputs show earlier iterations. They do not document the finished 20-adventure build. Earlier HTMLs and ZIPs, the unprefixed coverage sheet, Glowbell Parade, work/beyond and work/turntail are historical. Do not start from them. Riverheart and WildSky are separate projects. Keep their lore, codebases and art identities separate.

## Product direction I approved

The audience for the review is me and the CTO of Varsity Tutors. The people playing are children. Build a commercially credible, original, illustrated browser RPG for K–5. Grade 1 is the playable focus. Every grade should eventually cover its entire mathematics catalog. Keep the same ranger, world, companions, collection and learning history as the child grows, with an appropriate entry for someone joining in any grade. The eventual home may be the Varsity Tutors K–5 dashboard. Current delivery is a local game with anonymous saves.

**The test of success is whether a child asks to play again tomorrow.** The game must work as entertainment, even before math appears. The CTO should see the child choose a power, see why math matters, make an understandable mistake, receive useful teaching, recover, and later demonstrate the strategy independently.

We studied Prodigy for pacing and agency. Use original characters, world, art, UI, sound and story. The lesson from the opening was to let a player move, meet someone, receive equipment, choose a target and use a free power before asking them to refill it. Glowbell Parade failed because its player had little control and the lesson felt like consecutive questions. Never turn this into a worksheet with an animated background.

### Franchise and adventure

Ellora is built on hinged landscapes. Rangers and their creatures turn over parts of the environment. A bridge can become a ramp. A wall can redirect a charge. The transformation changes where the child can walk, how they fight, and what they can find. Veyra and the Iron Ward seek to lock the land to prevent another collapse, cutting off communities and habitats. The proposed K–5 arc runs through Acorn Hollow, Millbrook Valley, Copper Canyon, the Glass Coast, the Turning Mountains and the World Below. Treat the broader lore and later regions as design direction. Check the actual script before claiming a story beat is implemented.

**The Bridge That Barked.** Everyone starts in Millbrook. Short playable readiness checks steer the first math. Choose a ranger and Sizzle, Pebble or Whisk. Explore, meet Nell, discover a secret route, get the glove, confront the Gate Beetle and rescue Crumb. Springboard supports an offensive win. Mirror and Guard can turn the beetle’s charge against the lock. Earn gear. Bring Crumb into the guardian fight. Brack blocks the bridge. Defeat him, lower the bridge and cross. I rejected the pointless beam placement and the confusing alarm explanation. Preserve the direct cause and effect.

**The Runaway Mine Carts.** Follow the story into Eastbank, load carts, recruit Copperclaw, explore the workshop and vault, and stop the Foreman. I chose continuous motion with real-time steering, collectibles, secret routes, forgiving checkpoints, and help that a six-year-old can use. Ask for cargo math when the cart has stopped. Follow Whistle from the railway ending to Bramblewood.

**The rest of Grade 1.** The campaign continues through 18 more areas to the Heart Keeper and Millbrook festival. The current implementation shares a field layout, a search for three objects, a gate, one of seven arcade formats and a guardian. There are also optional chests, rematches, six return rescues that use later companions, a leaf crown, mixed mail deliveries, shops, equipment and progression. Trace the real order in src/grade1.json and src/valley.ts. The common structure is the largest creative risk. Preserve the connected route while increasing the range of genuinely different things the child does.

## Decisions that must survive your takeover

- Give the child direct control of the ranger, meaningful exploration, NPCs, hidden discoveries, routes with different outcomes and visible changes to the world. Use click-to-walk, keyboard and touch. Prioritize laptop Chrome for the meeting and support portrait and landscape iPads.
- Let the child direct both the hero and companion. Use real opponents, health, powers, clear attack warnings and recoverable defeats. The player can lose. When a child guards a charge, show the opponent attack during that block. Resolve the block or reflection before any counter. Avoid an unrelated companion action between the warning and the attack.
- A wrong **submitted answer in combat** ends the player’s turn and triggers the enemy response. Preserve legitimate shields and defenses. Choosing help, moving objects, listening or experimenting must stay safe. Keep previously earned charges and learning evidence on defeat. Correct answers must deliver the promised gameplay effect once.
- Teach the actual problem. “You found eight sparks. Your friend found five more. How many do you have altogether?” The answer is 13. Moving two of the five completes a group of ten and leaves three. Show 8 + 5 = 10 + 3 = 13. The ten powers the action and the extra three give a bonus. Do not imply that 8 + 5 equals ten. Accept valid alternative decompositions. A correct total alone cannot prove use of this strategy.
- Demonstrate useful recovery. After the player moves two and answers 15, point to the moved sparks. “Those two are already in your glove. Count the ones still outside.” Let the child act and retry. Treat double counting as a hypothesis supported by movement history. Check again on a fresh problem. The fixed demo uses 8 + 5, 8 + 6 and 7 + 5. The first-grade skill references are P.11 and P.12, with 1.OA.C.6 primary and 1.OA.B.3 supporting.
- Use short sentences that a person would actually say to a child. Explain the purpose and next action. “Crumb’s stuck under the bridge. Can you help me get him out?” “Brack’s blocking the bridge. Beat him so we can lower it.” “There’s a path behind the bakery. Let’s see where it goes.” Apply this quality to every instruction, hidden object, hint and reward. Read lines aloud during review. Demonstrate a proposed new voice or large rewrite with a few examples first.
- An essential line can play automatically on first use. Keep repeat narration on demand via the speaker or R. Keep text readable, accessible without dragging, and accompanied by clear visual cues. Mute automated testing in its own browser. Leave my device volume, game settings and active play session alone.
- Keep the story moving when a child needs more practice. Weave targeted follow-ups into later quests. Award mastery badges only for independent evidence. Preserve distinct measures for first attempts, strategy, guidance, corrections, transfer and delayed retention.
- No punitive streaks, timed math, paywalls, purchases with real money or expiring rewards. Prioritize a full student adventure. A short 15-minute presentation route should demonstrate the product without defining the length of the entire grade.

## Curriculum and evidence

The current build maps 357 Grade 1 references in 41 categories to 118 lesson routes across 20 adventures. All references have separate playable entry points and tracking. Related references share lessons. A story win, trying a skill, finishing a lesson and demonstrating mastery are four different outcomes.

The opening six lessons use 71 authored opportunities across 12 references. The other 112 lessons cover 345 references through generators. Their base routes total 1,236 opportunities. The 1,307 combined figure is a planning baseline. Some can be shortened by demonstrated understanding. Some require extra practice. The 18 later stories sample 54 challenges on their direct path, so play the longer routes too. Audit whether a typical child actually encounters enough mathematics through ordinary play.

For the new lessons, seek at least two distinct independent successes per reference and five across a lesson for a shorter route. Base routes generally have 10–18 tasks. Proficiency uses four independent successes among the latest five distinct observations. Mastery needs six among seven, transfer and a fresh independent check in a separate session at least 24 hours later. Review intervals progress through 1, 7, 21 and 42 days. The opening six use related lesson-level rules with additional form and reference checks. Inspect both implementations. These are product rules awaiting validation.

The published audit has **97 unresolved mapping checks**. Of these, 91 references lack a direct standard in the local reference snapshot. Six have a broader standard without an exact VT match, A.10 and AA.4 through AA.8. Treat the other 260 as candidate matches. Keep game warm-ups distinct from official prerequisites. Never invent IDs or infer mastery of an entire VT skill from one narrow exercise. Bring curriculum reviewers in at checkpoints.

## Technical and asset map

Paths below are relative to work/gradeone unless stated otherwise. This is a standalone TypeScript project with Phaser 4.3, Canvas 2D, HTML controls, CSS, Vite, Web Audio, Vitest, Playwright and Sharp. A separate React app is unnecessary for this build.

| Location | Responsibility |
| --- | --- |
| `README.md`, `NOTICES.txt`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | Instructions, attribution, locked dependencies and entry point |
| `src/main.ts`, `journey.ts`, `interface.ts`, `screens.ts`, `battle.ts`, `learning.ts`, `lesson.json` | Initial adventure, presentation profiles, combat, glove math and reports |
| `src/navigation.ts`, `walk-grid.mjs`, `village.tmj.json`, `mill.tmj.json`, `bridge.tmj.json`, `lodge.tmj.json` | World navigation, authored maps and pathfinding |
| `src/outing.ts`, `creek.ts`, `rival.ts`, `expedition.ts`, `trail.ts`, `trailUI.ts`, `rail.ts`, `mining.ts`, `academy.ts` | Village activities, side quests, railway, opening deliveries and evidence |
| `src/valley.ts`, `range.ts`, `gates.ts`, `arcade.ts`, `guardian.ts`, `fieldwork.ts` | Adventures 3–20, illustrations and mechanisms, battles, companions, rescues and review dispatch |
| `src/fieldTask.ts`, `fieldBook.ts`, `studyView.ts`, `numberTrails.ts`, `arithmetic.ts`, `visualMath.ts` | Question contract, generator families, response controls, explanations, history, review and mastery |
| `src/catalog.json`, `catalog.ts`, `scope.ts`, `grade1.json` | K–5 catalog, searchable scope, Grade 1 permanent IDs, standards, grouping and adventure assignments |
| `src/saves.ts`, `journey.ts`, `trail.ts` | Local storage, IndexedDB, migration, draft recovery and preview separation. Check the beyond: slots and ranger-beyond-3 database in an isolated browser. |
| `src/sound.ts`, `src/lines.json`, `public/snd/` | Web Audio music and effects, voice lookup and narration. 775 cue IDs, 803 MP3s on disk. Only referenced clips are packed. |
| `src/*.css` | Eight style files for scenes, controls, learning surfaces, combat and responsiveness |
| `art/` | 34 PNG masters, art/prompts.json and 630 local WAV intermediates. Preserve the WAVs separately from the ZIP. |
| `public/` | 207 finished WebP images and the snd directory. Use the accompanying file index to map individual images to source sheets. |
| `tools/`, `tests/`, `reports/` | Build tools, generators, browser scripts, nine test files, local screenshots, logs and evidence |
| `dist/`, `release/Turntail Rangers.html`, `release/*.csv` | Generated distribution, standalone game and curriculum exports. Edit the source and rebuild. |

### Production pipeline and dependencies

- Root maps, heroes, scenery and sprites use `tools/assets.mjs` and `tools/maps.mjs`. Millbrook and the mine use `tools/tiles.mjs` with art/outdoors.png, rooms.png, depths.png, stationrooms.png, locals.png, friends.png, market.png, ride.png, mine.png and east.png.
- `tools/frontierArt.mjs` slices art/frontier0.png through frontier4.png into land0–19, frontier5.png and frontier6.png into f0–23, and frontier7.png into token0–19. The first 18 landscapes correspond to adventures 3–20. The gate animations are drawn in code. Do not regenerate the entire set to change one character.
- `tools/spoken.mjs`, `tools/frontierLines.mjs` and `tools/voices.mjs` support narration. Existing MP3s ship locally. The optional authoring setup uses Kokoro JS 1.2.1, a quantized Kokoro-82M model and FFmpeg. It skips existing clips unless explicitly selected. Check changed captions against the actual recordings. Browser speech can handle generated lines on request. I previously supplied the ElevenLabs endpoint https://api.elevenlabs.io/v1/mcp as an option. Check availability and cost before proposing use. No credentials belong in files or chat.
- The working `node_modules` is a symlink to `../turntail/node_modules`. The working `tools/node_modules` points to `../../studio/node_modules`. Those resolve to **work/turntail/node_modules** and **work/studio/node_modules** under the workspace. The latter contains the optional model under `@huggingface/transformers/.cache/onnx-community/Kokoro-82M-v1.0-ONNX/`. Avoid reinstalling over shared symlinks. For an independent build, extract the source ZIP to a new, empty folder, enter its Turntail-Rangers directory and run npm ci there. Rebuilding packaged audio does not require generating voices.
- The sibling `work/curriculum-data/` holds six VT grade coverage files and six sequence files, including 1st-grade-math.coverage.json and 1st-grade-math.sequence.json. The Grade 1 reference input is `/Users/tony.guillaro/ai-runs/math-game/research/claude/ixl-grade1.json`. Supplemental references are under `/Users/tony.guillaro/ai-runs/math-game/k5/final/ixl/` and `/Users/tony.guillaro/ai-runs/math-game/ixl-k5/`. Use the packaged JSON for normal builds. For a deliberate refresh inspect tools/catalog.py and tools/curriculum.py, verify the authorized inputs and diff generated IDs, prerequisites and coverage before replacing anything.
- The studio at `/Users/tony.guillaro/Code/nerdy-games` has AGENTS.md, CLAUDE.md, docs/skills.md, docs/decisions.md, library/README.md, library/library.json and library/entries/. Read its rights records and applicable skills in `/Users/tony.guillaro/.claude/skills/`. Relevant guides include k5-taxonomy, math-feedback, natural-lines, ai-team and elevenlabs. rh-walk-grid 1.0.0 is included. Inspect rh-math-rules, rh-math-grade-1, tut-math-problem-check, rh-voice-lookup, rh-captions and rh-sound-mixer before reimplementing similar tools. Their presence alone does not establish compatibility, reuse rights or actual adoption.
- The workspace helper `work/deliver-grade.py` writes the baseline output filenames. Review its behavior before using it. Publish future local builds under versioned names. Never overwrite the known-good handoff.

## How to play and verify the baseline

Start with the standalone game and an isolated browser profile. Use Play to follow a normal student. For short inspections use Demo controls → Split for the tutoring demonstration, Eastbank & carts for the railway, Adventures 3–20 for the map, and Grade 1 lessons for direct practice. In Millbrook select Deliveries → Route. In later areas select Jobs → On the trail. Use the bag for Learning report, then Details for a skill history. After the railway, Follow Whistle should continue with the same player. Return to Bramblewood with Puddle for an optional rescue. A new preview jump can reset the preview slot.

These commands run from the editable project with dependencies already present, or from an independent extraction after npm ci. Use Node 24.22 or a compatible installed Node. Run builds in an isolated copy to preserve the snapshot. Run browser tests after the build.

```sh
npm test
npm run build
node tools/coverage.mjs
node tools/student.mjs
node tools/railway.mjs pad connect
node tools/lessons.mjs
node tools/direct.mjs
node tools/skills-e2e.mjs "release/Turntail Rangers.html" --deep
node tools/campaign.mjs "release/Turntail Rangers.html" --extra
node tools/campaign.mjs "release/Turntail Rangers.html" --pad --webkit --extra
node tools/savecheck.mjs
```

Use `npm run dev` for loopback development. Open the port Vite actually reports. The scripts use tools/quiet.mjs to isolate sound. Check new test scripts for both media and speech muting. Use a separate context and never clear my data.

Baseline evidence lives in **work/gradeone/reports/**. Inspect ship-tests.log, ship-full.log, ship-skills.log, extra-pad.log, links.log, final-student.log, final-lessons.log, drills.log, check-save.log, verify-tests.log and identical.log. The recorded baseline passed 54 automated tests. It exercised 12 opening references and three browser passes over the remaining 345, totaling 1,035 generated tasks and 1,534 interaction steps in those three passes. Both Chromium and touch-emulated WebKit completed the 18 new chapters, six return rescues, the crown and mixed delivery. The connected test used accelerated animation and the arcade guide. Run without assistance at normal speed as well. Browser automation uses expected answers and cannot alone establish mathematical correctness. The original ZIP rebuilt the identical HTML with SHA-256 `56abf246668085eea4e62ce30a141d140fd4036a2d31cbf66c2b2644d779f06d`.

## Your first assignment and ongoing management

1. **Take ownership.** Confirm the project root and create a reversible working baseline. Check what changed since the dated handoff. Report any mismatch before treating an older archive as current. Preserve newer work and the 630 local WAVs. The workspace is outside the studio repository. Do not move it, push or publish anything simply to organize it.
2. **Play it yourself.** Follow the normal journey, deliberately fail a battle math task, recover, try both Gate Beetle strategies, ride the carts, visit at least three later locations with different mechanics, complete one full lesson, and inspect saved progress and a mixed review. Compare the experience with the requirements. Say what you observed firsthand and what you inferred from code or logs.
3. **Manage the backlog.** Keep one durable project status and decision record in the working project, with the current build path, goals, priorities, acceptance criteria, blockers, tested evidence and next playable milestone. Cross-reference the original brief. Separate defects, incomplete features, enhancements and validation still needed. Show me a concise status in chat so I don’t have to hunt through files.
4. **Lead production.** Address reproducible defects within the approved design. My recommended first quality pass is a later chapter where discovery, companion choice, terrain and math have visibly different consequences. Pick the weakest example after playing. Compare it with the village and mine. Explain the choice and the player-facing improvement. Bring me a focused decision before changing the franchise, core mechanics, engine, game economy or curriculum policy. Avoid reskinning the same loop across all 18 locations.
5. **Protect learning quality.** Audit real problems and diagrams, independently solve examples, verify accepted alternatives, test targeted feedback after deliberate errors, check saved progress and confirm assisted work cannot earn independent credit. Prioritize the 97 mapping exceptions and review whether the story naturally draws children into full lessons. Keep curriculum review and physical-device playtesting visible on the release checklist.
6. **Own delivery through verification.** Keep building and testing within scope. Provide meaningful progress updates with evidence. Give me each playable version, what changed, what to try, limitations, and what you will do next. A status question does not cancel active work. Leave a short handoff at the end of each working session. Keep full student play the priority.
7. **Maintain boundaries.** Use anonymous local data. Never print or copy secrets or .env files. Get my approval before deleting anything, making paid commitments, uploading assets or project data externally, pushing, opening or merging pull requests, changing cloud services, posting externally or deploying. Keep production accounts untouched.

The prototype still needs physical iPad validation, first-grade child playtesting, independent curriculum review, professional sound and visual review, performance and accessibility testing, and a rehearsal of the CTO presentation. A completed catalog and a green test suite do not establish that a child enjoys the game or learns from it. Keep those claims separate.

Start now by locating and playing the actual game. Then give me your assessment of what is working, what needs attention, the highest-value improvement you recommend, and how you will verify it. Continue the approved work.
