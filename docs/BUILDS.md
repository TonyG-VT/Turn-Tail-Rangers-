# Turntail Rangers: builds

Every playable build gets a version, a folder in `builds/` (kept on this Mac, not in git), its sha256 and what changed. Never overwrite a build. `npm run build` writes `release/Turntail Rangers.html`; that file is a working output only. To keep a build:

```bash
mkdir -p "builds/bN-short-name" && cp "release/Turntail Rangers.html" "builds/bN-short-name/" && chmod a-w "builds/bN-short-name/Turntail Rangers.html" && shasum -a 256 "builds/bN-short-name/Turntail Rangers.html"
```

Then add a row here and the play notes (what changed, what to try, known limits).

| Build | Date | sha256 | Source | What it is |
|---|---|---|---|---|
| B10 corrected | 17 Dec 2026 | `7457bf0d757970d0401d1139955e00d25949dd452c1538fdc385aa18d17cacab` | ch1-demo, [session](sessions/2026-12-17.md) | Chapter one corrections in `builds/b10-ch1-demo/`. |
| B0 | 15 Dec 2026 | `56abf246668085eea4e62ce30a141d140fd4036a2d31cbf66c2b2644d779f06d` | commit `1d2807a` | Codex's handoff build (Grade 1). Frozen copy in `builds/b0-codex-handoff/`; the original stays untouched in `~/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs/Turntail-Rangers-Grade-1.html`. Rebuilt from this folder on 15 Dec with Node 24.22: byte for byte the same file. 54 tests passed. |
| B1 | 15 Dec 2026 | `e965287c77aaf2b77b69eaa251fc365d6288f3218321be84828835221f6f3f78` | commit `726fcc2` (branch `m0-demo-fixes`) | M0's demo-risk fixes D-01, D-02, D-03, D-05, D-06, D-07 and D-08 (Codex). Gemini's blind grade: all seven fixed, three layout regressions. Frozen copy in `builds/b1-m0-demo-fixes/`. |
| B1b | 15 Dec 2026 | `a86d7acf7afbd379449686bc91eaf227753e9be918978119b833c01ff7cb34c4` | commit `436f8e0`, merged into `main` | B1 plus fixes for Gemini's three layout regressions, D-22 and D-23 (Codex, `~/ai-runs/turntail/m0-fix2-2026-12-15/`). The lead reran Gemini's own checks on it: 0 px moves, no inner scrollbars, every report button visible at 1280×800, 768×1024 and 1024×768. 72 tests pass; `main` rebuilds it byte for byte. Frozen copy in `builds/b1b-m0-layout-fixes/`. |
| B1c | 15 Dec 2026 | `a91d72c6f41859c5a3a16b785578f46362c78d826ed09761a16230a1ef6f0df9` | commit `e37d405`, merged into `main` | B1b plus the owner's crystal notes (D-26): crystals, sparks, berries and stones drawn as what the words call them, the cart question reworded to "Count ten crystals for each cart, then add the loose ones. How many in all?" (four new read-aloud recordings), and the opening painting kept at its true shape (D-25) (Codex, `~/ai-runs/turntail/crystal-fix-2026-12-15/`). The lead looked at the before and after pictures; 78 tests pass and `main` rebuilds it byte for byte. Frozen copy in `builds/b1c-crystals-opening/`. |
| B1d | 15 Dec 2026 | `9171a0289092759358228009c79d65fe84fee4c906d5e8ef0fceebb6ba18ed86` | commits `511fd16` and `5b8f91d` (branch `voices-kept`), merged into `main` as `a6ca3a2` | B1c plus the voices the owner kept (DECISIONS.md, 15 Dec): Nell (10 lines), Pip (12), Otto (5) and Tess (17) speak their own lines in their own voices; every other line, the narrator's and the creatures' included, is unchanged (Codex, `~/ai-runs/turntail/voices-wire-2026-12-15/`; seven of Nell's lines newly recorded in her kept voice). Each line was checked as the character's own words with its evidence (LINES.md: six candidates stay with the narrator, among them cards that show a creature), matched by whisper, measured at about -17.8 LUFS like the narration, and played in place with its caption. The lead read every decision and looked at the films; 80 tests pass and `main` rebuilds it byte for byte. Frozen copy in `builds/b1d-voices/`. |
| B2 | 16 Dec 2026 | `55142e4406c885cf3703c7e4843b9222a2b0b4ee02d44ac561df8e7e090e3a61` | branch `opening-scene` (B2k, last commit `ddef67a`) merged into `main` as `eff8728` | B1d plus the opening the owner asked for on 15 Dec at 3:44 PM ("Build it, with Brack"): after Play, Crumb trots toward the bridge and his mom, Brack charges in and strikes the lever, the bridge rises, Crumb slides, hangs by his forepaws and drops onto a ledge, then "The bridge went up, and Crumb fell onto a ledge!", "Can you help him get back to his mom?" and Pick your ranger (about 22 s; Codex, ten fix rounds, `~/ai-runs/turntail/opening-*-2026-12-1[56]/`). The owner ended the review rounds at 3:12 AM on 16 Dec; the lead checked B2k on its main and tall films and stopped round 10 before its review-only wide film. 103 tests pass; B2's code and all 1,059 packed files match B2k except the 44 kept voice lines, which match B1d byte for byte. Known small points: the opening follow-up list in `docs/lead/LEAD-STATE.md`. Frozen copy in `builds/b2-opening/`. Live on Netlify since 3:49 AM, 16 Dec (deploy `6b2250321242a27a648800a2`). |
| B3 | 16 Dec 2026 | `7f34e075ec12a1f7172534f670c63024d250a311dcdda1b6e9d1c29d3ae60a47` | commits `facd864` and `54e64f6` (branch `opening-scene`), merged into `main` as `54b33b6` | B2 with the owner's one fix ("The dogs legs are up when falling ... All you did was have to put them down!!!!"): Crumb no longer hangs from the bridge; from his yelp (film frame 290) to the landing (309) all four legs point down, and every other frame draws as in B2 (Codex, one round, `~/ai-runs/turntail/opening-legs-2026-12-16/`, 3:50 to 4:07 AM). The owner passed it at about 4:06 AM: "It passes and see how fast you fixed a simple task". 103 tests pass; `main` rebuilds it byte for byte. Frozen copy in `builds/b3-opening/`. Live on Netlify since 4:12 AM, 16 Dec (deploy `6b2255920d50422438e105e8`). |

## On the web

- B1d has been live since 15 Dec 2026, 11:29 PM, at https://turntail-rangers.netlify.app (the owner's standing word of about 9:00 PM): the same bytes in the site's `b1d/` folder, behind a loading screen that saves it once per device. B1c was live there from 5:52 PM (the owner's 5:17 PM request) and stays in `b1c/`. Since some time after 5:52 PM the site asks for a Netlify team sign-in first (not changed by Claude); noindex. Deploys and how to put up a newer build: `deploy/netlify/README.md`.

## B1c play notes

- Getting ready's last question and Eastbank's carts: one cart marked 10 and crystal pictures, with the new question; the hint shows the same cart and crystals. The add tasks show sparks as sparks, the berries task's help shows berries, the stones task shows stones.
- The opening keeps the painting's shape: on wide windows the top and bottom of the painting are trimmed instead of stretching it; on tall windows there are dark margins.
- Still open: a crystal picture shows a cluster of points, which a child might count as several (check with a real child); Getting ready's check (D-27) is with the team round.

## B1b play notes

- Try a later lesson with a worked picture (Adventure 3's "Sort the nests", N.1, the FF.5 clocks): the card fits its work, and hints, misses and "Show me" open in a gold note below it without moving any answer button.
- Eastbank's cart windows and the bakery's tray and berries have no empty band above Help and Check. The title's learning report shows all five buttons, fresh and after a glove charge. A springboard Strike's hit says "Strike", like its button.
- Known and being fixed for B1c: the loose crystals don't look like crystals and the cart question's first sentence confuses (D-26), and the opening painting stretches on wide windows (D-25). Getting ready's check gives answers away (D-27), which goes to the team round first.

## Review copies

`play/index.html` is the lead's muted copy of the current build for the built-in browser (launch.json entry "turntail-play", port 5612). It's the build with one script added at the top that silences all sound. Never hand it to anyone as the game.
