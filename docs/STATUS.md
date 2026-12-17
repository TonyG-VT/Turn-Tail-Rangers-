# Turntail Rangers: status

B10 helper update, 17 Dec 2026 · See [the ch1-demo correction handoff](sessions/2026-12-17.md). The lead’s earlier main-branch status follows.

Updated 15 Dec 2026, 9:40 PM, by the lead (Claude). Keep this to one page: where things stand, what's next, what's blocked. Details live in the other files.

## Where things stand

- **Paused** a little before 9:39 PM at the owner's word, relayed by the WildSky Director thread: "Pause everything at a good stopping point and make sure to not lose any progress / We will be switching to a new account shortly with more room." Jobs already running on Codex and Gemini finish on their own and save their files; nothing new starts; nothing was deleted. The exact next step for each is in `docs/lead/LEAD-STATE.md` ("PAUSED").
- **Lead:** Claude took over from Codex on 15 Dec 2026 at the owner's request (`docs/DECISIONS.md`).
- **The game:** build B1c on `main` (`docs/BUILDS.md`): Codex's handoff plus M0's seven demo-risk fixes, the layout fixes for the three regressions those caused (B1b), and the owner's crystal notes and the opening's shape (B1c). 78 tests pass and `main` rebuilds B1c byte for byte.
- **On the web:** B1c is live at https://turntail-rangers.netlify.app since 5:52 PM (the owner's 5:17 PM request, for their boss), behind a loading screen that saves the game once per device. No sign-in; noindex (`deploy/netlify/README.md`). The list of what's coming that went with it: `docs/lead/2026-12-15-whats-coming.md`.
- **GitHub:** the owner's private repo TonyG-VT/Turn-Tail-Rangers-, branch `main`, last pushed 4:28 PM at the owner's "Yes, push it" (commit `f690571`). Later commits are on this Mac only until the owner says to push.
- **Lead's own play:** about an hour on 15 Dec: the whole Millbrook story to Eastbank, a railway ride, adventures 3, 12 and 17, one full lesson, a mixed review and the learning report (`docs/lead/2026-12-15-firsthand-play.md`).
- **Verdict in one line:** beautiful painted places and an honest, careful learning engine, but the play is mostly walking between full-screen question windows, characters don't animate, and the 18 later places share one template. A child would likely enjoy the first visit and has few reasons to come back.
- **AI team, first round:** done 5:24 PM (`~/ai-runs/turntail/takeover-review-2026-12-15/final/`): Crumb's rescue first, the glove's power before the math, Brack as a real boss, friends that change a return trip, a full check of every Grade 1 problem. Not approved yet: it feeds the second round.
- **AI team, second round (creature RPG):** running since 5:13 PM (`~/ai-runs/turntail/rpg-core-2026-12-15/`) on the owner's 4:46, 4:54, 4:57 and 6:44 PM words (more variety of tasks and places; gear, loot and power-ups). The join was written at 8:24 PM, three red teams on other AIs all said it needs fixes, and the final answer was being written at the pause (its main files done, its picture list not yet). The pictures wait until after the pause.

## Next

1. **The new opening:** fix round 4 built B2e (done 9:14 PM); it passed the lead's own frame checks, and two fresh blind reviews (Codex and Gemini) have been running since 9:19 PM. If they pass: merge it into `main` as B2, put it on Netlify (the owner's standing word since about 9:00 PM: "Send the finished updates to netlify whenever they are ready, so my CTO always has the latest version") and send the owner the film. If not: one narrow fix round on the confirmed points.
2. **Voices:** the owner kept Nell, Pip (Esha), Otto (Walter) and Tess (a new designed voice, 9:22 PM onward); the creature friends make only their sounds, no words (8:35 PM). Next: put those four into the next build, each line checked in place. The narrator's voice is the owner's choice between a few voices; the other people (Mara, Gus, Reed, Tilly, Juniper) come one at a time.
3. **The creature RPG round:** after the final, its pictures and their check, the lead's own checks, then one plan to the owner, one question per box.
4. **Place music:** themes for 17 places are ready for the owner to hear one place at a time, when they want (asked 5:16 PM).
5. Pushing the commits made since `f690571` waits for the owner's OK.

## Blocked

Nothing.

## Where everything is

`CLAUDE.md` (this game's rules and the read-first order) · `docs/DECISIONS.md` · `docs/BACKLOG.md` · `docs/MILESTONES.md` · `docs/BUILDS.md` · `docs/sessions/` (one handoff per session) · `docs/lead/` (the lead's notes, pictures and live state) · `docs/source/` (Codex's handoff documents, unchanged).
