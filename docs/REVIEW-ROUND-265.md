# Round 265: the species page on a phone, in three depths

14 December 2026. UX-3's round 109 (UX-3.md, boards 22 and 22a), approved by the owner on 13 December. Gated alone, as
the owner ordered on 14 December. The hand-off is outside the repo and never staged. The plan is docs/PLAN-265.md.

## What changed for a reader

Under 700 px wide, a species page below its top is ten rows. Each row is a section's heading and one line from the
page's own record, and a tap opens it. From 700 px, and with scripts off at any width, the page is as it was: every
section open. Printed, every section is open.

- **The six figures (items 1, 2), every width.** Their source line ends "The record", a link that opens the record. A
  row under the units switch, "Compare with where you grow", goes to Cultivation. Its second line says, depending on
  what the device holds:
  - how many of this plant the reader grows;
  - how their place's coldest night compares with the habitat's (the page's existing sentence, shortened);
  - or, with nothing set, "Outdoors, a greenhouse, a windowsill or under lights".

  The row is two lines tall from the first paint, so nothing moves when the device's data is read. It is drawn only on
  a page with a habitat climate.
- **Habitat in brief (item 3).** Its first sentence, whole, then "more", which shows the rest in place. The split is at
  the brief's own ". " in a plain run; a figure or a name never ends a sentence (`firstSentence`, src/lib/ui/ref/brief.ts).
  It is a checkbox lying over the word "more" and CSS (`:has`), with no script and no flash.
- **The rows (item 4).**
  - **What it is:** the family and native range.
  - **How cold it gets:** the record low, its year and the frost.
  - **The year at the habitat:** the season's lead sentence and a strip of the twelve months' days, nights and rain.
  - **Where it grows wild:** the native range.
  - **Cultivation:** the place it is compared with, or "No place set yet".
  - **Photographs:** their count.
  - **Related:** the similar-climate count, or the genus's.
  - **Names & registers:** other names and registers.
  - **Literature:** the works since their first decade, with bars by decade.
  - **The record:** its card.

  The lines are made in src/lib/ui/ref/closed-lines.ts. No line shows what a tile's face or a chip shows at that width
  (r265c checks it by construction). The record low is not on the Cold tile's face; it is in its tap panel.
- **An open section (item 5).** Its heading stays under the top bar while the reader is in it, with "Close" at its
  right. Close returns to the row. The link row ("What it is · How cold …") is not drawn under 700 px; desktop keeps it.
- **From growers (item 6).**
  - A covering guide shows its card open: what it covers, the title, the grower and day, its opening lines as written,
    "Read the guide", and the count of reports.
  - Reports alone are a row whose line gives their count and settings.
  - With neither, one quiet line: "From growers · no guide or report yet · Write the first".
- **The record (item 7).** Its card is always shown on a phone. It holds:
  - "Every figure on this page names its source and the day it was read.";
  - the records, in the facts' words, and the sources that answered (RecordParts' list);
  - "Page built …, changed …";
  - Cite this page, the page's data, and Report a problem while the editor's desk is open.

  "Open the full record" under it opens the section as it stands on desktop.
- **Quiet lines (item 8).**
  - Literature with no paper (OpenAlex answered none) or not checked is one line in the record's words.
  - With no habitat climate, How cold and the year are not drawn, as before.
  - **Push-back:** Cultivation is the quiet line "Growing it · no habitat climate to compare" only where it holds
    nothing else. Where it holds the archetype line, the growers' pointer or where growers write, it stays a row whose
    line says "No habitat climate to compare", so nothing is hidden.
- **Kept on the device (item 9).** A section a reader opens on a phone is open on the next species page; closing it
  takes it out. The key is `cultifolio.openSections`, never synced or in a backup. The page's own opening (an anchor,
  printing) is not kept.
- **Open all sections (item 10).** Above the first row, under 700 px. Each section it opens or closes is kept as item
  9 keeps any.

## How there is no flash

Each section is a `<details>` served open. Its first child after the summary is one inline script, the same text in
every section, `cfFold(document.currentScript)`. It closes the section under 700 px, before the section's content is
parsed, unless the reader opened it before or the address points into it. `cfFold` is in app.html's inline line, and
one CSP hash covers the per-section script.

On a navigation inside the site, a Svelte action applies the same rule (src/lib/ui/ref/fold-rule.ts). r265a runs
app.html's copy of the rule against fold-rule.ts.

## The first download

The species page sends 289 kB of script against its 290 kB ceiling, which is not raised. Report a problem and the
replaced-notes line now load on demand. The room for later rounds is in the year panel's lens views (greenhouse,
windowsill, lights), which can load only when chosen: its own round.

## Rule checks

- **(1), (2):** every figure is still in the served HTML with every section closed (r265b 5). A missing value keeps
  its own words in the line.
- **(5):** /about/privacy lists `cultifolio.openSections`. /about/how#phone-sections describes the phone page.

## Tests

- **r265a (unit):** app.html holds the rule, the CSP both hashes; the inline rule agrees with `startsOpen`;
  `keepChoice`.
- **r265c (unit):**
  - each closed line reads only its listed fields;
  - none of them is what a tile's face or a chip shows;
  - the page builds each from the expression named;
  - a missing value's words;
  - the brief's split rewrites nothing.
- **r265b (Playwright, 14):**
  - closed from the first paint with a line on each, nothing changing after;
  - remembered sections;
  - anchors;
  - the served HTML;
  - the record's card;
  - "The record" and the compare row opening their sections, at a phone's width and at 1280 px;
  - Open all and a reload;
  - the sticky heading and Close;
  - the brief's "more";
  - printing;
  - a page with no climate;
  - desktop unchanged.
- **Older specs:**
  - 22 files that read the long page start every section open (tests/e2e/helpers/folds.ts).
  - Sixteen sibling selectors read `[data-fold="s-X"]`.
  - r241b 6 and 8 read the link row at 1280 px; r82u 6 skips under 700 px.
  - r103d reads the source line's new end.

**Found by the phone run, fixed:**
- the compare row's link box was 25 px tall;
- the brief's checkbox was 1 px, and keyboard focus landed under the paragraph (smoke-3's WCAG 2.4.11 test);
- the page's 64 px heading scroll margin no longer reached the headings Fold draws, so tabs landed 44 px lower than
  before (r241b 8).

## The measurement on the real corpus

scripts/dev/r265-closed-lines.mjs ran against the clone's dev server, with round 265's code and the corpus of 14
December (70,372 species). It read the 300 most grown and 1,000 at random (seed 265) at 390 px, at 320 px, and at 390 px
with the text at 200%. The server ran out of memory in the third pass; it was rerun two pages at a time. The 12 pages a
busy server did not answer were read again, in all three passes.

**What it found, fixed before the gate:**
- The year's closed line was the season's whole lead sentence. On some pages it ran to three lines, and on dry ones it
  gave the year's rain in mm, the Rain tile's figure (r265c had taken the sentence as one field). It is now a phrase
  with no figure (sheet.ts `closed`; r265c checks every branch).
- Nine pages with two rainy spells and "(the habitat's months, not shifted)" still ran to three lines. The phrase now
  names one set of months: the reader's where the shift applies, else the habitat's, which are the same.
- The bands' 30 px padding each way, about 660 px down a page of rows, is 6 px under 700 px.

**The result:**
- **No closed line is over two lines.** The two-line rows, by section: How cold it gets 585, What it is 436, The year
  365, Where it grows wild 72.
- **No line is clipped or ends in an ellipsis,** at 320 px or at 200% text.
- **No section is open on a first visit.**
- **One page scrolls sideways, at 200% text: Chrysanthemum × morifolium.** What runs past the edge is the site header's
  menu links, pushed by the page's long name in the header. The header is not this round's; the live page scrolls
  sideways at 200% too (454 px, from the section tabs). A follow-up of its own.

**Heights at 390 px, first visit:**

| Page | Live (14 December) | Round 265 | The hand-off's target |
|---|---|---|---|
| Welwitschia mirabilis | 14,873 px | 3,498 px | under 3,400 |
| Sophora toromiro | 9,562 px | 2,587 px | under 2,400 |

Both are about a quarter of their height today. They are over the targets by 98 and 187 px, each less than the site
footer (488 px). Whether the targets counted the footer is not known. Nothing more is cut to meet them: what is left
is the hero photograph, the six, the brief, the actions, the rows, the record's card and the act labels. That is for
the owner to decide.

## Gate

Four PC gates on the way, each stopped or ended on what the round's own change had broken in the tests, never on the
site as a reader meets it, except the last:

1. The unit stage, 12 failures: tests that read the page's source or its words (r214a, r69p, r74, r75h, r85q, r85u,
   r86s, note, r196a), each sent to the code or the test as its own cause said, and two more of my own making in the fix.
2. Sections start closed on a phone: specs that set a phone width inside the desktop projects met them closed. The
   config gives every context all sections open (OPEN_SECTIONS, by the reader's own stored choice), r265b none.
3. Firefox timed out in contexts with JavaScript off, which inherited that stored state: such contexts take none
   (NO_STATE, 15 specs and r73p's).
4. The whole run (gate-265d): 2,707 passed, r73p front 2 in Firefox (the one JavaScript-off context the search missed),
   r60 8 in WebKit passed on its retry, and r257d in WebKit failed.

r257d, found by probes in WebKit under load (2 of 20, 4 of 40): the pointer went down on "Write a report on your plant"
and the click was delivered to the section 16 ms later, because the button had moved 53 px up between the two. The
probe named what moved it: the "Your plants" row in What it is ("Add one · related species", 62 px) is taken out once
the collection is read and holds a plant of the species, about 2.5 s after load under that load, and everything below it
moves up. A reader with the plant met the same jump. The row now stays and says what the record holds ("One in your
record · Add another · related species", linked to the plants), so its height does not change when the record is read;
r257d checks the row and passes 40 of 40 in WebKit under load.

The gate of record runs on GitHub (round 267) and on the PC on the same commit, the first pair of the owner's trial.
