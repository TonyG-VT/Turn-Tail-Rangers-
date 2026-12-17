# Turntail Rangers: status

Updated 17 Dec 2026, 12:47 AM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Resumed** at 10:53 PM, 16 Dec, at the owner's "Resume". He had paused everything at about 9:59 PM to switch accounts. B9c's films were then made and checked, and B9c went live at 12:46 AM, 17 Dec.
- **The goal now** (owner, 16 Dec, about 4:55 PM): a complete, playable first 15 minutes, live on Netlify by 9:00 AM, 17 Dec.
- **The story** (owner, "Yes, change the story", 16 Dec, about 4:57 AM): the whole game is Crumb's trip home to his mom, and Brack is the final boss. Chapter one is "The Bridge That Barked". The story file is `~/ai-runs/turntail/story-fix4-2026-12-16/STORY.md`.
- **Chapter one** is built on branch `ch1-demo` (worktree `~/Code/nerdy-games/.helpers/turntail-ch1-demo`), not merged into `main` yet:
  - **B9b** (commit `1b6aec1`): the whole chapter, about 15 minutes, from the title to the train and the first look at Eastbank. Astra's final check (9:19 PM) found one must and 11 smaller points, so B9b was held. The must: a friend the child grows turns little again at Eastbank.
  - **B9c** (commits `8286d7d` and `36bce59`, frozen 9:41 PM): B9b with all 12 points fixed. Tests, the build, the lints and the route runs pass. Its films were made after the pause, and Gemini's check said SOUND (12:45 AM): all 12 fixed, three small polish points.
- **On the web:** B9c, the whole first chapter, has been live since 12:46 AM, 17 Dec.
- **GitHub:** `main` was last pushed 15 Dec at 4:28 PM (`f690571`). Everything since is on this Mac only, until the owner says to push.
- **The owner's rules in force (16 Dec):**
  - one round of checks and fixes per piece, then the owner decides;
  - the owner sees the real films and pictures;
  - hourly updates;
  - nothing on the API key.

## Next

1. The owner's word on B9c: a pass, or fixes. Gemini's three small points (Brack is named before he's introduced, Eastbank's cart crosses the plaza, "Unavailable here") are ready to fix if he wants.
2. Done: both films went to the owner (12:38 AM), and B9c is live.
3. Merge `ch1-demo` into `main`, and add the chapter-one builds' play notes to `docs/BUILDS.md`.
4. Chapter two (Eastbank, "The Runaway Mine Carts") isn't built yet. After the train, the game still shows Codex's original Eastbank.
5. Pushing to GitHub waits for the owner's OK.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
