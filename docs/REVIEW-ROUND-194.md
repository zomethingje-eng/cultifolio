# Round 194: the home page (the review hand-off's round 72, first half; the owner's decision 5)

Built on track B on 4 December 2026, on b531d20 (round 190 on merge3, 941092c). Hand-off round 72 has three parts: the
home page, /about, and finding your way. This round does the home page, as mocks 5a and 5b draw it. Round 196 does /about
and finding your way, once the owner's three answers are in (the contact address, the monthly bill, how he is named).

## What was done

1. **The pitch (72.3, 72.6; mocks 5a and 5b).** The H1 is "The climate each plant comes from, month by month." Under it:
   "Worked out from wild records for N of M species, and every figure says where it came from and the day it was read.
   For people who grow plants outdoors, in a greenhouse, on a windowsill or under lights. Keep your own plants beside it:
   on your device, free, with no account, no tracking and no advertising." Both counts are the index's, as before; no
   line claims a climate for every species (rule 5). The whole paragraph is drawn on a phone too: the privacy words were
   hidden under 640 px. /about now says who the site is for, so the front page claims only what /about claims (r102b).
2. **The doors (72.5).** "Or start with" under Try: Cacti (Cactaceae), Mesembs (Aizoaceae), Orchids (Orchidaceae), Bulbs
   (Amaryllidaceae, Iridaceae, Liliaceae), Carnivorous plants (Droseraceae, Lentibulariaceae, Nepenthaceae,
   Sarraceniaceae) and Aroids (Araceae). Each door is a list of Kew's families (`$dossier/starters`, `DOORS`), never a
   group no source states (rule 3). It opens the browse view of those families, `/browse?f=a,b,c`, with the count that
   view lists. It is read from the catalogue's family rows, the same index. Its name carries its families (the link's
   title and a hidden part of its text). A door whose families the reference does not hold is not drawn: the test corpus
   draws one, Cacti.
3. **Browse by several families.** `f` takes up to eight families joined by commas, any of them (`famsOf`). Each family
   is ticked in the rail; the title names each ("Amaryllidaceae, Iridaceae or Liliaceae"); each family has its own pill,
   which takes that family alone off. A name the table does not hold matches nothing, as before.
4. **The lead (72.12, 72.16, 72.24, 72.19).** The kicker reads "A figure from the reference, and where it came from" on
   every address: it is Welwitschia every day, by the owner's choice of 28 November. Its photograph's credit leads with
   iNaturalist's mark in the species page's own words (`markWords`): "In cultivation." or "Not marked cultivated
   (iNaturalist)."; it says nothing where the source marks nothing. Rule 4 holds: the credit and licence are as they were.
   The front page's tiles' credits are left as they are. Their records in the index carry no mark, and the hand-off's
   round lists the lead's credit alone.
5. **The six cards under the lead (72.26; decision 5).** The species page's own component (`HabitatLine`) draws the lead
   species' six cards from its own record. `sixPropsOf` is the one reading of the record, now used by both pages, so the
   two cannot differ. On the front page each card is a link to that page (Cold to How cold it gets, Ground to Where it
   grows wild, the rest to the year at the habitat), with no panel and no line under the cards. Under them: "The same
   species in six figures. Every species page opens with these."
6. **"A few to start with" (72.8).** One species a day from each door. Of each door's species with an open photograph,
   take the seven most observed in cultivation on iNaturalist (the index's `grown`), then the most photographed, then by
   name; the day takes one of the seven in turn. The build writes the list (`starters.json`) beside the strip's
   `featured.json`; the Worker reads it where the manifest names it, or works it out from the index. Under a manifest
   that names none (every live corpus until the next `--index`), the strip's six are shown, and /about/how says so. This
   replaces round 84's rule for these six tiles, as decision 5 asks. The catalogue's strip of twelve keeps round 84's rule.
7. **The order and the words (72.17).** Under the box: Try, the doors, the lead, its six, the three principles, growers'
   reports (once there are three), Browse, A few to start with, the record's invitation, then "Changed lately" at the
   foot. Browse's rows now read "By country or region" ("continent by continent"; /region names TDWG), "By family", "By
   genus" and "Recorded in cultivation (iNaturalist)", whose note keeps the species it does not count (rule 2). The
   search list's foot drops "regions from TDWG".
8. **/about/how#feature.** It now says what is served: the doors and their families, the starters' rule (#starters), the
   catalogue's strip, and Welwitschia every day by the owner's choice with its six cards. Where Welwitschia's record
   cannot give the figure, the strip's first three are read. A device with plants sees the same front page. The
   photograph's mark is described. The visible words stay under the ceiling of 7,250.

## Not done here, with the reason

- **72.18:** the link to the species page's section that shows 2.1 °C, and the tap hint on a phone. The hand-off's round
  72 does not list them.
- **The one sentence for the site** (title, description, manifest, footer, share card, README), **Growers in More**,
  **/glossary**, **the kickers**, **one list of about pages** and **the redirects**: round 196, with /about.
- **The pitch shared with the catalogue's head** (72.13): round 196, with the one sentence.

## Tests

- `tests/unit/r194a-front-doors.test.ts`:
  - the doors are Kew's families;
  - browse by several families: its count, title, ticks and pills;
  - the starters' rule, its daily turn, and `starters.json` as the build writes it;
  - `sixPropsOf`.
  - On 941092c each part FAILED (see its header).
- `tests/e2e/r194b-front-page.spec.ts`:
  - the pitch on a phone;
  - the door's count equals its browse view's;
  - the kicker and the credit's mark;
  - the six cards on / equal the species page's, each a link;
  - the order, the starters' tile, the plain Browse rows and Changed lately at the foot;
  - browse by two families.
  - On 941092c each FAILED.
- **Moved:**
  - r102b: the pitch's phrases, the H1 and the counts;
  - r62w: the six cards allowed, and `readLead`;
  - r70p: the strip is the catalogue's;
  - r63c: the species page reads `sixPropsOf`;
  - r74-growers: the door names on /about/how allowed;
  - r102a and r135b: the H1, the counts, Changed lately at the foot;
  - r87l look 8: the credit's mark and the Browse row's words;
  - r87u 5: the region row's words.

## Pages

None rebuilt. `starters.json` arrives with the next `--index` (the daily plan's index step), as round 188's sitemap
files did. Until then, the front page shows the strip's six, as /about/how says.

## Gate

Run with round 196 on top (580390c), when the coordinator gave the slot on 4 December 2026:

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

## After merge4's gate (5 December 2026): the title's size on a phone

merge4's whole app gate (e728f63 with rounds 190, 194 and 196 and track A's 201 to 213) failed two tests in other engines:
- r69p P4, "what follows the head starts where it did": 33.7 px in WebKit and 33.3 px in Firefox, with a limit of 8;
- r67h engines 4 on / in WebKit: the first h2 moved from 605 to 638 px as the fonts arrived.

The cause was this round's title. At 390 px, "The climate each plant comes from, month by month." at 1.8125rem took three
lines in the web face and two in WebKit's and Firefox's fallback faces. That is one line of 33.35 px. Chromium's fallback
also took three, so its suite passed.

Measured at 390 px, in lines (web face / fallback faces):

| size      | Chromium | WebKit | Firefox |
|-----------|----------|--------|---------|
| 1.625rem  | 2 / 2    | 2 / 2  | 2 / 2   |
| 1.6875rem | 2 / 2    | 2 / 2  | 2 / 2   |
| 1.75rem   | 3 / 3    | 2 / 2  | 2 / 2   |
| 1.8125rem | 3 / 3    | 3 / 2  | 3 / 2   |

The paragraph under the title was 6 lines in every engine and face at its 0.9375rem.

The fix is in the page, not the limit. The phone title is now 1.625rem, round 190's 26 px display step. That size is two
lines everywhere, and the next size up is still two lines, so there is a step of margin.

A new guard, r69p P4's pitch test, reads the title's and the paragraph's lines in four faces: web, narrower, wider and
fallback. On 9f3aa6a it would fail in WebKit and Firefox: by the measures above, the title is 3 lines in the web face
and 2 in the fallback faces.

Runs on this commit, all with --retries=0:
- r69p-engines and r67h-engines in webkit, firefox and chromium: 27 of 27. phone-webkit runs only @phone tests, and
  neither file has one.
- The front page's specs (r102a, r135b, r194b, r62ba, r63v first screen and visitor, r70p alerts and save moves) in
  chromium, phone, webkit and phone-webkit: 130 passed, 1 failed. The failure was r194b 1 in phone-webkit: the Cacti
  door's tap left the page at / within 10 s.
- r194b 1 again in phone-webkit: 15 of 15 (5 in a repeat of the file, 10 alone).

The failure is not reproduced and not explained. Its trace was lost when the next run cleared test-results.
