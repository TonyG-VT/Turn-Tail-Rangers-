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

1. Lead: review Codex's fixes for the demo-risk defects (branch `m0-demo-fixes`, finished 1:06 PM): read the change, run the tests and build, play each fix, have another AI grade them blind, then freeze build B1 and merge. No core mechanic changes.
2. Codex is casting new voices and making new sound effects with ElevenLabs (started 1:29 PM). The owner hears one listening file per character, and one for the effects, before the full recording goes into the game. A second Codex job is making new music for all nine moods (started 1:33 PM, the owner's "Yes, music too"); the owner hears it as one listening file, old then new.
3. The team round's art director, skipped at 1:05 PM because Fable had no room, runs on Codex GPT-6.3 Astra from 2:01 PM at the owner's word; the round's join waits for it.
4. Lead: when the team round finishes, check its points against the build, reconcile it with `docs/MILESTONES.md`, and bring the owner one direction with the decisions that are theirs.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
