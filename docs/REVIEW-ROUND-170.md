# Round 170: the Record form, and the two forms the same rule broke

Built in the clone on 3 December 2026, from the review hand-off's round 62 (findings 62.1 to 62.6, five reviewers each
reporting the same fault) and the owner's decision 6 of 3 December (the tracker brought up to the reference's look; the
kinds drawn as pills).

## The fault

On every plant's page, Record… opened sixteen radio buttons each stretched to its box's width with its word pushed out
of the box, and on a phone a date field 158 × 429 px covering the words from "Pollinated" down. In since round 125
(b1760eb, 26 November). Two rules did it, both in `src/routes/plants/[acc]/+page.svelte`:

- `.editform input, .fields input { width: 100%; padding: 8px 11px; border ... }` also matched the radios (and "Same
  medium", a tick box, when repotting);
- `.row { grid-template-columns: 1fr 1fr }` put the kinds and the date side by side, and the date's label stretched to
  the row's height.

The same field rule stretched the "Covered" tick box on a batch's Edit (341 px wide on a desktop, its word cut to "C";
`src/routes/propagation/[id]/+page.svelte`) and the twelve "Kept dry in" month boxes on a space's Edit (168 px each on a
desktop, far from their month's name; `src/routes/places/[id]/+page.svelte`).

## What was done

- Each page's field rule is scoped to inputs that are not radio buttons or tick boxes
  (`input:not([type='radio']):not([type='checkbox'])`), as `theme.css` writes its own.
- The sixteen kinds are the site's round chips in a wrapping row (`.chipbtn`'s look: the card colour, the field edge,
  fully round, the soft shadow, 600 weight), the chosen one filled with the ink. Each is still a radio, hidden from
  sight and kept for the keyboard and screen readers: one group named "What to record", arrow keys move between the
  kinds, and the focused chip draws the accent ring. Each chip is 44 px tall, the tap size.
- The date sits under the kinds, one column, an ordinary field at its own height (about 36 px), at most 16 rem wide.
  The note is under it, as before.
- The batch and space forms are fixed by the same scoping: "Covered" a box beside its word, the month boxes boxes over
  their months' names.

Nothing is removed or reworded; the kinds are the same sixteen in the same order.

## Left out, and why

- **A lint that fails on a bare `input { width: 100% }` in a page's styles** (62.1's proposal). The three pages that had
  it are fixed, and the browser test below measures every visible radio and tick box on the tracker's three forms,
  which catches the fault however a rule is written. A text lint would miss `input, select { width: 100% }` and
  similar forms.

## Rule 5

No about page describes the form's look; no sentence changed.

## Tests

- `tests/e2e/r170a-record-form.spec.ts`: at 390 and 1440 px, every kind's word inside its own chip; the date under
  60 px tall and under the kinds; no visible radio or tick box in the form; the chosen chip the ink; a screenshot of
  the open form at each width (`test-results/r170a-record-*.png`); the kinds one group of sixteen radios with one
  chosen, an arrow key moving the choice and the focus, the ring drawn; a batch's Covered and a space's twelve month
  boxes no wider than 44 px at both widths, Covered's word whole. FAILED on fb53d01.

## Found by the gate, and fixed

The first gate of rounds 169 to 171 failed nine tests in Chromium and WebKit, each the same way: a test chooses a kind
with `check()` on its radio, and the radio, hidden 1 px under its label, could not be pressed (the label took the
click). A reader pressing the chip was not affected; a test, an assistive tool or anything that presses the radio itself
was. And in WebKit the ring was not drawn: WebKit holds a radio reached by Tab and moved by the arrow keys as focused,
but never as `:focus-visible` (measured: `:focus` true, `:focus-visible` false).

Now the radio covers its whole chip, drawn as nothing (`appearance: none`, no background or border), so a press anywhere
on the chip is a press on the radio, and the radio draws its own ring whenever it has the focus (on a desktop a click
shows it too, on the chip the click has just filled). r170a comes to the group by Tab, reads the ring on the focused
radio, and counts a radio drawn as nothing as no visible box. The tests that failed: smoke-1 (add a
plant, backup, both sync tests), smoke-2 (every control has a name), smoke-3 (a grower's home, round forty's inches),
r60 7, r61a harness 3, r87t2 lineage, r170a 2 in WebKit.
