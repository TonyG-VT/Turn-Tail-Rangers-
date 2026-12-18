# Turntail lead: where to pick up after a compaction

The studio's `lead_resume.py` hook prints this file into the Turntail lead thread's context after each compaction (registered 16 Dec 2026). Keep it short. Live state goes in LEAD-STATE.md, not here.

**Where things stand (18 Dec 2026):** chapter one (B10) is live on Netlify and waits for the owner's word: does it pass, or does it need fixes? Chapter two ("The Runaway Mine Carts", Eastbank) is approved scope and is being built in six parts, `~/ai-runs/turntail/ch2-{a..f}-2026-12-18/`. The plan is `~/ai-runs/turntail/ch2-plan-2026-12-18/CHAPTER2.md`; the lead's rulings in each part's `LEAD-NOTES.md` win over it.

1. **Read first:** `~/Code/nerdy-games/turntail-rangers/docs/lead/LEAD-STATE.md` (what's done, running and next, and the time of the last owner update), then `docs/DECISIONS.md` (the owner's own words, newest first).
2. **The owner's rules now in force (16 Dec 2026):**
   - About 3:47 AM: "One round of reviews and fixes / Then send it to me and I'll tell you if it passes or not!" Every piece gets one round, then goes to the owner, who passes or fails it. The lead never decides a pass.
   - Human in the loop (about 4 AM, in both CLAUDE.md files): send him the actual drafts, pictures and films at full size, not summaries. No AI-on-AI loops; the next round waits for his call. OWNER-ASLEEP is retired: the cap holds while he sleeps, and other pieces go on.
   - Never leave nothing running while approved work remains (the owner at 1:17 PM, 16 Dec: "Did you do any work over the last 5+ hours?", after the lead sat idle from 7:51 AM to 1:21 PM). When a piece goes to him, start the next piece at once; the round cap holds the piece, not the work. Keep the hourly check on.
   - Netlify: "Send the finished updates to netlify whenever they are ready, so my CTO always has the latest version" (15 Dec). A finished, checked build goes up without asking; tell him after (steps in `deploy/netlify/README.md`). GitHub pushes need his OK.
   - Codex: keep more than 8% of each account's week free for WildSky's playtester, the studio's top job (passed on by the WildSky Director, 18 Dec, about 3:35 AM). Message the Director only when blocked, for a ruling, or with something ready for the owner.
   - Every long-running job gets an hourly status (a CronCreate check), and so does the owner.
   - Plain words, 12-hour times (run `date` first), Windows key names, one question per box.
   - Pictures for the owner must be PNG, or JPEG at quality 94 or higher in full colour (check with `~/.claude/skills/build-checks/scripts/jpegq.py`). Films and pictures go at full size.
3. **Helper jobs:** start them with `~/ai-runs/turntail/tools/guarded_start.py`, which runs the job guard and holds before each session for OWNER-REVIEW, PAUSE and SPEND-HOLD. Their words carry `~/ai-runs/turntail/tools/job-guard-words.md`, filled in.
4. **Never:** the API key, printing secrets, killing any pid your own scripts didn't record, or deleting without the owner's OK.
