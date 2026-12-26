# Round 411: the growers' reports, before the first is posted (26 December 2026)

Two outside reviews of Round 409. No report has been posted, so what a report asks and holds could still change. Format 5 of the report (`src/lib/growers/report.ts`); formats 1 to 4 are still read.

## Asked, found, changed

1. **A setting that moves with the seasons.** No setting said "in for the winter, out for the summer". Added `seasons`, "indoors in winter, outside in summer", wherever a setting is read. It may carry the sun, said "in summer". Its title has no "when written", since it is a routine. The form asks how long it has been grown so.
   - *With a reader's own conditions* it counts half a point, whether theirs is indoors or outside, under a setting on the same side (1) and the same setting (2): it shares that part of the year alone. The reason says which: "indoors too, in winter".
   - It is never read from a record. The app holds one space at a time, and a move out in May does not say a move in each October.
2. **Water and light in words.** /growers promised both, and the form had only a rain or tap choice and a sun choice that a windowsill never saw. Two boxes, first in the fold, 200 characters each: on the allow-list, the card, a copy, the desk and the preview's list, and read for a web address, an email address or a phone number as the other words are.
3. **From a plant's record the fold stays closed.** It opened whenever the record filled anything, which was always. One line says what the report holds. It opens by itself only on what the grower typed or chose in it.
4. **"From their record" is earned.** Cause: any acquired date made a record, and the acquisition was itself a line of the log. Now a log is lines on two different days or more, the acquisition not counted (`logEarns`). With less the report is from memory, carries no counts, and says "acquired May 2015, by their own record" (`entry`). The server refuses a format 5 report from the record with fewer than two lines. The card's line leads with the counts, and its span follows. The chip with nothing after its colon says how many dated lines.
5. **The form's words.** The heading from memory names the plant. With no habitat climate the first box asks "How do you grow it, and what happened?" and the card shows that question (`asked`). "Preview". A nickname will do.
6. **The preview.** Cause of "You" and "Signed null": the collection gave the grower's record only once a key was made, and the key is made at the first post. `growerName` reads the name before. The preview gives the name, the date and the licence together; the date is the day in UTC, as on every published card, and says the grower's own day where the two differ. An accepted grower's new name is said to wait, as it does.
7. **Order.** `record` in `sort.ts`: from a record, then the longest held, then the newest. A species page's default until the reader's conditions are read, and the tie-break after; a choice on /growers/reports; and the front page's one card, chosen so among the newest eight that qualify under round 271's rule.
8. **Counts.** From the third grower, after the reports, with no middle. Each coldest night is listed with its setting and what covered the plant, which the form now asks where a cold night is given.
9. **One report alone** says that another grower may do the opposite.
10. **The card in the species page** gives up to three reports, a line each, worked out by the server. With none on the plant and some on its genus, it links to those.
11. **"their own reports"** goes to that plant's section.
12. **Two reasons more** to take a report down, in one list (`down-reasons.ts`) that the server, the desk and the terms read. The preview and the terms say that one person reads first reports by hand, and that there is no set time.
13. **"Recognised"** is now "Known to the editor". The code's names stay, and so do older entries of /changes.
14. **After posting from memory** the page points to My reports: there is no plant's page.
15. **The front page's headline** is three links. Once reports exist, their count is a link in the line under the search box, in the place of "No grower's report is published yet."

## Left, and how each could be done

- **A report that answers another.** An optional `answers`, a report's address, format 6's. The server would take it only for a live report on the same species' page. The card would say "answers Ana's report ›", and the answered one would count its answers. A withdrawn report's address already stands, so no link breaks. It is a link and not a thread: no notice, no reply box.
- **Filters by outcome and time held.** On /growers/reports, `?state=lost|alive` and `?held=1|5|10` (years or more), read from the cards as `?sort=record` already is. On a species page, the "Losses only" button could become a choice of three. Worth it from about ten reports on one plant.

## Tests

`tests/unit/r411a-growers-first-reports.test.ts`, `tests/e2e/r411b-first-reports.spec.ts`.
Moved to the new words and values: r102b, r139a, r141a, r161b, r172a, r173a, r187a, r193a, and in the browser r141b, r142b, r173b, r187b, r189b, r406b.

The species page's first download is 288 kB, of 290.

## For /changes

The entry of round 411 in `src/lib/changes/rounds.ts`.

Live since 08:17 UTC on 26 December 2026 (3:17 am Eastern), rounds 410 to 412 together: main 786dfb04, version 917c23a0-a006-4e4e-8f06-07efe1baf96a, live check 27 of 27, corpus unchanged.
