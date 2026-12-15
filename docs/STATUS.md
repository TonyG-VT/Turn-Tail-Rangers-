# Turntail Rangers: status

Updated 15 Dec 2026, 3:00 PM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Lead:** Claude took over from Codex on 15 Dec 2026 at the owner's request (`docs/DECISIONS.md`).
- **The game:** build B1c on `main` (`docs/BUILDS.md`): Codex's handoff plus M0's seven demo-risk fixes, the layout fixes for the three regressions those caused (B1b), and the owner's crystal notes and the opening's shape (B1c). 78 tests pass and `main` rebuilds B1c byte for byte.
- **GitHub:** the code is in the owner's private repo TonyG-VT/Turn-Tail-Rangers-, branch `main` (first push 15 Dec, 1:11 PM; B1b and B1c pushed 4:28 PM at the owner's "Yes, push it", commit `f690571`). Built games stay on this Mac.
- **Lead's own play:** about an hour on 15 Dec: the whole Millbrook story to Eastbank, a railway ride, adventures 3, 12 and 17, one full lesson, a mixed review and the learning report (`docs/lead/2026-12-15-firsthand-play.md`).
- **Verdict in one line:** beautiful painted places and an honest, careful learning engine, but the play is mostly walking between full-screen question windows, characters don't animate, and the 18 later places share one template. A child would likely enjoy the first visit and has few reasons to come back.
- **AI team review:** running since 11:56 AM in `~/ai-runs/turntail/takeover-review-2026-12-15/` (14 independent answers, then a join, three red teams and a final). Expected to finish this afternoon or evening.

## Next

1. B1c, Codex since 2:51 PM (`~/ai-runs/turntail/crystal-fix-2026-12-15/`, branch `crystal-task`): crystals drawn as the game's crystals, a clearer first sentence for the cart question (D-26, the owner's notes at 2:42 and 2:44 PM), and the opening painting kept at its true shape (D-25). Then the lead checks it and shows the owner the old and new question.
2. Voices, one character at a time: Nell passed (2:35 PM). Pip failed (2:42 PM: a girl's picture with a voice the owner heard as a loud man); Codex is recasting Pip from her picture with pitch checks (`~/ai-runs/turntail/pip-recast-2026-12-15/`), and Gemini is listening blind to all 24 new voices to catch any other voice that doesn't fit its picture before more go to the owner. The music redo runs on Codex since 2:32 PM.
3. A real opening scene: Codex is storyboarding it since 2:41 PM (`~/ai-runs/turntail/opening-storyboard-2026-12-15/`); the owner sees the frames before anything is built (E-09).
4. The start-of-game check (D-27, the owner's 2:45 PM question): it can't end wrong and two of its three questions do the math for the child. Taken to the team round as an update; its direction goes to the owner as how the new check would play.
5. Lead: when the team round finishes (its art director on Codex, then the join, three red teams and the final), check its points against the build, reconcile it with `docs/MILESTONES.md`, and bring the owner one direction with the decisions that are theirs.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
