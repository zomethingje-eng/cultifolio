# Rounds 151 to 153: being found (the search hand-off, its rounds 45 to 47)

The owner's search hand-off (written 30 November 2026 from the live site while the project folder was locked), built
in the clone on 1 December 2026 during the daily run. None changes a page a reader sees, so /changes has no line for
them. Round 151 is its 45, 152 its 46, 153 its 47.

## What the hand-off found, read against the code

- **"Every species address carries `<lastmod>2026-11-30`, the day of the last run."** True of the day it was read, and
  not the run's day as such: since round sixty-three each page keeps a fingerprint of what it shows and the day that
  fingerprint first appeared (`changed.h`, `changed.on`; src/lib/dossier/changed.ts), and a build that leaves the
  figures as they were keeps the day. Round 137's climate walk, which ran on 30 November, changed what every page shows
  (the elevation's range, cloud cover, snow and frost), so every page's day was that day. From the next run on, the
  days part again: a run moves only the pages it changes. What the hand-off asked for most is in place; round 151 mends
  what was not.
- **The pages with no day of their own** were given the corpus's build day (`sitemapPart`'s fallback): the browse
  entrance pages, the growers' lists and the Corrections page, and any page without a fingerprint. That date moved on
  every run, as the hand-off warns.

## Done

- **Round 151, a sitemap date that means something:** an address carries its own day or none, never the build day
  (`sitemapPart`); a region, genus, letter or family page the newest day among the species it lists (`entranceDays`, read
  in the same pass as the counts the pages show, `wholeCounts`); /browse and the indexes the newest of all; the
  growers' lists their newest report's day and /guides its newest guide's; /about/corrections and the home and about
  pages none. A deploy moves no date. Each file under 50,000 addresses, as before.
- **Round 152, the home page names the site:** one `WebSite` block, `{"name": "Cultifolio", "url":
  "https://cultifolio.com/"}`, nothing else, in the HTML the server sends, in the branch whose canonical is the home page
  (a genus opened by its address has its own head); no other page holds one; a species page's `Taxon` block unchanged.
- **Round 153, telling Bing about new and changed pages** (IndexNow, read on indexnow.org on 1 December 2026: a key of 8
  to 128 letters, digits and dashes served at `/<key>.txt`; a POST of host, key, key location and up to 10,000 addresses
  to `api.indexnow.org`, 200 or 202 when received):
  - the key (`src/lib/indexnow.json`), public by design, made for this site, served at `/<key>.txt`;
  - `scripts/indexnow.mjs`, the daily plan's new last step, `announce`, after the upload and its live check: the
    sitemap's species and genus addresses and the guides whose day is after the last day sent (`bulk/indexnow/state.json`;
    on the first run every one once), in batches of 10,000, each batch logged with what came back; never `/api/` or a
    reader's own page; a refusal or no answer leaves the day where it was and fails nothing, and the next run sends them
    with its own;
  - a grower's report announced when it goes live, changes or goes (`announceLater`, after the answer), not by the test
    server;
  - /about/how: the dates (`#sitemap-dates`) and what is sent and to whom (`#indexnow`, `api.indexnow.org` named).

## Calls made, said so they can be reversed

- **The entrance pages' dates** are the newest of their species', read from the browse table the pages are drawn from,
  so a region's membership is the one its page counts.
- **Guides are announced by the daily step**, since a guide is added by a deploy; reports by the Worker as they change.
- **The first `announce` sends every page once** (about 64,000 addresses, the species and the genus rows, in seven posts), as the hand-off allows.

## Tests

- r151a (unit, 7): a day or none, never the build day; an entrance page's newest species' day, a genus without a day
  for one species keeping the rest's; the home page's one block in its branch; IndexNow's addresses after the last day
  (every one on the first run), never /api/ or a reader's own; batches of 10,000 each logged and the day moved; a refusal
  or no answer leaving the day and failing nothing; the key's form and the plan's last step. FAILED on 3ca5a0f.
- r151b (browser, 2): the home page's HTML holds the one block, a species page its Taxon block and none; the key file
  answers with the key; no sitemap file dates the home or about pages. FAILED on 3ca5a0f.
- Moved: r61q, r63c and corpus-r60 (an address with no day of its own carries none), r110b (the daily plan's steps).

## For the owner

- Search Console and Bing Webmaster Tools need nothing more: the key file is how Bing checks the messages are this
  site's. The first daily run after the deploy announces every page once.

## Gate and deploy

With round 148's: see docs/REVIEW-ROUND-148.md, "Gate and deploy".
