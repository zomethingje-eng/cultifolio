# Round 295: crawlers kept off the forms for adding a plant or a batch, and no grower touched by it

17 December 2026. From the owner's Search Console exports, read by the coordinator the same day.

## What was found

Google listed 6,932 pages "Excluded by noindex". The export's first 1,000 were all the forms for adding a plant or a
batch, linked from the species pages: `/plants/new?species=…&key=…` (498), `/propagation/new?species=…&key=…` (476)
and the same with the species alone (26), crawled from 27 October to 15 December. Every species page links to them
four times, two distinct addresses a species, so about 145,000 across 72,372 pages. Each answers 200 with
`X-Robots-Tag: noindex` (the page hook's PRIVATE), so Google had to fetch each one to learn it was not wanted, while
50,809 real pages sat at "Discovered - currently not indexed".

## What changed

- robots.txt gains `Disallow: /plants/new?` and `Disallow: /propagation/new?` in the group for every crawler. The bare
  `/plants/new` and `/propagation/new` stay open, as `/browse` does.
- The trap: robots.txt's text in `src/lib/server/crawl-limit.ts` is also what round 258's limit on cloud networks reads
  (`cloudListKey`: an address robots.txt keeps out, asked from a listed cloud provider's network, is counted for the
  whole network, 300 in ten minutes). A grower on a VPN in one of those networks who adds a plant from a species page
  would have come under it. So the two lines are their own list, `CRAWLER_ONLY`, joined into the file as served
  (`ROBOTS_TXT`) and left out of what the limit reads (`LIMIT_TXT`, the file less those lines and nothing else).
  Cloudflare's check in front of the site (round 285, `EDGE_CHECK_EXPRESSION`, `edgeChecked`) never read robots.txt
  and is unchanged. The route's comment, crawl-limit's and the hook's say so.
- `/about/privacy`'s line on the limit (`#cloud-limit`, rule 5) now says the forms are not counted: "Homes and privacy
  relays are not, and neither are the forms for adding a plant or a batch, which robots.txt keeps from crawlers alone."
  `/about/data`'s dataset.ts speaks of robots.txt only for /browse/csv, which is unchanged.
- Not in this round: the hook's noindex header stays; the links are not changed (no `rel=nofollow`: a hint, and the
  links stay as they are); nothing about `/?by=origin`.
- No /changes entry: a reader sees nothing different. Rounds 254, 258 and 285, the other robots.txt rounds, have none;
  169's line there is one of a round that changed what readers see.

## Tests

- `tests/unit/r295a-add-forms-robots.test.ts`:
  1. robots.txt as served keeps both forms out with a query (nine shapes, `then=report` and `kept=1` among them) in its
     first group, and leaves open the bare forms, the front page, every species, genus and family page of the fixture
     corpus and every TDWG region's page (over 300 addresses);
  2. `cloudListKey` is null for every form shape from every listed cloud network, the limit still counts `/browse?r=CLN`,
     and 320 requests for the forms from one cloud network through the page hook are all answered 200;
  3. `edgeChecked` is false for every form shape and the rule's expression is the one in the zone;
  4. `/about/privacy` says the forms are not counted.

  Run on 27396b7d's crawl-limit.ts: 1 FAILED (no `Disallow: /plants/new?`); 2 failed only because that file has no
  `CRAWLER_ONLY`; 3 passed. 2 and 3 stand against the plain way of doing 1, adding the lines to the text the limit
  reads; in a probe of that change 2 FAILED (`cloudListKey` gave 'as8075' for the Copiapoa cinerea form from Microsoft's
  network) and the hook answered one cloud network's 301st request for the forms 429. With the split, none of 320 was.
- `r285a` 1 names the first group's lines exactly; it now names the two new ones. `r258a` 1 also holds that the limit's
  text is the served file less the crawler-only lines and nothing else.
- r169d, r254b, r258a, r285a, r80o, hooks-r60 and r295a: 12 files, 51 tests passed. No browser spec reads robots.txt
  (the specs that say "robots" read the robots meta tag or the X-Robots-Tag header), so none changed.

## To watch

A disallowed address can still be listed by Google without its content ("Indexed, though blocked by robots.txt") when
many pages link to it, since Google can no longer fetch it to see the noindex. The forms have no words of their own a
search would match, so this is unlikely to show to a searcher; Search Console's coverage report will say if it happens,
and the fix then would be on the links, not this file.
