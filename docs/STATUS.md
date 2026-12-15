# Turntail Rangers: status

Updated 15 Dec 2026, 1:15 PM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Lead:** Claude took over from Codex on 15 Dec 2026 at the owner's request (`docs/DECISIONS.md`).
- **The game:** build B0, Codex's handoff (`docs/BUILDS.md`). It runs, saves and rebuilds byte for byte here; 54 tests pass.
- **GitHub:** the code is in the owner's private repo TonyG-VT/Turn-Tail-Rangers-, branch `main` (first push 15 Dec, 1:11 PM, commit `29ab249`). Built games stay on this Mac.
- **Lead's own play:** about an hour on 15 Dec: the whole Millbrook story to Eastbank, a railway ride, adventures 3, 12 and 17, one full lesson, a mixed review and the learning report (`docs/lead/2026-12-15-firsthand-play.md`).
- **Verdict in one line:** beautiful painted places and an honest, careful learning engine, but the play is mostly walking between full-screen question windows, characters don't animate, and the 18 later places share one template. A child would likely enjoy the first visit and has few reasons to come back.
- **AI team review:** running since 11:56 AM in `~/ai-runs/turntail/takeover-review-2026-12-15/` (14 independent answers, then a join, three red teams and a final). Expected to finish this afternoon or evening.

## Next

1. Demo-risk fixes (branch `m0-demo-fixes`): the lead and Gemini (blind, three screen sizes) both found all seven fixes working, but Gemini found three layout regressions they caused: large empty space above the answers in 69 lessons (the first lesson in Adventure 3 among them), the title's learning report cutting off "Back to game", and empty bands under the work area. The lead confirmed them from Gemini's full-size screenshots. Codex is fixing them, plus D-22 and D-23, as build B1b (started 2:21 PM); then a check, then freeze and merge. No core mechanic changes.
2. New sound from ElevenLabs, phase 1 done at 2:04 PM: a cast of 24 different voices, 14 new effects and new music for all nine moods, each picked blind by Gemini against the current sound (which lost every round). The owner rejected all nine music pieces at 2:29 PM: they didn't match what's happening on screen, its drama or feeling (the brief had asked for calm music that stays out of the way). A redo started at 2:32 PM, judged against each scene's film. The voices go to the owner one character at a time, Nell first (sent 2:35 PM); the effects after them. Nothing goes into the game before the owner passes it. Full recording after that: about 33,000 ElevenLabs credits (2,042,251 left this month).
3. The team round's art director, skipped at 1:05 PM because Fable had no room, runs on Codex GPT-6.3 Astra from 2:01 PM at the owner's word; the round's join waits for it.
4. Lead: when the team round finishes, check its points against the build, reconcile it with `docs/MILESTONES.md`, and bring the owner one direction with the decisions that are theirs.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
