# Round 343: the mapped-rock line counts the places it did not read

19 December 2026. The reviewer's replies 52 and 53 (the proposal of reply 51's figures): the rock line ends by counting
the places whose every record is rounded or withheld, so the line's counts add up to the page's places. Built on
c73c5249.

## What a reader sees

On a species page, "What it grows on" and "Lists asked for this page" draw the USGS and EGDI maps' rock line. It now
ends, in the words of reply 53, matched to the line's "N more of its places lie outside the cover":

> 313 more of its places were not read: their points are rounded or withheld.

or, for one place, "1 more of its places was not read: its point is rounded or withheld." It comes after "N lie on no
mapped unit." and "N more of its places lie outside the cover.", and the drawn row drops its last full stop before the
credit, as every line does. A page with fewer than three places on a mapped unit still takes no line (round 301's rule).

The page's code does not change: the words are in the list read the page's server reads (`s/lists/open/`). They show once
a read built with this round's code is uploaded, after the round's deploy (the coordinator's step).

## What changed

- `rockWords` (src/lib/dossier/ground.ts) adds the sentence from the tally's `rounded`, the places `rockTally` counts
  apart and does not read. The tally of 17 December already holds it, so the read is rebuilt offline from that tally:
  no download, no request.
- `GROUND_TEXT_BYTES` moves from 360 to 430 (reply 53, b; the coordinator's decision A), by the rule that set 360: the
  longest line the rule makes on any page of the 17 December fill, plus a margin. With the sentence in reply 53's words
  the longest is 421 bytes (k2469306, USGS, "1 more of its places", both rocks a bracket). At 360, 284 USGS lines would
  have named a class (165) or a bracketed rock (119) fewer. At 420, reply 53's first figure, k2469306 would have lost
  "clay 40". At 430 none is cut.
- `GROUND_ROW_BYTES` (reply 53, c): the most bytes of markup a rock row may take as the species page draws it, a card's
  row a ceiling, set as the text's limit is (the largest row plus a margin). US: 800 bytes. A US row costs 338 bytes
  besides its line, for the credit rule 2 asks for, and its largest is 758 (k2469306). EGDI: 620 bytes. Its largest is
  606 (k300503, *Bellevalia romana*), then 604 (k2712574, *Cerinthe minor*). Reply 53 said to leave EGDI at 600, which
  would have cut a rock type from those two lines; reply 54 set 620, by the same rule and the same test.
- The list build (`loadGround`, scripts/ground/shards.ts) draws each taken rock row as the species page does
  (`listRows`, then `listRowHtml`: `rowOverCeiling`) and stops on a row over its card's ceiling, naming the pages. Its
  measure matched the dev server's markup exactly on three rows of the 420 trial read: 750 (k2469306, USGS), 599
  (k300503, EGDI), 558 (Aster alpinus, EGDI).

## The read

The read built with this round's code on the 17 December tally, offline and not uploaded: 2026-12-19-22ec4a22. Compared
page by page with the live read (2026-12-19-42b9637e):

- soil temperature and the ultramafic map: every entry the same;
- USGS: 1,592 lines take the sentence (827 "1 more of its places", 765 more), 71,633 entries the same, none cut and
  none otherwise changed; the longest line 421 bytes (k2469306); the largest row 758 bytes, 3,727 rows over 600;
- EGDI: 3,527 (178 and 3,349), 69,728 the same, none cut; the longest line 310 bytes; the largest row 606 (k300503),
  2 rows over 600;
- the build's report the same but for its read line; the build passed its own ceiling check;
- 257 files, 14,043,311 B of shards (13,664,899 B live), the largest 73,306 B (b6.json; 71,453 B live).

## Tests

- r343a (new):
  - the sentence, one and many, last, on the line that names no rock type too;
  - none where nothing was left unread, and no line under three places however many were not read;
  - the stored entry holds it without its full stop, the index phrase unchanged;
  - the limit is 430, and a line as long as the fill's longest keeps its classes with the sentence;
  - the ceilings are 800 and 620, a row one byte over is found and one at the ceiling is not, a US row with a line at
    the text's limit is within it, and other cards and coded entries are left alone.

  On c73c5249 it fails (no sentence; the limit 360; no ceiling).
- r301a: its tally helper takes `rounded`; the longest-line test adds the sentence and holds the limit.
- r74: unchanged, passes. The sentence says "of its ${places}", like the cover's sentence, so r74 reads no "place" in
  it to allow.

No /changes entry, as the cards' rounds 324 to 326 had none. The offline install gains nothing: no page, script or asset
the site serves changes (ground.ts's functions are read by the build's scripts only; build.ts and ground-fill.ts import
its types).

## Checks

On the round's code, under the PC's lease (19 December, 19:48 to 19:50 UTC):

- the read above built, the ceiling check passing;
- r343a, r301a, r301b, r324a, r291a, r291b, r297a, r333a and the house rules (r85*, r74, r69p, r109a, r63h, r67h, r267a,
  r306a): 56 files passed; r74 failed on this round's allowance for the sentence's words, unused because the source
  writes "of its ${places}", so the allowance was taken out and r74 passed (5 of 5) alone after;
- svelte-check: 0 errors, 6 warnings.

The page's code is unchanged, so no e2e spec is new or changed and no page a spec opens draws new markup until the read
is uploaded.
