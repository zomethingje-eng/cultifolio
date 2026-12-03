# Round 171: HSTS over the subdomains; Cloudflare's network error logging off

Built in the clone on 3 December 2026, from three changes the owner made in Cloudflare that day: Always Use HTTPS on,
www.cultifolio.com redirected to the bare domain with a 301, and Network Error Logging off. They were the owner's items of
the review hand-off's round 61 (finding 61.6, and 61.12's HSTS) and of review C 5.

## Checked from outside first (curl, 3 December, about 14:30 UTC)

- http://cultifolio.com/ and /plants: 301 to https://cultifolio.com/ and /plants.
- http://www.cultifolio.com/: 301 to https; https://www.cultifolio.com/species/welwitschia-mirabilis: 301 to
  https://cultifolio.com/species/welwitschia-mirabilis.
- http://img.cultifolio.com/: 301 to https.
- https://cultifolio.com/: no `NEL` and no `Report-To` header.

The code names two subdomains, www and img (a search of src, scripts, `_headers` and `wrangler.jsonc`), and both serve
HTTPS, which is the condition the review set for `includeSubDomains`.

## What changed

- HSTS is `max-age=31536000; includeSubDomains` in both places that send it (`_headers` for the prerendered pages and
  the build's files; the hook for the rest). `preload` is not added: submitting the domain to the browsers' preload list
  is a separate step, hard to undo, and the owner's.
- /about/how, rule 5:
  - Before: "One host is Cloudflare's own, not this site's choice. Cloudflare, which serves the site, adds two headers of
    its network error logging to every answer (`Report-To` and `NEL`), while that setting of Cloudflare's is on for the
    site, as it was when last checked, on 5 November 2026." and "A browser that honours them ... then reports to
    a.nel.cloudflare.com, from your address and for a week, any request to this site that fails ... the setting is the
    owner's to turn off."
  - After (#nel): "Cloudflare's network error logging is off for the site since 3 December 2026, so its answers carry no
    `Report-To` or `NEL` header. A Chromium browser told by those headers on a visit before then goes on reporting a
    failed request to a.nel.cloudflare.com for up to a week after that visit." (Worded without "may still", which the
    about pages' hedge test refuses.)
  - The owner said the paragraph could go. One dated sentence stays instead, because a browser keeps an NEL policy for
    its `max_age` (Cloudflare's is a week), so for a reader who visited before 3 December the old reporting is true
    until up to 10 December. The sentence can go in a later round after that.
  - "The two cookies, sent over HTTPS only": unchanged words, true now that plain HTTP redirects (round 169's record
    left it waiting on the owner).

## Tests moved

`tests/unit/r82o-headers.test.ts` 3, `config-r60`, `hooks-r60`, `hooks`, `tests/e2e/r61s-server.spec.ts` (HSTS with
`includeSubDomains`); `tests/unit/r80o-about.test.ts` (the page says the logging is off, dated, and what a browser
told before may still do; the test that the code sets neither header stays).

## The CPU limit (the owner's change, 3 December 2026)

The owner allowed one change to `wrangler.jsonc`: `"limits": { "cpu_ms": 10000 }` at the top level. It is in the working
file, so the deploy carries it; the file itself is not committed (CLAUDE.md keeps it out of git). Before it, a request
could use Workers Paid's default 30 s.

Measured on the live Worker the same day (round 168's code, corpus 4909778a0cc90c9f, 59,372 species), with
`wrangler tail --format json` and `scripts/tail-summary.mjs`, each request sent with a value no cache held; 914
requests in all (726 of them robots'), every one `ok`:

| request | CPU ms | wall ms |
|---|---|---|
| /browse/csv, the whole index, sorted by the coldest record low | 2,949 | 5,268 |
| /browse/csv, the whole index, three more times | 1,106 to 1,644 | 2,659 to 4,082 |
| the slowest other request seen (a /region/jamaica list) | 719 | 802 |
| robots' browse pages with many regions | up to 607 | up to 2,702 |
| species pages not cached (nine sent; 44 seen in all) | 38 to 123 (at most 502) | 486 to 1,190 |
| the sitemap's files | 57 to 96 | 528 to 557 |
| search, a hit and a miss | 50 to 56 | 665 to 916 |
| /api/index (50 MB, streamed from R2) | 2 to 3 | 4,545 to 7,344 |

The whole-index CSV is the only request over a second. It grows with the list (about 1,000 species a day), and the same
request varied 2.7 times between runs. At 10 s it has about 3.4 times its worst measured figure; if its cost grows with
the species count, it would come near 10 s at roughly 200,000 species. Everything else has more than 13 times. A limit
of 5 s would leave the CSV less than twice its worst run, too little for that spread. To lower it safely, the
unfiltered CSV would be written once per corpus at the index step and served from R2, as /api/index is (a few ms of
CPU); then every request measured sits under about 0.8 s, and 2 s would do.
