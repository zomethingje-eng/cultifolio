# Round 198: finding your way, and the site's one sentence

The review hand-off's round 72, its last part: "Finding your way" and 72.13, the one sentence for the site. Round 194
did the home page and round 196 did /about. Track B, built on dc33561 (main after merge4, live as version 98b52d55).

## What was done

**Growers in reach (72.10).**
- More's first group is now Reference, My plants, Spaces, Batches, Today, Growers. "See the example collection" still
  follows the group.
- The footer's links begin with Growers and Guides.

**One list of about pages (72.20).**
- `$lib/ui/about-pages` (ABOUT_PAGES) holds the list, in this order: About, How it is made, The data, Privacy,
  Questions, Corrections, Changes, Formats, Posting terms.
- Questions (round 196) comes after the four the hand-off names first.
- Three places read it:
  - the about pages' row (`AboutNav`, now `#about-pages`), whole;
  - the footer, whole, with Feed after Changes;
  - More: the first four, then "All about pages" (to `/about#about-pages`), then Glossary and Source.
- The footer's "Data" is now "The data", as the row says it.
- /about/posting draws the row. Corrections and Posting terms carry the About kicker and no places control, as the
  other about pages do.

**The glossary at /glossary (72.9).**
- /about/how's 53 entries moved to a page of their own (prerendered). Each entry keeps its words.
- The page has eight headed groups, the words a species page uses first: On a species page, What a source answered,
  Names, Records and ranges, Your plants, Sync, Growers, The server. Each group is in alphabetical order, with a
  leading "A" or "The" set aside.
- The entries' links to /about/how's sections are full addresses now. "Above" became "on How it is made", and the
  species page entry's "from the sources above" now links the sources.
- /about/how keeps its `#glossary` heading with one sentence pointing to the new page, so links made before still land.
- Changed to /glossary: a tip's "More" link (`termHref`), every link to the old address (the species page's "the
  terms", the waiting notices, /about, /about/formats), the sitemap, and More and the footer.

**Kickers (72.22).**
- `$lib/ui/section` gives a page's section from its address: Reference, My plants, Growers or About. Today, Settings,
  Backup and Sync count as My plants, as Backup and Sync already said.
- `PageHead`'s kicker defaults to the section, no longer "Cultifolio".
- The catalogue's head says "Reference" (it said "Cultifolio" to a grower and "Species reference" to a visitor).
- Sow seed's "Propagation" kicker is dropped, so that page says My plants.

**Redirects, no renames (72.23).**
- /spaces to /places, /batches to /propagation, /species to /browse, /about/changes to /changes.
- Each is a 301 in the hook's table of moved addresses (`MOVED` in `src/hooks.server.ts`), beside /benches and
  /sowings, so a tail and a query are kept: /spaces/abc?edit=1 lands on /places/abc?edit=1. /species and /about/changes
  move only as bare addresses, since /species/<slug> is a species page.
- The pages and the labels' QR addresses keep their addresses.

**One sentence (72.13).**
- `$lib/ui/site-words` holds two forms:
  - SITE_SENTENCE is /about's sentence, the one that names all three parts. It is /about's subtitle and the README's
    first line.
  - SITE_SHORT is the title's words, from round seventy-four's decision ("A reference for the plants people grow,
    with a private plant record."). It is used in the title and og:title (SITE_TITLE), the front page's description,
    the manifest's description and the footer's first line. The footer's first line said "An independent plant
    reference."
- The description stays under 160 characters at 99,999 species: 157.

**/changes's dates (the coordinator's decision of 5 December 2026).**
- /changes dates a round by the day it went live. Rounds 190 to 197, 199 and 201 to 213 were dated 4 December; they now
  say 5 December (UTC), as the coordinator gave it:
  - 192 and 195 to 199 shipped in 941092c (version 7d111e66, rolled back), and have been live for good since e728f63
    (version 3ce4cb87, about 00:20 UTC);
  - 201 to 213, 190, 194 and 196 went live with 90fe7a2 (version 98b52d55, about 07:40 UTC);
  - 191 and 193 are re-dated with them, as the coordinator asked for 190 to 196.
- Round 198 is dated 5 December too, so the dates still never rise down the list.

## Not done, and why

- **Tips on more pages (72.9's second half):** the first use of a term on each page, and on tracker pages. Left for a
  later round, because each new tip needs its glossary entry's first words fixed as a test, page by page. The glossary
  holds the entries the tips will read.
- **The share card and its alt text (OG_ALT):** these keep the card's own words. An alt text says what the picture
  says, and og.png still reads "A reference for the plants people grow". The card is redrawn with the hand-off's 73.4.
- **A page of its own for Privacy (72.23's proposal):** not in REVIEW.md's round. /privacy still leads to
  /about/how#privacy, and the list links it there.
- **Crumbs and tab titles (the rest of 72.22):** the species crumb, browse's crumb, and "Compare species" as the
  heading. These are not in REVIEW.md's round and are left as they are.

## Tests

- `tests/unit/r198a-finding.test.ts`: the sections, the one list and its three readers, the glossary (53 entries, eight
  groups, each alphabetical, its links landing on ids /about/how has), the four redirects, the two sentences in each
  place. FAILED on dc33561.
- `tests/e2e/r198b-finding.spec.ts`: More, the footer and the row as served; /glossary and a tip's way to it; the four
  redirects; the kickers on eight pages; the front page's title. FAILED on dc33561.
- Moved, unit: r103b-terms, r84a, r85a and r61w (and `tests/about-pages.ts`, which now reads the glossary page) read
  the glossary at /glossary. r86r reads the glossary's two admission entries there. r196a reads the glossary link and
  the one list. r87p-about reads the list. r69p-harness reads the catalogue's "Reference" kicker. r62w reads the short
  form. r74-growers drops the footer's old allowance, which the new line no longer needs. r61q-sitemap and sitemap now
  include /glossary.
- Moved, browser: r87p-pages (the row), r155a 2 and r87l look 7 (the footer's line), r87l look 7 and r190b 7 (the
  footer's links), r103d 3 (a tip's More lands on /glossary), smoke-1 (the menu).

## Rebuilds

None. Nothing here reads or changes the corpus. The sitemap gains /glossary on the next deploy.

## Gate (5 December 2026, on dc33561 with this round)

- svelte-check: 0 errors in 2,238 files. The 2 warnings in src/routes/plants/[acc] were there before.
- Unit tests: 794 files, 7,222 passed, 12 skipped, none failed.
- The touched browser files in Chromium and phone, no retry (40 files: every spec that reads the footer, the menu, a
  kicker, the glossary, a title, the about row, the manifest or the old addresses):
  - first run: 380 passed, 9 failed. Seven were older tests that expected the old footer, menu or glossary address,
    so those tests moved. Two were in r198b itself: the menu button's name, and a Reference kicker looked for on
    /?by=genus, which draws no page head for a visitor.
  - the 6 files again after the fixes: 69 of 69.
- The same round's files in WebKit and phone-WebKit, no retry (r198b, r87l, r190b, r155a, r103d, r87p-pages, r145b,
  r196b, smoke-1): 95 of 95.
- The whole Chromium suite waits for the coordinator's slot.
