# Round 401: the reviewer's reply 104 and Design's reply 20 (25 December 2026)

The reviewer read rounds 398 to 400 on the live site: none of the four rules is wrong, and five small things were asked for. Design answered on the import's box.

- **The undo of an update lasts a day.** It ended when the import's page was left, though an update overwrites what the grower wrote. My plants offers it for a day, as it does an import's: asked once, every value back, a plant edited since left as it is and named. What the plants held before is kept in the collection's own store (the `lastUpdate` record), encrypted where the collection is, wiped with it, and never synced or in a backup; the mark beside it in the browser's settings holds a moment and a count, no plant. Only the fields the update changed are kept. Past the day both go.
- **/about/formats describes the update in full:** matched by number, under the same accepted name; a blank clears nothing; what is never changed; a number given twice is refused.
- **Quotations about a genus that ended in "...":** 140 of 8,168. 107 were read on 8 November by a reader that stopped at a line break ("endemic to Southern Africa" / "(Mozambique, ...)"). Most of the rest stopped on the heading of a list. All are read once more. A last sentence that only announces a list is left off, and one that is whole without it ends with a full stop. Tried on the 140 articles: 99 now end on a whole sentence. The other 40 or so do not end one in the article either, and keep the "...".
- **/about/how, `quote-about`,** has round 400's two additions and the two above.
- **A low the page gives no zone for has no rank.** Copiapoa cinerea's card said "milder than 78 in 100 species" under "Reads warm". Where the weather cell is part sea, or the records are fewer than 12, the cold figure is neither ranked nor counted among the ranked, and the words are "species with a habitat zone here". The other five figures are ranked as before.
- **Kew's threshold.** "Threatened" can stand beside 45%. The authors' text (the bioRxiv version of the paper, its section on uncertainty) gives the model's threshold as 0.433, and the file agrees: of its 328,516 predictions every "threatened" is above 0.4330 and every "not threatened" below it. 20,699 of them are "threatened" under one half. /about/how says so.
- **/changes** says about 700 species gained cold figures in round 398, 655 of them a zone.
- **The import's box (Design):** it stays above the new plants. It says nothing changes until Update is pressed, and that the new plants below are added separately. Each button names its own count, under what it acts on. The box is not drawn for a sheet that names none of the grower's plants, so a first import never meets it.

Found on the way: the line for an import on My plants could be drawn a moment after the list; both lines are drawn with it now.

## Tests

`tests/unit/r401a-reply-104.test.ts` (seven) and `tests/e2e/r401b-update-undo.spec.ts` (two, on a phone too); `r361a` and `r399b` read the new words. On ccff912b, read from its code and not run there: each new test fails.

## Live

Main 4bdf79f7, version ffdb5341-e916-45b2-8f37-54e8bf77408e, 25 December 2026, 13:12 UTC; a strict pass with no retry; live check 27 of 27. The pages at 13:08 UTC, corpus 14cacb6442dd2df5: 139 genera read again, 99 quotations on a whole sentence and 40 still cut; no other genus and no species page changed; 44,010 species ranked for cold (52,644 before), the number that show a zone.
