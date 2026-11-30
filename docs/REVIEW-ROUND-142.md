# Round 142: writing and posting a grower's report (GROWERS round 38, with round 39's loss form)

The growers' hand-off, its round 38, built in the clone on 29 November 2026 on rounds 138 to 141. The form works on the
e2e server, which has an editor's secret of its own; on the live site it says reports are not being taken yet until the
owner sets his, after round 143.

## Done

- **The form** (`src/lib/growers/ReportForm.svelte`), one screen, from a plant (`/plants/<id>/report`, from the plant's
  menu, "Write a grower's report"), a batch (`/propagation/<id>/report`, a link on the batch's page) or memory
  (`/growers/write?species=<slug>`), and from the species page's "Write a report on your plant": one plant opens its
  form, several ask which, none offers "Add it to my plants first" and "Write from memory".
  - **From your record, as chips,** each read by round 139's rules: how raised, since, the batch's count, the setting,
    light, watered (the median, from three gaps), dry months, the space's floor, the coldest night come through,
    flowered. A tap leaves one out (struck through, "+" to put it back) and it is absent from the document; a chip the
    record cannot fill is dashed with a plus and opens the page to record it.
  - **The medium,** round 138's group, written to the plant when the report is posted.
  - **One box,** its prompt the hand-off's three questions, 1,500 characters, the count shown from 200 left.
  - **One photograph,** the plant's latest or its first, drawn again on this device at 1,600 px so nothing of where it
    was taken goes with it, with an optional caption.
  - **The foot:** "Signed name · setting, hemisphere · open to reuse with credit", with Change. The hemisphere from the
    reader's site or a space's position, else asked once on the form. "Preview", and "Nothing leaves this device until
    you post it on the next screen."
- **The first time:** before the first preview, one sheet asks the name signed with (2 to 40 characters) and says what the
  key is: made on this device, in the backup, synced, and if the collection is lost with no backup the reports stay and
  can no longer be changed. Nothing else is asked.
- **The preview:** the card exactly as the species page draws it (`ReportCard`), "Everything that is posted", "Never
  posted" read from round 139's never-list, "By posting you say this is your own experience with your own plant, and
  that anyone may reuse it with credit.", "Post the report", "Save a copy instead" (the same document as a file), and for
  a first report that the editor reads it first.
- **After posting:** what happens now (only you can see it; once read it appears; after your first, later ones appear at
  once; a photograph is always looked at first), "See it on the species page", back to the plant. The plant's and
  batch's pages say the report's state in words (`PlantReportLine`), with "Change it" (the same draft, so the same
  address) and "Withdraw it"; an editor's act shows the next time the page is opened, and nothing is sent.
- **Without a connection,** or with posting closed, the post says so and the report stays as it is; nothing is posted later
  by itself.
- **From memory:** the setting, how raised, since and how long, picked by hand; the basis "memory" on its face; nothing
  written to any plant.
- **After a loss** (round 39's form, ready for its offer in round 143): `?kind=loss`, or a dead plant or failed batch, opens
  the loss form: "Write up what happened?", the death recorded first ("Recorded: died …"), "What you think killed it"
  (Rot, Pests, Cold, Heat, Too dry, Not sure, Other…), chosen only where the death line's cause is exactly one of them,
  and "What happened".
- The draft's id and the report's address are kept with the plant, as a setting record `report-<id>`.
- The Worker reads an optional `GROWERS_PER_ADDRESS` (new growers an address a day; five without it): the e2e server
  posts every test's growers from one address.

## Calls made, said so they can be reversed

- **The climate line is left out of a report for now:** reading the grower's site's Köppen class and zone means a request
  with the site's position, and the hand-off says the reader's conditions go nowhere; a later round can add it from the
  site's tiles where the app has already read them.
- **A dashed chip opens the plant's page** (or its space's) rather than a form of its own.

## Tests

- r142b (browser, 2): a report from a plant's record: the chips (watered every 10 days from five waterings, the floor, a
  dashed cold night, from seed), the floor left out and absent from the document, the medium set, the hemisphere asked
  once, the first-time sheet, the preview's card and the never-list, posting ("It is with the editor"), the medium on the
  plant afterwards, the plant's page saying it waits, accepted at the desk and on the species page; a report from memory,
  the chips by hand, "From memory" on its face, posted. FAILED on ab59c84.

## Gate and deploy

With round 141's: see docs/REVIEW-ROUND-141.md, "Gate and deploy".
