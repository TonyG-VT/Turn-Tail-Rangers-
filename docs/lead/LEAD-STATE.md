# Turntail lead state (read this first after a context reset)

Updated 15 Dec 2026, 12:40 PM, by the Turntail lead (Claude Opus 5.5, thread started 11:47 AM in ~/Code/nerdy-games). Read the game's `CLAUDE.md` and `docs/STATUS.md` too.

## The owner's ask (15 Dec, 11:47 AM)
Take over Turntail Rangers. Read the Codex handoff, inspect, personally play, independently assess, then present: 1 product vision, 2 independent assessment, 3 what's really complete, 4 what's incomplete or below bar, 5 roadmap, 6 production and PM structure, 7 highest-priority next playable milestone. Then take ownership within approved scope. They invoked /ai-team and /team-round and created the private repo TonyG-VT/Turn-Tail-Rangers- (empty). Full words: `docs/DECISIONS.md`.

## Done
- Home `~/Code/nerdy-games/turntail-rangers/`, git main, baseline commit `1d2807a`; B0 frozen in `builds/b0-codex-handoff/` (sha256 56abf246…); 54/54 tests; byte-for-byte rebuild with Node 24.22.
- Firsthand play done (`docs/lead/2026-12-15-firsthand-play.md`, steps 1–31). Pictures: `docs/lead/pictures/01-same-template.png`, `02-math-window-lesson.png`.
- Permanent PM files written (see the game's CLAUDE.md read-first list).
- Muted review copy `play/index.html`, served by launch.json "turntail-play" (port 5612). The browser pane's localStorage now holds three saves: `beyond:home` (my student game, Eastbank/Crystal Cavern), `beyond:preview` (Bramblewood lesson + mail run), current = preview.

## In flight
- Team round `~/ai-runs/turntail/takeover-review-2026-12-15/`, runner pid 21684, started 11:56 AM. At 12:37 PM: 7 of 14 stage-1 jobs done (writer PARTIAL: paper whole, no NOTES/Know-how); fable@2 waits for 1:05 PM. Background waiter Bash task b6mx6felq fires on PIPELINE-DONE/STOPPED. Status: `/usr/bin/python3 -I ~/.claude/skills/team-round/scripts/team_round.py status ~/ai-runs/turntail/takeover-review-2026-12-15`.

- M0 defect fixes (D-01, D-02, D-03, D-05, D-06, D-07, D-08): Codex account 2 (gpt-6.3-astra, ultra, full access), started 12:49 PM, pid 1028, in worktree `~/Code/nerdy-games/.helpers/turntail-m0` (branch `m0-demo-fixes` from 09d058c). Job folder `~/ai-runs/turntail/m0-demo-fixes-2026-12-15/` (prompt.md, start.py, PROGRESS.md, NOTES.md). Background waiter Bash task b6v3sialg fires when pid 1028 exits. Then: read NOTES, review the diff, run tests/build myself, play each fix in the browser pane, have a fresh agent grade it blind, freeze as B1, merge to main.
- Checks: cron job 2fef6c6a at :13, :33, :53 each hour (team round + M0 health, hourly owner update); keep-awake on (session_idle).
- Last owner update: 12:55 PM, 15 Dec (the takeover report in chat).

## Blocked
- GitHub push: studio guard line 38 (owner must add `turn-tail-rangers-`; sed one-liner in `docs/STATUS.md`). Claude must not edit the guard.

## Next
1. When the round finishes: read join, red teams, final; check every point I rely on against the build; run `team_round.py check`; reconcile with `docs/MILESTONES.md`; bring the owner one direction and their decisions in a question box (one per box, with pictures).
2. M0 fixes D-01, D-02, D-03, D-05, D-06, D-07, D-08 as B1 (within approved scope; no core-mechanic change).
3. After the owner's guard change: `git remote add origin https://github.com/TonyG-VT/Turn-Tail-Rangers-.git` and push main (the owner gave the repo; the handoff asks for approval before pushing, and the owner's message giving the repo is that approval only for this baseline).
