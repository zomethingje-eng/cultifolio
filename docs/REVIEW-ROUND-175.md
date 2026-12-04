# Round 175: no plant has a watering rhythm its grower did not set

Built on track A on 3 December 2026, from the review hand-off's round 66 (batch 6; findings 66.1 to 66.3). Each
finding was read against the code first; all three held.

## What was done

1. **No rhythm until the grower sets one (66.2).** `DUE_DAYS = 21` is gone. `collection.rhythm(a)` is the plant's own
   rhythm, else its space's (along the space's path, as before), else none. A plant with none is never due, never "to
   look at" on that ground, and never in the "To look at" chip on My plants.
   - **Today lists such plants by the days since,** as a fact: a row in each space, "No watering rhythm set, longest
     since watered first; never counted as due", each plant with "watered 9 days ago" or "added 3 days ago"
     (`collection.noRhythm`). The row's chips wrap their words: at 320 px with 200% text the days since pushed /today 87
     px sideways (found by smoke-4's accessibility test, fixed in the same round).
   - **A row to look at says the rhythm in use and whose:** "watered 9 days ago · you set 7 days for this space" (mock 7).
     Its reason reads "Past its 21-day rhythm (set on the plant)" or "(Bench)"; "(the default)" is never said.
   - **"All caught up. Nothing is past a watering rhythm you set."**; "How Today decides" and the first weeks' line say
     Cultifolio sets no rhythm and how to set one.
   - **Told once, in plain words (rule 5 and 6).** A collection that relied on the default (a growing plant with no
     rhythm of its own or its space's, made before 4 December 2026, the day after this round was built) sees "No more 21 days." on Today once: what changed, why
     (no source gives that figure for any plant), and where to set a rhythm, with "Got it" (`cultifolio.rhythmTold`).
   - **The plant's and the space's forms** show "none set" where they showed "21 (the default)"; a space's facts say "no
     rhythm set".
2. **The calendar file only for rhythms the grower set.** A space or plant with no rhythm, or one that is not a whole
   number of days from 1 to 365, makes no event (it was written at 21). Today offers the file only while a rhythm is set,
   and says "A space or plant with no rhythm set has no event."
3. **A windowsill, a room or a shelf is indoors for the frost watch (66.1)** unless the grower says otherwise
   (`indoorAlong`: the space's own word first, then the nearest space above it that says; else a windowsill or room
   indoors, a shelf indoors unless it sits in a greenhouse, cold frame, garden or outdoor space). The frost bar's floors
   and the frost watch leave such a space out. The quick "New…" form says the answer already made: "Indoors: yes (a
   windowsill), so the frost watch leaves it out · change". A space's edit form says what "Inherit" would give.
4. **A bench inside a lit greenhouse is not "under lights" (66.3).** The lens counts light only where it is set on the
   space the plant is on or the nearest space below the greenhouse that sets it (`lampAtOf`): a greenhouse's or a
   windowsill's light figure no longer makes a bench "Under lights" or a "Your lamp" line. The lights view also keeps the
   held temperature where a floor is set (it dropped it).

## Rule 5: the about pages' sentences this round made untrue

Changed in the same commit, wording inside existing sentences only (the coordinator's ruling of 3 December 2026: track A
may fix a sentence its own code made untrue, or add one where a new behaviour must be stated; track B keeps the pages'
structure):

- `/about/formats`, the watering calendar: "It holds one all-day event per space, and per plant with its own rhythm"
  became "It holds one all-day event per space with a watering rhythm you set, and per plant with its own"; "A rhythm
  that is not a whole number of days from 1 to 365 (…) is written at the default of 21 days, and a plant's own at its
  space's." became "(…) makes no event, as a space or plant with no rhythm set makes none."
- `/about/how#today-spaces`, added: "A plant with no watering rhythm you set is never due; its space lists it by the days
  since it was watered." "Frost comes first when the watch has something to say" gained "…; a windowsill, room or shelf
  counts as indoors unless you say otherwise."
- `/about/how#lens-spaces`: "a room, shelf, bench or tray with its light and hours set, Under lights" became "… with its
  light and hours set on that space itself, Under lights"; `#lens-plant`: "with its light and hours set is under lights"
  became "with its light and hours set on itself is under lights".
- The key list gained `cultifolio.rhythmTold`: "that Today's note on the 21 days that are no longer set was read."

## Pushed back, or left

- **The hand-off's test "a Windowsill with a coldest temperature set raises no frost bar"** is proved in r175a on the
  layout's own filter over a windowsill's conditions, not in a browser: the bar's browser tests need a forecast mock
  and a site, and round 179 tests the bar's rule (`frost.outside`) directly.
- **Old tests that relied on the default** now set the rhythm the grower would set (`tests/e2e/helpers/rhythm.ts`,
  `rhythmForAll`, or a space's `waterDays`), so each still proves what it was written for: r61a, r62a, r62ba, r87s3,
  r87t3, smoke-3 (four tests) and smoke-4 (two).

## Tests

- `tests/unit/r175a-no-default-rhythm.test.ts`: a plant with no rhythm is not due and is listed by days since, longest
  first; a rhythm of 7 set on its space makes it due; the calendar with no rhythm holds no event, and a fractional one
  none; `indoorAlong` over a windowsill, a shelf in a greenhouse, an outdoor bed and a grower's own word; a windowsill's
  floor is left out of the frost bar's floors; `viewOfPath` and `lampAtOf` read a bench under a lit greenhouse as not lit.
- `tests/e2e/r175b-no-default-rhythm.spec.ts`: Today with two plants and no rhythm lists them in the no-rhythm row and
  offers no calendar; with 7 days set on the space both are to look at, "you set 7 days for this space", and the calendar
  is offered; a new windowsill says it is indoors as it is made.
- Moved: r62a-calendar and ui-words (no default), and the old tests above.
- Also moved, found by the gate: r85q 3's Today plants get the 7-day rhythm a grower would set, so they are due and
  Today still reads their sheets before it releases the footer; with no default they were not due and Today asked for
  nothing.

On ac7a199: r175a and r175b FAILED (every plant was due at 21 days; the calendar wrote 21-day events; no indoor word).
