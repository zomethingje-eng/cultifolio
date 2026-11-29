# Round 134: the Commons photographs from the site's own copies

Round 109 began copying every photograph a page or an index row asks to the site's bucket (img.cultifolio.com); round
111 served iNaturalist's and GBIF's copies and left Wikimedia Commons' to load from upload.wikimedia.org until its copy,
two requests at a time as Wikimedia asks, was complete. On 28 November 2026 it was. Built in the clone that day.

## The copy (scripts\corpus-plan-r109-img.txt)

- 4,201,067 copies wanted (from 54,372 pages and 45,834 index rows): 4,200,787 up, 252 gone at their source when asked
  (bulk/img/gone.txt: 404s from Commons and GBIF), 28 of iNaturalist's not answered on the last run (all of the copies
  left, none of them Commons'). The copy keeps running between daily runs for the 28 and for each day's new pages.

## Done

- `SERVED` (src/lib/core/img.ts) holds `commons` with `inat` and `gbif`: every page asks img.cultifolio.com for a
  Commons photograph, at the address the copy step wrote it under.
- The image policy (`img-src`, svelte.config.js) names img.cultifolio.com alone: upload.wikimedia.org is taken out.
- /about/how: the Commons photographs among the copies, and "Your browser asks no host but this site and its
  photographs' copies".
- A photograph gone at its source has no copy, as before: the page says it did not load, as it did when Commons answered
  404 for it.
- /changes.

## Tests

- Moved to the new policy: r111a 1 (a Commons address is the copy's, and the copies' host is preconnected) and r111a's
  image policy (one host), r61w-about-seams' and r69p-about-seams' host counts (one), config-r60's `img-src`.
- r87p and r87rec on the new /changes lines.

## Gate and deploy

- svelte-check 0 errors in 1,928 files. The app gate, Chromium at two workers, WebKit and Firefox at one, two runs: the
  first stopped at its unit tests on r67v-leftover 3's 20 ms wait (now a poll); the second: 6,618 unit tests, 3,100
  browser tests, every test first time in every engine.
- Committed as 8001dbe and pushed on 28 November 2026; `node scripts/deploy.mjs` deployed version e5a2d9e0 on its first
  try, live check 24 of 24 (the front page's seven photographs from the site's copies). The live Welwitschia mirabilis
  page names 113 addresses on img.cultifolio.com and none on upload.wikimedia.org; the served policy is
  `img-src 'self' data: blob: https://img.cultifolio.com`.
