# Round 265: the species page on a phone, in three depths (UX-3's round 109)

14 December 2026. UX-3.md (the hand-off folder, not in the repo), round 109, approved by the owner from boards 22 and
22a on 13 December. The owner's order of 14 December: round 109 gates alone. Built in the worktree (cultifolio-r243).

## How the one served page is open from 700 px and closed under it, with no flash

Each section below the brief is a `<details>` whose `<summary>` holds the section's `h2` (as the plant page's
`details.fold1` does). The server draws every one open, so a reader with scripts off, on any width, has the whole page
as today. As its first child after the summary, each holds one inline script, the same text in every section:

    <script>cfFold(document.currentScript)</script>

`cfFold` is defined in app.html's inline line, which already runs before first paint (the theme). It closes the
section it sits in when the page is under 700 px wide, unless the reader opened that section before (item 9, read from
`localStorage`) or the address's anchor is in it. The script runs as the parser reaches it, before the section's
content is parsed, so the browser never draws the section in the other state. One text is one hash: the CSP's
script-src gains one `sha256-…` beside app.html's (svelte.config.js), and app.html's own hash changes with its line.
Both are checked by a unit test that hashes the served text.

On a navigation inside the site the page is drawn by Svelte, and a script inserted that way does not run. A Svelte
action on each `<details>` applies the same rule when the element is mounted, before the browser paints the
navigation. The rule is one function in `src/lib/ui/ref/fold-rule.ts`, and app.html's copy is tested against it.

Svelte does not own `open` (no `bind:open`), so hydration does not set it back. The reader's own opening and closing
reach the page by the `toggle` event, which writes item 9's key.

Find in page: a closed `<details>` opens itself to show a match in Chromium; WebKit and Firefox do not search a closed
one's content. Every figure is still in the HTML as served (the test reads it with every section closed).

Printing: `beforeprint` opens every section and `afterprint` puts back what the reader had.

## The closed lines

One function per section in `src/lib/ui/ref/closed-lines.ts`, each listing the fields it reads. A unit test checks
that none of those fields is a field a tile, the six figures or a chip reads (the hand-off's "by construction").

## Push-backs and decisions

- **The 1,300-page test.** The hand-off asks for the 300 most grown species and 1,000 more at random, at 390 px, at
  320 px, and at 390 px with the text at 200%. In the gate that is about 3,900 page loads in each engine, several
  hours. It runs as a measurement before the gate (`scripts/dev/r265-closed-lines.mjs`, against the built site in
  Chromium), its counts go in the record, and the gate holds a fixed sample of 24 pages, the most grown and the
  longest lines the measurement found, in every engine.
- **The sticky heading with Close (item 5).** Done with `position: sticky` on the summary under the top bar; Close is
  a button in the summary that closes the section and scrolls to its row.
- **A species with no habitat climate (item 8).** "How cold it gets" and "The year at the habitat" are not drawn under
  700 px only. The desktop page is unchanged, as the hand-off says.
