# Round 424: growers' reports, easier to write and to read (27 December 2026)

From the fourth outside reviews, on the owner's yes. On round 422's branch. The format of a posted report does not change.

1. **The box for a report from memory** finds the plant as its name is typed, an everyday name too. Enter goes on only where one species is meant. A plant's own number is never sent. The way in has one name everywhere,
   "Write from memory". Until this round it said that no species page had an everyday name, which was not so.
2. **The order.** Each grower's first report before anyone's second, by name; then those from a record, then those with words, then the longest held. The time the plant stood there counts, which the order had not read.
   The whole list opens in the order it was pressed in.
3. **"From their record"** is not earned by the last watering or repotting an imported sheet brought, and the form says why. Reports already posted keep their basis.
4. **The form** asks first how you grow it, and what happened, on every plant, and asks one length of time and one date where it asked three.
5. **The counts** draw a figure only where two growers give it, with one line for the rest.
6. **One report alone** in the card near the top is said to be one grower's account.
7. **The writer is told**, on My plants and Growers, when a report is up or needs a line more or a correction. It asks the server once a visit, and only on a device that has posted a report. What was said is kept with the
   collection (`reports-seen`). A report taken down for a reason its author cannot answer is said on My reports alone.
8. A coldest night typed as 6 is shown as 6 °C, and 20 °F stays 20 °F (it came back as 19.9).

/about/privacy said that no other page than a species' own asks for a writer's reports. My reports, the plant's page and the form did already. It names each now.

After the reviewer's reply 127 and Design's reply 30, before it went live:

- No part of a count is one grower's: "on a windowsill 1", a lone cause, a lone first day and one grower's losses counted apart are gone from the counts. They stand in the reports.
- "20 years, the longest of 3", "1 plant lost" (a batch is said as a batch), "for a plant you grow or grew".
- The plants found stand straight under the box, and the button after them.
- The line of news moved the list under it when the answer came. My plants now draws it from the start for a report with the editor, and the answer changes its words, not its height. On Growers it is news alone, as it was:
  that page is drawn before the collection opens, so a line kept there would itself move it (52 to 76 px, measured).
- For later, with Design: where a report is of a lost plant, one of the card's three lines is the newest of those.

GitHub's first full pass, on c61f8e15, failed on two tests. One read "Jul there" as part of a figure. The other counts the files kept for offline use: 6 more, all the collection's own, and its ceiling is 312.

Tests: `tests/unit/r424a-growers-writers.test.ts` and `tests/e2e/r424b-growers-writers.spec.ts`, in Chromium, WebKit and Firefox. On round 421's code every browser test but one fails; the one says that a device that never
posted asks nothing.
