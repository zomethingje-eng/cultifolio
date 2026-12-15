# Round 279: offline fails closed

15 December 2026. The owner's order, from the reviewer's reply 4: offline mode fails closed before any further dry run.

## Why

UX-4's two ecoregion dry runs (round 277, 15 December) each sent about 533 anonymous requests to GBIF's public
occurrence search. The rule for those runs was no outside request. UX-4 found it and reported it itself. Nothing private
left the PC: the requests name public species to a public service.

The cause was in the builder, not in UX-4's runs. `offlineFetcher` (src/lib/dossier/rederive.ts) passed two kinds of
request to the network by default:
- GBIF's occurrence search for a species the download leaves to the API path (bulk/api-path.txt);
- NASA POWER for a climate cell the cache on disk lacks.

A dry run took the same path. So did every offline walk; round 89 kept GBIF's answers so that each was asked only once
per download.

## What changed

- **Offline sends nothing unless a flag names it.** `--offline-ask=power`, `--offline-ask=gbif` or
  `--offline-ask=power,gbif` lets a build that writes ask what it names. A dry run refuses the flag (exit 2). The flag
  takes its words only after an equals sign, because a bare word would be read as the list of pages.
- **A species left to the API path** reads the answer an earlier pass kept with the download (round 89). If none is
  kept, its records are "not read offline", the species is counted, and nothing is sent. Its row says so, and is never
  said as no records (rule 2).
- **A NASA POWER cell not cached** is not asked, and is counted.
- **The run says what it did not send**, at its end and in a dry run's summary. For example: "5 species not read
  offline: the download leaves them to GBIF's search API, no answer is kept for them, and nothing was sent (keys…);
  --offline-ask=gbif asks GBIF for them, in a build that writes". A run that needed nothing says "offline: no request
  sent". At its start it says "offline: sends nothing".
- **The kept answers** are written only by a pass that asks (`--offline-ask=gbif`). Any other offline pass reads them.

## For the next walk

An offline walk asked GBIF and POWER before this round. To get the same pages now, it needs
`--offline-ask=power,gbif`. Without the flag, the walk carries each unread species' records from the build before, as
for any source not asked. Its end line counts those species. The daily plan does not run offline, so it does not change.
`scripts/dev/r88-prove.mjs` compares its own builds with one another, so they stay comparable; its `--args` can name the
flag.

## Tests

- **r86r** (new), the end-to-end proof. The builder's process runs with every outgoing request refused and written
  down: fetch, and any socket with a host or port; a local pipe is let through, since tsx uses one. A dry run of a
  species the download leaves to the API path then:
  - completes;
  - sends nothing;
  - says "1 species not read offline … (4159264)".

  On 221d0a7a it FAILED: the occurrence search for 4159264 was sent to api.gbif.org, twice. That was checked by
  running the test against 221d0a7a's fetcher and builder.
- **r86r** (new): a dry run refuses `--offline-ask`, and a bare `--offline-ask gbif` is refused.
- **r279a** (new, unit), the offline fetcher:
  - with nothing kept, the search is not read, counted and not sent;
  - a kept answer is read and not counted;
  - POWER is not asked, and is counted;
  - each flag sends only what it names;
  - the closed fetcher's words, the end lines' words, and the flag's parsing.
- **r89a**, the kept answers:
  - the passes that ask name `--offline-ask=gbif`;
  - a dry run with nothing kept now sends nothing and says five species were not read;
  - an offline build without the flag sends nothing and keeps nothing;
  - a pass reading every kept answer says "offline: no request sent".
- **r67n, r87g**: their guards now say that POWER and the search are sent only when asked.
- On the PC: every unit test that names the builder, rederive or `--offline` passed (95 files; then r89a, r86r and
  r279a, 23 of 23).

## The record and the report

UX-4 corrects the opening line of `2026-12-15-ux4-decision-counts.md` so that it says the dry runs asked GBIF's
public search. Builder runs for UX-4's rounds go through the coordinating session.

## GitHub's first gate: a retry-pass, and its fix folded in

GitHub's gate on a85454c6 failed on one test that passed only on its retry: r220 /backup, Firefox shard 1 of 3,
"#bk-file 722 -> 746". All other tests passed, 374 in that shard. Round 279's own change cannot cause it: the app never
loads the builder.

**The cause is in main's code.** StorageFacts (/backup and /settings) leaves its second line empty until the browser
answers `navigator.storage.persisted()`. When the answer comes, a new line appears and everything under it moves down
one line. Its first line also grows, from "Reading this browser's storage figures…" to the long figure, so on a phone it
can take more lines. When Firefox on the runner answered after r220's first measurement, the test saw the move. A reader
sees it too.

**The fix** (folded into this round, as the fold-fixes rule allows: the files differ from round 268's and nothing
waits on them):
- Each line sits in a grid cell with an unseen copy of its longest answer: "…about 1023 MB of about 9999.9 GB…" and
  "…not reported by this browser". The line's height is therefore set from the first paint.
- The copy is hidden from sight and from assistive technology (`visibility: hidden`, `aria-hidden`).
- The second line reads "Reading whether this browser has promised to keep your plants…" until the answer comes.

**Tests:**
- r279b (new) holds both answers 1.5 s, so a late answer is certain. On /backup and /settings, at 1280 and 360 px, the
  paragraph's height and the top of every control under it must not change.
- r177b 5 now reads the lines as shown (#storage-use, #storage-kept), not the paragraph with its unseen copies.

Because this changes the app, round 279's PC gate is `--tier=app`.
