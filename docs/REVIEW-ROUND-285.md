# Round 285: traffic before first readers

16 December 2026. The owner's decision D25, on the traffic report of that day (the hand-off's reports folder, not in
the repo). This round is this site's side of it; the rule in front of the site is the owner's to make in Cloudflare.

## What was measured

Three samples of live requests on 16 December, 21:20 to 21:55 UTC (`wrangler tail`; 10, 6 and 5 minutes; 3,461
requests). Kept per request: the kind of page, the network and its country, a user-agent family worked out in memory,
Cloudflare's verified-bot category, the status, the Worker's CPU time, and whether a browser's own headers were there.
No address, no raw user agent and no header's value was kept or written down.

About 165 requests a minute. By the Worker's CPU time, in the third sample:

- 60% (36% of requests): filtered views robots.txt keeps out, each asked as a page of its own by real browsers driven
  through home connections: 198 networks in 59 countries in five minutes, every browser header sent. Round 258's limit
  counts cloud networks only and does not see it.
- 22% (30%): species pages asked as a browser with no referer, from 105 networks in five minutes.
- 10% (15%): species pages asked by named crawlers: AI crawlers 12% of requests, search engines 10%, Semrush 2 to 3%,
  link previews 2%.
- 8% (19%): the rest.

Readers arriving from a search engine or another site: 2 requests in 3,461.

## What was decided (D25)

1. A Cloudflare managed challenge on page loads of the filtered views only, as a WAF custom rule made by the owner once
   /about/privacy says so. Trial for a day, then the traffic read again.
2. Cloudflare's "Block AI bots" on until first readers (16 January 2027); the owner's switch.
3. Semrush kept out in robots.txt.
4. A billing alert in Cloudflare; the owner's.
5. Left open: search engines, link previews, every species page.

## What this round changes

- `src/lib/server/crawl-limit.ts`: robots.txt gains a group for SemrushBot (`Disallow: /`). `allowed` reads the group
  for every crawler alone, so a group naming one crawler changes no one else's rules and round 258's limit counts the
  addresses it counted. The rule's own words are kept here (`EDGE_CHECK`, `EDGE_CHECK_EXPRESSION`, `edgeChecked`) so the
  page and the tests read one text; the Worker does not apply them.
- `/about/privacy` (`#edge-check`): the cookie `cf_clearance` is Cloudflare's; which pages may be checked; that no
  species page, search or about page is, nor a filter chosen inside the app; that without JavaScript those views cannot
  be opened; that this site's code does not read the cookie. Said as "may": true before the rule is on and after.
- Tests: `tests/unit/r285a-edge-check.test.ts`.

## The rule, as entered in Cloudflare (Security, WAF, Custom rules; action Managed Challenge)

```
(http.request.uri.query ne "" and (http.request.uri.path eq "/browse" or starts_with(http.request.uri.path, "/genus/") or starts_with(http.request.uri.path, "/family/") or starts_with(http.request.uri.path, "/region/") or starts_with(http.request.uri.path, "/group/")) and not ends_with(http.request.uri.path, "/__data.json") and not cf.client.bot)
```

Not covered, on purpose: `/search` (a reader's first search is a page load), any `/api/` call, `/browse/data` and
`/browse/csv` (the app's own requests, under their own limits), and a move inside the app (a data request, which no
script can answer a challenge for).

## Checked before the rule (16 December 2026, on the live site, round 270's build)

- A filter chosen inside the app is a data request, which the rule leaves out: on /genus/copiapoa, "Map" asked
  `/genus/copiapoa/__data.json?view=map` and "Chile North" asked `/browse/__data.json?r=CLN&g=copiapoa`, each in the
  same document, no page load.
- The service worker hands a list page's load to the network and returns the answer as it comes
  (`src/service-worker.ts`, "Any other page"), and passes every other same-origin GET it does not hold straight
  through, so Cloudflare's check page and its own files under `/cdn-cgi/` reach the browser untouched. A POST is never
  the worker's.
- A filtered view reloaded, or opened in a new tab, is a page load: checked once, then not again while the cookie holds.
- Cloudflare's documentation (rules language, custom rules; read 16 December): the free plan has five custom rules,
  every action but Log, and no `matches`; the rule uses `eq`, `ne`, `starts_with` and `ends_with` only.

## What a reader without JavaScript loses

Every filter on a list is a page load without JavaScript, so with the rule on such a reader cannot open a filtered
view. Every species page, the lists at their own addresses, search and the about pages are as before. The page says so.

## After the rule is on (to be added here)

The flows walked in a browser (a filter inside the app, a filtered address opened fresh, the same with JavaScript off,
the installed app offline), and the traffic read again a day later.
