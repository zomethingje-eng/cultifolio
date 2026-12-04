# Round 196: /about (the review hand-off's round 72, second half; decision 11)

Built on track B on 4 December 2026, on 737fa36 (round 194). Hand-off round 72 has three parts: the home page (round
194), /about (this round), and finding your way (round 198, with the one sentence for the site).

## The owner's decisions of 4 December 2026

Given in the coordinator's session and recorded here as his decisions of 4 December 2026:

1. **The address.** hello@cultifolio.com receives mail. It is printed with no placeholder; a test guards it.
2. **Who pays.** The site says the owner pays the running costs, with no figure and no month.
3. **His name.** His initials, "JF", replace "Made by Jonathan" ("Us JF, my initials"), wherever the site names him.
   /about was the one page that did; the about pages' sentences and their tests change in this commit.

## What was done

1. **The address (72, decision 11).** One constant, `CONTACT` in `$lib/ui/contact`, is printed as a mail link on /about
   (its own section, Contact: for a correction, a takedown, or a society or club) and on /about/posting, under the terms:
   the takedown route the terms promise.
2. **The owner's paragraph.** "Made by JF, who grows cacti, succulents and rare bulbs and got tired of care advice that
   never said where it came from." The glossary's sentence moved from it to "How AI was used", where it belongs (72.14).
3. **What this is not.** The habitat figures are not care advice. How many pages have no habitat climate, by the four
   states the index records: no wild record placed in a verified range, a range not verified, or a cultigen; refused by
   a source; not built, or no GBIF key and so not asked. How many with a climate have no cold figures. Each count is read
   from the reference once the page runs (`/api/coverage`), never typed into the page (rule 5); until it answers, and
   offline, the page says it is not counted, never none (rule 2). What is not measured: the soil and its drainage, shade
   and shelter, wind, the small climate inside a grid cell. How to report an error: the species page's form, or the address.
4. **What this site will not do.** No care text written by a program and no computed watering schedule (true since round
   175); no identifying a plant from a photograph; no comments; no rankings of growers; no accounts; no marketplace and no
   affiliate links; no single score of how well a plant suits you. "No likes" is not said: Helpful exists (round 146). The
   line says what it is instead: a count of readers who found a report useful, never the default order, making no one an
   expert, as /about/how#orders and #helpful-totals say.
5. **Who pays, and if this site closes.** The owner pays the running costs; no advertising, nothing sold. If it closes:
   the code is open; while it runs, the index and every page's file can be downloaded; the GBIF records the pages read are
   registered as a derived dataset (its DOI read from /about/data's own constant); the reference itself is not deposited
   in an archive, which is said as it is; growers' reports are CC BY 4.0 and may be rehosted with credit; your plants are
   on your device and in your backups, in a format /about/formats sets out.
6. **Coverage by family.** `/api/coverage` counts the browse table the browse pages read (`$lib/browse/coverage`): the
   whole reference and each of the front page's doors' families, by the four climate states and the record lows. A table
   with no record lows counts them as not counted (null). /about/how#coverage draws the table, under "From records placed
   only to within 30 km", with why coverage is thin folded under it. A family page already said "N with a habitat climate",
   as a genus page does; where some have none, it now links the table ("Why N have no habitat climate").
7. **Questions (/about/questions).** Ten questions growers ask first (is my data private, where the figures come from,
   can I trust the zone, why a plant has no climate, and six more), each answered in two sentences said word for word on
   the about page it links (`questions.ts` names that page; the browser test reads each sentence there). The about pages'
   row of links and the sitemap list it.
8. **The desk said as it is (72.15, 72.21).** /about/corrections and /about/how said "once the editor's desk is open" and
   "once the editor has opened posting" of a desk that is open. Both now say whether it is open from the flag the forms
   read (`/api/growers/open`, `DeskOpen.svelte`); until the answer, and offline, that it was not read. The privacy
   list on /about/how names both new requests, `/api/coverage` and `/api/growers/open`, neither carrying anything of yours.
9. **"The Climate section further down"** on /about/how now names the species page's heading, "The year at the habitat".

## Not done here, with the reason

- **The one sentence for the site** (title, description, manifest, footer, share card, README) and the pitch shared with
  the catalogue's head (72.13): round 198, with finding your way. It touches the share card and the README, which
  r74-growers reads, and the footer, which round 198 reorders.
- **Growers in More, the footer's order, /glossary, the kickers, one list of about pages, the redirects:** round 198.
  This round adds Questions to the about pages' row after About; round 198 sets the row's one order.

## Tests

- `tests/unit/r196a-about.test.ts`: the address from one constant on both pages; "Made by JF" and no page naming the owner
  otherwise; the glossary sentence under AI; the four new sections, with no figure typed in; coverage by the four
  states and the record lows, null where none are carried; the Questions page's shape and links; the desk's words.
  On 737fa36 each part FAILED.
- `tests/e2e/r196b-about.spec.ts`: /about's name, address and coverage sentence against `/api/coverage` and `/api/counts`;
  the posting terms' address; the coverage table and a family page's counts; the desk's words against `/api/growers/open`;
  each answer on the Questions page found word for word on the page it links. On 737fa36 each FAILED.
- **Moved:** r87p-about and r87p-pages (JF; Questions in the row), r74-growers (the owner's line allowed as JF's),
  r69p-disclosure-list (the coverage fold listed), r85a (/about/how's visible words under 7,300, 7,298 now: the coverage heading, summary and fold's name, and the privacy line naming /api/coverage and /api/growers/open), r61q-sitemap and
  sitemap (/about/questions among the fixed addresses).

## Pages

None rebuilt. Every count this round shows is read from the corpus the Worker serves.

## Gate (single-file runs, as the coordinator's slot allows)

- svelte-check: 0 errors in 2,204 files.
- The unit tests: 7,142 passed. The one failure of the whole run, r69p-disclosure-list, was the new fold on
  /about/how#coverage missing from the single-tap list. It is now listed (51 under /about/how), and that test passes 3 of 3.
- r196b, r87p-pages, r69p-disclosure and r145b-names-problems in Chromium and phone, with no retry: 58 of 58.
- The whole Chromium suite on 580390c (rounds 194 and 196 together; chromium, phone and files, no project filter):
  1,334 passed, 7 skipped, none failed, none flaky.
- The touched tests in WebKit and phone-WebKit with --retries=0 (r194b, r196b, r102a, r135b, r87l, r87u, r87p-pages,
  r69p-disclosure, r145b-names-problems): 87 of 87.

## Checked after the rollback of 941092c (4 December 2026)

The coordinator asked: does any round call the counter object or the registry with a new op? Rounds 190, 194 and 196
were checked against 941092c (the diff of src). None adds a Durable Object call, a registry read or a new op. The new
server reads each fall back to "not read" and never throw:
- the front page: the lead's dossier (`.catch(() => null)`, no six cards then); the family rows for the doors (no doors
  then); `starters.json` (the strip's six then; read only where the manifest names it);
- `/api/coverage`: the browse table the browse pages read, refusing with the same 503 they do.
On the page, `Coverage.svelte` and `DeskOpen.svelte` read a failed or malformed answer as not read and say so (rule 2).
