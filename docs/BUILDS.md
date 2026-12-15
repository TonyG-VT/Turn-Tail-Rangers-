# Turntail Rangers: builds

Every playable build gets a version, a folder in `builds/` (kept on this Mac, not in git), its sha256 and what changed. Never overwrite a build. `npm run build` writes `release/Turntail Rangers.html`; that file is a working output only. To keep a build:

```bash
mkdir -p "builds/bN-short-name" && cp "release/Turntail Rangers.html" "builds/bN-short-name/" && chmod a-w "builds/bN-short-name/Turntail Rangers.html" && shasum -a 256 "builds/bN-short-name/Turntail Rangers.html"
```

Then add a row here and the play notes (what changed, what to try, known limits).

| Build | Date | sha256 | Source | What it is |
|---|---|---|---|---|
| B0 | 15 Dec 2026 | `56abf246668085eea4e62ce30a141d140fd4036a2d31cbf66c2b2644d779f06d` | commit `1d2807a` | Codex's handoff build (Grade 1). Frozen copy in `builds/b0-codex-handoff/`; the original stays untouched in `~/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs/Turntail-Rangers-Grade-1.html`. Rebuilt from this folder on 15 Dec with Node 24.22: byte for byte the same file. 54 tests passed. |
| B1 | 15 Dec 2026 | `e965287c77aaf2b77b69eaa251fc365d6288f3218321be84828835221f6f3f78` | commit `726fcc2` (branch `m0-demo-fixes`) | M0's demo-risk fixes D-01, D-02, D-03, D-05, D-06, D-07 and D-08 (Codex). Gemini's blind grade: all seven fixed, three layout regressions. Frozen copy in `builds/b1-m0-demo-fixes/`. |
| B1b | 15 Dec 2026 | `a86d7acf7afbd379449686bc91eaf227753e9be918978119b833c01ff7cb34c4` | commit `436f8e0`, merged into `main` | B1 plus fixes for Gemini's three layout regressions, D-22 and D-23 (Codex, `~/ai-runs/turntail/m0-fix2-2026-12-15/`). The lead reran Gemini's own checks on it: 0 px moves, no inner scrollbars, every report button visible at 1280×800, 768×1024 and 1024×768. 72 tests pass; `main` rebuilds it byte for byte. Frozen copy in `builds/b1b-m0-layout-fixes/`. |

## B1b play notes

- Try a later lesson with a worked picture (Adventure 3's "Sort the nests", N.1, the FF.5 clocks): the card fits its work, and hints, misses and "Show me" open in a gold note below it without moving any answer button.
- Eastbank's cart windows and the bakery's tray and berries have no empty band above Help and Check. The title's learning report shows all five buttons, fresh and after a glove charge. A springboard Strike's hit says "Strike", like its button.
- Known and being fixed for B1c: the loose crystals don't look like crystals and the cart question's first sentence confuses (D-26), and the opening painting stretches on wide windows (D-25). Getting ready's check gives answers away (D-27), which goes to the team round first.

## Review copies

`play/index.html` is the lead's muted copy of the current build for the built-in browser (launch.json entry "turntail-play", port 5612). It's the build with one script added at the top that silences all sound. Never hand it to anyone as the game.
