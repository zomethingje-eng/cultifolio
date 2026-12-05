# How Cultifolio is built

Two pages for someone new to the code: what the parts are, where each lives, and how they meet. The rules a reader sees
are on `/about/how` in the running app (`src/routes/about/how/+page.svelte`); `docs/METHOD.md` is the short form of the
climate method. This page says where the code is.

Cultifolio has three parts, which share one SvelteKit app on Cloudflare Workers:

1. **The reference:** one species page for each species, built on a PC from public sources and served read-only.
2. **The collection:** a grower's own plants, kept in the browser. It is synced end to end encrypted, or not at all.
3. **From growers:** reports and guides that growers post, read by an editor, shown signed on species pages.

## 1. A species page, from sources to screen

```
public sources ──► scripts/build-dossiers.ts ──► static/s/v3/ ──► scripts/corpus-step.mjs ──► R2 (s/v3/)
                   (src/lib/dossier/)            one JSON a page     rclone upload                  │
                                                 + index, manifest                                  ▼
       browser ◄── src/routes/species/[slug]/ ◄── src/lib/server/dossiers.ts ◄── the Worker reads the manifest
```

- **The build** runs on a PC, never in the Worker. `scripts/build-dossiers.ts` is the command line;
  `src/lib/dossier/build.ts` (`buildDossier`) builds one page. Each source has its reader in `src/lib/dossier/`
  (Kew's checklist: `build-kew.ts`, `kew-*.ts`; GBIF's records: `bulk.ts` from the downloads in `bulk/`, or the API through
  `fetch.ts`; iNaturalist: `inat-*.ts`; Wikidata and Commons: `wikidata-names.ts`, `commons-*.ts`; CITES, ChromoDB, BHL and
  Kew's risk predictions: `cites.ts`, `chromosomes.ts`, `bhl.ts`, `risk.ts`).
- **Every answer is recorded with its state:** ok, none, refused, error, skipped or ambiguous (`src/lib/dossier/schema.ts`).
  A page may show an absence only for "none". Everything else is "not checked" or "not asked", never "none" (rule 2).
- **The geography:** a record counts only inside Kew's native range, tested against Natural Earth's shapes
  (`src/lib/dossier/tdwg.ts`, `tdwg-shapes.ts`, `range-check.ts`; `src/lib/core/geo.ts`).
- **The climate:** each counted record is read against the packed CHELSA grid (`src/lib/climate/grid.ts`; packed once by
  `scripts/pack-climate.py`). The cold figures come from NASA POWER's daily series at one typical spot
  (`src/lib/climate/power.ts`, `src/lib/core/extremes.ts`). The method is in `docs/METHOD.md`.
- **The page's file** is a dossier: one JSON per page, checked against a schema
  (`src/lib/dossier/schema.ts`; version 3, so the path is `s/v3/<id>.json`). A page's id is `k<Kew plant_name_id>`, or
  `g<GBIF key>` where Kew gives it no taxon of its own (`src/lib/core/page-id.ts`). Its address is its name, not its id.
- **The index and the products:** `--index` writes the index, the search's files, the browse table and the small lookup
  files the server reads instead of the whole index (`src/lib/dossier/index-entry.ts`, `products.ts`, `manifest.ts`).
  Each file is named by a hash of its content. `manifest.json` names them all, and the corpus id is a hash of their hashes.
- **The corpus step:** `scripts/corpus-step.mjs --plan <file>` runs a plan of steps: backup, build, fills, index, review
  stops, upload, live check. It is resumable and logs to `corpus-step.log`. The daily plan is
  `scripts/corpus-plan-daily.txt`.
- **The Worker** reads `s/v3/manifest.json` from R2, at most once a minute per isolate, and adopts it only when every file
  it names is there (`src/lib/server/dossiers.ts`). A dev server with no bucket reads `static/s/v3/` if it holds a corpus,
  else the five-species fixture (`fixtures/dossiers/`), which the tests use.
- **The page:** `src/routes/species/[slug]/+page.server.ts` finds the page by its address (old names and GBIF keys are
  redirected) and loads its dossier. `+page.svelte` draws it from components in `src/lib/ui/` and `src/lib/climate/`. The
  server keeps a drawn page for a minute in the edge cache (`src/hooks.server.ts`).
- **Search and browse** read only the small files they need (`src/lib/browse/`, `src/lib/server/catalogue.ts`,
  `lookup.ts`).

## 2. The collection: log, fold, vault

- **The log is the collection.** Every edit is a change to one field of one record, stamped with a hybrid logical clock
  (`src/lib/core/hlc.ts`). The state is a fold over the log: per field, the latest stamp wins, and a delete is a field
  too, so any two devices that hold the same changes agree (`src/lib/core/log.ts`; `FOLD_RULES`). Nothing is overwritten.
- **The vault** is IndexedDB on the device: the log, the photographs, a fold snapshot and a little metadata
  (`src/lib/db/vault.ts`; `DB_V` is the storage version). `src/lib/db/collection.svelte.ts` is the reactive state every
  page reads, with the write API. A write reaches IndexedDB before the page shows it.
- **Encrypted on the device, if the grower chooses** (Settings): each change's value, the photographs and the sync key
  are sealed under a data key the passcode unwraps (`src/lib/db/seal.ts`). By default they are kept as they are.
- **The sample collection** is a database of its own, opened only by its button (`src/lib/db/demo.ts`).

## 3. Sync and backup

- **Sync** (`src/lib/sync/`): one vault key, 30 symbols, made on the first device. From it come the encryption key, a
  token the server checks and the vault's id (`crypto.ts`). The engine (`engine.svelte.ts`) pushes sealed batches of
  changes and pulls everyone else's. Because the fold is order-free, a batch applied twice changes nothing.
- **The server stores ciphertext only** (`src/lib/server/sync.ts`): `vault/<id>/log/…` and `vault/<id>/photo/…` in R2,
  under a hash of the token. It cannot read a plant name or recover a key. Its counters (bytes, places, rate limits) are
  in KV and in the Durable Object class `Counters` (`src/lib/server/counters.ts`). The wire format is on `/about/formats`.
- **Backup** is one zip: the whole change log, the photographs, a `plants.csv` for people and the device's settings
  (`src/lib/backup/format.ts`; `BACKUP_V`). A restore merges by the sync rule, so restoring an old file loses nothing.
- **A rollback** past a raised `DB_V` locks growers out of their collections. `node scripts/deploy.mjs` prints the three
  versions, and `docs/DEPLOY.md` section 6 says when a rollback is safe.

## 4. From growers

Reports and guides are posted to the Worker (`src/lib/server/growers.ts`) and kept in R2 under `growers/v1/`. A Durable
Object holds the registry and each species' counts (`growers-do.ts`). The editor's desk (`src/routes/desk/`) puts a report
live or takes it down. Species pages read the counts and cards (`src/lib/growers/`). A grower's words are kept as text,
signed and dated, and never merged into the habitat's figures (rule 7).

## 5. Where the rest lives

| Path | What it holds |
| --- | --- |
| `src/routes/` | the pages; `src/routes/api/` the Worker's JSON routes |
| `src/lib/core/` | pure logic: the log, the clock, dates, names, geography, the growing year |
| `src/lib/server/` | what runs only in the Worker |
| `src/lib/ui/` | shared components |
| `src/service-worker.ts` | the offline shell and the pages kept for offline |
| `scripts/` | the corpus build, the corpus step, the gate (`predeploy.mjs`) and the deploy (`deploy.mjs`) |
| `tests/unit/`, `tests/e2e/` | vitest and Playwright; `tests/e2e/helpers/` the shared waits and fixtures |
| `fixtures/` | the five-species corpus and recorded upstream answers |
| `docs/` | each round's plan and record (`REVIEW-ROUND-<n>.md`), the devlog, the deploy reference |

## 6. Names you will meet

- **Rounds.** Work is done in numbered rounds. A file, a test (`r62h-…`, `r213e-…`) or a comment that names a round
  points to its record, `docs/REVIEW-ROUND-<n>.md`, which says what was found and why it was changed. From round 57 the
  findings sit apart from the round's account: `docs/REVIEW-SELF-<n>.md` (the author's review), `docs/REVIEW-TRIAGE-<n>.md`
  (the decisions), `docs/review-60/` and `docs/review-61/` (the reviews and their tests; round 61's two outside reviews
  are `outside-a.md` and `outside-b.md`). Rounds 4 to 56 have one file each.
- **The seven rules** (sourced figures; a refusal is not an absence; no guessing; licences; the about pages true of the
  code; the log is the record; a grower's words are the grower's) are what every change is held to. The tests that read
  `/about/how` against the code enforce rule 5.
- **Tiers of the gate:** `node scripts/predeploy.mjs --tier=smoke|app|corpus|launch`. `docs/DEPLOY-CHECKLIST.md` says
  which to run.

## 7. Building ten species end to end

```
npm install
printf "Copiapoa cinerea\nAloe vera\n" > names.txt   # one name per line; ten for a fair test
npm run dossier -- names.txt                         # asks GBIF, Kew and the rest; with --grid climate it also reads the
                                                     # packed CHELSA grid, which you pack once with scripts/pack-climate.py
npm run dossier -- --index                           # the index, the search's files and the manifest
npm run dev                                          # vite dev: reads static/s/v3/ in place of the fixture
```

With no `--grid`, the pages are built without a habitat climate and say so. Each page's "Where this page came from"
section says which sources answered.
