# Turntail Rangers

The owner's original K–5 math adventure RPG for Varsity Tutors, Grade 1 playable first. Codex built it with the owner until 14 Dec 2026; on 15 Dec the owner made Claude the lead: game director, technical architect, producer, learning lead and project manager. The studio's rules in `~/Code/nerdy-games/CLAUDE.md` apply here too (library first, skills, Know-how, nothing on the API key, honest claims).

## Read first, every session, in this order

1. `docs/STATUS.md`: where things stand, what's next, what's blocked.
2. `docs/DECISIONS.md`: the owner's words, word for word. Only the owner's words and plans the owner approves say what the game is or how it works.
3. `docs/BACKLOG.md`: defects, unfinished parts, improvements and checks, kept apart.
4. `docs/MILESTONES.md`: the road, each milestone's done-checks and whether the owner approved it.
5. `docs/BUILDS.md`: every playable build with its checksum.
6. The newest file in `docs/sessions/`: the last session's handoff.
7. `docs/lead/LEAD-STATE.md`: the lead's live working state (runs in flight, their pids, next steps).

At the end of every session: update `docs/STATUS.md`, add a short handoff in `docs/sessions/YYYY-MM-DD.md` (what changed, what to try, what's not done), and commit.

## Boundaries the owner set (handoff, followed at the owner's word)

From `docs/source/Turntail-Claude-Takeover.md`:
- Anonymous local data. Never print or copy secrets or .env files.
- Ask the owner before deleting anything, paid commitments, uploading assets or project data anywhere outside this Mac, pushing, opening or merging pull requests, changing cloud services, posting outside, or deploying. Production accounts stay untouched.
- Mute automated testing in its own browser. Leave the owner's volume, game settings and their own play session alone.
- Never claim to have inspected a file or played a scene that wasn't reached.
- New builds get versioned names (`docs/BUILDS.md`). Never overwrite the known-good handoff build.
- Codex's workspace (`~/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/`) stays where it is, untouched.
- Bring the owner a focused decision before changing the franchise, core mechanics, engine, game economy or curriculum policy.
- Riverheart and WildSky are separate projects: keep their lore, code and art apart from this game.
- ElevenLabs: check what's available and what it costs before proposing it; no credentials in files or chat.

Netlify: since 15 Dec 2026 about 9:00 PM the owner's standing word is "Send the finished updates to netlify whenever they are ready, so my CTO always has the latest version" (`docs/DECISIONS.md`): each finished, checked build goes up to https://turntail-rangers.netlify.app without asking first, the way `deploy/netlify/README.md` says, and the owner gets a short note after each one.

The owner's GitHub repo for this game is TonyG-VT/Turn-Tail-Rangers- (private): remote `origin`, branch `main`, first pushed 15 Dec 2026. The studio guard allows pushes to it since the owner added it that day. Pushing still needs the owner's OK under the handoff's rule above, unless `docs/DECISIONS.md` records that they relaxed it. Only `main` goes up; work branches stay on this Mac.

## Where things are

- `src/`: the game in TypeScript: Phaser 4.3 scenes for Millbrook and Eastbank, Canvas 2D for the later places, HTML for windows and menus. `src/main.ts` boots it; `journey.ts` and `saves.ts` keep saves; `learning.ts` and `fieldBook.ts` the learning record; `arithmetic.ts`, `numberTrails.ts` and `visualMath.ts` the math tasks; `valley.ts`, `range.ts`, `gates.ts`, `arcade.ts`, `guardian.ts` and `fieldwork.ts` adventures 3–20; `lines.json` the spoken lines.
- `tests/`: Vitest (`npm test`). `tools/`: build and Playwright scripts (`pack.mjs` makes the one-file HTML; `quiet.mjs` silences a test page).
- `art/`, `public/`: art and sound. `art/*.wav` stays on this Mac (not in git).
- `curriculum-source/`: the curriculum data Codex built Grade 1 from.
- `release/`: what `npm run build` writes (a working output, not a kept build). `builds/`: kept builds (`docs/BUILDS.md`). `play/`: the lead's muted review copy. All three are kept out of git.
- `docs/source/`: Codex's handoff documents, unchanged.

## Build, test, play

- Use Node 24 from Homebrew: `export PATH=/opt/homebrew/bin:$PATH` (the fnm default, Node 22, is not what this was built with).
- `npm ci`, then `npm test` and `npm run build`.
- To look at a build in the built-in browser: copy it to `play/index.html` with the mute script at the top (see the current copy), then start launch.json's "turntail-play" (http://127.0.0.1:5612).
- Headless checks: Playwright from this folder's `node_modules`, `quiet(page)` from `tools/quiet.mjs`, and `speechSynthesis.speak` stubbed. Never a visible window.
