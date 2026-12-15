# Turntail Rangers: status

Updated 15 Dec 2026, 12:40 PM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Lead:** Claude took over from Codex on 15 Dec 2026 at the owner's request (`docs/DECISIONS.md`).
- **The game:** build B0, Codex's handoff (`docs/BUILDS.md`). It runs, saves and rebuilds byte for byte here; 54 tests pass.
- **Lead's own play:** about an hour on 15 Dec: the whole Millbrook story to Eastbank, a railway ride, adventures 3, 12 and 17, one full lesson, a mixed review and the learning report (`docs/lead/2026-12-15-firsthand-play.md`).
- **Verdict in one line:** beautiful painted places and an honest, careful learning engine, but the play is mostly walking between full-screen question windows, characters don't animate, and the 18 later places share one template. A child would likely enjoy the first visit and has few reasons to come back.
- **AI team review:** running since 11:56 AM in `~/ai-runs/turntail/takeover-review-2026-12-15/` (14 independent answers, then a join, three red teams and a final). Expected to finish this afternoon or evening.

## Next

1. Owner: add this game's GitHub repo to the studio guard (steps below), so the baseline can be pushed.
2. Lead: when the team round finishes, check its points against the build, reconcile it with `docs/MILESTONES.md`, and bring the owner one direction with the decisions that are theirs.
3. Lead: M0's demo-risk fixes (D-01, D-02, D-03, D-05, D-06, D-07, D-08 in `docs/BACKLOG.md`) as build B1, without changing any core mechanic.

## Blocked

- **Push to GitHub** (TonyG-VT/Turn-Tail-Rangers-): the studio safety guard allows pushes only to the Aetherwild and Riverheart repos, and Claude may not change a safety guard. The owner adds the repo themself, the same way as for Riverheart on 24 Nov. Paste this in the Terminal and press Enter:

  ```bash
  sed -i '' 's/(aetherwild|riverheart)(/(aetherwild|riverheart|turn-tail-rangers-)(/' ~/Code/nerdy-games/.claude/hooks/guard.py
  ```

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
