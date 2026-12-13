# Round 260: the UX hand-off's 94 (eight polish items) and 97 (Privacy as its own page)

Built 13 December 2026 in the r243 worktree on 899260bd. Items 6 to 8 of 94 were built by a subagent in the same tree
and read before the gate.

## 97. Privacy is a page of its own

- `/about/privacy` (src/routes/about/privacy, prerendered): the section "What the site knows about you" moved whole from
  /about/how, with the same heading, sentences, list, six rows in full and ids. Not a word was rewritten. Its two links
  to the rest of /about/how (#indexnow, #sealed) now name that page. Its title is "Privacy", it has a description, and
  the about row marks its tab as current.
- /about/how keeps `<h2 id="privacy">Privacy</h2>` where the section was, with one sentence and a link to the page.
  Every moved id (withdrawn-text, bcss, on-device, offline-fallback, site-square, problem-sent, lead-q80, nel,
  cloud-limit, keys-kept, http-cache) stays there as an empty anchor beside the link, so an old link still lands by
  the link. The brief's "as the privacy section says" and the contents' Privacy now lead to the new page.
- `ABOUT_PAGES`' Privacy is `/about/privacy`, so the row, More and the footer follow. `/privacy` answers 301 there.
- Links changed from /about/how#privacy to /about/privacy:
  - SiteSearch.svelte (a comment);
  - browse/data.ts (a comment);
  - routes/browse/data/+server.ts (a comment);
  - plants/new/+page.svelte;
  - +error.svelte (a comment);
  - settings/+page.svelte;
  - about/questions/questions.ts;
  - about/+page.svelte.

  No link in src named a moved id on /about/how.
- The sitemap's fixed pages and the live check (`/about/privacy` 200 with both headers) gain the page. The live check's
  NEL note now reads /about/privacy, where that sentence now lives. The search has no entries of its own for pages, so
  there was nothing to add there.
- Tests that read the about pages against the code (rule 5) read /about/privacy with /about/how. tests/about-pages.ts
  knows the page, and sentences that moved are looked up there.

## 94. Eight polish items

1. **The year's charts.** A second strip of month letters sits under the last chart (`svg.axis.foot`). "The year's
   mean" is set at its title's size and wraps to its own line where the two do not fit.
2. **Related strips.** Compare is pinned to the card's foot (`margin-top: auto`). From 1100 px the cards are
   `minmax(132px, 1fr)`, so six fill the row and a longer strip still scrolls. A phone's strip is unchanged.
3. **Rows of links.** `.linkrow` in theme.css spaces the links by a gap and puts no "·" between them. It is used by the
   footer's links, browse's "Order:" line and /about/how's contents. Elsewhere, a paragraph with text around its
   links, drops its dots and spaces its links by a margin.

   The rule the hand-off asked about: Elsewhere keeps 44 px lines on a touch screen. Round 241 made each of its links a
   44 px tap for the owner's screenshot of 8 December.

   The footer: smoke-2's finger-wide rule ("at 390 px every tap target is a finger wide", footer links named) holds its
   links at 44 px, so they stay 44 px boxes in the row, one box each with no negative margin. The first try (a.tap's
   8 px padding over its neighbours, rows 37 px apart) failed it in gate a, in every engine; a.tap's negative margins
   had also let a row's tap areas cover the row above (smoke-3's round fifty-nine, WCAG 2.4.11).
4. **The about pages.**
   - Under 700 px the tab row is one line that scrolls sideways, with `.scroll-x.cue`'s fading edge and the current
     tab scrolled into view.
   - From 1100 px /about/how's contents (`nav#contents`, now out of the brief) sit sticky beside the text. Under that,
     each of the 24 sections ends with a "Contents" link back.
   - h2 is weight 600 on /about/how, /about/formats and /about/privacy, as h3 is. It was 400.
5. **One placeholder.** `SEARCH_PLACEHOLDER` in site-words.ts ("Search a plant, a genus, a family or a region") is
   used by the front page, SiteSearch (the bar and /search), the bar's link box and both not-found forms. /compare's
   own wording is kept.

   The wording is 45 characters, and on a phone no box is wide enough for it at its own face, so each phone box was
   given as much width as it can have:
   - The not-found box takes the row under 700 px, with its button below.
   - The large boxes (the front page's and /search's) were already the column's full width.

   At 320 px that was still short, so the placeholder's own face follows the screen:
   - the large boxes: `min(1em, max(11px, 3.5vw))`;
   - the not-found box: `3.8vw`.

   What is typed keeps the box's face, 16 px or over, so iOS does not zoom. These scales come from the measured room in
   all three engines: 8 px or more at 320 and 390 px.
6. **The report form's months** (subagent).
   - A grid of twelve from 700 px and of six below, each chip 44 px or taller.
   - The legends take the form's `.lbl` style.
   - Left for a judgement, as the hand-off allows: MediumFields' "Exact share", /import's labels, and Settings' heading
     sizes.
7. **Sources below the results** (subagent). The region's and the family's sources paragraphs move under the list
   (`#region-sources`, `#family-sources`). A care group's definition line stays in the head.
8. **A space's page** (subagent).
   - The summary line and the "held at" chip are gone.
   - The facts grid's Watering row is gone too: it was the third saying of the interval and the dry months.
   - The three foot rows carry a drawn "›".
   - smoke-2 and smoke-3 now read the tiles.

## Tests

- r260a (unit): 97's move, the pointer and its anchors, the links and lists, and one placeholder.
- r260c (e2e): 94.1 to 94.5 and 97 as a reader meets them.
- r260b-months, r260b-region and r260b-space (e2e, the subagent's).
- Existing tests that read the moved words or the old layout:
  - r69p-disclosure and its list: the six privacy folds are on /about/privacy;
  - r186b: reads the top strip only;
  - r87l: no dot in Elsewhere;
  - the about seam tests r61w, r62h, r62w, r69p, r70p, r71f, r73p, r74, r80o, r83w, r84a, r84m, r85a, r86w, r87p,
    r107a, r173a, r196a, r239a and r258a;
  - the sitemap's r61q and sitemap.test.

## Gate

- Gate a (16:0x UTC, 13 December): smoke-2's "every tap target is a finger wide" failed in three engines: the footer's links
  stood 37 px tall. Each link a box at least 44 px tall, 8 px either side.
- Gate b: ten failures, each the round's own. Six specs read the old footer, the old Privacy address or the space page's
  Watering row (r60 10, r87l 7, r190b 7, r219b 8, r257c 3, smoke-1's about pages); r247b found the footer's Feed 42 px
  wide on four pages. The footer's links are boxes 44 px both ways, 9 px either side of the word, side by side; the
  specs read the new layout; the whole suite then in Chromium and phone, strict: 1,524 passed.
- Gate c: r87l 4 in Firefox passed only on its retry, then 19 of 20. The box's last row is drawn at once and the
  species rows land above it about 0.2 s later; a click aimed before they land meets what moved into its place (an
  instrumented copy: the click's target was no link, 7 of 60). The test waits for the species row first: 60 of 60.
- Gate d (18:2x to 20:1x UTC): 4,086 passed, every test first time in every engine.

