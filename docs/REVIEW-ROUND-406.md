# Round 406: a report is two questions and Post, and its title says only what the grower said (25 December 2026)

**Live 25 December 2026, 23:34 UTC** (6:34 pm Eastern): main 0ef5ebd5, version 719c101b-3552-4660-814e-97fc8d2704b4, live check 27 of 27, corpus 21e0746c5f955fb3 unchanged. GitHub's strict pass, 18 jobs, no retry.

Design's reply 22, items 1 and 2. The site had no reports, and the form asked about 21 things over several screens before its last box. A report's title set the years a plant had been held beside the setting chosen today, "windowsill, eleven years", with "Alive at 11 years" above it, though nobody had said where it spent them.

## The form

- **What shows first:** where it grew, how long it has stood there (in years, optional), then two boxes: "What do you do that the habitat's figures would not suggest?" and "What went wrong, or what did you lose?" Either box is enough. A loss is asked in the past tense: "What did you do", "How long had it stood there?"
- **What the site cannot post without** stays in sight above the way on to Post: where it grew; the hemisphere; from memory, "Still alive", since unticking it makes a loss report. The name to sign with is asked once, on the next step. Consent and the licence are on the preview, above "Post the report", as before. The button that opens the preview now says "Preview, then post".
- **One fold holds the rest,** closed at first: "Add figures (optional): how you water, light, coldest night, pot and mix, a photograph". "Light" is left out where the form has no field for it (from memory, indoors), and a loss's names the cause first. No field is lost.
- **From a plant's record** the fold opens by itself, since the record has filled something in it. So does a kept draft's, or a report's being changed. The grower may close it.
- **A field refused inside the closed fold** opens it and takes the focus: the browser's own refusals (a number past its limit) as well as the form's.
- **A report with nothing in it** (no box, no figure) is refused on the form: "Write in either box, or add a figure". Until now it could be posted.

Measured from the top of the page to the bottom of each, in screens:

| | first box, before | first box, now | the button, before | the button, now | fields showing |
|---|---|---|---|---|---|
| From memory, 390 by 844 | 3.04 | 0.83 | 3.48 | 1.41 | 55, now 8 |
| From memory, 1280 by 800 | 2.45 | 0.74 | 2.88 | 1.31 | 55, now 8 |
| From a record, 390 by 844 | 2.28 | 0.80 | 2.56 | 3.10 | 33, now 35 |
| From a record, 1280 by 800 | 1.96 | 0.69 | 2.22 | 2.61 | 33, now 35 |

From a record the button stands lower than before while the fold is open, and it is open because the record filled something. Closing it brings the button up.

## How a report is stored

As one JSON document, as before, and no database is changed. Format 4 adds two optional fields: `wrong`, the second box, beside `words`, and `stoodMonths`. Reports of formats 1 to 3 are read and accepted as they were, whether stored, waiting or posted from a page still open. Their one text is shown under no question, since it was asked another. A form kept half-written before this round comes back, a loss's words in the second box. The second box is read for web addresses, email addresses and telephone numbers as the first is.

## The title

- **Answered:** "from seed, 11 years on a windowsill".
- **Not answered:** "acquired Sep 2015 · on a windowsill when written", each part only if known. A batch says "sown" or "started". A plant raised from seed says "acquired", where it said "Sown": its date is the day it was got, and a seedling may have been bought. A lost plant is not "now" anywhere.
- **The chip** says "Alive when written" or "Lost". The years held are a fact in the line below: "held 11 years when written", "lost after 2 years".
- The same words are in the page's title, the shared description, the copied text, the front page's card, the desk and My reports.

/about/how, the posting terms and /growers' "What a report holds" say all this as it is now.

The words a report is chosen from (settings, water, sun, causes) are their own small module, `report-terms.ts`. The species page draws cards and never checks a report, so it no longer loads the checks; with them its first download went over its ceiling.

## Left

- The record could sometimes say how long a plant has stood in its space, from its Moved lines. The form asks instead, as Design ruled, and does not suggest an answer.
- If this round is put back after a format 4 report is posted, the older code shows its first box and not its second; the stored report keeps both.

## The reviewer's reply 106 (25 December 2026): the words go in, with four changes

- A title says "on a windowsill when written", not "now": it is read years later.
- On a report from a record, the facts say "how long it stood there: their own answer", on the card and in the copied text, since those years are not from the record.
- /about/posting says apart what is said from a record and what from memory.
- The form asks "Which is right?" beside the box where the years in the place are more than a year longer than the years held (`src/lib/growers/stood.ts`). It changes neither. A grower whose plant stood in a place before it was theirs leaves the box empty.

## For /changes

- Writing a grower's report is shorter: where it grew, how long it has stood there, and two questions. Either answer is enough, and the figures are optional, in one fold.
- A report's title no longer sets the years a plant was held beside where it stands today. It joins the two only where the grower says how long it stood there.

## Tests

`tests/unit/r406a-two-boxes.test.ts` (fifteen) and `tests/e2e/r406b-short-form.spec.ts` (six, one on a phone too). On a0e3518d, read from its code and not run there: each file's header says which fail. Changed with the words and the fold: r139a, r141a, r161b, r162b, r173a and r187a (unit); r141b, r142b, r172b, r173b, r189b, r256b, r260b-months and the list of folds r69p presses (browser).
