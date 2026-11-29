# Round 136: shorter pages (the owner's decisions of 28 and 29 November 2026)

The owner, back on 28 November, decided the open items of the away week and asked for two more. Built in the clone on
29 November 2026.

## Done

- **Decision 2, A: a plant page's sections fold to one line each with its state** (MYPLANTS 31 item 7). Provenance
  (`details#provenance`): "from a club plant sale · 2025-03-12 · field no. SB 829", or "none yet"; everything it held
  one tap away. Growing season (`details#growing-season`): the season set, "suggested: …, to confirm", or "none yet".
  Papers (`details#attachments`): "N kept" or "none yet". Notes on this plant (`details#plant-notes`): the note's first
  words, or "none yet". Identity was one line
  already (round 124).
- **Decision 3, B: the example's history is fixed to calendar days** (`HISTORY_FROM`, 28 November 2026, in
  src/lib/ui/grow/demo-seed.ts): the plants' acquired days and the seed batch's sowing, germination and potting, and so
  every number those days give, no longer move with today; the care since (waterings, feeds, what is due) is still
  counted from today. Round 131's crossing (Lithops on 27 November) cannot recur, and its stopgap's date (27 December)
  no longer matters.
- **The species page's photographs** ("the page loads with all of the images of the species and makes the page extremely
  long"): at most four of a kind and eight in all (round 117 showed six of each kind, eighteen), then "Show all N
  photographs", a button of its own under the grid (it was a link in the credits' line), "Show fewer" after.
- **Why the gallery was long: a bug since round 117.** Its rows called `spreadByObserver(list, 6)`, which puts six
  observers' photographs first and keeps the rest after them; it never cut the list. So "six of each kind" drew every
  photograph (Welwitschia's 42 in the wild, and the rest), which is what the owner saw. Each kind is now sliced to its
  share.
- **A fold is opened by the reader only.** A fold first opened itself while its section was edited, and Svelte then
  closed it when the edit ended, even one the reader had opened; each now opens and closes by the reader's press alone. A
  note saved shows in its fold's line.
- **The section tabs on a phone** (the owner's screenshot: "ClimatWhere it groPhotographs"): each label keeps its width
  (`flex: none`, src/lib/ui/theme.css), so a row too long for the screen scrolls instead of its labels shrinking into
  each other.
- **The share card** (static/app/og.png, `OG_ALT`): "More than 55,000 species", drawn again by scripts/dev/og.mjs from the
  index of 29 November (55,372); it said 49,000, which the live check flags once the reference is 5,000 past it.
- The hybrid table made again from the day's list (593; /about/how says so).
- /changes.

## Tests

- r136b (browser, 3): a plant page's folds and their lines, an empty Provenance's "none yet"; a species page's eight and
  "Show all"; the tabs at 390 px with no label wider than its box. FAILED on 8001dbe.
- r78b's cultivated photograph opens the gallery by `#photos-all`. The tests that pressed inside a section now folded
  open it first (`openFold`, tests/e2e/helpers/smoke.ts): r61l, r70p, r87t1, r87t3, smoke-1, smoke-3; the disclosure
  list holds the four new folds, the replaced note reached inside the notes' fold.
- r87p and r87rec on the new /changes lines.

## Gate and deploy

(Written at the gate.)
