# Round 164: the lead photograph's weight (the look hand-off's 58). Measured, then quality 80

Measured on 1 December 2026 (UTC) with `scripts/dev/r164-lead-weight.ts`. The figures are in bulk/r164 (weights.tsv,
trial.tsv, report.txt and the trial's copies), not in git.

## What was measured

500 species pages with a lead photograph, drawn by a fixed seed (164) from 57,367 dossiers; 96 pages drawn had no lead
photograph and were passed over. For each, the lead the page shows (the page's own rule: `showable`, then `heroOf`), its
bytes at "medium" (500 px, a phone's) and "large" (1,024 px, a desktop's) as img.cultifolio.com serves them, by a HEAD
request each, two at a time. All 1,000 answered.

| Size | Median | 90th percentile | Largest |
|---|---|---|---|
| medium (500 px) | 102 KB | 209 KB | 473 KB |
| large (1,024 px) | 351 KB | 754 KB | 1,699 KB |

## The trial

20 of the large copies, at the same pixel size, re-encoded as JPEG with mozjpeg:

| Quality | Bytes, median share of today's |
|---|---|
| 80 | 36% |
| 70 | 28% |
| 60 | 23% |

So a desktop's lead at quality 80 would be about 126 KB at the median instead of 351 KB, and about 270 KB at the 90th
percentile instead of 754 KB. A phone loads "medium", already about a third of "large".

## Where such copies would be kept and counted

As a size of their own beside today's in the cultifolio-img bucket on img.cultifolio.com (for example a "large" made
again at quality 80), written by the copy step that made today's (round 109's, `scripts/corpus-step.mjs` with the r109
plan), counted in its own done list as bulk/img/done.txt counts today's, and asked for by the page only once the copy of
a photograph is there, as `SERVED` decides today. Only the lead's size need be made: about 47,000 photographs, one per
page with a lead.

## Rule 4

A re-encoded copy is the same photograph at the same size, under the same licence, by the same author. Its credit does
not change, for any licence the site shows: CC0 and public domain (credited by name all the same), CC BY, and CC BY-SA
(a re-encoding is not an adaptation that changes its terms; it stays under CC BY-SA, credited as before).

## For the owner

Decide: leave the weight as it is; or make the lead's large copy again at quality 80 (or 70), as above. Nothing has
changed on the site.

## The owner's decision, and what was built (2 December 2026)

The owner: "go ahead with quality 80 for 164". Built as the section above on where such copies would be kept says:

- **Which sizes:** `leadBig` (src/lib/dossier/img-wanted.ts): the lead's large size and each address of its srcset wider
  than the phone's 500 px. One function for the page that asks them and the step that makes them, from the same
  `heroOf(photos.filter(showable))` the species page draws its lead with. A phone's medium is not touched.
- **Their path:** `leadKey` (src/lib/core/img.ts): the copy's own path under `q80/` (`q80/inat/123/large.jpg`), for a
  JPEG only; a PNG or a GIF keeps its copy.
- **Made by:** scripts/img-lead.ts, run by the photograph step after its copies (each day's `img` line; `--no-leads`
  leaves it; alone, `node --import tsx scripts/img-lead.ts`). It reads each from the site's own copy on
  img.cultifolio.com, never from its source, makes it again with sharp (mozjpeg, quality 80, its orientation applied, its
  colour profile kept), and uploads it with rclone as the copies are, a batch at a time, kept a year by any cache. Where
  making it again saves less than a tenth, or fails, the copy's own bytes go under the `q80/` path, so every lead the step
  reached has one. bulk/img/q80-done.txt lists what is up; a run makes only what is missing, so a lead that changes when a
  page is built again gets its copy the same day, before the upload. A copy not up yet is "no copy yet", any other answer
  "not answered"; both are asked again by the next run, and every count is printed.
- **The pages:** the species page's lead asks its large sizes through `leadImgUrl` (the `src`, the preload and the srcset's
  wide addresses); the phone's medium and every other photograph are unchanged. They ask `q80/` only once `LEAD_Q80` is
  on, set once the backlog is made.
- **Rule 4:** as above: the same photograph, the same size, the same licence and credit.
- **The backlog:** 48,087 lead sizes on the corpus of 2 December (58,372 pages; a dry run of the step).

Tests: r164a (unit): the paths, which sizes, the page's switch and srcset, the pass's choices (smaller bytes kept only
where they save a tenth, a copy not up left for the next run, the done list asked no more, an encoding that fails keeping
the copy's bytes) and a real JPEG made again. FAILED on 1065f02 (no `leadKey`, `leadBig` or scripts/img-lead.ts). Moved:
r111a, which now takes `leadImgUrl` as a copy's address as it takes `imgUrl`.

## Also in this round: /about's aim (the owner's direction, 2 December 2026)

The owner asked /about to say what the site is built to be: a reference on each species, one's own collection kept in
the app, and growers sharing how they grow ("you can write the paragraph, so that it is the best"). Under "Who made it,
and why", after his own paragraph (unchanged), one paragraph (#aim) says so, each claim one the site already makes and
the about pages already state: the public record's range, climate, photographs and literature with every figure's
source and day; the collection set against its species' habitat and kept on the device unless synced, encrypted with a
key only the grower holds; growers' reports signed, dated and shown beside the habitat's figures, never merged into
them (rule 7). It says "built to be where a grower looks first for a species", an aim, rather than a ranking the site
could not source. The page's subtitle adds "and what growers share of how they grow".

## The backlog, and the pages switched (2 December 2026)

Run in the project, 15:19 to 15:45 UTC (`node --import tsx scripts/img-lead.ts`, under the corpus lock): 48,087 lead sizes
wanted, 48,083 up (46,398 made at quality 80, 1,685 kept as they were), 1 with no copy yet, 3 not answered; 18,498 MB of
copies read, 5,858 MB written (32%). Run again: the 3 made; the one left is `commons/31/31099f15367779f6.jpg`, a Commons
photograph gone at its source when it was copied (bulk/img/gone.txt), whose copy is not up either, so its page asks the
same missing address either way until its next build drops or replaces it (scripts/dev/r164-left.ts says which, writing
nothing). One served copy read back: 200, image/jpeg, 71,843 bytes against its copy's 212,685. `LEAD_Q80` on;
/about/how (#lead-q80) says so.

## Gate and deploy

The first gate stopped at its unit tests: r74-spaces holds "place" to a geographic place, and the aim's first words were
"the first place a grower looks up a species"; reworded "where a grower looks first for a species". The second gate,
2 December 2026: 6,768 unit tests, 3,240 browser tests, every test first time in every engine; svelte-check 0 errors in
2,072 files. Committed as 1fe2aa8 and pushed; `node scripts/deploy.mjs` deployed version 889f440a, live check 24 of 24.
Read back on the live site: /species/aa-weddelliana's lead asks https://img.cultifolio.com/q80/commons/b0/b092c01adc3152af.jpg
(200, 193,059 bytes), and /about holds the aim.
