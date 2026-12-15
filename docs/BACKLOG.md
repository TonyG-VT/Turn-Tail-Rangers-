# Turntail Rangers: backlog

Four lists, kept apart: **Defects** (something built works wrong), **Incomplete** (something the direction needs that isn't built or is only a placeholder), **Enhancements** (works, but below the bar we want), **Validation** (checks nobody has done yet). Every item says how we know it:

- **Seen**: the lead saw it in the running game (`docs/lead/2026-12-15-firsthand-play.md`, step number in brackets).
- **Code**: read in the source (file and line).
- **Handoff**: stated in Codex's handoff, not yet checked by us.

Priority: **P0** blocks the next milestone or the CTO demo; **P1** a child or presenter would hit it; **P2** visible polish or continuity; **P3** minor.

When an item is fixed, move it to "Done" at the bottom with the build that fixed it (`docs/BUILDS.md`). New findings from the AI team's review round (`~/ai-runs/turntail/takeover-review-2026-12-15/`) are added after the lead checks them.

## Defects

| ID | P | What happens | How we know |
|---|---|---|---|
| D-01 | P0 | After any Demo-controls preview, the title's Continue opens the preview save, not the child's game (the child's save still exists as `beyond:home`). | Seen [21]; Code `src/journey.ts:125`, `:159` (`turntail-beyond-current`) |
| D-02 | P0 | Title → Demo controls → Learning report shows another profile (all zeros) than the child's real report in the pack. A presenter would think nothing was saved. | Seen [20] |
| D-03 | P1 | Combat damage doesn't match its labels: Bump "2 damage" did 1; Strike+Bump "4" did 3. Nothing explains why. | Seen [9] |
| D-05 | P1 | A keypad jumps down when a hint appears, so the child's next tap lands on a different digit (I entered 45 for 12). | Seen [23] |
| D-06 | P1 | Collect-three tokens: the third token isn't picked up when the ranger stops beside it; it needs a second tap. Happened in adventures 3 and 12. | Seen [25], [26] |
| D-07 | P1 | The same problem comes back as if new: 7 + ? = 10 twice in the bakery; the 9-feather gate problem is task 1 of the next lesson. (9 + 7 asked again after the step-down looks like a deliberate return to the first problem, so it is not listed.) | Seen [7], [28] |
| D-08 | P1 | Berry sharing (5 − 2): the picture keeps showing 5 berries while the answer says 3 are left. | Seen [7] |
| D-09 | P2 | Cart-of-ten task: crystals inside the cart are gold, the loose ones blue, so they don't look like the same thing. | Seen [7] |
| D-10 | P2 | Guide button says "Talk to Nell" while the quest says "Get past the Gate Beetle" (beetle off screen). | Seen [8] |
| D-11 | P2 | Quest says "Meet Otto inside the station" while Otto stands outside next to the ranger. | Seen [22] |
| D-12 | P2 | The beetle on the mill wheel vanishes with no fight and no reason. | Seen [13] |
| D-13 | P2 | "Pip" is several characters: a boy stuck in a burrow (end of adventure 3), the inventor girl racing at Copperworks, Pip with Rumble, a dog nickname option, and the "Did Pip get this right?" checker. | Seen [25], [26]; Code `src/lines.json:501`, `src/valley.ts:227`, `src/saves.ts:192`, `src/trail.ts:1133` |
| D-14 | P2 | Gate count says "We found 9 feathers" after the child collected 3. | Seen [25] |
| D-15 | P2 | The chosen friend (Pebble) is missing in the Crumb chapter; Crumb takes the friend's place without a word. Pebble is back in Eastbank. | Seen [14], [24] |
| D-16 | P2 | Two friend cards look selected at once on the friend picker. | Seen [4] |
| D-17 | P2 | The laptop keyboard's digits don't enter answers; only on-screen keypad taps work. | Seen [23] |
| D-18 | P2 | Several HUD buttons in later adventures have no names for screen readers. | Seen [27] (accessibility tree) |
| D-19 | P3 | "Three more deliveries!" shows after 3 of 10 and again after 7 of 10. | Seen [28] |
| D-20 | P3 | Feedback reads mechanically: "5 = 5. We found 5 feathers." | Seen [28] |
| D-21 | P3 | Intro says Crumb must get back "to his mom"; Nell calls him "My puppy". | Seen [6] |
| D-22 | P2 | Later-lesson windows: the help row re-centres when "Show me" appears after the first Hint, so Hint and Example move about 71 px left; a quick second tap on Example lands in the gap. The answer choices stay put. | Seen in B1, 15 Dec (lead review) |
| D-23 | P3 | At impact, a springboard-powered Strike reads "Spring −4" while its button says "Strike 4 damage". | Seen in B1, 15 Dec |
| D-24 | P3 | "Pip" may name more than one character: the rival with Rumble, the Lily Hollow letter writer ("he" in one line, a girl inventor in the play notes), a puppy nickname and a name in a word problem. Found by the voice job's speaker map (`~/ai-runs/turntail/voices-sfx-cast-2026-12-15/SPEAKERS.md`). Settle before recording. | Writer; continuity |
| D-25 | P1 | The opening scene ("A bark by the river", the first thing after Play; owner asked about it 15 Dec 2:35 PM with a screenshot): the 1536x1024 painting is stretched to fill the window (`background: ... 100% 100%` in `src/adventure.css` `.cutscene`), so on wide windows everything is drawn too wide (the owner's window: about 1.55 times); the bridge tilts and Crumb hops for 1.45 s and ends in mid-air on the raised beam, while the words say he "fell onto a ledge" and Nell later says "stuck under the bridge"; Brack, the giant brass ram, rears in the square with no word about who he is or what he did (named only before his fight); the "bark" is a code beep; then the picture holds still under a text card. `src/screens.ts` 45-46, `src/journey.ts` 323-324. | Lead; owner for a new opening (E-09) |
| D-26 | P1 | The cart-and-crystals task ("Each full cart holds ten crystals. How many crystals are there altogether?", Getting ready and Eastbank): the loose crystals are plain round teal shapes (`.gem`, `src/trail.css` 454) that don't look like crystals, and the first sentence confused the owner (15 Dec 2:42-2:44 PM). Use the game's crystal picture, make the cart's ten visible, and make the opening words clearer (show the owner before and after). Takes in E-07. | Code; learning |
| D-27 | P1 | The start-of-game check ("Getting ready", after Nell's glove) doesn't measure much (owner, 15 Dec 2:45 PM: "there's no way to get a question wrong, so how is it assessing anything?"). No question can end wrong (a miss brings a hint and another try); the record keeps first-try-alone. But the tray question's tray and counter both stop at the answer (3), and the berries question counts what's left by itself, so only the cart question tests anything, and the starting tier (2 if all three, else 1 plus a make-ten practice) rests on it. Redesign goes through the team round, then to the owner as how it plays (curriculum policy: the owner's decision). | Learning; code |

## Incomplete

| ID | P | What's missing | How we know |
|---|---|---|---|
| I-01 | P0 | Characters don't animate: no walk cycles, attacks, hits or faints. Still pictures slide across painted backgrounds; beaten enemies just vanish. | Seen [16]; Code: no sprite animations or Phaser tweens in `src/` |
| I-02 | P0 | The 18 later adventures share one layout and one order of beats (three obvious tokens → gate question → one-button action game → guardian with the same Spring/Mirror choice → badge). The three I opened were identical in layout. | Seen [25]–[27]; Handoff calls it "the largest creative risk" |
| I-03 | P0 | Math lives in full-screen windows that cover the world, not in the world or the fight itself (bakery, berries, carts, gates, lessons, guardian power-ups). | Seen [7], [15], [22], [25]–[28] |
| I-04 | P1 | Guardians reuse the beetle's Spring/Mirror choice; a weakness like "Weak to Wind" has no move that uses it; Snatch never hurt me. | Seen [16], [25] |
| I-05 | P1 | Reasons to come back tomorrow are thin: three near-identical rangers, no outfits or gear seen, coins and levels with nothing seen to spend them on. (The Market and Ranger Lodge were not checked yet.) | Seen [3], [22] |
| I-06 | P1 | The grown-up learning report sits in the child's pack and uses curriculum codes ("WL5", "RNZ", "forms verified"). No separate grown-up view. | Seen [20] |
| I-07 | P1 | 97 curriculum mapping checks unresolved (91 with no direct standard, 6 with a broader code). | Handoff |
| I-08 | P2 | The 15-minute presentation route exists per the handoff but hasn't been timed by us. | Handoff |
| I-09 | P0 | Voices and sounds below the bar (owner, 15 Dec): every character is the same Kokoro reader; later lessons use the device's robot voice; effects and music are code beeps (owner 1:31 PM: "Yes, music too"). Phase 1 done 15 Dec 2:04 PM: 24-voice cast, 14 effects, nine music loops (`~/ai-runs/turntail/voices-sfx-cast-2026-12-15/`, `~/ai-runs/turntail/music-2026-12-15/`). Owner review under way (music sent 2:12 PM). Phase 2 after the owner's pass: fix the flagged wording first (54 keys; show the owner a few examples), then record all lines, voice the later lessons' generated prompts (49,752 step prompts have no recording today), wire effects and music into the game with a mixer, film it with sound. | Owner; Code |

## Enhancements

| ID | P | What would be better | Why |
|---|---|---|---|
| E-01 | P1 | Strategy tasks ask "You have N sparks. Your friend found N more." every time, with six answer buttons; vary the stories and make the child show the split before any choices appear. | Same sentence in every fight; six choices make the total guessable. Seen [10], [13], [16] |
| E-02 | P1 | Bigger, clearer combat numbers shown where the hit lands. | Labels are about 10 px. Seen [9] |
| E-03 | P2 | Fewer confirmations before an action game (three "Play" presses today). | Seen [25] |
| E-04 | P2 | Wrong-answer help that names the child's actual mistake everywhere (the tray and the glove already do; the comparison gate gives a generic four-sentence rule). | Seen [26], [28] |
| E-05 | P2 | First load: one 54 MB file takes about 10–20 seconds to the title on this Mac. | Seen [31] |
| E-06 | P2 | One HUD style across Millbrook and the later places. | Seen [19] |
| E-07 | P2 | The Eastbank packing task ("Pack 10 crystals") shows no crystals on the platform: the child presses Pack 10 and Add 1 and reads counters. Let the child move real crystals into carts. | Seen [22] |
| E-08 | P3 | B1 keeps an empty band where help will appear (about 90 to 130 px at 1280x800) so answers never move. Stable, but the windows look emptier than before; fill the band with something calm (the friend's portrait and a short "Stuck? Tap Help") when the windows are redesigned in M1. | Seen in B1, 15 Dec |
| E-09 | P1 | A real opening: a short scene that shows what happened (Brack charges, the bridge goes up, Crumb tumbles onto the ledge, his mom barks from the far bank), with motion, sound and words that match the picture, then Nell runs up. Needs the owner's OK; fits M1 ("Millbrook plays like a game"). | Owner; lead |

## Validation (not done by anyone yet)

| ID | Check |
|---|---|
| V-01 | Real first graders play it, and we watch where they smile, stall or quit. |
| V-02 | A real iPad, portrait and landscape, by touch (only an emulated 768x1024 browser size was checked). |
| V-03 | Sound on: voices, music and effects listened to (the lead's review copy is muted on purpose). |
| V-04 | An independent math check of every problem, answer key and hint (the team round's math checker is doing a first pass). |
| V-05 | Assisted work never earns independent credit, across every task kind (one case seen working: 8 + 8 answered without moving sparks was logged "Total only"). |
| V-06 | The 15-minute presentation route timed end to end, on the CTO's laptop size. |
| V-07 | Review after 1, 7, 21 and 42 days and the 24-hour mastery check (can't be seen in one sitting; needs a clock-shift test). |
| V-08 | Adventures 4–11, 13–16 and 18–20 played by someone (the lead opened 3, 12 and 17). |

## Done

Withdrawn: D-04 (the Eastbank packing counters), 15 Dec 12:45 PM, after re-checking: the counters read back what the child built, so it is not a giveaway; the abstract look is now E-07.

Nothing fixed yet. Build B0 (`docs/BUILDS.md`) is the baseline every fix is measured against.
