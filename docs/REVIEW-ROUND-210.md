# Round 210: "Growing it" as four comparisons

The review hand-off's round 80 (decision 4, mocks 4a and 4b), with its findings 80.1 to 80.4, checked by the reviewers on
the live site on 3 December 2026. The owner's goal names four places a plant is grown: outdoors, in a greenhouse, on a
windowsill, under lights. "Growing it" restated the habitat in the rules' language, while the comparisons that help a
grower sat in the year panel behind "Compare with". This round makes that sentence the section.

Track B, built on 6752374 (round 208), 6 December 2026.

## Plan: what this round can move (the owner's rule of 6 December, written before its runs)

The code was written before the rule, so this list was written after the code and before the runs. The runs below test
every item on it.

- Budgets:
  - the species page's first download (scripts/check-bundle.mjs: 288 kB against its 290 kB ceiling);
  - the offline install count (r80u-offline: GrowingPanels and the shared lens-bus are new chunks; the collection's pages
    load neither);
  - layout shift on a species page (r62a, r79f-steady: the panels load after the page is drawn, into a held room);
  - the species page's first screen (r156b: the panels sit below it, in Cultivation).
- User flows:
  - a species page's Cultivation section and its fold of cards;
  - the year panel's "Compare with" and its table and CSV;
  - Settings' site;
  - a space's form and Save back to the species page;
  - /about/how's #lens, #lens-spaces and #growing-panels.
- Specs changed:
  - r210b (new);
  - r126b 1, r127b 2, r79f-steady 2;
  - r69p through helpers/disclosure-list.ts;
  - smoke-3:228, the species page in reference order (the cards now behind the fold, opened first, and ready(page)
    after the goto).
- Unit:
  - r210a (new);
  - r63h (the specs' engine tags);
  - r81h (/about/how's counts).

## What was done

**The section (80.1).**
- It keeps its place and its heading (Cultivation, under "Growing it"); the page's order is unchanged.
- The subtitle: "The habitat's figures set beside where you grow it: your site, or a space you keep. Two sets of
  figures, side by side."
- Four panels: Outdoors at your site, In your greenhouse, On your windowsill, Under your lights. Two across on a desktop,
  one above another on a phone ($lib/ui/ref/GrowingPanels.svelte).
- Each panel holds the sentences the year panel's comparison writes for the same site or space, from the same functions
  ($climate/lens-outdoors, $climate/lens-spaces) with the same figures. The like-for-like sentence comes first, its lead
  in the heavier weight ("Held at 5.0 °C:"). Under the heading, one muted line names the site or the space, and the plant
  of this species kept there.
- A set panel links to "Month by month on the year's charts", which turns that comparison on in the year panel, on the
  panel's space, and moves the page there. "Compare with" stays in the year panel.
- One closing line under the four: "It compares. It does not say what the plant will do. Your figures stay on this
  device."
- The four rule-read cards (Seasons, Rain, Light, Warmth and air) fold under one line below the panels, "The habitat's
  year, read by rule", with their names beside it. Nothing in them is removed; the first card is open inside the fold, as
  before. A print opens the fold, as it opens the cards.
- "How this section is made" is rewritten for the section as built (rule 5): the four comparisons, their sources, and the
  cards' account as before.
- Where the reader has several spaces of one kind, the panel and the year panel show the one holding a plant of this
  species, else the first, with a choice. The two read the spaces and the site the same way: the year panel's code for
  this moved to $lib/ui/ref/lens-bus.svelte.ts, which both use, and the site's months are read once a page by whichever
  asks first.

**Set in place (80.2).**
- Outdoors with no site: "Use my location", and two fields for latitude and longitude with Set, then the comparison drawn
  in place. The sentence under them is Settings' own on what is kept and what is sent, with what this comparison asks
  (the one-degree square). The site is the one in Settings; Settings' description of it now names "the Outdoors
  comparison on every species page".
- No search for a place by name, as the hand-off says: it needs an outside geocoder, a new source, and a reader's words
  sent to a third party.
- Windowsill: one field, "Coldest it gets", and Set, written to the space as its own page writes it.
- Lights: the lamp table for a lamp not yet set (the 50% and 100% of the darkest month and the year's mean rows, as the
  mock draws it; the year panel keeps all five).
- The year panel's Outdoors with no site now points to the panel as well as to Settings.

**Your figures printed (80.3).** With a comparison on, the reader's own monthly figures are printed beside the habitat's:
- in the read-out ("nights 13.4 °C · yours 1.2 °C"), and in the slider's words for a screen reader;
- as "Yours" columns in the table (day, night and rain for a site; "Yours, held" for a greenhouse; the night over its
  winter months and the light for a windowsill; the light for a lamp) and in the CSV, with their source in the table's
  caption and the CSV's first line (rule 1);
- for "Another species", as that species' columns, named after it;
- the dashed and solid lines are named in the charts' legends.

**The windowsill (80.4).**
- Its coldest night is drawn on Temperature as a line across the habitat's three coolest months, in the reader's months,
  as a greenhouse's is drawn across the year. Its range line reads it against those months only: before, one winter
  figure was set against every month ("March to October: below it…").
- The year panel's prompts to set a space's figures link to its form (`?edit=1`), and Save goes back to the species
  page's year panel. Only a species page of this site is followed ($lib/ui/back.ts).

**The panels and the first download.** The panels read the device's site and spaces, so they load after the page is
drawn (a dynamic import), in a room held for them. The species page's first download is 288 kB against its 290 kB
ceiling (285 kB before): the year panel's new columns and the shared module. While the collection opens, each space
panel shows the same lines a device with none shows, without saying none ("Your spaces · opening"), so nothing below
them moves as it opens.

## Rule checks

- Rule 1: the site's figures name their grid and cell in the panel, in the year panel and in the table's caption; a
  space's figures are named as the space's own.
- Rule 2: while the collection opens, a panel says it is opening, never that there is no greenhouse.
- Rule 3: a panel states two sets of figures. No panel holds "needs", "tolerates", "hardy" or "will" (r210a 4, r210b 5).
  "The range is where its records are, not the limit of where it can grow" stays wherever a figure is set against the
  range (the year panel's range lines).
- Rule 5: /about/how's #lens and #lens-spaces now say the site can be set in the panel, that your figures are printed
  beside the habitat's, that a windowsill's night is read over the habitat's three coolest months, the space chosen of
  several, and the way back after Save; a new #growing-panels says what the panels are. The about pages are track A's for
  hand-off 84: these are the smallest true edits, told to the coordinator.
- The settled list: no tracking, no new source, nothing of the reader's sent anywhere new.

## Tests

- `tests/unit/r210a-growing-panels.test.ts`: the coolest months; the site read once a page and asked again after an
  answer not given; which space a panel shows; no verdict in the panels' words or in any line the four comparisons write;
  back after Save only to a species page. On 6752374: every part FAILED (no such modules).
- `tests/e2e/r210b-growing-panels.spec.ts`, as served: the four panels at both widths, the closing line and the fold
  holding the cards with each card's account still in "How this section is made"; Outdoors set in place, one square
  asked, the panel's sentences equal to the year panel's, and the reader's figures in the read-out, the slider's words,
  the legend, the table and its caption; a greenhouse's "Yours, held" column in the table and the CSV; a windowsill set
  in place, its line over three months only, and its page coming back after Save; no forbidden word. On 6752374: every
  test FAILED (no panels).
- Moved:
  - r126b 1: the year panel's Outdoors with no site points to the panel and Settings.
  - r127b 2: the prompt's link is the space's form, with the way back.
  - r79f steady 2: the press is on the fold's summary, once the panels are in; the panels hold their lines while the
    collection opens.
  - r79f steady 1 and 1b wait with ready(page) after the goto to the plant page (see Runs).
  - The disclosures' list (r69p): the fold is a disclosure of its own, and a card is pressed with it open.
  - smoke-3:228, the species page in reference order. It first presses the second card, which is now inside the fold.
    The fold is the hand-off's own: 80.1's fix says "Fold the four prose cards", and mock 4b draws it closed under the
    line "The habitat's year, read by rule". So the test now checks the fold closed at rest and opens it before the cards.
    It also waits with ready(page) after its goto. The cards' checks are unchanged: four, the first open, the second
    closed and opened by a click with no JavaScript needed.

## Runs

Run on track-b's tree, d26afde with this round on it, 6 December 2026. One worker an engine, as track A was running
beside it. No retry.

- The changed specs and the budget specs in chromium, phone, webkit, phone-webkit and firefox: 251 passed, 1 failed.
  - The changed specs: r210b, r126b, r127b, r79f-steady, r69p-disclosure and smoke-3:228.
  - The budget specs: r80u-offline, r62a and r156b.
- The failure was r79f steady 1 at 390 px in Chromium: the plant page's bar was not there within 5 s of the goto.
  - That page is drawn on the device. The test read it with no wait for the page to start, which is the failures log's
    HYDRATION kind, under five engines' load.
  - The test now waits with ready(page) after that goto, and after the same goto in steady 1b, as the owner's rule of
    6 December asks.
  - Five runs more of steady 1 in Chromium before the fix: 10 of 10.
  - After it, r79f-steady whole and smoke-3:228, three times each in every engine: 45 of 45.
- The first downloads (scripts/check-bundle.mjs): the species page 288 kB of its 290 kB ceiling, /about/how 218 kB of
  220 kB, and every other reader page within 200 kB. No reader page loads the store's chunks.
- Unit: 7,567 passed and 1 failed, r69p-harness.
  - The harness reads smoke-3's text for a line pair. The working copy had been written with Windows line endings
    (CRLF) by the editing tools, though git keeps LF.
  - The working files are back to LF, and r69p-harness passes 6 of 6. Git's copies never had CRLF.
  - The count includes round 214's guard, r214a, beside this round in the tree.
- svelte-check: 0 errors. Its 2 warnings are in the plant page, which this round does not touch.

## Fixed after round 214's runs (6 December 2026)

- r62ba N10 (a species page at 320 px with 200% text does not scroll sideways) failed in Chromium: 399 px. Round 214's
  runs found it; it is this round's. The Outdoors panel's latitude and longitude fields reached 375 and 399 px and the
  Lights panel's lamp table 363 px. r62ba was not among this round's runs.
- A field now wraps under its name (the label wraps, the field at most its line), and the lamp table scrolls in its
  own box. r62ba passes three of three in Chromium. r210b and r62ba then ran in all five engines with no retry, with
  round 214 beside them, and passed (REVIEW-ROUND-214, Runs).

## Rebuilds and runs for the coordinator or the owner

- No dossier or index is rebuilt; the section reads figures every page already holds.
