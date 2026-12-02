# Round 163: one look across the site (the look hand-off's 57)

Built in the clone on 1 and 2 December 2026, after rounds 154 to 162 and 164. Shown to the owner as screenshots before
commit (the hand-off asks it of this round).

## Done

- **Section titles:** `h2.sec` on every page (a genus, a region, the growers' pages, Settings) is a real heading at the
  section size (`--fs-2xl`, 600, the ink), as the species page's sections have been since round 157; the genus and region
  pages' own styles, which set it back to capitals, now keep only its margin. Capitals stay only for a label (`.eyebrow`,
  `.sechead`) and for the headings inside Browse's tools (the filters' rail, the lens, the pinned views, the results'
  map), which are labels of a tool and not sections of a page.
- **Cards:** `.card` and `.emptybox` are the card colour (`--card-bg`), a 10 px corner (`--r-card`), one soft one-pixel
  shadow (`--card-sh`) and no border, light and dark; a row of cards has a 12 px gap. The other blocks of figures (maps,
  fact grids, papers, the plant's id card) stay their rules.
- **Controls:** buttons, segmented controls, the search bar and form fields take an 8 px corner (`--r-ctl`; 4 px until
  now). Chips and pills are fully round. The catalogue's filter pills and view switch likewise.
- **Photographs:** the catalogue's tiles, the front page's tiles and its lead photograph have the species page's 10 px
  corner.
- **The front page's growers:** once the site holds three or more live reports, a "From growers" row under the search, the day's proof and the principles
  shows the three newest: each its kind ("Grower's report" or "Loss report"), its title by rule (round 162), its grower
  and its day, and "All growers' reports ›" with "Each is one grower's, signed and dated." With fewer than three, nothing
  is drawn and nothing stands in its place. Read on the server from the growers' lists; a catalogue address (`?by=`, an
  opened group, a letter) draws none. **Found by r163a:** the first build keyed this on whether the corpus has a browse
  table, which the live corpus has, so the row would never have been drawn; it is keyed on the address.

- **/changes:** the round's three lines.

## Not done, said

- No page outside those named was restyled by hand: pages that draw their own corners in their own styles keep them where
  they are 10 px or less (r87s3 3 checks the tracker's pages for anything shadowed or rounded beyond the look).

## Tests

- r163a 1 (browser): a section title's size, case and colour against the tokens; a card's corner, colour and shadow, a
  button's corner and a chip's roundness read from the served stylesheet. FAILED on d4e6736.
- r163a 2 (browser, Chromium only: it posts to the server every engine shares): three live reports, then the front page's
  three newest, each linked, signed and dated, and the way to all. FAILED on d4e6736.
- Moved: r87s3 3's look rule (one card shadow allowed, corners up to 10 px but on a round chip; it was no shadow and 4 px).
- Found by the gate: r102a 1 (the search box on a phone's first screen): the first build drew the growers' row between the
  pitch and the box, which put the box 757 px down on a 664 px screen; the row now follows the principles. r84u: the row's
  day is cut by the one helper for a server-stamped day (`utcDay`), not by a slice of its own.
- Moved: r87p 3 (/changes now opening on round 163, each later round one place down).
- Moved: r87rec 2, the front page's "Changed lately" now opening on round 163's three lines (/changes has the round).

## Gate and deploy

Not yet: gated and deployed after rounds 154 to 162 and 164 (docs/REVIEW-ROUND-154.md), once the owner has seen it.
