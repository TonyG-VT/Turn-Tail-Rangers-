# Web copy on Netlify

The owner asked on 15 Dec 2026 at 5:17 PM to put the current version on Netlify for their boss (`docs/DECISIONS.md`). Live since 5:52 PM that day: **https://turntail-rangers.netlify.app** (Netlify team Nerdy Inc, site `turntail-rangers`, site id `2fe1bef7-fa2a-42bc-b2ed-9112bb1e8f39`). It shows build B1c, byte for byte (`docs/BUILDS.md`). Anyone with the link can open it: the site has no sign-in, and every file carries `X-Robots-Tag: noindex` so search engines leave it out.

## What's in the upload folder

| File | What it does |
|---|---|
| `index.html` (here) | The loading screen: the game's cover art, a progress bar, then it opens the build. |
| `sw.js` (here) | A small service worker: it hands out the build the loading screen saved, so the game downloads once per device. |
| `_headers` (here) | `X-Robots-Tag: noindex` on every file. |
| `cover.webp` | Copied from `public/cover.webp`. |
| `b1c/index.html` | The build itself, copied from `builds/b1c-crystals-opening/Turntail Rangers.html` unchanged. |

The game is one 55 MB file (about 40 MB to download, compressed). On a first visit the loading screen downloads it once with a progress bar, saves it in the browser's storage (`turntail-builds`), and opens it from there. Later visits open in about a second. Where a browser can't run the service worker within 3 seconds, the loading screen opens the build directly instead (one download, no progress bar), so the game is never downloaded twice.

## Putting up a newer build

1. Copy the new build into its own folder named after it (`b2/index.html`, and so on); never overwrite an old build's folder. The service worker serves any folder named like `b1c/`, `b2/`, `b2b/`.
2. In `index.html`, set `BUILD` to the new folder and `SIZE` to the new file's exact size in bytes. The loading screen keeps only the newest build's saved copy on each device.
3. Test it served the way Netlify serves it, headless and muted, in Chromium and WebKit: first visit (one download, progress), second visit (opens from the saved copy). The scripts used on 15 Dec are in `checks/`: `served-test.mjs FOLDER OUT BYTES_PER_SECOND chromium|webkit allow|block` serves the folder like Netlify at a set speed and visits it three times; `loading-pictures.mjs FOLDER OUT` takes the loading screen at five screen sizes; `live-test.mjs URL OUT chromium|webkit` plays the live link. Run them with Node 24 from this repo (`export PATH=/opt/homebrew/bin:$PATH`).
4. Upload a draft, compare every served file with the folder byte for byte, then publish the checked draft (below), test the live link, and add a row to Deploys here and in `docs/BUILDS.md`. Since 15 Dec 2026 about 9:00 PM the owner's standing word covers finished updates ("Send the finished updates to netlify whenever they are ready, so my CTO always has the latest version", `docs/DECISIONS.md`): no ask first, but tell the owner after each deploy what changed.

Commands (the studio guard allows Netlify only for this site and Riverheart's, and only when the command names the site):

```bash
netlify deploy --site turntail-rangers --no-build --dir FOLDER --json
netlify api restoreSiteDeploy --data '{"site_id": "turntail-rangers.netlify.app", "deploy_id": "DEPLOY_ID"}'
netlify api listSiteFiles --data '{"site_id": "turntail-rangers.netlify.app"}'
```

## Deploys

| When | Deploy id | What |
|---|---|---|
| 15 Dec 2026, 5:52 PM | `6b21c39e0db939f58e236e45` | B1c (`a91d72c6…`) with the loading screen. All four files matched the folder byte for byte (sha256 on the draft, sha1 in Netlify's file list). Played headless and muted on the live link in Chromium and WebKit: first visit 37 to 42 s on this Mac's connection with both downloading at once, the game fetched once and opened from the saved copy, Play reached the first scene, second visit under 2 s, no errors. |
