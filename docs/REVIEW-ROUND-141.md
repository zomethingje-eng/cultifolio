# Round 141: "From growers" on a species page, and a report's, a guide's and a grower's pages (GROWERS rounds 36 and 37)

The growers' hand-off, its rounds 36 and 37, built in the clone on 29 November 2026 on rounds 139 and 140. On the live
site nothing shows yet: the section and its tab are drawn once posting is open (the editor's secret set, after round 143)
or where a species already has reports or a guide, since before then the section would invite a report nobody can post.
The pages are built and tested on the e2e server, which has a secret of its own.

## Done

- **The section** (`src/lib/growers/FromGrowers.svelte`), "From growers", after Related and before Names, its tab after
  Related; in the HTML the server sends (one object read, `speciesCards`), as "Habitat in brief" is. Its head says the
  entries are each one grower's, signed and dated, and that the figures on the rest of the page are the habitat's and
  nothing here changes them. Three states: nothing yet (one slim card: "No reports yet, and no guide covers this
  species."); one or two live reports (the sentence "N reports from M growers. Counts across growers appear here from
  the third report.", the cards, the guide's card and "How this works"); three or more (the tiles: Setting, Medium,
  Watered, Longest held, Coldest night come through and Lost, each saying how many reports it counts, "N reports from M
  growers" over them, Helpful in none). A reports' list newest first, three cards then "All N reports ›"; from the fourth,
  Newest, Most helpful, Losses and, where the reader has a space or a site, "Nearest your conditions", worked out on the
  device by the hand-off's points (the same setting 2, both indoors or both outside 1, the same hemisphere 1), each card
  saying why it is where it is; Newest always the default. The reader's own waiting report shows to them alone, first,
  with its note, in no count. A store that does not answer is said: "could not be read just now" (rule 2).
- **A report's card** (`src/lib/growers/ReportCard.svelte`): the tag ("Grower's report" or "Loss report", edged in the loss
  colour), the chips (its basis; its state with the age on the day written), the title by rule, the grower's name linking
  their page with how many reports they have posted and Recognised where given, the setting, hemisphere, climate and day,
  the record's facts, the medium's bar (named for a screen reader as the mineral share), the words cut at a sentence end,
  and the photograph where live. Temperatures in the reader's unit.
- **The pages:** a report's (`/growers/report/<id>`: the card with the words in full, the photograph with its month and
  caption, "© name, CC BY 4.0", the species' link, "Report a problem", "Updated"; a withdrawn or taken-down address says
  which, with the editor's reason); a grower's (`/growers/<id>`: the name, Recognised and whose judgment it is, one line
  of where they grow and since when, five counts and only counts, "These are counts of what this grower has posted. The
  site does not rank growers or call anyone an expert.", their guides, their reports); a guide's (`/guides/<name>`: the
  tag, title, by and days, four facts, "One grower's account, in their own conditions. The site does not test what it
  says.", the body read by round 139's reader with "Where I depart from the habitat, and why" set apart and linking the
  species page, the credit); the lists (`/growers`: how this works and the growers by their latest report, never by a
  count; `/growers/reports`, all or one species'; `/guides`). Reports, guides and growers' pages join the sitemap, as a
  file of their own after the browse pages', once posting is open.
- **A page held in the Worker's cache** (`src/lib/server/page-cache.ts`): a species page is kept a minute in each location;
  a report shown or taken off now drops that page's copies in the location that made the change, so its author and the
  editor see it at once. Another location's copy lives out its minute.

## Calls made, said so they can be reversed

- **The section waits for posting to open** on the live site, rather than standing on every page from today.
- **"Nearest your conditions" leaves out the Köppen points** for now: the reader's site class is read from the site's
  climate tiles, a request, and the hand-off says the reader's conditions are sent nowhere. The setting and hemisphere
  points stand.
- **The "Write a report on your plant" button comes with the form,** in round 142.
- **The footer's Guides and Growers links come with round 143's words** (the hand-off's round 41).

## Tests

- r141a (unit, 9): the title for each way of raising and each setting; 2 months, 11 months, 1 year and 11 years, in figures
  and spelled; a loss's tag and chip; the state as of the day written; the words cut at a sentence end, one long sentence
  at a word, short words uncut; the facts line holds only what the report holds. FAILED on ab59c84.
- r141b (browser, 4): no reports, one slim card, and the section in the HTML the server sends; one report, its sentence,
  card, guide card and "How this works", its page with the credit and "Report a problem", its grower's page with "1 of 1"
  and no rank; three reports, the tiles saying what they count, a loss report; a withdrawn address says withdrawn; the
  section with its reports: ids once, controls and images named, no heading level skipped. FAILED on ab59c84.
- Moved: r106b and r87s2 read "From growers" in the section row.

## Found at the gate, and fixed

- **At 320 px with the text at 200%, a species page scrolled sideways** (528 px; r62ba N10 and r67h 3 in every engine),
  once another test had posted a report to it: the section's two side cards, "Signed guide" and "How this works", were
  a grid of `minmax(16rem, 1fr)`, 512 px at that size. Every grid of rounds 141 to 145 that set a least width in rem
  (the cards, the report tiles, the form's chips, a grower's and a guide's pages, the name-change answers) now takes
  `minmax(min(…rem, 100%), 1fr)`, so a column is never wider than the screen.

## Gate and deploy

- Rounds 141 to 146 gated together. The app gate (`--tier=app`, Chromium at two workers, WebKit and Firefox at one):
  6,710 unit tests, 3,187 browser tests, every test first time in every engine, on the seventh run, 30 November 2026.
  The first six stopped on:
  1. the daily run of 30 November's follow-ups: the hybrid table made again (604 hybrids, /about/how says so), and
     /about/how's "rose" example (today's index lists *Rosenbergiodendron* past the first 60 answers; the example now
     reads the roses, then the desert rose, *Adenium*);
  2. a species page 528 px wide at 320 px with 200% text once a report was posted to it (below, round 141's fix);
  3. r89a 3 under load (each of its five requests counted twice; 8 of 8 alone, and in every run before and since);
  4. r141b 1 in WebKit and Firefox, which found Chromium's report on the species (the test now takes earlier reports
     down at the desk first), and r80u's install ceiling in WebKit (213: rounds 144 and 145's modules; now 220);
  5. r83a 4 in Firefox, a click on the catalogue's tile lost under load (the test clicks again while the tile is shown);
  6. r82d in WebKit, the storage toast missed under load (the test loads the page again once).
- Deployed with `node scripts/deploy.mjs` (svelte-check and the unit tests ran again in it: the records were written
  after the gate). Deployed 30 November 2026 about 16:00 UTC as version ae02d428, live check 24 of 24; on the live site
  `/api/growers/open` answered `"open":false`, a problem was refused 503 and /about/corrections served its sentence.
