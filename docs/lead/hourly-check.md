# The Turntail lead's hourly check

Saved 16 Dec 2026, about 10:06 PM, when the owner paused everything to switch accounts. The check ran as a session-only cron (CronCreate, every hour at :17, id 1d404cdf; restored after the 16 Dec resume as 73f31709, deleted at the 17 Dec pause about 6:55 PM, restored as df8ab797 at the resume about 11:40 PM). It was deleted at the pause, so it can't fire and start work while everything is paused.

**On resume**, once the owner's word has turned the studio's PAUSE off, the lead thread re-creates it with CronCreate:
- cron `17 * * * *`, recurring;
- the prompt below, word for word.

```text
Turntail lead check (hourly). Run `date` first. Read ~/Code/nerdy-games/turntail-rangers/docs/lead/LEAD-STATE.md for the jobs running now. For each running Turntail job folder in ~/ai-runs/turntail: read start.log, the tail of PROGRESS.md, HANDOVER.md if any, any GUARD-FLAG, and `/opt/homebrew/bin/python3 -I ~/.claude/skills/studio-runs/scripts/jobguard.py check DIR`; also grep ~/ai-runs/studio/JOB-HOURLY.md for Turntail FLAG lines from the last hour. Act on what you find: verify a flag in the job's own logs before believing it; when a builder ends, look at its films and stills yourself and start its one check on a different AI (CHECK=turntail/<piece>, Gemini or a Claude helper slot other than 1 and 2, files cloned into the check folder; job words from ~/ai-runs/turntail/tools/job-guard-words.md, which carry the GPU wait). Never leave nothing running while approved work remains: when a piece goes to the owner, start the next piece of chapter one from the latest story's demo table (STORY.md part 3; story-fix4 unless LEAD-STATE names a newer one) and the plan. Then send the owner the hourly update in plain words: what happened this hour, what went wrong, what is running now and when it should be ready, with the actual films and pictures when a piece is ready (one piece and one question at a time). Keep LEAD-STATE.md current and commit it with git -C.
```
