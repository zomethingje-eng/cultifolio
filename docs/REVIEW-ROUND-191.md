# Round 191: after posting, and finding the growers' side

Built on track A on 4 December 2026, on track-a at e231f7e (main 91563a7 with batch 6, round 181 and round 183), with
rounds 185, 187 and 189 beside it, from the review hand-off's round 65 (batch 8), its third part: after posting and
finding the growers' side (findings 65.11, 65.12, 65.17, 65.18, 65.19, 65.21, 65.22, 65.27 and 65.28). Round 187 was the
report's content, 189 writing one; 193 is the desk.

## What was done

1. **My reports (65.12).** `/growers/mine` lists every report this device's grower key has posted, read from the server
   with the key's token: its title, its state in words ("Waits for the editor; only you can see it", "On the species
   page", "Taken down by the editor: <reason>", "Withdrawn by you"), the days posted and changed, "from memory" where it is,
   the name it is signed with, Change it and Withdraw (pressed twice). Change it opens the plant's or batch's report
   where this device holds the record, and a report from memory by its draft. A report from memory is now kept with the
   collection as a setting record, `report-mem-<draft>` (its draft id, its address, its kind and its species), so it
   syncs and is in the backup, as a plant's report's record is; it had been kept nowhere, so its author could neither
   change nor withdraw it, which the posting terms said they could. Reached from /growers and from Settings ("My
   reports") once the device holds a key; with none it says why there are none; never indexed. Opened from My reports,
   the memory form comes back as posted (its setting, units, medium, words), and a later post replaces it.
2. **/growers says how to write one (65.11, 65.18, 65.21).** "Write a report" at the top: the reader's own plants,
   read on the device, each with its Write a report link; a species typed for a report from memory, matched to a page
   by the site's own name lookup or answered "No species page has this name" with a search link. Below it the newest live
   report, a real one, as the picture of what a report is (rules 3 and 7: never a made-up sample; nothing while there
   is none). The empty states of /growers, /growers/reports and /guides each end with the next step in the app's words.
   /guides says what a guide is, that the editor adds it signed by its grower, and that a text published elsewhere is
   republished only with its rights holder's written leave.
3. **The all-reports page (65.19).** Paged at 50 (`?page=`, Previous and Next); newest and oldest read only the
   objects of the page's own reports, Most helpful and a genus still every card, to order or to name the genus. A species
   whose object does not answer is counted and said above the list ("Reports on 2 species could not be read just now");
   when none answers, "The reports could not be read just now", never "No reports yet" (rule 2). Each render is counted
   under the `render` limit, as the browse pages are (`countRender`).
4. **Genus and family pages (65.17).** A genus page, once drawn, asks `/api/growers/genus` and says "3 growers' reports
   on 2 species of Copiapoa ›" to /growers/reports?genus=, naming each species with its count; its guide with the
   author. A family page names its guide. Nothing at all where there is none, as the front page does. A count only and
   a link: no report's figures summed across species (rule 7).
5. **Recognised (65.22).** On a card the badge is a link to the sentence on the grower's page that says whose judgment
   it is (`#recognised`), so a touch screen reaches the explanation the tooltip held.
6. **A guide's source (65.27).** The head takes `source:` ("first published in <where>, <year>", 200 characters at
   most), drawn on the guide's page ("First published in …; republished here with the rights holder's leave."); guides/README.md says it is only for a text republished with its rights
   holder's written leave, recorded in the commit (rules 1, 4 and 6).
7. **Copy as text, and the shared picture (65.28).** A report's page has "Copy as text": the title, the facts, the
   words, "© name, CC BY 4.0 · posted <day>, updated <day> · Cultifolio" and its address, to paste into a forum (rule 4:
   the credit goes with it). Where the clipboard refuses, the text is shown to select. A live report with a photograph
   gives it as the sharing picture (`og:image`).

## Rule 5: the about pages' sentences this round made untrue

`/about/how` (r85a's visible words unchanged at 7,249: both are in the folded rules of From growers):

- "A grower changes or withdraws a report from the plant's page; its address then says withdrawn." became "A grower
  changes or withdraws a report from the plant's page, or from My reports; its address then says withdrawn."
- "A species page shows the most exact guide that covers it." became "A species page shows the most exact guide that
  covers it, and a genus or family page its own; a guide may name the source it draws on."

`/about/posting`: "**You may change or withdraw it** from the plant's page, on any device that holds your collection."
became "**You may change or withdraw it** from the plant's page, or from My reports (a report written from memory has no
plant), on any device that holds your collection." The rest of the item is unchanged.

## Pushed back, or left

- **Growers in the More menu and a line on the front page (65.11).** The menu and the layout are track B's (the
  hand-off's round 72 carries the menu); not built here.
- **Mark in a genus page's species list which species have a report (65.17).** Not built: the list is the browse
  table, drawn from the index on the server, and the reports come from the growers' server after the page is drawn.
  The line names the species instead, each linked to its From growers.
- **How to offer a guide (65.27).** /guides says how a guide comes to be and does not yet say how to offer one: that
  needs a way to reach the editor, which the site does not publish. The owner's to decide (below). The interview form
  ("as told to the editor") is also his, as the finding says.
- **"Marked helpful 6 times" on the plant's own page (65.28).** Not built: it would ask the server about each plant's
  report on every visit to a plant's page, for a count the report's own page already shows.
- **The Helpful total beside a name (65.22).** Kept as the owner set it in round 149; not re-argued.
- **A genus page's filters for sowings and losses, and a print layout (65.28).** Left: the all-reports page takes
  ?genus= and ?species= already; the filters and the print sheet are a society's page, which waits for the first reports.
- **After an import, list the long-held plants whose species have no report (round 189's note).** Not built: it would
  ask the server about every species of a large import at once. /growers lists the reader's own plants instead.

## For the owner

- **How a grower offers a guide.** A contact address, a form, or "ask the editor in person": the site publishes none
  today, so /guides says only how a guide comes to be. One sentence once he chooses.
- **The interview form for growers who will not write ("as told to the editor").** His rule that no text about a
  species is written by hand for its page; 65.27 asks for his ruling.
- **A feed of a genus's new reports, and a label's QR to a live report.** Settled earlier as his; unchanged.

## Tests

- `tests/unit/r191a-after-posting.test.ts`: the lists paged at 50 and `?page=` read as a whole number; the all-reports
  page reads only its page's objects, is counted under the render limit, counts the species not read and says none
  answered; a report copied as text carries the name, the licence, the days, the words and the address; a guide's
  `source` taken at 200 characters at most, shown and documented; a memory report kept with the collection and My
  reports reached from /growers and Settings. On 91563a7 + e231f7e: FAILED, each. 10 of 10.
- `tests/e2e/r191b-after-posting.spec.ts`: /growers lists the reader's plant with its report link, says a name not found
  and opens the memory form for one found; My reports with no key says why and is not indexed; a report from memory
  posted is listed "from memory" and Change it opens it as posted; Settings reaches My reports; a report's page copies
  it as text with its credit and address; the genus API counts it on its species; the genus page's line names the
  species (from a stubbed answer: the test corpus's one genus with a page is Copiapoa, whose reports r161a 1 clears, and
  a first version posting there made r161a 1 fail when the two ran at once); /guides' empty state. 2 and 3 post, on
  Hesperocyparis lusitanica, to the growers' server and run in Chromium only. On 91563a7 + e231f7e: FAILED, each. 3 of 3 first time in Chromium.
- Run alone: the unit tests that read the changed files (27 files, 201 tests); the browser tests that open /growers,
  the genus and family pages, /guides and the report pages, in Chromium and phone (29 files, 187 passed; r169c 1 failed,
  round 189's, below in its record, fixed and passed after). svelte-check 0 errors. The gate
  waits for the coordinator's slot.
