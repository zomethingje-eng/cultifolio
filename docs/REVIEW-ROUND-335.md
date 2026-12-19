# Round 335: a download's request names every key a page reads

18 December 2026. This is the reviewer's reply 48, part 4, passed on by the coordinator. The round is built on main 463f080c, branch round-335.

No request is made, and nothing is sent to GBIF. The round changes the request's script and adds its test.

## What was wrong

A page reads GBIF's records under its own key and under the other keys the build's key files give it:
- scripts/extra-keys.txt;
- scripts/extra-keys-kew.txt;
- scripts/extra-keys-infra.txt;
- the merges of scripts/merged-pages.txt;
- the hand list's keys.

The download's request (scripts/bulk-fetch.ts, `keysFor`) asked for the list's own keys. For the pages with no GBIF key it also asked for extra-keys-kew.txt. It asked for no other key file.

So a page whose own key was in the download, but whose second key was not, had records that an offline run cannot read, and an offline fill left the whole page out. *Pinus sabiniana* is the example:
- Its key 5285255 is in the download of 21 October 2026 (doi:10.15468/dl.hbdw64), with 6,373 records.
- extra-keys.txt, made the same day, gives it 7564817 ("Pinus sabiniana Douglas"), which the request did not name.
- The page read that key's 67 records from GBIF's search on 18 November.
- The ground fill of 17 December left the page "not derived".

879 pages were left so (cause B in the coordinator's report of 18 December).

## What changed

- **scripts/read-keys.ts (new).** `readKeyLines` reads the build's key lines from the same files, by the same names:
  - the three key files, the infra file's lines with a holder and a page, as the build reads them;
  - the keys of the merges;
  - the hand list's keys.

  `requestReadKeys` takes each key a line gives a page on the list, by the page's GBIF key or, for a page with no key, its id.
- **scripts/key-files.ts (new).** The names of the three key files and the merges file, one constant each. scripts/build-dossiers.ts takes its defaults from them (`--extra-keys`, `--kew-extra-keys`, `--infra-keys` and the merges), and read-keys.ts reads the same, so the build and a request cannot name different files.
- **tests/unit/r78i-merges.test.ts.** It held the merges file's name by reading the build's source; it now holds the constant, and its ceiling in r85q's fixture falls from 2 to 1.
- **scripts/bulk-fetch.ts.** `keysFor`'s list branch is now `listRequest` (scripts/read-keys.ts), which asks for the list's keys and every key `requestReadKeys` gives. It writes each into bulk/keys.json as "<page> reads <GBIF's name>", so a build knows the download holds them. This takes the place of the Kew-synonymy keys alone, which are among them. Its line says how many other keys and pages.
- **tests/unit/r78m-list-build.test.ts.** Its order check (the list's keys before any name is matched) now finds `listRequest(text)` before `matchName` in bulk-fetch.ts, and the list parsed before `downloadKeysOf` in read-keys.ts. Its first push was refused by the hook on this test, which read the old lines.
- **tests/unit/r79m-kew-keys.test.ts.** It held two lines of bulk-fetch.ts's source; both are gone. It now holds, from `listRequest`'s keys on the real list, that every key of extra-keys-kew.txt is among those asked. Its ceiling in tests/unit/fixtures/r85q-source-text.json falls from 12 to 10.

On the list as it stands (scripts/species-list.txt, 48,375 pages):
- The request asked for 47,954 keys before this round.
- It now asks for 50,495: 2,541 more keys, on the 3,343 pages that read another key.

That is an offline count of the request's keys. No count of their records was asked for.

## The test: r335a

1. On made-up lines, the rule:
   - a keyed page's second key is asked;
   - a keyless page's keys are asked;
   - a page off the list is not asked;
   - the names written into keys.json are each page's.

   Without the line, only the page's own key is asked.
**The assertion that holds the reviewer's reply 48, part 4, is r335a 1b.** keysFor's list branch is `listRequest`
(scripts/read-keys.ts), because bulk-fetch.ts runs when imported and keysFor writes into bulk/. On a list of two pages
in the list's own format, `listRequest(...).all`, the keys keysFor asks for, holds Pinus sabiniana's 5285255 and its
second key 7564817 by name. With the line of extra-keys.txt that gives it taken away, it does not.

2. The lines are the build's. Read from made-up files:
   - the three key files;
   - an infra line with no holder, left out;
   - a merge;
   - a hand key.
3. On the site's own files, every key a line gives a page of scripts/species-list.txt or scripts/species-added.txt is asked. *Pinus sabiniana*'s 7564817 is among them.

4. The names the request reads are scripts/key-files.ts's, and each is a file of the site. The build's defaults are the
   same constants, so the two cannot name different files. No test reads the build's source to hold it: the house rule
   on source-text tests (r85q, A23) allows no new one, and a first version of r335a with four such checks failed it.

Is a key a page reads missing from the key files? It was checked offline against the corpus on the PC: 3,343 of the 73,372 pages read another key. Three of those keys are in no key file, and the build adds them itself (two merges and one hand key). The request asks for all three.

## Left for the download's plan

`keysFor` reads the one list file it is given. The pages added by the daily runs since 19 October are in scripts/species-added.txt, and r335a 4 covers them. The plan for the next request should say how the two files are given to it, as one list or the request made from both. This round does not change which files a request is made from.

## Index stamp

scripts/bulk-fetch.ts and scripts/read-keys.ts are at the top of scripts/, so the next `--index` asked for is written again, not skipped. Nothing the index, its products or the manifest hold changes.

## Offline install

No file added: no app file is changed.

## The first gate

Pushed as db0727a7 on 18 December 2026 at 23:37 UTC (6:37 pm Eastern). The GitHub gate (run 50411786350) was not a strict pass: every job passed but phone-webkit 1/2, where r273b 2 (the search sheet on /browse) timed out on its first try at 23:42 UTC and passed on its retry. Round 335 changes no page. The cause, found on the PC on 19 December (docs/GATE-FAILURES.md's row): when the sheet opens, WebKit scrolls the page 48 px to the focused field 25 to 225 ms after the field takes the cursor, a fault in the sheet on main that round 337 mends. The gate's own failure, a second tap that opened no sheet, never appeared in a logged run: it is likely the same scroll (the tap landing where the magnifier was) but that is not shown, so the next sighting is read against it. This round is gated again as it stands, with this section and that row as its only change.

## Round 337's brief

Round 337 comes after the list cards round (324 to 326). What it mends: on a phone in WebKit, opening the top bar's search sheet on /browse scrolls the page under it. Round 273 made `openBarSearch` (src/routes/+layout.svelte) focus the field with `preventScroll`, which holds the page in the first frames; WebKit then scrolls to the focused field anyway, later.

The figures, on db0727a7's build on the PC, phone-webkit, 19 December 2026:
- r273b 2 at two workers: 20 of 20 passed.
- r273b 2 at six WebKit workers: 14 of 60 failed, 13 with the page at 252 px when the sheet opened (the test scrolls to 300), 1 with the first tap opening no sheet.
- A probe of r273b 2's steps logging the page from its start (an init script: clicks, focus, scrolls, the body's size, the sheet's class): 60 runs at six workers, 5 failed, all with the page at 252. In each: the tap reaches the magnifier and is prevented, the sheet takes `open`, the field takes the cursor at 300 px, and the page scrolls to 252 (48 px) 25, 32, 63, 123 and 225 ms after the focus. The page's height is 2,084 px throughout, so nothing drawn late moved it.
- A probe with one more page command between the page's readiness and the scroll passed 60 of 60: the timing matters.

What done looks like: its own test fails on main (the page's place, read for a while after the sheet opens, not only at once, in phone-webkit at six workers), and passes after the mend, which holds the reader's place when the sheet opens; r273b 2 is not changed to wait it out. If the gate's dropped second tap is seen again, it is read against this.

## Checks

On 18 December 2026, each file run alone, no lease, nothing else running:
- r335a: 5 of 5.
- r78i: 44 of 44.
- r100b: 5 of 5.
- r79k-list-route: 5 of 5.
- r85q (the source-text ceilings): 6 of 6.
- r78m: 6 of 6. r79d-gbif-requests: 10 of 10.
- r79m: 17 of 17.
- r79d-gbif-requests: 10 of 10.
- r79d-gbif-forms: 20 of 20.
- r79d-full-plan: 4 of 4.
- r62q: 91 of 91.
- r72b: 21 of 21.
- r78m: 6 of 6.
- r80x: 24 of 24.

Not yet run: svelte-check, the unit suite and the house rules, which run under the lease before the push.
