# Round 206: the first visit on a phone, steps one and three

The review hand-off's round 78, "the first visit on a phone, halved", in part:
- step one, both stylesheets in the page: tried, measured and taken back (below);
- step three: the quality-80 copy of the 500 px photograph, the code that makes and asks it;
- of "Then": My plants' thumbnails and Compare's heroes; the phone's idle download built and taken out, for a decision.

Step two (the tracker's code after first paint, with its 200 kB budget held in the build's checks) is round 208: it
splits the collection's store, which the layout and many reference components import, and is a change of its own.

Track B, built on af32422 (round 204).

## What was done

**Step one: both stylesheets in the page (78.8): tried and taken back.**
- Kit's `inlineStyleThreshold` is 40 kB. A species page's two biggest sheets are over it, the layout's (78 kB, the theme)
  and the species page's (51 kB), so both are files and the first paint waits on them.
- Round 206 raised it to 80 kB. The lab (below) found first paint 28% to 38% sooner on four pages. The whole gate then
  failed in Chromium: r204b 1 (a genus page's first tile moved 83 px when the lens filled) and r61a a11y-perf 7 (a page at
  320 px with 200% text). The gate was stopped there.
- **Why.** Kit writes every inlined sheet into one `<style>`, in the order it lists them, and links the sheets it leaves
  as files after that `<style>`. With the layout's sheet a file, the theme has always come after every component's
  sheet, so a theme rule beat a component's rule of the same weight. Inlined, the theme is the second sheet in the
  `<style>` (after SiteSearch's) and the components' sheets after it now win. The cascade changed on every page, without
  a line of CSS changing.
- **So the threshold is back at 40 kB**, with svelte.config.js's comment saying why. r206b 1 now guards the order: the
  theme's sheet is a link after the inlined `<style>`, on a species page, the front page, a genus page and /browse. It
  failed on the 80 kB build.
- **The way to the same gain, for a later round:** inline the theme only with the order kept. Either the theme's rules
  are written so no component rule of the same weight depends on losing to them (a count of those pairs first), or the
  served `<style>` puts the layout's sheet last (Kit gives no such option; a hook would have to know each sheet's text).
- **The cut of the layout's sheet (not done).** Of the theme's source, the rules only the collection's pages use are 16
  classes, 4.4 kB of 93.5 kB (about 1 kB compressed). Moving them would not bring the sheet under 40 kB, and where a later
  theme rule overrides one of them (`.grouphead { box-shadow: none }`) the move would reverse it.

**Step three: a quality-80 copy of the 500 px photograph (78.1).**
- One list says which 500 px addresses get the copy, read by both the copy step and the pages, so the two never
  disagree. These are the sizes a phone's lead and the slots of that size show:
  - `phoneWanted(dossier)`: the species page's phone source and its preload, Compare's hero, and the front page's lead
    figure;
  - `rowPhone(row)`: a plant page's species photograph, and the lead figure's size of the row's thumbnail.
- The copy step (scripts/img-copy.ts `wantedOf`) adds them to the copies scripts/img-lead.ts makes again at quality 80,
  by round 164's rule: a JPEG only, and the copy kept as it was where making it again saves less than a tenth.
- The pages ask them through `phoneImgUrl` (src/lib/core/img.ts). It is used by:
  - the species page's phone `<source>` and its preload;
  - the front page's lead figure;
  - Compare's heroes;
  - a plant page's species photograph.
- `LEAD_PHONE_Q80` is **off**: the pages ask the copies as made until the copies have been made. A page that asked a
  `q80/` file not yet made would show no photograph.
- The phone stays on one size, as rounds 35 and 42 decided. There is no `srcset` for phones (REVIEW.md).
- /about/how#lead-q80 still says "A phone's size, and every other photograph, are the copies as made", which stays true
  until the flag is on. The round that turns it on changes that sentence.

**Then: three of the small items.**
- My plants' thumbnails (78.5): a row's 40 px thumbnail is drawn from the square size (75 px) and a tile from the small,
  never the 500 px one. Both sizes were already copied for every index row (`rowWanted`). Before, the example's twelve
  plants fetched 1.5 MB of photographs, by the review's figure.
- The phone's idle download (78.6): built, then taken out, for a decision. A species page readies its print at idle,
  drawing both maps and asking every photograph, phones included: round 86's final review (U1) decided it, because
  Chromium's print does not wait for a file asked for in `beforeprint` and printed the close-up as sea and the gallery
  empty. Not on a phone's width would undo that for phones: r86m 1 and 2b failed in the phone projects, as they should.
  Whether a phone's first visit saves the bytes (1.4 MB of 2.3 MB on Welwitschia, by the review's lab) at the cost of a
  print from a phone holding the maps and gallery only once scrolled to is the coordinator's or the owner's call. The
  change is one line in the species page's idle effect and a rule in $lib/ui/ref/after-lead, with r86m 1 and 2b moved to
  the phone's new rule.
- The coordinator's decision (5 December 2026): 78.6 comes back in round 208, on terms that keep a print true. In print, a
  map or gallery not loaded shows a short line saying so, with the page's address, never sea or empty frames. A Print
  control of the page's own loads them first. The desktop keeps U1. r86m 1 and 2b move to the phone's rule, and a test
  proves a phone's print with nothing scrolled to shows the line.
- Compare's heroes (78.14): asked at once (`loading="eager"`), the first with `fetchpriority="high"`. Before, they were
  lazy, and on a slow phone the page's largest paint was the first hero, at about 7.6 s.

**Found by the gate: a genus page's growers' line moved its results.**
- r204b 1 failed again with step one taken out, once and then passed on its retry: on its second visit to
  /genus/copiapoa the first tile moved 83 px. The page snapshot showed "3 growers' reports on 1 species of Copiapoa",
  posted by other tests to the shared server.
- The line (round 191, `GenusReports`) is read after the page is drawn (/api/growers/genus), by design, so a crawler
  never reaches the growers' store. It stood above the lens and the results, so wherever a genus had reports it pushed
  them down by its own height as it came. That is the page fault r204b guards, from another part; merge5's gate passed
  only because no Copiapoa report had been posted when r204b ran.
- The line, and the guide with it, now come after the results. Nothing below the results moves the results.
- r206b 5 holds the line's answer until the first tile is measured: the tile does not move. It FAILED on aa8ce09 (945
  to 1,028 px, phone), run in a worktree made for it and removed after.

## Not done in this round, with the reason

- Step one, both sheets in the page: taken back, above.
- Step two, the tracker's code after first paint and the 200 kB budget (78.4, 78.9, 78.10): round 208.
- The shared-storage hold of a rendered page for a day, its Server-Timing first, and the held entrance pages (78.2,
  78.3): a round of their own after 208, because they change what every data centre serves.
- My plants holding its room before the collection opens (78.11), smaller hash groups and the collection's own entries
  kept on the device (78.7), the staged offline install (78.17), the CSV written once and sent compressed (78.12, 78.16),
  the prerendered pages' validator (78.15), and the serif's unused weights (78.13): later rounds, in that order.

## Rule checks

- Rule 4: the same photograph, licence and credit at quality 80, as round 164 reasoned. No new source.
- Rule 5:
  - /about/how says nothing of where a page's styles come from, so step one's withdrawal changes none of it;
  - #lead-q80 stays true while the flag is off;
  - /about/how's account of what a first visit installs is unchanged, because the service worker's install is.
- Rule 6: the copy step's log line counts the 500 px copies with the leads' ("lead sizes at quality 80 wanted").

## Tests

- `tests/unit/r206a-first-visit.test.ts`:
  - the 500 px addresses are the ones the pages ask, and none is a desktop size round 164 already makes;
  - a row's are its thumbnail and its 500 px size;
  - `phoneImgUrl` asks the copy as made while the flag is off, and the `q80/` path it will ask is the copy step's;
  - On af32422 the suite FAILED (`phoneWanted is not a function`); run in a worktree made for it and removed after.
- `tests/e2e/r206b-first-visit.spec.ts`, as served:
  1. the theme's sheet is linked after the inlined `<style>` on a species page, the front page, a genus page and /browse
     (it failed on the 80 kB build; it passes on af32422, as it guards an order that held there);
  2. My plants asks the square and small sizes;
  3. Compare's hero is not lazy, the first with high priority;
  - On af32422, 2 and 3 FAILED, run the same way, and so did 1 as it was then (the sheets in the first response).
- Moved:
  - r109a (two more `photoAt` calls, the square and small sizes `rowWanted` already asks);
  - r111a (`phoneImgUrl` is a copy's address);
  - r70p (Compare's hero through `phoneImgUrl`);
  - r82u 14: it holds every third-party request until the page is drawn, and its `page.goto` waited for the load event.
    Compare's heroes are now eager, so a held photograph held the load event and the test waited on itself (it timed
    out twice in the gate). It now goes to the page with `waitUntil: 'commit'` and reads the page's ready mark, and
    reads "drawn" as two frames, not `framesSettled`: its `document.fonts.ready` waits in WebKit for the document to
    finish loading, which the held photographs prevent (it timed out there next). 15 of 15 then, every engine three times.

## Rebuilds and runs for the coordinator or the owner

- No dossier or index is rebuilt.
- **The 500 px copies at quality 80:** they are made by the daily plan's `img` step from the next run on. A one-off
  backlog run makes them all at once: `node --import tsx scripts/img-lead.ts` (it takes the corpus step's lock; about
  60,000 sizes, of the order of round 164's 48,087). Once its log line shows none left, a round turns
  `LEAD_PHONE_Q80` on and changes /about/how#lead-q80's sentence. That is for the coordinator or the owner; this
  session runs nothing that takes the lock.

## The gate

The whole app gate (`--tier=app`, every engine, strict), 5 December 2026, 21:45 to 23:16 UTC, in the coordinator's slot
after track A's round 219 gate:
- the unit tests: 7,297 passed;
- the files the round changed, first (r206b, r82u, r84g's earlier move): 99 passed and 2 skipped, first time;
- the rest: 3,582 passed, 35 skipped, and 1 flaky, which fails the strict run: r78m desktop in Firefox, the plant page's
  verb bar 204.15 px before the sheet answered and 204.65 px after, passing on its retry.
- r78m: round 206 changes nothing on that page but `imgUrl` to `phoneImgUrl`, the same address while the flag is off.
  Run alone, ten times in Firefox, it passed 20 of 20 on track-b and 20 of 20 on aa8ce09: a rare flake that was there
  before. Half a pixel is a font's doing, not a line's: the web font arriving between the two measures moves the lines
  above the bar by a fraction. The test now measures once the fonts are in and two frames drawn (`framesSettled`), before
  and after.
- The coordinator's decision (5 December 2026, 23:25 UTC): round 206 is committed on track-b as it stands, with r78m's
  fix, without a gate of its own; the whole gate is run once on merge6 (tracks A and B with the daily run's counts),
  and that gate is the one a deploy waits on.

Earlier attempts that day found what the sections above say: step one's cascade (r204b 1, r61a 7), the genus line
(r204b 1's second visit), r206b 4 in Firefox (since taken out with 78.6), r82u 14 (load held, then fonts.ready in
WebKit), r84g and r86m 1 and 2b on the phone (78.6, taken out), and two unit timing failures caused by a vitest run of
mine during the gate's unit phase.

## Lab figures (of step one, taken back)

These measure the 80 kB threshold against main, so they say what step one is worth once the order is kept. Lab
figures, not field data. Measured on the owner's PC (16 threads, 32 GB) on 5 December 2026, 18:55 UTC, with
scripts/dev/r206-lab.mjs. The profile: a phone 390 x 844 at 3x, slow 4G by Chromium's own throttling (150 ms round trip,
1.6 Mbit/s down), the processor slowed four times, cache off, service workers blocked. Five cold runs a page, the median.
Two local servers (`wrangler dev`, the test corpus, no compression at the edge), main at aa8ce09 against round 206 (then with
step one) on top of it. CDP's throttling shares the line evenly and ignores HTTP/2 priority, so these are upper bounds, and the test
corpus's pages are lighter than most live ones.

| Page | First paint, before | after | Document, before | after | Stylesheet files, before | after |
|---|---|---|---|---|---|---|
| /species/copiapoa-cinerea | 1,512 ms | 1,068 ms | 42 kB | 65 kB | 3 | 1 |
| / | 1,260 ms | 820 ms | 22 kB | 36 kB | 2 | 1 |
| /compare (two species) | 996 ms | 716 ms | 19 kB | 34 kB | 2 | 1 |
| /browse | 1,064 ms | 656 ms | 18 kB | 32 kB | 2 | 1 |

- The largest paint was the first paint on every page but the species page (1,084 ms after).
  The photographs come from another host, so how fast it answers is not part of this measure.
- First paint is 28% to 38% sooner: each page waited on two or three sheet files a round trip apart, and now waits on
  none. The document grows by the sheets' bytes, 14 to 23 kB on the wire.
- One stylesheet file is still fetched. Kit names the inlined sheets as disabled links (`media="(max-width: 0)"`) for
  later navigations, and no paint waits on those (r206b 1 finds no stylesheet link that is not disabled).
- Not measured here: the 500 px photographs at quality 80 (the flag is off), the idle print's bytes on a phone
  (photographs from img.cultifolio.com) and My plants' thumbnails. Their effect is on bytes, which the review measured
  live.
