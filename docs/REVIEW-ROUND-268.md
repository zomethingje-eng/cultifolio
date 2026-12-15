# Round 268: UX-5's look and words, the fixed serif, and the shared pieces

15 December 2026. The hand-off: UX-5.md (outside the repo, never staged), parts 2 (the look), 7.3 (the words) and the
shared pieces the later rounds use. The owner's rulings of 15 December: the four Source Serif 4 files at 400 from
Fontsource's package, pinned, with their checksums beside the licence and every character the old files covered; the
frost sentences, the wild-records definition and its added sentence, plants/new's line, `soft` in place of `faint`
inside tinted cards in dark, and the About pages' "catalogue" held for the first 7.6 batch. Rounds 269 to 275 build on
this one.

## What changed

- **Tokens (UX-5 2.1).** Paper (`#faf8f3`) for the page in light, `#131614` in dark; the inks, rules, card and sunk
  bands, the accent tint and the six measures' colours as board 30 gives them, in both ways the dark theme is chosen.
  The browser bar and the installed app's colours follow the paper (app.html, the manifest).
- **Type (UX-5 2.2).** The serif is two fixed files at 400, upright and italic, declared for every weight so a browser
  never draws a bolder one of its own. h1, h2, the section heads and the question headings are the serif at 400; the
  labels (eyebrow, kick, tool label, section head) are 0.75rem capitals at 0.1em, 600.
- **Shapes (UX-5 2.3).** Buttons (main green, secondary outlined in ink, Water in the rain colour: outlined in a list,
  filled on a plant's record and on Today's Done), fields 48 px with a 1.5 px ink edge, chips, cards with a 1 px edge
  and no shadow.
- **Words (UX-5 7.3).** 115 strings in 34 files, the list sent to the owner before this commit
  (`ux-handoff/shots/ux5/268-words-old-new.md`, outside the repo). Each keeps its claim; none drops a hedge or a
  "not checked". Batches is named Propagation.
- **The shared pieces (src/lib/ui/kit/).** The sheet (a dialog: focus moves in, Escape and the dimmed page close it,
  focus returns to its opener; bottom on a phone, top for search, a 480 px dialog on desktop), the chip, the figure
  tile, the comparison card and the row that opens in place (a details element, so it reads with scripts off). Built
  first so rounds 269 to 275 only use them; no page draws them yet.
- **The pre-check (scripts/precheck.mjs).** Before a gate: the unit tests related to the changed files, the changed
  specs in every engine, the specs that name a changed file or visit a changed route in Chromium and the phone, and the
  smoke tier when a file every page reads changed. Strict, and never the gate: it ends saying so.

## The fonts (the owner's three conditions)

1. **Pinned.** `@fontsource/source-serif-4` 5.3.2 from cdn.jsdelivr.net, the four files
   `source-serif-4-{latin,latin-ext}-400-{normal,italic}.woff2`; each file's SHA-256 is in
   `static/fonts/source-serif-4/OFL.txt` beside the licence. package.json and package-lock.json are untouched.
2. **Coverage.** The two old italic files covered 494 characters; each new style covers the same 494. Nothing is lost.
3. **Where.** static/fonts only. The two variable italic files (130,188 and 110,324 bytes) are removed.

**The optical size.** The fixed files are Adobe's static build. Measured in Chromium on r63u's sentences at 200 px, the
fixed italic matches the variable italic at optical size 14 to within 0.006% of width (13: 0.81%, 15: 0.88%). So the
files are cut at 14, a text size: the headline is a little sturdier than a display cut, as the owner expected.

**The fallback faces.** Refitted to the fixed files (scripts/dev/fallback-faces.mjs says how): each family's regular and
italic at every weight, no bold face. On the PC, r63u U1 measures the Georgia and Times faces at 100.0% to 100.3% of the
web font's width in Chromium and Firefox (the limit is 2.5%). Liberation, Noto and DejaVu are on no machine here: their
upright starts from their italic's figure or Times's twin, and GitHub's run measures them (r63u U1's notice); any outside
2.5% is fitted again before the merge.

## Page cost (UX-5 1.6)

Chromium, test corpus, a fresh context per page, bodies as delivered:

| Page | CSS | Fonts on a first visit |
|---|---|---|
| / | 80,863 to 82,983 (+2,120) | 170,716 to 80,708 (-90,008) |
| /species/copiapoa-cinerea | 134,385 to 140,549 (+6,164) | 187,520 to 97,512 (-90,008) |

The species page's inline style grows by 1,070 bytes. The front page at 390 px is 78 px taller: the serif headline
takes three lines where the sans took two.

## Rule 5

- /about/privacy said the serif was "Source Serif 4 italic for the scientific names"; it now says "for the headings and,
  in italic, the scientific names". The comments that said its roman is never loaded are corrected.
- The words list was read against the code row by row; the exceptions are the owner's (643/647 held, 477 his wording,
  407/443 deferred to 5.1's sheet).

## Tests

- **r268a (new; FAILED on 251c569: src/lib/ui/kit/ did not exist):** the five pieces as served with scripts off, and in
  a browser the sheet's focus, Escape, the dimmed page, its phone and desktop shapes, a chip's 44 px and pressed state,
  the row opening in place.
- **r268b (new; FAILED on 251c569: no scripts/precheck.mjs):** what the pre-check picks.
- **Read the new values:** r63u (the unit check of the faces, and U1 with no optical size set), r87pd 1 (the Georgia
  and Times faces), r190a (reads the cascade, every rule of a selector in order, not the last alone; the dark card
  `#1b1f1c`; the serif headings), r179a, r91a and r87u (the paper colours), r165a, r62ba, r69p words and r198a (the
  reworded strings), r69p's disclosure list (the row that opens in place), smoke-1 (the font files).
- **Found by the unit run:** a reworded frost sentence put a space just inside an `{#if}`, which Svelte drops (r241a);
  it is written `{' '}`.

## Screenshots

Every page at 390 and 1,280 px, light and dark, before and after, and the headline and a list row's name side by side:
`ux-handoff/shots/ux5/268/` (outside the repo).
