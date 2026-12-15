# Turntail Rangers: builds

Every playable build gets a version, a folder in `builds/` (kept on this Mac, not in git), its sha256 and what changed. Never overwrite a build. `npm run build` writes `release/Turntail Rangers.html`; that file is a working output only. To keep a build:

```bash
mkdir -p "builds/bN-short-name" && cp "release/Turntail Rangers.html" "builds/bN-short-name/" && chmod a-w "builds/bN-short-name/Turntail Rangers.html" && shasum -a 256 "builds/bN-short-name/Turntail Rangers.html"
```

Then add a row here and the play notes (what changed, what to try, known limits).

| Build | Date | sha256 | Source | What it is |
|---|---|---|---|---|
| B0 | 15 Dec 2026 | `56abf246668085eea4e62ce30a141d140fd4036a2d31cbf66c2b2644d779f06d` | commit `1d2807a` | Codex's handoff build (Grade 1). Frozen copy in `builds/b0-codex-handoff/`; the original stays untouched in `~/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs/Turntail-Rangers-Grade-1.html`. Rebuilt from this folder on 15 Dec with Node 24.22: byte for byte the same file. 54 tests passed. |
| B1 | 15 Dec 2026 | `e965287c77aaf2b77b69eaa251fc365d6288f3218321be84828835221f6f3f78` | game code `e80568a` | Local M0 review copy in the helper worktree at `builds/b1-m0-demo-fixes/Turntail Rangers.html`. 68 tests passed with Node 24.22.0. |

## B1 play notes

- Play through the bakery, try changing the berry count both ways, then watch each named hit at the Gate Beetle. The opening dealt 2 + 1 in both builds. B1 caps labels at the remaining health, including the second hit.
- After reaching Eastbank, try a preview, reload and compare Continue with Demo controls → Resume preview. Compare the title report to the pack. Try the Crystal Cavern keypad after an empty Check.
- Tap the third feather or handle at the rim of its glow. Compare the feather count at the gate with Sort the nests. A profile remembers solved problems in the tab across preview jumps. Very long sessions can exhaust a task's available numbers.
- Played Millbrook through the bridge to Eastbank in muted headless Chromium at 1280 × 800. The timed presentation and other sizes remain open. Screenshots, measurements and scripts live in `~/ai-runs/turntail/m0-demo-fixes-2026-12-15/`.

## Review copies

`play/index.html` is the lead's muted copy of the current build for the built-in browser (launch.json entry "turntail-play", port 5612). It's the build with one script added at the top that silences all sound. Never hand it to anyone as the game.
