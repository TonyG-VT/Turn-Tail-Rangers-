# Turntail lead state (read this first after a context reset)

Updated 15 Dec 2026, 1:15 PM, by the Turntail lead (Claude Opus 5.5, thread started 11:47 AM in ~/Code/nerdy-games). Read the game's `CLAUDE.md` and `docs/STATUS.md` too.

## The owner's ask (15 Dec, 11:47 AM)
Take over Turntail Rangers. Read the Codex handoff, inspect, personally play, independently assess, then present: 1 product vision, 2 independent assessment, 3 what's really complete, 4 what's incomplete or below bar, 5 roadmap, 6 production and PM structure, 7 highest-priority next playable milestone. Then take ownership within approved scope. They invoked /ai-team and /team-round and created the private repo TonyG-VT/Turn-Tail-Rangers- (empty). Full words: `docs/DECISIONS.md`.

## Done
- Home `~/Code/nerdy-games/turntail-rangers/`, git main, baseline commit `1d2807a`; B0 frozen in `builds/b0-codex-handoff/` (sha256 56abf246…); 54/54 tests; byte-for-byte rebuild with Node 24.22.
- Firsthand play done (`docs/lead/2026-12-15-firsthand-play.md`, steps 1–31). Pictures: `docs/lead/pictures/01-same-template.png`, `02-math-window-lesson.png`.
- Permanent PM files written (see the game's CLAUDE.md read-first list).
- Muted review copy `play/index.html`, served by launch.json "turntail-play" (port 5612). The browser pane's localStorage now holds three saves: `beyond:home` (my student game, Eastbank/Crystal Cavern), `beyond:preview` (Bramblewood lesson + mail run), current = preview.

## In flight
- Team round `~/ai-runs/turntail/takeover-review-2026-12-15/`, started 11:56 AM. Owner 1:58 PM: "You can run the Art director on Codex Astra 6.3 / Its now great at visuals", so at 2:01 PM the lead stopped only the runner (21684), moved the skipped `fable` job to codex@2 (then codex@1) in round.json, gave it a Codex prompt (old one kept as `fable/prompt-for-fable.md`) and started the runner again: **runner pid 78029**; it adopted Kimi (pid 24167) and started the art director on codex@2 (pid 78139). Stage 1's 200-min cap now runs from 2:01 PM (cut at about 5:21 PM). Join prompt line 12 and BRIEF.md say Codex now; BRIEF has an update dated 2:02 PM. Writer is PARTIAL (paper whole, no NOTES/Know-how). Background waiter Bash task bq306z1nr fires on PIPELINE-DONE/STOPPED. Status: `/usr/bin/python3 -I ~/.claude/skills/team-round/scripts/team_round.py status ~/ai-runs/turntail/takeover-review-2026-12-15`.

- M0 defect fixes (D-01, D-02, D-03, D-05, D-06, D-07, D-08): Codex account 2 (gpt-6.3-astra, ultra, full access), started 12:40 PM, pid 1028, in worktree `~/Code/nerdy-games/.helpers/turntail-m0` (branch `m0-demo-fixes` from 09d058c). Job folder `~/ai-runs/turntail/m0-demo-fixes-2026-12-15/` (prompt.md, start.py, PROGRESS.md, NOTES.md). FINISHED 1:06 PM (branch clean at 726fcc2; Codex says 69 screenshots, tests pass, froze a B1 candidate). Then: read NOTES, review the diff, run tests/build myself, play each fix in the browser pane, have a fresh agent grade it blind, freeze as B1, merge to main.
- B1 review: I rebuilt B1 (same bytes e965287c…), 68/68 tests, read every src change, played D-01/02/03/05/06/07b in the pane (notes `docs/lead/2026-12-15-b1-review.md`; muted copy `play/b1/index.html`). New: D-22 (help row re-centres when "Show me" appears), D-23 (nit), E-08. Blind grade: Gemini job `~/ai-runs/turntail/m0-grade-gemini-2026-12-15/` (pid in `pid`, started 1:15 PM; waiter Bash task bg0hrtalo). After its verdict: one follow-up fix round for D-22 plus anything it finds (Codex), a check, then freeze B1 in main `builds/`, merge `m0-demo-fixes` (keep my docs; take Codex's BUILDS row and Done list), push if the owner allows.
- Voices and effects (owner 1:27 PM: "We need to add voices or sounds effects from Eleven Labs. Current ones are not up to par."): phase 1 casting + effect samples on Codex account 2, pid in `~/ai-runs/turntail/voices-sfx-cast-2026-12-15/pid`, started 1:29 PM, waiter Bash task (voice job). Then: check REPORT.md, measure the listening files, send the owner ONE character per message (plain names, old vs new), then the effects file; record each verdict word for word; phase 2 = full recording of 775 lines + effects into the game (rh-voice-builder in the library), and decide how to voice the later lessons' generated instructions (now device speech). ElevenLabs at 1:28 PM: 2,299,784 a month, 188,889 used, resets 28 Dec 9:42 PM.
- Music (owner 1:31 PM: "Yes, music too"): Codex account 1, pid in `~/ai-runs/turntail/music-2026-12-15/pid`, started 1:33 PM, background waiter (music job). Nine moods (rail, depths, battle, boss, field, mill, bridge, puzzle, lodge); owner gets `Music.m4a` (old then new per mood). Then music goes in with the voices and effects in phase 2.
- Checks: cron job 2fef6c6a at :13, :33, :53 each hour (team round + M0 health, hourly owner update); keep-awake on (session_idle).
- Last owner update: 1:53 PM, 15 Dec (answered "What all is being done right now?").

## Blocked
- Nothing. (Owner added the repo to the guard ~1:05 PM; `origin` = TonyG-VT/Turn-Tail-Rangers-; main pushed 1:11 PM at 29ab249. Add a remote and push in SEPARATE commands: the guard checks the push's remote before the command runs.)

## Next
1. When the round finishes: read join, red teams, final; check every point I rely on against the build; run `team_round.py check`; reconcile with `docs/MILESTONES.md`; bring the owner one direction and their decisions in a question box (one per box, with pictures).
2. M0 fixes D-01, D-02, D-03, D-05, D-06, D-07, D-08 as B1 (within approved scope; no core-mechanic change).
3. Pushing: the owner said "Done, push it" at 1:24 PM; main pushed to 1dd5508. The standing question (push checked work without asking each time) is unanswered, so ask before each push (handoff rule) and log each yes in docs/DECISIONS.md.
