# Round 190: the theme and the layout (the review hand-off's round 76; track A's batch 6 for the layout)

Built on track B on 4 December 2026, on 941092c (merge3: main 8ad255b with track A's rounds 185 to 199 and round 192). Track A's round 183 did the tracker's
pages of hand-off round 76 and left the theme and the layout to this track ("Waiting on track B", items 1 to 9, in
docs/REVIEW-ROUND-183.md); track A's batch 6 note left four layout items (rounds 175, 177 and 179). This round does all
thirteen. No dossier changes: read at serve, no rebuild.

## What was done

1. **76.1, the section title on a tool page** (theme.css): `.secrule h2` is 18 px, 600, in sentence case and the ink,
   one colour whether or not the section folds (a folded one 17 px; the plant page's habitat fold drew its title in the
   accent and no longer does, the arrow keeps it). The 12 px capitals stay with the labels (`.eyebrow`, `.kick`,
   `.toollab`, `.sechead`). Tokens only, no layout change.
2. **76.2 and 76.5, a page that is loading** (+layout.svelte, theme.css): a move between pages that takes more than 150
   ms shows a 2 px ink bar at the top of the window (`#navbar`, from `navigating` in `$app/state`), with `aria-busy` on
   main, and the link pressed (its row or tile) is marked pressed (`data-pressed`, 70% opacity) until the page is drawn;
   a quick move shows nothing. `.btn`, `.chipbtn` and the joined control ease their fill, edge and colour over 120 ms; a
   photograph in main fades in over 150 ms when it arrives (the layout hears the load). All of it goes under the
   reduced-motion rule. Not done: 76.2's toast after ten seconds ("Keep waiting", "Stop"): the bar is the round's item
   as REVIEW-ROUND-183 passed it; a toast that stops a move is its own change to the router's handling.
3. **76.4, one quiet button and one field** (theme.css): one global `.linkish` (no fill, no border, the link colour,
   underlined) and the 32 components' copies taken out, each keeping only what differs (a tap's height, a muted colour,
   a padding); one rule for a text, number or date field outside `.field` (1 px `--edge`, 8 px corner, 36 px, the field
   fill), at no weight of its own (`:where`), so the town fields (`#site-town-q`, `#frost-town-q`), the import's dates
   and the share % are the site's and a page's own field style still wins. The lint: r190a 3, no component draws
   `.linkish` again.
4. **76.7, choices drawn three ways**: the joined control at 8 px (`.seg` was 1.25rem, `.useg` 4 px); the species
   page's Compare with, the months and Chart or Table are the joined control (one 8 px edge round the group, the choice
   filled with the ink; they were separate 3 px boxes outlined when on); pills for filters, as they were. **What
   CollectionSwitch takes**: page tabs, so underlined text: Plants, Spaces and Batches are words in the muted ink on the
   section's rule, the one shown in the ink with a 2 px ink line under it (they were a raised white tab on a grey track).
5. **76.13, the dark card**: `--card-bg` #232725 in the dark theme (both ways it is chosen), lighter than the sunk band
   #1d201e. On it the muted ink #a19d94 is 5.59 to 1, and every measure's colour, the links and the warnings 5.8 or more
   (r190a 2 checks each at 4.5).
6. **76.14, the line's length**: 72ch on paragraphs, definitions and plain list items inside main on the tool pages and
   the words pages (about, changes, growers, guides); a list with a class of its own is a layout and keeps its width.
   78ch on the photographs' credits and the species page's source lines; 90ch on the footer's lines.
7. **76.16 and 76.20, figures and sizes**: a figure on the white 10 px card (a space's three conditions and Today's
   space cards, flat grey and bordered 4 px boxes until now); photographs 80 px or larger at 10 px corners (the plant's
   hero, a tile's image, the Related strip, your photographs on the species page, the not-found page, a report's and a
   guide's photographs), smaller ones at 4 px (a list row's 40 px thumbnail, the front page's 56 px). Display sizes on a
   desktop folded to 50 (the species' name), 44 (a genus, family and region's name, the front page's pitch and lead), 32
   (a page title, a big figure, the genus, family and region lists), 26 (a card's value, browse's count) and 20 (a
   second-level heading, the lock screen, the front page's words and search box). A phone keeps its own steps (round
   154's tokens: the name 30, the title 20), which the round leaves; 76.20's badges and the spaces line were track A's
   (round 183).
8. **76.21, the footer on a phone**: each link and the dot after it one unit that never breaks (the links drawn from a
   list), so a second line never starts with a dot; the words and their gaps as before.
9. **76.22, a browse tile's hover**: underlines its name only, the line coming in over 120 ms; the site's hover on a
   `.plain` list had underlined every line of the tile.
10. **Batch 6, 1 and 2, the feed**: the changes' Atom feed named in every page's head (it was /changes's alone, which
    now names it through the layout, once) and "Feed" in the footer beside Changes.
11. **Batch 6, 3, Install in More**: `InstallButton` ("Install the app") at the foot of the More menu; it draws nothing
    where the browser offers no install, or inside the installed app.
12. **Batch 6, 4, Put away on the cold-night bar**: the bar has "Put away" beside its link (`frost.putAway()`, as Today
    offers); it comes back for a colder night by `frost.bar()`'s rule. The bar's link keeps its id, its text and its
    colours.

/about/how: nothing it says was made untrue (its storage key list already names `cultifolio.frostAway`); visible words
unchanged. /changes: round 190's entry.

## Tests

- `tests/unit/r190a-theme.test.ts`: the section title's rule; the dark card and the contrasts on it; the `.linkish` lint
  and the field rule; the joined control's corner and the eases. On 941092c each part FAILED (see its header; 33
  components drew `.linkish` there, track A's My reports page the 33rd).
- `tests/e2e/r190b-theme-layout.spec.ts`: eleven tests, one for each item a reader sees (the titles on a plant's page,
  the bar and the pressed tile with a species page's data held back, the joined controls and the tabs, the field and the
  quiet button, the dark card, the line lengths at 1440, the footer at 390 and the feed in three heads, the tile's hover,
  Put away, Install in More, the display sizes). On 015a00c each FAILED; theme.css and +layout.svelte are the same on
  941092c.
- Moved: r87l look 7's footer list reads Feed after Changes.

## Pages

None rebuilt: the theme and the layout are read at serve.

## The move onto merge3

Built on 015a00c and moved onto 941092c. Two conflicts: rounds.ts (190 between 191 and 189) and the report page's
photograph (track A's copy row kept, the photograph at the card's 10 px corner). Track A's new My reports page
(src/routes/growers/mine) drew `.linkish` again; the copy is taken out, as in the other 32.

## Gate (track B's hand-over checks, on this tree)

- svelte-check: 0 errors in 2,188 files (r190b's three `append` calls now `appendChild`: the Workers types read
  `append` as HTMLRewriter's).
- The unit tests: 7,118 passed (781 files).
- The whole Chromium suite (chromium, phone, files; two workers): 1,322 passed, 7 skipped; r87l look 7 failed in
  chromium and phone, the footer's new Feed, and is moved.
- r87l and r190b in chromium, phone, WebKit and phone-WebKit with no retry: 52 of 52. The growers' tests of the pages
  touched in the move (r141b, r143b, r149b, r173b, r191b, r193b) in WebKit and phone-WebKit with no retry: 12 of 12
  (the rest are Chromium-only and passed in the whole suite).
- The smoke gate: waits for the coordinator's slot.
