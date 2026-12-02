# Round 164: the lead photograph's weight (the look hand-off's 58). Measured; nothing changed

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
