# Web copy on Netlify

The owner asked on 15 Dec 2026 at 5:17 PM to put the current version on Netlify for their boss (`docs/DECISIONS.md`). Live since 5:52 PM that day: **https://turntail-rangers.netlify.app** (Netlify team Nerdy Inc, site `turntail-rangers`, site id `2fe1bef7-fa2a-42bc-b2ed-9112bb1e8f39`). It shows build B1d since 11:29 PM that day, byte for byte (`docs/BUILDS.md`). Since some time between 5:52 PM and 11:24 PM on 15 Dec the site asks for a Netlify team sign-in before anything opens (the site's own setting, `sso_login` for all deploys; Claude did not change it, and changes it only on the owner's word). Every file carries `X-Robots-Tag: noindex` so search engines leave it out.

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
| 15 Dec 2026, 11:29 PM | `6b22127468b18fe45668bc86` | B1d (`9171a028…`, the four kept voices) in `b1d/`; `b1c/` stays. The loading page now opens `b1d/` (`SIZE` 54900107). Served the Netlify way here first, headless and muted, in Chromium and WebKit: first visit about 7.5 s at 8 MB/s with one download of the game, then 0.3 to 0.8 s from the saved copy, Play reached the first scene, no errors. After publishing, all five files matched the folder by Netlify's sha1 list. The draft and the live link could not be fetched or played: since some time after 5:52 PM the site shows a Netlify team sign-in first (its setting `sso_login` is on for every deploy; Claude did not change it), so no live play test this time. |
| 16 Dec 2026, 3:49 AM | `6b2250321242a27a648800a2` | B2 (`55142e44…`: the opening with Brack, plus the four kept voices) in `b2/`; `b1c/` and `b1d/` stay. The loading page now opens `b2/` (`SIZE` 72197179). Served the Netlify way here first, headless and muted, in Chromium and WebKit: first visit about 10 s at 8 MB/s with one download of the game, then 0.4 to 1.1 s from the saved copy, no errors; the frozen build played its opening to Pick your ranger in about 20 s in both browsers. After publishing, all six files matched the folder by Netlify's sha1 list (`netlify.toml` is Netlify's own, also in B1d's list). The owner said "Now finish what you're doing" at about 3:47 AM, while this deploy was under way; his new rule from then on: one round of reviews and fixes, then he passes or fails it before it goes up. |
| 16 Dec 2026, 4:12 AM | `6b2255920d50422438e105e8` | B3 (`7f34e075…`: Crumb falls with his legs down, the fix the owner passed at about 4:06 AM) in `b3/`; `b1c/`, `b1d/` and `b2/` stay. The loading page now opens `b3/` (`SIZE` 72197349). Served the Netlify way here first, headless and muted, in Chromium and WebKit: first visit about 10 s at 8 MB/s with one download, then 0.4 to 1.1 s from the saved copy, no errors; the frozen build played its opening to Pick your ranger in about 20 s in both browsers. After publishing, all seven files matched the folder by Netlify's sha1 list. |
| 17 Dec 2026, 12:46 AM | `6b236e973ba3e5ae46546a61` | B9c (`e3972690…`: the whole first chapter, from the title to the first look at Eastbank, with the 12 fixes from Astra's check) in `b9c/`. `b1c/`, `b1d/`, `b2/` and `b3/` stay. The loading page now opens `b9c/` (`SIZE` 83078675). It was served the Netlify way here first, headless and muted, in Chromium and WebKit: one download in three visits, no errors. Gemini's check (12:45 AM) said SOUND: all 12 fixed, three small polish points. After publishing, all eight files matched the folder by Netlify's sha1 list. `_headers` shows there as Netlify's `netlify.toml`, as on every deploy. The live page asks for a Netlify team sign-in, so it wasn't opened here. B9b's draft (`6b233fbf7cbe8890a54ca7be`, 16 Dec 8:53 PM) was never published. |
| 17 Dec 2026, 7:18 AM | `6b23cb2fdde6c02c364dad22` | B10 (`55d0bb8d…`, commit `01fa047`: B9c with the corrections for the owner's nine points of about 1 AM, 17 Dec, then the fixes from Gemini's check of B10 and the lead's own look) in `b10/`. `b1c/`, `b1d/`, `b2/`, `b3/` and `b9c/` stay. The loading page now opens `b10/` (`SIZE` 94266733). Before the upload, every other file matched B9c's folder by sha256. Gemini's fix check (7:17 AM) said SOUND: all nine fix items done, three small points left; it played the frozen game muted in Chromium with no errors, and saves from B6, B7 and B9c resumed. After publishing, all nine files matched the folder by Netlify's sha1 list; `_headers` shows there as Netlify's `netlify.toml`, as on every deploy. The live page asks for a Netlify team sign-in, so it wasn't opened here. B10's first draft (`6b23b85c176095fa5fb055fa`, 5:24 AM, before the fix round) was never published. |
