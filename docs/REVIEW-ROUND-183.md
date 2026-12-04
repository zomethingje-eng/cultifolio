# Round 183: the tracker's look, its page components

Built on track A on 4 December 2026, from the review hand-off's round 76 (batch 7; findings 76.1 to 76.22), on main at
54a2c29 with batch 6 and round 181 rebased on it, and rebased again onto 91563a7 before its gate. Each finding was read against the code first. Where the finding and
the hand-off's round differ, the round is followed. The round is split by file: the components and pages are track A's
and are built here; the theme's tokens and the layout (the progress bar, the transitions, the footer, the dark card, the
display sizes, the line length) are track B's and are listed below, in "Waiting on track B", as the coordinator asked.

## What was done

### My plants (76.12, 76.6; mock 6a)

1. **One fewer row of controls.** The spaces are a select, "All spaces · 12" then each space holding plants of its own
   with its count, in walking order, beside the view switch and Select on one row (`#plants-space`). The row of space
   chips is gone. Select moved from its own row to that row; "Done selecting", "Tick all" and the count are drawn while
   selecting, and focus goes between the two buttons as one hides and the other shows.
2. **The subtitle goes once the collection has plants.** "Your plants, each under its own number. Kept on this device,
   with no account." is said while there are none. The count "N growing" stays: the round names the subtitle only, and
   eight tests read the count.
3. **The example's third line is gone.** My plants no longer says "The example collection is kept nowhere: it is
   deleted when you leave it." under the bar that says it.
4. **On a phone the state chips' cut edge fades**, so the row reads as one that scrolls.

### The example's bar (76.6)

5. **After the first page the bar is one line**: "Example collection. Nothing here is kept." and Leave, a tap's height.
   The first page of a visit says it whole, with "Add your first plant" where the visitor has no plants of their own.
   It folds only on a move inside the app (`afterNavigate`), so a page drawn from the server never changes height after
   its first paint; a reload shows the whole bar on that page again. Leave is named "Leave the example" for a screen
   reader, the word shown first (WCAG 2.5.3), and the tests that press it by name read it unchanged.
6. **The top bar's Example chip is a pill 24 px high with 12 px capitals**, inside a link of the tap's height. It was
   76 by 44, taller than the wordmark, and cut a plant page's crumb to "2024-000…".

### A plant's page (76.3, 76.9, 76.10, 76.11, 76.19; mock 6b)

7. **The menu is three groups with hairlines**: the record (Edit, Move, Label, Write a grower's report); propagation
   (Propagate, Split off an item, Add an offset or cutting), for a growing plant; leaving (Archive, No longer held,
   Delete: added by mistake). Delete is in the warning colour. On a phone the menu opens as a sheet above the tab bar
   with its own scroll: its last three items sat under the bar.
8. **The small chart has a key and its months.** Days in the heat colour, nights dashed in the cold colour, the space's
   figure as the ink line, as on the species page; under it "habitat days", "habitat nights", "this space, held at
   5.0 °C" (or "coldest", where the figure is what it bottoms out at), and "January to December"; the twelve month
   initials along the foot. Against a lamp, "habitat light, mol a day" and the space's mol a day. No axis figures: the
   sentences beside it carry them, so rule 1 asks no source line here; rule 3's sentence that it compares and does not
   say what the plant will do is unchanged.
9. **A plant or batch with the species' photograph and none of its own**, on a screen 641 px wide or more (721 on a
   batch, its own break), shows it in a 320 px square beside the name and actions. It was a 500 px photograph stretched
   over 1,080 by 260 (a batch, 1,080 by 220). A phone keeps it above the card, where it fits. The credit, "species
   photograph (licence, author) · add your own", stays on it (rule 4). The layout is a wrapper that takes no box of its
   own except in that case, so the tests that read `.hero img.spthumb` read it unchanged.

### The first-run card, forms and small type (76.4, 76.8, 76.15, 76.17, 76.18, 76.20)

10. **"Add a plant" on the first-run card is ink-filled**, as every other primary action; it was the accent's green,
    and a mint slab in the dark theme.
11. **"Show the example collection" and the habitat card's Close are the site's button** (`btn`). Both were
    `linkish`, which the theme does not style, so the browser drew a 2 px outset grey block, 4.27 to 1 in the dark
    theme. The global `.linkish` and the global input style are the theme's: below.
12. **The report form's hints** ("tap to leave one out", "kept on the plant for next time") are 13 px in sentence case
    in the muted ink, smaller than the headings they explain.
13. **Compare on a phone**: the photograph fills its box at 3 to 2, where the theme's 150 px cap on a phone's hero
    image left 90 px of grey under it; the row labels are in sentence case at the body size and wrap inside the
    screen, where "COLD FLOOR (1 NIGHT IN 100), OR COLDEST MONTH, MEA" was cut. On a desktop they keep the label style.
14. **Badges at 12 px** ("ref" on My plants' thumbnails was 10 px), and the spaces list's "10 plants (0 here)" in the
    site's type at 13 px, not the monospace kept for keys and numbers.

## The figure the round asks for

At 390 by 844 in the example, after one move inside the app (Today, then My plants), the first plant on My plants starts
at y **437**; on 91563a7, the same steps, it started at y **635**: 198 px higher, about a quarter of the phone's screen.
Measured on 4 December 2026 in the phone project, the round's files taken out for the first run and put back for the
second. The test r183b 1 prints the figure and fails if it is not lower than 635.

## Rule 5: the about pages' sentences this round made untrue

`/about/how`:

- `#one-home`: "My plants has a chip for each space holding plants of its own, in the order the spaces are kept, after
  All; a space…" became "My plants offers each space holding plants of its own in a list, in the order the spaces are
  kept, after All spaces; a space…".
- `#walk-order`: "Today, the chips and every space picker follow that order." became "Today, that list and every space
  picker follow that order."
- Both sit in folded lists, so r85a's visible words stay at 7,249 of 7,250.

`/about/formats`:

- The example's list: "Where a page says how your collection is kept (Today, My plants), the example says it is kept
  nowhere…" became "(Today)". My plants now leaves that to the bar.

Read and left, still true: "The example's bar says that nothing added in it is kept. While a page shows the example,
its top bar says Example."

## Pushed back, or left

- **The count "N growing" on My plants** stays (item 2): the mock draws it gone, the round's words name only the
  subtitle, and the count is the one figure the head gives before the chips are drawn (a collection of one plant has
  no chips).
- **76.17's live preview in the desktop form's empty right column**: not built. It is a second rendering of the report
  card beside the form, a change of layout the round does not draw ("no change of layout beyond what the boards
  show"); the hints are.
- **76.2's toast after 10 seconds ("Keep waiting", "Stop")**: not in the round; it goes with the progress bar, which is
  track B's.
- **76.16's space tiles (`.cond`, flat grey) on a space's page and Today's space cards**: their card style is the
  theme's tokens; left with item 76.16's rule for track B, the photographs' corners on the plant's page taking
  `var(--r)` here.
- **Plants, Spaces and Batches as underlined page tabs (76.7)**: the mock draws them as they are; the round's words make
  page tabs underlined text. The pattern is the theme's; when track B defines the class, `CollectionSwitch` takes it.

## Waiting on track B (the theme and the layout)

Sent to the coordinator as exact changes; each is the hand-off's wording:

1. **76.1**: `.secrule h2` (theme.css 419 at fb53d01) at 18 px, weight 600, sentence case, in the ink; one colour
   whether or not a section folds, a folded one may be 17 px; the 12 px capitals only as the label above a figure; and
   the hand-off's test that no heading on a tracker page is 12 px capitals except a figure's label.
2. **76.2, 76.5**: a 2 px ink bar at the top of the window 150 ms after a move between pages starts, from `navigating`
   in `$app/state`, with `aria-busy` on main, the tapped row or tile marked pressed while it waits; 120 ms ease on the
   fill and border of `.btn`, `.chipbtn` and the joined control; a photograph fading in over 150 ms; all under the
   reduced-motion rule; and its test.
3. **76.4**: one global style for text, number and date inputs outside `.field` (1 px `var(--edge)`, 8 px radius, 36 px,
   `var(--field)` fill) and one global `.linkish` (no fill, no border, the accent, underlined), with the lint the round
   asks for. The town fields (`#site-town-q`, `#frost-town-q`), the import's Date acquired and From, and the share %
   field are in the browser's style until then.
4. **76.7**: `.seg` and `.useg` at 8 px (`--r-ctl`), the species page's Compare, months and Chart / Table as the joined
   control, pills for filters, underlined text for page tabs.
5. **76.13**: dark `--card-bg` `#232725` (or the sunk band `#191b1a`), `--mut` on it checked at 4.5 to 1, and its test.
6. **76.14**: `max-width: 72ch` on p, li and dd in main on the tool and words pages; 78ch on credits and the species
   page's source lines; 90ch on the footer's sources line.
7. **76.16, 76.20**: a figure on the white 10 px card; photographs 80 px or larger at 10 px corners, smaller at 4 px;
   display sizes folded to 50, 44, 32, 26 and 20.
8. **76.21**: the footer's links as whole units on a phone (the separator with its link, or a flex row with gaps).
9. **76.22**: a browse tile's hover underlines its name only.

## Tests

- `tests/unit/r183a-tracker-look.test.ts`: the first-run row in ink; the example's button and the habitat card's Close
  as site buttons; the bar's folded form and the chip's pill; the menu's groups, order, warning colour and phone sheet;
  the chart's key, months and colours; the spaces select and Select on one row, the subtitle; the badges, the spaces
  line, the hints, compare's labels. On 54a2c29: FAILED, each test.
- `tests/e2e/r183b-tracker-look.spec.ts`: the example on a phone after one move (one-line bar, no third line, the
  select's row, the first plant's height); the menu's separators, Delete's colour, all of it above the tab bar; the
  chart's key and twelve months; the 320 px square beside the name on a desktop with its credit; the first-run row's
  ink and the example button's 1 px edge. On 54a2c29: FAILED, each test.
- Moved: r67v V7 (My plants' third line gone, the bar says it, whole on a first page and folded after a move), r119b 1
  (the example's button a `btn`), r121b 2 and 4, r122b and r61a (the space select), r69x (the chip's word in its pill),
  smoke-1's card menu by keyboard (Edit first, so Enter opens it with no arrow first).
- Found by the whole Chromium suite and moved, though round 181's: smoke-3 round fifty (1, 4), outside the smoke tier,
  read "Set the floor and the light." where round 181's grouped form says "Set the coldest it gets and the light.".

## The gate (4 December 2026, on 91563a7 with batch 6, round 181 and this round)

- The whole browser suite in Chromium, desktop, phone and files: 1,272 passed, 7 skipped, 2 failed (smoke-1's card menu
  and smoke-3 round fifty, both read against what rounds 181 and 183 changed on purpose and moved, above); the two run
  again alone, both first time in Chromium and phone. No timeout, so nothing was run again for load.
- svelte-check 0 errors in 2,145 files.
- The smoke gate: 6,982 unit tests passed (12 skipped), 73 smoke browser tests, every test first time in every engine;
  "the deploy may go ahead".
- The frost item on /about/how was shortened in this commit to keep r85a's visible words under 7,250 after the rebase
  onto 54a2c29 (7,263 to 7,249); its before and after are in REVIEW-ROUND-179.

## The merge gate of ef719d8, and its fix

The whole app gate on ef719d8 (rounds 175 to 183 with track B's 186 and 188) failed two of this track's tests; both were
the tests, not the pages.

- r183b 5 read `#first-ways a.way.pri` as soon as the page was ready, but the first-run card is drawn only once the
  collection has opened (`Opening` until then): WebKit 3 of 3 and Chromium 1 of 3 alone read nothing. It now waits for
  the card to be visible.
- r85u A19 found "Kept on this device: a backup of a date this device cannot read", then lost it: since round 177 the
  line, once what changed since the backup is read, is "Last backup on a date this device cannot read: 1 change since."
  (`backupLine`), on purpose. The test reads the settled line in round 177's words, and still that it never says
  "backup today".

Each alone, 5 times in Chromium and 5 in WebKit, `--retries=0`: 20 of 20.
