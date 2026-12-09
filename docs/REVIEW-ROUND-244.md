# Round 244: the growers' private side (9 December 2026)

The second review's findings on the private side of posting, seven, read against the code on 9 December by a reading
that changed nothing: five held as written, one in part, one as a sync race. Each fix has a test that failed on 3d019d84.

## What was wrong, and what changed

1. **A slip corrected with its photograph kept was refused.** The editor's "a slip, please correct" sends a report back
   to its author, and the form says "Posting replaces it at the same address". It did not: a report down for any reason
   was posted again as a new report, so the kept photograph had nothing to keep ("no-photo", a 400) and the slip stayed
   down beside the new one. Now a slip corrected under its draft replaces it at the same address, waits to be read, and
   keeps its photograph (taking down keeps the photograph's object; only a withdrawal deletes it). It takes back a place
   under the reports' ceiling, as a restore does. A report taken down for any other reason, posted again, is a new
   report, as before. (`post` in src/lib/server/growers-do.ts.)
2. **A refused name came back with every post.** Every post carries the device's name, so a name the editor refused was
   held again by the grower's next post, and the desk read it again each time. The registry now keeps the last name
   refused and passes it over; a name chosen anew is held as before. My reports says the name the server holds, a new
   one waiting for the editor, or the one refused (it said the device's name, as if in effect). The reading's other
   claim, that a held name is never posted, did not hold: every post sends it.
3. **Reports from memory shared one kept form per species.** Opening "change B" brought back A's words and draft, and
   posting it, or a "new" report, replaced A. Each report from memory now keeps its form under its own draft, and a new
   one under the species' "new". The one form per species kept before this round goes once to the report it was for
   (its draft), or to a new report when its draft is no report posted from this device, and is then cleared.
4. **A report moved to another genus dropped out of that genus's count.** The genus's key was written only by a first
   post, and the genus count reads those keys plus the list of older reports made once; a report moved to a species of
   another genus after that list was made was in neither. The key is now written on every post. The old genus's key
   stays and counts nowhere: the genus route keeps only species of the genus asked.
5. **Two devices could each make a grower's key.** A device that syncs now runs sync before making its first key and
   uses one another device made. Not reached, the key is made as before; two first posts at the same moment can still
   make two (the merge of two keys is left as it is).
6. **The desk stuck busy after a network error.** Every act set the desk busy and only its list caught a failed fetch:
   pressed offline, the buttons stayed disabled until a reload, and nothing was said. The desk's request now answers no
   connection as a refusal ("No connection: not done."), and a photograph that could not be read says so.
7. **A post the server wrote could be told to the grower as not posted.** The registry and the report's document are
   written before the species card is redrawn; a card that failed gave a 500 for a report already posted, perhaps live.
   The server now logs a card not redrawn and answers 200 (the card is drawn again by the report's next change or desk
   act). And the form, given no answer or a 5xx, reads the grower's reports: found under this draft, it was posted and is
   said so; not found, it is said as not known, never as not posted. Posting again replaces it, never adds a second.

## Tests

- tests/unit/r244a-growers-private.test.ts (new): 1, 2, 4 and 7 against the registry and the post handler. On
  3d019d84 all four FAILED ("no-photo" and a new address; the refused name held again, a second "rename-held"; the moved
  report not in its new genus; the post threw after the report was written).
- tests/unit/r193a-the-desk.test.ts 4: a report taken down for another reason, posted again, is still a new report; a
  slip corrected replaces it at the same address (FAILED on 3d019d84).
- tests/e2e/r244b-growers-private.spec.ts (new, Chromium: it posts to the growers' server every engine's run shares):
  1, Accept pressed with no connection says so and the desk works again; 3, a change of a report from memory left
  unposted stays its own, and a new report on the species is a second.

## The gates (rounds 244 and 245 together)

- Before: the unit suite whole, svelte-check 0 errors, and the changed specs in five engines with no retry (53 passed;
  r245a 1 skipped where a device has hover). The four new browser tests run on 3d019d84's app code: all four FAILED.
- Gate a stopped at its unit tests: r85u (A19) found an empty catch in the move of the old memory draft; it now says why.
- Gate b, 3,733 passed: r208b 1, 2 and 7 failed on both tries in every engine. The report form had loaded the sync
  engine by its own import, a second chunk loading the collection's code; it now reads `sync` from $lib/db/open. (Before
  that, a first try of the five-engine specs stopped at the bundle check: the sync pull, then in the growers' client,
  took /about/how over its 220 kB ceiling through the desk's link; it moved to the form.)
- Gate c, 9 December 2026: 3,742 passed, every test first time in every engine.
