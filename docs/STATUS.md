# Turntail Rangers: status

Updated 18 Dec 2026, 6:02 AM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Resumed** at 10:53 PM, 16 Dec, at the owner's "Resume". He had paused everything at about 9:59 PM to switch accounts. B9c's films were then made and checked, and B9c went live at 12:46 AM, 17 Dec.
- **The goal now** (owner, 16 Dec, about 4:55 PM): a complete, playable first 15 minutes, live on Netlify by 9:00 AM, 17 Dec.
- **The story** (owner, "Yes, change the story", 16 Dec, about 4:57 AM): the whole game is Crumb's trip home to his mom, and Brack is the final boss. Chapter one is "The Bridge That Barked". The story file is `~/ai-runs/turntail/story-fix4-2026-12-16/STORY.md`.
- **Chapter one** is built on branch `ch1-demo` (worktree `~/Code/nerdy-games/.helpers/turntail-ch1-demo`), not merged into `main` yet:
  - **B9b** (commit `1b6aec1`): the whole chapter, about 15 minutes, from the title to the train and the first look at Eastbank. Astra's final check (9:19 PM) found one must and 11 smaller points, so B9b was held. The must: a friend the child grows turns little again at Eastbank.
  - **B9c** (commits `8286d7d` and `36bce59`, frozen 9:41 PM): B9b with all 12 points fixed. Tests, the build, the lints and the route runs pass. Its films were made after the pause, and Gemini's check said SOUND (12:45 AM): all 12 fixed, three small polish points.
  - **B10** (commit `01fa047`, frozen 6:25 AM, SHA-256 `55d0bb8d…`): B9c with the owner's nine points of about 1 AM, 17 Dec, corrected (he pressed "Go ahead" at about 1:51 AM). Four lanes built the corrections and one job joined them. Gemini's check (5:56 AM) found two musts: Pounce's blank label, and "That's ten" going quiet. One fix round fixed those, five smaller points and two from the lead's look (the blink before the creek fade, and a hint saying "start at ten" over nine sparks). Gemini's fix check said SOUND (7:17 AM). The owner's 5:00 AM words: "make sure B10 goes live. I need that for when I wake up."
- **On the web:** B10, the whole first chapter with the owner's nine points corrected, has been live since 7:18 AM, 17 Dec (deploy `6b23cb2fdde6c02c364dad22`). B9c stays in `b9c/`.
- **GitHub:** `main` was last pushed 15 Dec at 4:28 PM (`f690571`). Everything since is on this Mac only, until the owner says to push.
- **The owner's rules in force (16 Dec):**
  - one round of checks and fixes per piece, then the owner decides;
  - the owner sees the real films and pictures;
  - hourly updates;
  - nothing on the API key.

## Next

1. The owner's word on B10: a pass, or fixes. Left for the next build: the bakery oven's mirror seam, the lift's twin hint ("Start at ten" before the wheel is full), the Nip label's wrap on an upright screen, the Stay-little check's points (the bank walk passes through the pier posts; "After the train ride, open your pack and tap Grow." reads like an order to a child who chose to stay little; Millbrook's Lodge Pack scrolls with a leftover little-Pebble card), and the smaller points from the lead's look (in `~/ai-runs/turntail/b10-fixcheck-2026-12-17/CHECK.md`, `~/ai-runs/turntail/b10-staylittle-check-2026-12-17/CHECK.md` and LEAD-STATE.md).
2. Done: both whole-chapter films of the live B10 went to the owner (laptop, 8 parts, 7:44 AM; upright, 6 parts, 8:04 AM), then the Stay-little film (the bank walk) with Gemini's pictures of growing later from the Pack (8:46 AM). The pass question waits for him (he wakes at 9:30 AM).
3. Merge `ch1-demo` into `main`, and add the chapter-one builds' play notes to `docs/BUILDS.md`.
4. Chapter two (Eastbank, "The Runaway Mine Carts"), the next part of the approved scope (the takeover's product direction, the story's place 2, and the owner's "Start working on building as soon as your done!"): planned and checked, then built in six parts on 18 Dec, all done by 5:58 AM (`~/ai-runs/turntail/ch2-{a..f}-2026-12-18/`). One job is joining them into one game since 5:48 AM (`ch2-join-2026-12-18/`, branch `ch2`, build `b12-ch2`), while a different AI checks each part. Then one check of the joined chapter, then its films go to the owner. Until then the live game still shows Codex's original Eastbank after the train.
5. Pushing to GitHub waits for the owner's OK.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
