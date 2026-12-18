# Turntail Rangers: status

Updated 18 Dec 2026, 10:50 AM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **The story** (owner, "Yes, change the story", 16 Dec): the whole game is Crumb's trip home to his mom, and Brack is the final boss.
- **Chapter one, "The Bridge That Barked"** (branch `ch1-demo`, commit `01fa047`, build B10): about 15 minutes, from the title to the train. Live at turntail-rangers.netlify.app since 7:18 AM, 17 Dec (deploy `6b23cb2fdde6c02c364dad22`, SHA-256 `55d0bb8d…`). It carries the owner's nine points of 17 Dec. Merged into `main` on 18 Dec. The owner hasn't said yet whether it passes.
- **Chapter two, "The Runaway Mine Carts"** (branch `ch2`): the Eastbank chapter, joined and playable from the train to Bramblewood Post. All 545 tests pass, and three full runs with real taps reached the end with no page errors. Its one check is back and the lead has fixed what it got right. Not live and not filmed yet, because the battles in it are about to change.
- **New direction for every battle** (the CTO's feedback, sent by the owner on 18 Dec, about 10:44 AM; his words are at the top of `docs/DECISIONS.md`): simpler battles that work and look the way Pokémon battles do, and a math question on every other attack.
- **GitHub:** pushed on 18 Dec at the owner's word: `main` (chapter one as it is live, plus all the notes), `ch1-demo` and `ch2`.
- **The owner's rules in force:**
  - one round of checks and fixes per piece, then the owner decides;
  - the owner sees the real films and pictures;
  - hourly updates;
  - nothing on the API key without his yes.

## Next

1. The new battle, designed from the owner's words, shown to him, then built into every fight in both chapters.
2. Freeze, film and check chapter two with the new battles, put both chapters on Netlify, and send the owner the films.
3. The owner's word on chapter one. Left for its next build: the bakery oven's mirror seam, the lift's twin hint, the Nip label's wrap on an upright screen, and the Stay-little check's points (`docs/lead/LEAD-STATE.md`).

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
