# Round 219: keys and screen readers

The review hand-off's round 84, its keyboard and screen-reader findings (84.2 to 84.6, 84.9 to 84.12, 84.14, 84.21 to
84.26), built on track A on 5 December 2026, on 58b80db (main at aa8ce09 with round 217). Its words (84.7, 84.15 to 84.18,
84.20) are round 221.

## What was found, and what was done

- **84.2, the toast after adding a plant by keyboard:** a toast raised after a page change took `<main>` as where focus
  was, and `<main>` holds the toast. Tab past its last button went "back" to `<main>`, the next Tab found the toast again,
  and each leaving gave it two seconds more: the keyboard went round Undo, Back and `<main>` for as long as it was
  pressed. Now an element that holds the toast is never its way back (`holdsToast`, `wayBack`, ToastBar's Tab and
  focusin), so Tab goes on down the page and the toast times out. Escape from anywhere on the page puts a toast with an
  action away, unless an open menu or dialog took the Escape first.
- **84.3, "On this page":** the links scrolled but left the keyboard's place in the row. The section's heading now takes
  focus (tabindex -1, no second scroll), so the next Tab goes on into the section.
- **84.4, the month table:** each month is a row heading (`<th scope="row">`); a caption says what each cell is (the
  month's median across the habitat's grid cells and, under it, the 10th to 90th percentile across them); each range
  says "10th to 90th percentile" to a screen reader.
- **84.5, "due" in the dark theme:** #9a5b12 (3.0 to 3.4:1 in dark) replaced by `var(--warm-ink)` in the five places on
  /today, /places and /plants. A lint (r219a 1) fails on a new literal text colour in a component's styles; the ten files
  that hold one now (the lightbox's dark sheet, the printed labels and report, white on a photograph) keep their counts.
- **84.6, phone keyboards:** the Latin-name and collector fields switch off autocorrect and capitalisation
  (`autocapitalize`, `autocorrect`; on the import's two textareas as a spread, since Svelte's types do not list it on a
  textarea); the counts, the heat-mat temperature, the age and the label skip bring up a number keypad (`inputmode`).
- **84.9, 400% zoom (320 x 256):** at 480 by 480 or less the top bar wraps and the segment control and Sync go to the
  menu, so no page scrolls sideways, with a collection open.
- **84.10, the photo viewer:** the focus ring takes the dark theme's link green on its dark sheet (was 2.5:1); on a phone
  (640 px or less) "‹ Previous" and "Next ›" buttons sit in its bar.
- **84.11, the compare page:** each line ends with a short name and a mark (circle, square, triangle), so the species are
  told apart without colour; the figures drawn are also given as a table, with its CHELSA caption; the chart's links name
  their species.
- **84.12, the '+' sheet:** now a modal dialog as the More menu is: `aria-modal`, Tab held inside, a Close button,
  Escape from anywhere while it is open, and the top bar, the page and the tab bar inert behind it. Focus goes back to
  '+' once the bar is live again. The More menu's page behind is inert too (84.24).
  The trap now moves every Tab itself through the sheet's (and the menu's) links and buttons, wrapping at each end:
  Safari's Tab skips links by default, so a trap that acted only on the last item let focus out (the first gate, WebKit).
- **84.14, the plant's '···' menu:** keyboard focus is a 2 px accent ring, not a fill at 1.1:1.
- **84.21, Add with no name:** Add is no longer disabled for an empty name. Pressed, it says "Type a name first: a plant
  is filed under its species, or its genus when the species is not known." (`role="alert"`, tied to the field) and puts
  the cursor in the name. The field is marked required. Add still waits for the form to read the collection and the address's
  name (`formReady`): enabled at once, a quick press in WebKit found no name yet and said so, and nothing was added (the
  first gate: r219b 1, r80u 1 and 10).
- **84.22, names and landmarks:** the units buttons' names start with what they show ("°C · mm, Celsius and
  millimetres"); a gallery link's name starts with its tag and credit, then the species and its place in the gallery
  (the credit stays in the name: rule 4); /about/how's "in full below" is underlined in its plain list; /about/data's
  table region is "The licences, part by part", apart from its section "Licences"; the 404 page's search is "Search from
  this page", apart from the header's.
- **84.23, sync's state:** the Sync link's name says its state ("Sync: offline; changes are kept here", "Synced"), and a
  failed or offline sync draws a "!" mark, not only a colour and a mouse tooltip. Unconfigured, it is "Sync" as before.
- **84.24, screen-reader roughness:** the lows chart has a short name of its own and its caption is read once, with the
  figure; the plant list is a `<ul>` of `<li>`, and "ref" is hidden from the name, which ends instead with ", shown with the
  reference's photograph of the species"; a hidden comma before Flowering's "from few records"; the climograph's night
  line (and its key) dashed. The two headings "Habitat in short" and "Habitat in brief" were already apart: since round
  114 the first is "The habitat in six figures", so nothing changed there.
- **84.25, "/":** a single-key shortcut a reader can turn off (WCAG 2.1.4): Settings, Keyboard, "Press / to search", on
  by default, kept on this device.
- **84.26, without script:** a `<noscript>` style hides every button that is not a form's submit (33 on a species page
  did nothing); a glossary term's button keeps its words as text. It is in `app.html` with no comment there (r83w: the
  head sends none); this record is its reason.

## Not in this round

84.1 (Follow), 84.8 (the record of sources' long sentences), 84.13 (a plain hemisphere choice), 84.19, 84.27 (dates),
84.28 and 84.29 (translation, label paper) are left for later rounds; the words of 84.7, 84.15 to 84.18 and 84.20 are
round 221.

## Tests

- `tests/unit/r219a-keys.test.ts` (6): the colour lint and #9a5b12 gone (84.5), "/" on by default and off once stored,
  across a reload (84.25), and the toast's way back never an element that holds it (84.2). On 58b80db, in a worktree made
  for it: 6 of 6 FAILED.
- `tests/e2e/r219b-keys.spec.ts` (10): the toast walk after adding by keyboard and Escape from the page; the '+' sheet at
  390 px; "On this page" focus; 400% zoom on five pages with a collection open; the month table and the compare table; Add
  with no name; "/" and its setting (a listener added after the app's tells whether the key was taken, so no fixed wait,
  r85q); names, landmarks, the list, the dashed night line, the lows chart's name; no script; Previous and Next on a
  phone. On 58b80db, in the worktree, Chromium, no retry: 10 of 10 FAILED, each at the line that checks the fix (the
  toast came back after Tab left it; no aria-modal; focus stayed in the row; a page wider than the screen; no row
  headings; Add disabled; no setting; the old units name; buttons shown without script; no Previous or Next).
- Moved: `r80u-layout` (the month cell is a `th`), `r78b-literature` (the gallery link's name starts with the tag and the
  credit), `r118b-year-panel`, `r144b-counts`, `r85e-species` and `smoke-2` (the month a `th`, the range's words).
- Not tested in the browser: 84.6's keyboard attributes and 84.23's configured states (sync is not set up in the test
  server; the unconfigured name is r105b's).

## Runs

- r219b in Chromium on the round's code, no retry: 10 of 10.
- svelte-check: 0 errors (two warnings, older, on the plant page's separators), after the textarea's `autocorrect` was
  given as a spread.
- The unit suite: 7,303 passed, 12 skipped, 6 failed while the old-commit build ran beside it: r85q-sleeps (r219b's fixed
  wait, replaced by a state), r83w (a comment in `app.html`, removed) and three timeouts (r69w, sync-engine, r82f) that
  passed alone, 104 of 104 with r85q-source-text.
- The first gate (`--tier=app`, every engine, no retry), 19:35 UTC: 83 passed, 9 failed, all in WebKit, so the rest was
  not run. Seven were Add pressed before the form had its name (above); one was the sheet's trap past a link (above);
  one, r219b 1, focused Add while it was still disabled (the test now waits for it to be enabled). After the add form's
  fix, r80u passed in Chromium, WebKit and phone-WebKit; the trap's fix is proved by the second gate.
- The second gate, 20:00 UTC, beside track B's gate: 2,018 passed and 10 failed on their retry, none of them timeouts, so
  the rest was not run. Eight were the month table: tests that read the month as a row's first `td` and a range as bare
  figures (r118b 2, r144b 2, r85e 4, smoke-2's envelope; moved to read `th, td` and the range's words). The hidden words
  also lacked a space before the figures ("percentile20–24"); a `{' '}` keeps it. Two were r87l look 6 (phone and
  phone-WebKit): Escape closed the menu and focused More while the tab bar was still inert, so focus went nowhere; the
  menu now focuses its way back after the bars are live again, as the add sheet does.
- After those fixes, in Chromium and the phone project, no retry: the seven failed or touched files 79 of 79, and the
  menu and top bar's files (r105b, r125b, r155a, r183b, r190b, r61l, r62a, r63fv, r63v, r61a, r119b, r81u) 109 of 109.
- Load or fault (the coordinator's check, since the second gate ran beside track B's): all ten were faults of this
  round, none load. Each failed the same way in every engine it failed in and on its retry, as a fixed text or focus
  mismatch (the month "Jul" where "Jan" was read, "22, 10th to 90th percentile20–24" where "2220–24" was; More not
  focused), never a timeout, and each follows from a change named above. The same tests passed in main's whole gate on
  aa8ce09. The first gate's nine were faults too (Add before the name; the trap past a link in WebKit), reproduced
  alone in WebKit with no retry before the fix.
- No third gate on track-a: the coordinator's plan of 5 December, to save a gate, commits this round as it stands and
  runs one whole gate (`--tier=app`, every engine) on merge6, with track B's round 206 and the daily run's new counts.
  Failures there come back to whoever owns them. So the WebKit and Firefox runs of the fixes since the second gate are
  that gate's.

## Merging with track B's round 206

One line meets: `src/routes/plants/+page.svelte`, the row's `{#if anyPic}<span class="im" …>` line inside `.accline`.
Round 219 makes its refmark span `aria-hidden="true"` with the text "ref" alone; round 206 makes its img's src
`imgUrl(photoAt(th, 'square'))`. Keep round 219's line and put round 206's `photoAt(th, 'square')` back in the img src.
Nothing else in the two rounds shares a line (checked with track B, 5 December).
