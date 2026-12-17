# Round 314: a name the hand list sets back never leads a species page

17 December 2026. Found by the coordinator on the live site, a minute after round 312's deploy (version
bca1e5dc, 19:45 UTC): *Carpobrotus edulis* was headed "Ice plant", as round 312's record says, and *Lycium afrum*'s
title and the line under its heading still said "Kaffir boxthorn". Round 312's record said that page "shows its
scientific name alone". That was not checked on a page: it was read from the name rule's answer (`common`
undefined), and the page does not draw from that alone.

## The cause

`englishNames` keeps a set-back name in `commons` (for the search, round 176) and places it after the first three
other names. The species page's server made its list as `[common, ...commons]`, four at most, and the page leads with
the first of that list: its title, its share text, its structured data's `alternateName`, the line under the heading.
So round 176's rule, "kept from heading a page and from the first three names shown", held only on a page with three
other English names. With one or two others the set-back name stood second or third; with none it led. Since 3
December this was true of any of the nine names then on the list; no page is known to have shown one so before
today's two.

## What changed

- `src/lib/dossier/index-entry.ts`: `shownNames(names, page)`, the list a species page shows by its heading. A
  set-back name is shown only as the fourth, behind three others; where the page has not three others it is not
  shown by the heading, and a page with no other English name shows its scientific name alone.
- `src/routes/species/[slug]/+page.server.ts`: `commonNames` is that list. The page's own code is unchanged, so its
  first download is unchanged.
- `tests/unit/r314a-set-back-never-leads.test.ts`: the rule's four cases; and the page itself: its own server run
  on a fixture page given those English names and the page mounted on what it sent (the title, the heading's line,
  the structured data, the whole text). The two with a set-back name failed with the server's old line put back.
- `docs/REVIEW-ROUND-312.md`: its sentence on *Lycium afrum* corrected.

Nothing is removed from a page's data file or from the search; round 308 does that for every source.

## The first push failed, by a house rule

6ace40c2 was pushed while corpus-step.lock was held (the index step), when the pre-push hook runs nothing, and its
rule tests had not been run by hand. GitHub's checks refused it: r85q-source-text (tests of code that read source
text only fall in number) counted one in r314a, which read `+page.server.ts` for the line it wanted. That test is
replaced by the mounted ones above, which is also what the fault called for: the fault was one the rule's answer
did not show and the page did. GitHub's gate on 6ace40c2 also had two tests pass only on their retry in WebKit's
third shard (r63v V2, r64f 5; neither reads a name). The job's kept trace says why: the test server on the runner
answered nothing for about 10 s, with both tests in that window (GATE-FAILURES holds the row and its figures).

## Checked

- r314a: 7 tests; with r312a, r176a and the house-rule tests before the second push; svelte-check and the whole unit
  suite by hand under the lease.
- After the deploy: both pages read again on the live site (the title, the heading's line, the structured data),
  in this record's last section.

## Passed, deployed and read on the live site

- 8740ea1b: GitHub's checks and gate, strict pass, 18 jobs, no retry (the branch's run, and the checks run again on
  main). On the PC before the deploy: svelte-check, 8,839 unit tests, and the smoke tier's 73 tests first time in
  every engine.
- Deployed 17 December 2026 at about 21:14 UTC from the clean copy as version
  8c5cb96e-2631-43bc-9bcb-f38b77bc5d18 (cpu_ms 10000 as Cloudflare says it); live check 27 of 27.
- Read on cultifolio.com at 21:15 UTC, each page at its plain address and again with a query that makes the server
  draw it anew. *Lycium afrum*: the title is "Lycium afrum: habitat hardiness zone and climate", no line of English
  names under the heading, the structured data's other names are its botanical synonyms alone, and the set-back
  name is nowhere in the page's HTML. *Carpobrotus edulis*: "Carpobrotus edulis (Ice plant): …", the line under the
  heading reads Ice plant · Common Sourfig · Edible Sourfig · Hottentot-fig, and the set-back name is nowhere in the
  page's HTML. The search's rows for both, read after the index step's upload at 20:21 UTC, show neither name.
- Seen and left for round 308, whose list of words is the reviewer's: "Hottentot-fig" stands fourth in
  *Carpobrotus edulis*'s line.

## Not yet

- The index's entry for *Lycium afrum* has no `common` and keeps the name among `commons`, which the search answers
  to and no list draws as a heading (round 176; nothing in `src` reads `commons[0]` as a name to show).
- Round 308.
