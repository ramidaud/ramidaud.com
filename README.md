# ramidaud.com

Personal site for Rami Daud. Plain HTML, CSS and JS, hosted on GitHub Pages.

## Every new page counts visits

- Each page ends with these two lines just before `</body>`, so GoatCounter counts it (no cookies, no personal data):

  ```html
  <script src="/assets/js/stats.js"></script>
  <script data-goatcounter="https://ramidaud.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
  ```

- `python3 tools/check-counter.py` lists any page without them. It runs on every pull request and push to main, and fails until the page is fixed.
- Pages that only forward somewhere else (share pages, old addresses) don't need them. A page left out on purpose goes in `SKIP` in that script, with the reason.
- Scripts that write pages (`tools/build-feeds.py` for All writing) carry the two lines in their templates.

## Home page: Version 7, the drawing set

- `index.html` is the whole drawing set: the camera, its eight parts and every sheet (AI in Practice, Projects, Writing, Photography, About, Record, Bill of materials). Sheets open by hash, for example `#cosmos` for Framing the Cosmos (Sheet 03A).
- Its styles and scripts live inside `index.html`. The 3D camera uses three.js r128 from cdnjs; the Midlife Survivors models are in `assets/models/`.
- `versions/v7.html` now forwards to the home page, keeping any `#sheet`. Versions 3 to 6 stay in `versions/` as an archive and are no longer linked.

## Framing the Cosmos

- The series hub and essays live in story templates in `index.html`. The `framing-the-cosmos/` index forwards to `/#story-cosmos`.
- Share the stable `framing-the-cosmos/ftc-00N-slug/` URLs. These pages carry the preview metadata and forward to the corresponding home-page stories.
- While a story is open, the address bar shows its share address (for example `work/eclipse-2017/#story-eclipse`), so a link copied from the bar gets the story's own preview. `addr()` in `index.html` does this from the `SHARE` map without reloading the page. A new story needs a share page (`tools/og/make_share_pages.py`) and a `SHARE` entry.
- Media lives in `assets/ftc/`.

## Writing, RSS and All writing

- The Writing tab's list (`var WR` in `index.html`) is the one list of writing. After adding or changing a piece, run `python3 tools/build-feeds.py`.
- It writes three RSS feeds (`feed.xml` for everything, `framing-the-cosmos/feed.xml`, `midlife-survivors/feed.xml`), the All writing page (`writing/index.html`) and the readable text inside each on-site story's share page.
- Story text comes from the story's `<template>`, so feeds and share pages always match the home page. The Eclipse story is interactive, so it gets a summary instead of full text (`SUMMARY_ONLY` in the script).
- Devlog memos come from the game's own full-text feed (midlifesurvivors.com/devlog/feed.xml). Run the script after a memo is published so the combined feed picks it up. Offline: `--devlog path/to/feed.xml`.
- Share pages now read on their own without JavaScript (feed readers, link checkers, some crawlers). With JavaScript they still forward to the story on the home page.
- After `tools/og/make_share_pages.py`, run `tools/build-feeds.py` again.
- Midlife Survivors page: after refreshing its snapshot (`<script id="ms-snap">`), run `python3 tools/bake-ms-snapshot.py` so the stat tiles show real numbers before JavaScript loads.

## Proof demo

- `work/proof/demo/` is a clickable demo of Proof, linked from Case file 02. Plain HTML, CSS and JS, no network calls beyond fonts and stats.
- `shoot.js` holds the sample shoot: bursts, "sharpest of" picks, sample drafts, alt text and keywords. Swap in real drafts from the Mac app there.
- `ucm-style.json` is a copy of Proof's rule file (`rules/ucm-style.json` in the app). The demo runs it as-is, so copy it again when the rules change.
- Frames live in `assets/proof-demo/` (1600 px plus 480 px thumbs, metadata stripped).

## Best of 2026

- `work/best-of-2026/` is a page of its own: 24 photographs moved by the scroll, each with a gallery from the same shoot. Plain HTML, CSS and JS, no build step.
- `stories.js` holds every title, caption, alt text and photo list. `gallery.js` builds the page from it. Photos live in `assets/<story id>/`, with the shoot gallery in `more/`.
- `year.js` and `year.css` are the closing screens, "The year in numbers". The figures are typed in at the top of `year.js`, counted from the Lightroom catalog through Nov. 25, 2026 and Instagram likes on Dec. 23, 2026.
- Bump the `?v=` numbers in its `index.html` after changing a script or stylesheet.
- Share card: `python3 tools/og/make_og_best_of_2026.py`.
- On the home page it is the first Photography tab: eight photos (`next/ph/best-2026-*.jpg`) and a closing card that opens the page. Both come from the `best-2026` entry in `var GAL` and its row in `LAY`.

## Inside NASA Glenn

- `work/inside-nasa-glenn/` is a page of its own: a scroll story of photos, two 3D models and ten 360 panoramas. Plain HTML, CSS and JS, no build step.
- `index.html` holds every word and the order of the scenes. Each `<section>` is a scene; `data-len` is its length in screens. `app.js` moves it. `models.js` builds the vacuum chamber and the icing tunnel, in feet, from the NASA drawings named at the top of the file.
- Big screens load the panoramas from `assets/motion/360/`; phones load the 2048 px copies in `pano/`. Three.js comes from `assets/splat/vendor/three/`, fonts from `work/eclipse-2017/f/`.
- The map comes from `tools/map/build_nasa_map.mjs`. Share card: `python3 tools/og/make_og_inside_nasa_glenn.py`.
- Bump the `?v=` numbers in its `index.html` after changing a script or stylesheet.
- It is linked from the 360 tab, Latest writing, the NASA Glenn gallery's closing card and A Universe in a Snowflake.

## Older inner pages

`writing/`, `guides/`, `cv/`, `contact/` and `work/` still use the earlier design: `assets/css/e1.css`, `assets/css/e1-pages.css` and `assets/js/e1.js`.

## Content rules

- Writing index: `assets/data/writing.json` feeds the Writing page.
- `assets/img/photos/` web exports only: sRGB, 2400 px long edge, about 300 to 500 KB.
- Full-resolution files, drafts and Resolve exports live in `../ramidaud-source/`, never in this repo.
- Seven NASA films in the Motion picker play from Vimeo (`data-vimeo` on each `.vmo` button in `index.html`). The player loads only on press. Covers stay in `assets/motion/pieces/`. Published GitHub Pages sites are limited to 1 GB, so keep long video there.
- Video: short reels under about 10 MB can be self-hosted (as in `assets/astro/` and `assets/ftc/`); anything longer goes on Vimeo.
- All external links open in a new window, with a hidden "(opens in a new window)" note for screen readers. No em dashes.

Preview locally: `python3 -m http.server` in this folder, then open http://localhost:8000
