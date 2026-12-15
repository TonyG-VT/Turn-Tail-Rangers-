# Turntail Rangers: builds

Every playable build gets a version, a folder in `builds/` (kept on this Mac, not in git), its sha256 and what changed. Never overwrite a build. `npm run build` writes `release/Turntail Rangers.html`; that file is a working output only. To keep a build:

```bash
mkdir -p "builds/bN-short-name" && cp "release/Turntail Rangers.html" "builds/bN-short-name/" && chmod a-w "builds/bN-short-name/Turntail Rangers.html" && shasum -a 256 "builds/bN-short-name/Turntail Rangers.html"
```

Then add a row here and the play notes (what changed, what to try, known limits).

| Build | Date | sha256 | Source | What it is |
|---|---|---|---|---|
| B0 | 15 Dec 2026 | `56abf246668085eea4e62ce30a141d140fd4036a2d31cbf66c2b2644d779f06d` | commit `1d2807a` | Codex's handoff build (Grade 1). Frozen copy in `builds/b0-codex-handoff/`; the original stays untouched in `~/Documents/Codex/2026-12-14/https-sso-prodigygame-com-next-launcher/outputs/Turntail-Rangers-Grade-1.html`. Rebuilt from this folder on 15 Dec with Node 24.22: byte for byte the same file. 54 tests passed. |

## Review copies

`play/index.html` is the lead's muted copy of the current build for the built-in browser (launch.json entry "turntail-play", port 5612). It's the build with one script added at the top that silences all sound. Never hand it to anyone as the game.
