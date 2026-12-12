# Round 254: robots.txt keeps out /group's and /search's queries, and a test finds the next list route

The owner's note of 11 December 2026: robots.txt closes the filter addresses of /browse, /region, /genus and /family
(round 169) but not /group, added later (round 202); /group/carnivorous-plants carries query links. Add
`Disallow: /group/*?`, give filtered group views the same "noindex, nofollow" as the others, check /search and /views
for the same thing, and add a test that fails when a new list route with filter links is not covered.

## What was read on the live site (11 December, version ce18afc3)

- **/group/carnivorous-plants** links to its own path with `?in=1` to `?in=9` and `?at=48`: the same filter and page links
  as a region's, genus's or family's page. Its other filter links lead to `/browse?…&group=carnivore`, which round 169
  closed already. Its filtered views already said "noindex, nofollow" (`?in=1`, `?at=48` read live: round 202 copied
  the rule from the region page), so the meta needed no change; the robots rule was missing.
- **/search** answered "noindex, follow", and each results page links to the next (`/search?q=aloe&at=30`), with
  `/search?` not closed: a crawler that found a query walked it to its end, the same loop round 169 closed on /browse.
- **/views** is one fixed page, in the sitemap, with no query of its own; its eight links are `/browse?…` addresses,
  closed since round 169. Nothing to change.

## The change

- robots.txt (src/routes/robots.txt/+server.ts) adds `Disallow: /group/*?` and `Disallow: /search?`. /group,
  /group/<slug> and /search themselves stay open.
- /search's results say "noindex, nofollow", as the filtered views do. The species it lists are each in the sitemap.

## The test for the next one

tests/unit/r254b-crawl-lists.test.ts finds every list route that draws query links on its own path: one whose server
load builds the browse engine's view (`browseView`: /browse, /region, /genus, /family, /group), or whose page writes a
link to its own address with a query (/search; the front page; /genus's A to Z). For each it checks, by RFC 9309's
rules (round 169's matcher, now tests/unit/helpers/robots-match.ts), that an address of its own with a query is kept
out while its own address is open, and that its page says "noindex, nofollow". Two are left open, each with its reason
in the test: the front page (`?by=…&open=…` is one address a family or genus, with no filter links onward; `?view=mine`
is drawn on the device), and /genus's `?from=B`, the 26 letters of the A to Z of genera, each its own canonical page.
A route that is left open and stops being a list route fails the test too, so the list of exceptions cannot go stale.

The finder reads a route's own dynamic segment in a link only as a template (`/group/{slug}?`): a literal sibling such
as /plants/new?species= is not /plants/<id>'s own query (its first form read it so, and the test found /plants/*).

## The change check's first comparison, and the hybrid sign

Round 253 went live as version f7d0e444. Its figures were kept from the index of 11 December 04:25 UTC, and the index
step was run once (21:19 UTC, bulk/plans/r253-index-check.txt) so the night's run would not be its first comparison.
It compared 67,372 pages: 15 pages' own figures moved with no step writing them, every one the name, and 0 change
stamps. The 15 are the hybrids that morning's count added to src/lib/core/hybrids.json (763 to 778): the index gives a
hybrid's name Kew's sign as it is written (`signEntries`), so each gained its "×" with no step writing its page. The
check did what it is for: it found a file read at index time. That file is rewritten after every daily run, so each new
hybrid would stop the next night's review. A name that moved only by its "×" is now counted apart, with the other fields
a file decides (`signOnly`, `HYBRID_SIGN` in scripts/index-moves.ts); any other change of a name still stops the review.
The night of 11 to 12 December compares with the figures of 21:19, which already carry the 15 signs.

## Tests

- tests/unit/r254b-crawl-lists.test.ts (above). On 932c88e5: FAILED (/group/x?in=1&at=30 and /search?q=… allowed;
  /search said "noindex, follow").
- tests/unit/r254c-hybrid-sign-moves.test.ts: a name that gained or lost only its sign is counted apart; any other
  change of a name still stops the review. On 170ee7bd: FAILED (no `signOnly`).
- tests/unit/r169d-crawlers.test.ts: the two new rules; /group's and /search's queries kept out; /group, /search,
  /views, /genus and /genus?from=B open. Its matcher moved to tests/unit/helpers/robots-match.ts.
- tests/e2e/r169c-example-desk.spec.ts 3: /search's results page is sent "noindex, nofollow". The fixture's index holds
  no care groups, so its group page draws no view to mark; the group views were read on the live site after the deploy.

## Also

The size hand-off's round 90 runs as round 255, its 91 and 92 after round 258, the growers' parts out of the held species page (docs/PLAN-255.md, was PLAN-254.md).

## The first daily run under the check (12 December), and two more changes

The run of 12 December added 1,000 species. The first index of the night ran inside the Wikidata names fill (02:40 UTC)
and compared with the figures of 21:19: 19 pages' own figures moved with no step writing them (older 9, kew 6, syn 4),
0 change stamps. Those three fields are decided at index time by the other pages: a page's Kew names and synonyms lose
any name another page now holds, and a former heading Kew's file holds for another plant becomes that page's older name
(build-dossiers.ts, `awayFormers`). The night's 1,000 new pages took or gave such names, so the check found what it
should, and the fields are now counted apart with the others another page decides (`CROSS_FIELDS`: kew, syn, older).

And a gap: every index replaced the kept figures, so the plan's own index, the one its review reads, compared only with
the fill's index of 02:40 and said 0. The finding never reached the review. Now, while pages moved with no step writing
them, the figures and the ledger stay as they were (a marker, corpus-figures.held, says so) and every later index, the
up-to-date shortcut included, names the same pages, until `--index --accept-moves` takes the index's figures once they
have been read. The night of 12 December went on: its review read 0 (against 02:40) and the 19 are explained above; the
list itself was replaced by the next index and is not kept.

- tests/unit/r253a-change-check.test.ts 3: a finding is held through the next index and taken by --accept-moves (on
  170ee7bd: FAILED, the third index said 0).
- tests/unit/r254c-hybrid-sign-moves.test.ts 2: kew, syn and older moved on a page no step wrote stop nothing.

## r64f 7, folded in (the owner's decision of 11 December)

Gate a (11 December 2026, 21:31 to 23:25 UTC): 3,953 passed, 53 skipped; r64f 7 in desktop WebKit passed only on its
retry, its fourth sighting (rounds 242 a, 243 a and g), so, by the owner's rule, it is fixed before round 254 ships, and
he chose to fold the fix into this round rather than a gate of its own.

The kept trace: the first worker still "installing" at 65 s, the page's 261 requests all answered within 1.5 s (WebKit's
trace holds none of the worker's own). Round 243's limit on the whole install (PRECACHE_ALL_MS, 40 s) was started only
inside `caches.open(CACHE).then(...)`: a cache store slow to open under load held the install, with no limit, before it.
Fix: the install's whole work, the opening included, races INSTALL_MS (45 s; `within`, src/lib/core/sw-keep.ts); past it
the install ends, says it ended unfinished, and the worker goes on without the files it had not kept, as one that failed
always did; the next install asks again.

The test, its two questions kept apart (as the owner agreed): the page loaded once, what was typed kept, strict in every
engine; and a worker in control, where in WebKit an install still running at 65 s is now let end (up to 50 s more) and
the next page must be in a worker's control. An install that never ends still fails it.

- tests/unit/r254d-install-within.test.ts: a work that never settles ends at the limit and says so; one that ends or
  fails ends it at once; the limit is past the files' own; the worker's install opens its cache inside it. On 170ee7bd:
  FAILED (no `within`).

## Gate

Gate a (11 December 2026, 21:31 to 23:25 UTC): 3,953 passed, r64f 7 in WebKit passed only on its retry (above). Before
gate b, r64f 7 on the fixed worker, 20 times in WebKit two at once: 20 of 20 (the worker in control 1.4 to 2.3 s in 19;
in one WebKit left the second page out and the next page was in control, as the test allows).

Gate b (12 December 2026, 05:31 to 07:45 UTC, after the daily run): 3,954 passed (the 181 changed and budget specs
first, then 3,773), 53 skipped, every test first time in every engine. It ran on the day's counts too: 789 hybrids
(771 nothospecies, 18 nothogenera) on /about/how, the about pages' counts and search examples, committed apart.

