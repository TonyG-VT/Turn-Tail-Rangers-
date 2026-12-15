# Turntail Rangers: status

Updated 15 Dec 2026, 5:59 PM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Lead:** Claude took over from Codex on 15 Dec 2026 at the owner's request (`docs/DECISIONS.md`).
- **The game:** build B1c on `main` (`docs/BUILDS.md`): Codex's handoff plus M0's seven demo-risk fixes, the layout fixes for the three regressions those caused (B1b), and the owner's crystal notes and the opening's shape (B1c). 78 tests pass and `main` rebuilds B1c byte for byte.
- **On the web:** B1c is live at https://turntail-rangers.netlify.app since 5:52 PM (the owner's 5:17 PM request, for their boss), behind a loading screen that saves the game once per device. No sign-in; noindex (`deploy/netlify/README.md`). The list of what's coming that went with it: `docs/lead/2026-12-15-whats-coming.md`.
- **GitHub:** the owner's private repo TonyG-VT/Turn-Tail-Rangers-, branch `main`, last pushed 4:28 PM at the owner's "Yes, push it" (commit `f690571`). Later commits are on this Mac only until the owner says to push.
- **Lead's own play:** about an hour on 15 Dec: the whole Millbrook story to Eastbank, a railway ride, adventures 3, 12 and 17, one full lesson, a mixed review and the learning report (`docs/lead/2026-12-15-firsthand-play.md`).
- **Verdict in one line:** beautiful painted places and an honest, careful learning engine, but the play is mostly walking between full-screen question windows, characters don't animate, and the 18 later places share one template. A child would likely enjoy the first visit and has few reasons to come back.
- **AI team, first round:** done 5:24 PM (`~/ai-runs/turntail/takeover-review-2026-12-15/final/`): Crumb's rescue first, the glove's power before the math, Brack as a real boss, friends that change a return trip, a full check of every Grade 1 problem. Not approved yet: it feeds the second round.
- **AI team, second round (creature RPG):** running since 5:13 PM (`~/ai-runs/turntail/rpg-core-2026-12-15/`) on the owner's 4:46, 4:54 and 4:57 PM words: bigger places to explore, creatures that turn up, fights with more than one foe, real bosses, creatures to befriend, grow and evolve, math as the power.

## Next

1. The new opening (B2b): Codex's fix round for the 14 review points finished at 5:40 PM. Fresh reviews by other AIs next; then the owner sees the film.
2. Voices, one character at a time: Nell passed. Pip's third choice waits for the owner (sent 4:52 PM). Crumb passed a blind listen and goes to the owner next. Otto, Puddle, Sizzle and Tess were recast a second time (done about 5:23 PM); they get pitch and blind-listen checks before the owner hears any.
3. Place music: themes for 17 places are ready for the owner to hear one place at a time, when they want (asked 5:16 PM).
4. When the creature RPG round finishes: check its red-team points and every picture, then bring the owner one plan, one question per box.
5. Pushing the commits made since `f690571` waits for the owner's OK.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
