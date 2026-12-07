# Round 218: room on the species page (7 December 2026)

The coordinator's next item after round 216: the species page's first download had 239 bytes left under its ceiling
(296,721 of 296,960 bytes at the wire's compression, `scripts/check-bundle.mjs`). This round makes room, measured,
without changing what the server draws or what the first screen shows.

## The plan (rule a: the budgets first)

- What may move: code that runs only on the device after the page has mounted, behind a dynamic `import()` at the place
  it runs. Nothing the server draws moves: From growers, the year panel and Literature are drawn on the server from the
  page's own data, and loading them later would take them out of the server's HTML (a reader without scripts, a search
  engine).
- Taken out of the first download:
  - `$lib/growers/client` (the grower's key, their reports, whether posting is open) and with it `./key` and
    `$lib/sync/crypto`: read by From growers once the collection is open (the reader's own waiting report), by each
    report's Helpful on the device (whether the report is the reader's own), and by the problem form on mount.
  - `$lib/growers/from-record` (the setting along a space's path): read by From growers once the collection is open, for
    "nearest your conditions".
  - `$lib/growers/moments` (whether a loss was answered): read by From growers once the collection is open.
- Left, with the reason: `$lib/map/near` (5 kB of source) draws a map as it nears the screen. On a page with no
  photograph the range map is in the photograph's place on the first screen, and loading its drawing later would draw
  it later.
- Measured before and after with `node scripts/check-bundle.mjs --weights` (bytes printed by a copy that prints them).
- Specs to run in the five engines with no retry: the budget specs (r62a, r63v, r67h-budget, r67h-offline, r80u-offline,
  r81u-offline, r85u, r156b) and those of the three components (r141b, r143b, r145b, r149b, r161a, r172b, r191b; the
  growers' posting tests run in Chromium only). r80u offline 2 counts the files the install fetches (ceiling 272): a
  new chunk counts there.

## Measured

`node scripts/check-bundle.mjs --weights`, in bytes (brotli at quality 4, as the gate weighs them):

| Page | Before (the last build of round 216's sources) | After | Ceiling |
|---|---|---|---|
| `/species/<slug>` | 296,451 | 290,531 | 296,960 |
| `/about/how` | 224,019 | 224,201 | 225,280 |

- The species page's first download is 5,920 bytes lighter: 6,429 bytes of room under its ceiling, where there were 509
  (239 on merge7's deploy).
- The chunks that left it, as the build before weighed them: crypto 1,461, key 799 and client 758 bytes,
  from-record 2,588 and moments 672 bytes (6,278 bytes; less a little the page's chunk gained for the imports).
- `/about/how` is 182 bytes heavier between the two builds, though this round changes nothing it loads. The cause is
  not known: the build before may not have been of exactly these other sources (its stamp no longer matched). It is
  within its ceiling, and not chased.
- The ceiling stays at 290 kB: the room is for the next species-page round, as the coordinator set it.

## Runs

- `npm run build`, with the bundle gate: passed. svelte-check: 0 errors.
- With no retry, in chromium, phone, webkit, phone-webkit and firefox (PW_WORKERS 2, WebKit and Firefox 1): the budget
  specs and the three components' specs (r62a, r63v, r67h-budget, r67h-offline, r80u-offline, r81u-offline, r85u,
  r156b, r141b, r143b, r145b, r149b, r161a, r172b, r191b): 204 passed, 6 skipped, 0 failed (6.4 min).
- The unit suite: 7,865 passed, 12 skipped, in 815 files.
