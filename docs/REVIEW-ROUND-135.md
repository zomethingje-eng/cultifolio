# Round 135: literature filled; the front page for everyone, Welwitschia its lead

Round 133 built literature by the title rule and left the fill to the owner's decision of its cost (docs/PLAN-133.md).
The owner decided on 28 November 2026: pay for the backlog at once ("ok, i will pay the 53 bucks"), and bought $75 of
OpenAlex's prepaid usage; the account's prepaid balance read $88.008 on the next request. This round readies the fill
and runs it. Built in the clone on 28 November 2026.

## OpenAlex's terms, read 28 November 2026

From help.openalex.org (pricing of 3 November, example costs of 15 November, buying and renewing of 26 October,
authentication of 23 November):

- A search, which includes any `.search` filter such as `title.search`, costs $1 per 1,000 calls; a list or filter call
  $0.10; a `group_by` on a search $1. A free key's budget is $1 a day, reset at midnight UTC; prepaid usage, bought
  self-serve in $1 steps, is drawn only after it and expires three months after the last purchase.
- **`per_page` at most 100.** Round 133 asked for 200; this round asks 100 (`ALL_PAGE`), so a page with more than 100
  works takes three requests, not one. In the count's 200 pages the works averaged about 17 a page.
- 30 requests a second for a free key or prepaid usage; the builder now asks at 5 (`MIN_GAP_MS`, 200 ms), where it
  asked at 1.1 s (about 17 hours for the backlog; about 3 at 5 a second).
- One live request by the fill's own query (Welwitschia mirabilis, 28 November): HTTP 200, `X-RateLimit-Cost-USD:
  0.001`, the key's daily dollar and prepaid balance in the headers.

## Done

- The source asks `per-page=100`; the tests read it.
- /about/how's "Published papers": a page lists its papers under Literature once the fill has asked for it, a page not
  yet asked says so; the rules in full (the match, the lists, the asking, that OpenAlex's searches are paid past a free
  allowance and the site's are paid for).
- The daily plan asks each day's new pages (`daily dossier --fill openalex --bulk bulk`, after BHL), at the fill's own day's
  allowance of 1,000 requests, about the free dollar.
- `scripts/corpus-plan-r135-literature.txt`: a backup, the fill under 60,000 requests, the index, a review that checks
  its own figures (pages asked, pages with papers, the index), the upload and the live check.
- SPECIES 24's plan renamed docs/PLAN-SPECIES-24.md, a name no round number moves.
- OpenAlex credited: NOTICE (CC0), /about/how's sources table (its CC0 linked), the source list (`src/routes/about/sources.ts`), the footer and /about/how's brief.

## The front page for everyone (the owner, 28 November 2026)

"when i have a plant, the Reference tab changes the layout compared to someone new. I would like to have the same search
layout even when someone has a my plant."

- The bare address `/` draws the front page for everyone: the pitch, the one large search, the lead, Browse and the
  strip; a grower's adds one line under the pitch, "Your species: N you grow. My plants", linking their species view.
- The grower's species view (round 104 on: "Species", the plants' search, what they grow and follow, the pins) is its
  own address, `/?view=mine`; "Your species" on a catalogue's page goes there.
- Moved: 24 tests that went to `/` as a grower and read their species view now go to `/?view=mine` (smoke-1, smoke-2,
  smoke-3, r62h, r80u, r81h, r85u, r86f, r87b, r87s2u).

## Welwitschia mirabilis leads (the owner, 28 November 2026)

"also, for the lead plant, use Welwitschia mirabilis"

- The front page's lead (the coldest night on record, and where it came from) is Welwitschia mirabilis's every day
  (`LEAD_SLUG`, src/routes/+page.server.ts); the day's strip is asked only where its record cannot give the lead (a
  corpus without its climate, as the test corpus is), and then the line says "a different species each day" as before.
- Its live record gives one: 2.1 °C, 521 wild records, a CC0 photograph (chaos_fungoriun), read 28 November.
- /changes.

## Tests

- r133a's queries at 100 a page; r135b (browser, 1, at phone width too): a grower's `/` the front page with its line,
  `/?view=mine` their species. FAILED on 8001dbe.
- Moved: r78b, r82u and r85a (the papers' sentence), r84a and r85a (NOTICE, the visible words), r87p and r67p (the source
  list, the footer, the brief), r110b (the daily plan's steps), the disclosure list (49 folds on /about/how), r87p and
  r87rec on the new /changes lines.

## The fill

- The daily run of 29 November asked 942 pages on the free dollar (1,001 requests): 453 with papers, 489 with none.
- The backlog (scripts/corpus-plan-r135-literature.txt), started 29 November 10:52 UTC after round 136's deploy: 54,426
  pages asked (the review's checks held: P 54,426, O 26,405 with papers, I 55,372), at about four a second with a pause of
  about an hour (a throttle waited out); its upload first stopped, as it should, because the index was newer than the
  photograph copy, and went through after `img-copy --asked-once` (the plan now holds that step); corpus
  595fc7caee4a195b live, live check 24 of 24, at 15:45 UTC. About 26,900 pages show Literature.
- Welwitschia mirabilis: "All 110 papers" (the hand-off counted 113 on 23 November), "Papers by decade", four "free to read".
- OpenAlex's prepaid balance read $88.008 before and $30.40 after: about $57.60 for the backlog, near the plan's $53 to
  $55 (the pages with more than 100 works ask three times).

## Gate and deploy

(Written at the gate.)
