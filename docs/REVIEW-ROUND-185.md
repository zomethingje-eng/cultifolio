# Round 185: a problem with a photograph names the photograph

Built on track A on 4 December 2026, on track-a at e231f7e (main 91563a7 with batch 6, round 181 and round 183), from
track B's request with round 176 (the hand list; the review hand-off's 67): "when the problem form reports a photograph,
it should reach the desk carrying that photograph's source and id". The problem form, `/api/problem` and the desk are
track A's; the hand list and its reading are track B's and are not changed here.

## What was done

1. **The form asks which photograph.** "Report a problem with this page", once "A photograph" is chosen, shows "Which
   photograph": "Not one in particular" (the default, which sends none), then each of the page's open photographs,
   numbered in the page's order, by its credit as the page gives it and its source's name, the chosen one shown beside
   the list at 64 px. A reader's own photographs are not listed: they are on this device and in no hand list.
2. **What is sent.** With "A photograph" and a pick, the problem carries `photo: { src, id }`, the photograph's source
   and id as the dossier holds them, the pair the hand list keys an entry by ('inat' and the photograph's number, 'gbif'
   and the media's id, 'commons' and the file's name).
3. **The endpoint reads it by rule** (`src/lib/growers/problem-photo.ts`, `readProblemPhoto`): one of the three sources,
   an id of that source's form (iNaturalist digits; GBIF an occurrence and its place, "6334963661:1"; Commons "File:…"),
   at most 300 characters and no control character. A pair that does not hold is refused with a 400 and why (`field:
   'photo'`), not stored half-read (rule 3). A pair sent with another part is not kept. The body's limit is 6 KB, from 4:
   room for a Commons file name beside 500 characters and 200 in any script.
4. **The desk shows it.** A problem's card says "The photograph, as the page listed it: iNaturalist 123456", links "its
   page at the source", worked out from the pair by rule and never from what a reader typed (iNaturalist's photo page,
   GBIF's occurrence, the Commons file page), and gives the hand list's line to finish:
   `{"src":"inat","id":"123456","do":"not shown","page":"<slug>","why":"","day":""}`. With why and the day filled it is
   an entry `checkHandEntry` accepts; as given it is refused for its empty why, so it cannot be filed unfinished.

## Rule 5: the about pages' sentences this round made untrue

`/about/how`:

- `#report-problem`: one sentence added after "…which the editor sees as text, never as a link.": "For a photograph it
  asks which one from the page's list, or none in particular." (Its own sentence: inside the first, it ran to 64 words,
  over the pages' sixty, r84a and r86w.)
- `#problem-sent`: "the page, which part, what you wrote and where you read otherwise" became "the page, which part, the
  photograph you chose by its source and its id there, what you wrote and where you read otherwise".
- r85a's visible words unchanged (both items are in folded lists).

## Pushed back, or left

- **The pair is not checked against the page on the server.** The endpoint takes the slug, not the page's key, and a
  check would read the dossier on every report. The pair is the reader's pick from the page's own list, sent by their
  browser, so the desk says "as the page listed it", and the editor checks it against the page before an entry is filed,
  as with every problem (a lead, never data). If the owner wants it, the check is one dossier read in the endpoint.
- **The line has `page`.** The hand list's "not shown" without `page` takes a photograph off every page; the line names
  the page reported, and the editor removes `page` where the photograph is wrong everywhere.
- **No "Report this photograph" in the gallery or the viewer.** The request names the problem form; a second way in is a
  change to the photographs' layout, which is not this round's.

## Tests

- `tests/unit/r185a-problem-photo.test.ts`: the pair read by rule and refused where it does not hold; the source's page
  and the hand list's line, accepted once finished; the store keeping the pair with a photograph's problem alone; the
  form, the endpoint, the desk and the species page in their source. On 91563a7 + e231f7e: FAILED (no module, no pair
  kept, no list).
- `tests/e2e/r185b-problem-photo.spec.ts`: on Copiapoa cinerea's page, the list, a pick, the desk's pair being one the
  page's data holds, the desk's card with its link and line; a pair that does not hold refused, none kept with the map.
  On 91563a7 + e231f7e: FAILED (no list; any pair taken and dropped).
- Run alone: r185a, r145a and r176a (26 passed); r185b and r145b in Chromium (6 passed). The gate waits for the
  coordinator's slot.
