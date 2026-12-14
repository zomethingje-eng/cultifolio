# Round 258: the limit on robots-disallowed addresses from cloud networks

## Why

The Cloudflare bill for 4 to 12 December 2026 was $16.38, about $55 to $60 a month at that pace: R2 reads $5.40, Worker
CPU $5.04, R2 writes $4.50 (the daily runs' photograph copies and pages), storage $1.44. Each line is the usage times
Cloudflare's published price past the free allowance; the bill is right.

A two-minute sample of live requests (wrangler tail, 12 December, about 23:20 UTC; counts kept, addresses not, the
sample deleted) held 420 requests, about 210 a minute, matching the bill's pace. 234 (56%) came from Alibaba Cloud's
network in Singapore (AS45102): 112 addresses, one Chrome user agent, walking the filtered views robots.txt keeps out
(`/browse?r=ALA,ALU,…&view=map`, `/genus/<g>?sort=az&in=8`). Each is a new address, so no held copy answers it: a full
render and its R2 reads. The owner blocked AS45102 in Cloudflare's WAF the same night; a second sample right after held
61 requests a minute and none from Alibaba Cloud. Two thirds of what remained still asked kept-out addresses, from
Amazon, Oracle, Meta and two Singapore hosts.

## What changed

- `src/lib/server/crawl-limit.ts`: robots.txt's text and its RFC 9309 matcher in one place (the route serves the text;
  the tests' helper re-exports the matcher), the list of cloud providers' networks by ASN, and the key and the answer
  of the limit.
- `src/hooks.server.ts`: an address robots.txt keeps out, asked from a listed cloud network, that no held copy answered,
  is counted for the whole network in a new `cloudlist` bucket (`RATE` in src/lib/server/sync.ts): 300 per ten minutes,
  thirty a minute; past that 429 with `Retry-After`, `no-store`, `noindex`, and a sentence that points to robots.txt
  and says the pages themselves are open.
- Per network, not per address: the scraper spread over 112 addresses, about two requests each in two minutes; a limit
  per address tight enough to stop it would stop a reader.
- Who meets it: nobody at home or on a phone (no listed ASN), nobody behind iCloud Private Relay or a similar relay
  (Cloudflare's, Akamai's and Fastly's networks are not listed), no search engine that keeps to robots.txt, and no page
  at its own address (a species, a genus, a region). /api/ keeps its own limits.
- /about/how's list of limits says it (`#cloud-limit`, rule 5), 39 bytes under the page's ceiling, the ceiling unchanged.

## The page hold of a day: measured first, not built

The owner's plan of 11 December (growers' parts out of the held species HTML, then a day's hold) waits. The bill's cause
was not species pages missing their held copy: a crawler walks each species page once, so a day's hold saves only the
pages asked more than once a day and less than once a minute. Before moving the growers' reports into a request of
their own (rule 7 is why they must leave the held HTML first), a day of `x-cultifolio-page` counts (held against
rendered, species pages only) is read from a tail sample to size what a day's hold would save.

## Tests

- r258a (unit): robots.txt is served from the text the limit reads; the key is given only for kept-out addresses from
  listed networks; the 301st kept-out address from a cloud network in ten minutes is answered 429, plainly, kept by
  nothing, while its open pages are answered; a reader's network, a relay's and none are never counted; /about/how says
  the limit as the code holds it. On 7d372c9d no limit existed (3, FAILED).
- r80o reads robots.txt's text in its new home.

## The repeat-request sample (14 December 2026)

What a page hold of a day would save, measured before it is built. `scripts/dev/r258-repeat-sample.mjs` read
`wrangler tail` for an hour, 00:41 to 01:41 UTC on 14 December, during the daily run. It kept each request's path, data
centre, network number (ASN), status and time only; no address, header or user agent, and no raw tail output.

- 10,268 requests (171 a minute); 1,699 species pages answered 200.
- Those 1,699 were 1,669 different species, 1,693 species at their data centre.
- A repeat of the same species page at the same data centre: 1 within 60 s (the hold today answers it), 5 after.
- So a hold of a day would have answered 5 of the hour's 1,699 species pages (0.3%), against one of 60 s.
- Who asks for species pages, by network: AS396982 (Google Cloud) 662; AS14618 (Amazon) 415; AS714 (Apple) 70;
  AS132203 (Tencent) 68; AS8075 (Microsoft) 53; AS32934 (Meta) 36; AS7922 (Comcast) 16; AS13238 (Yandex) 10. Crawlers,
  each walking pages it has not asked for, at least nine in ten.

An hour is not a day: over a day a crawler that comes back to a page, or a reader who opens one twice, adds repeats.
They cannot add many: the hour's pages were 98% different, and a day's crawl covers more of the 69,000 pages, not the
same ones again. **Recommended: the page hold of a day is not built.** It would cost a held copy for every page asked,
a purge rule for each upload and a test round, to save well under 1% of species-page renders. The cloud-network limit
(this round) and the AS45102 block are what moved the bill. Measure again if readers, not crawlers, become most of the
species pages.
