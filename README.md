# Cultifolio

A plant species reference in which every figure says where it came from, a private record of your own plants, and what growers share of how they grow.

Cultifolio is for anyone who grows plants at home, indoors, on a patio or in a greenhouse, from succulents to leafy plants and orchids. It runs at https://cultifolio.com.

- **The reference:** a page for each species, built from public data (Kew's World Checklist, GBIF, CHELSA, NASA POWER,
  ETOPO, Natural Earth, iNaturalist, Wikimedia Commons, Wikidata, Wikipedia and others). Each figure says which source it
  came from and how it was derived. A source that did not answer is said to have not answered, never shown as none.
  Nothing on a species page is written by a person or by AI, apart from credited quotations and growers'
  own signed guides.
- **Your collection:** your own plants, spaces, propagation batches and labels, kept in your browser. Sync is optional
  and end-to-end encrypted, and the server stores only ciphertext. There are no accounts and no analytics.
- **Growers' guides:** guides growers post, each one's experience of growing a plant, signed, dated and shown beside the habitat's figures, never merged
  into them.

## Running it

Node 22, npm.

```
npm install
npm run dev                          # vite dev server
npm run build && npm run preview     # the Worker under wrangler dev, with a local R2 and KV, on http://127.0.0.1:4173
npm test                             # unit tests (vitest)
npm run e2e                          # browser tests (Playwright)
```

Out of the box the app serves a five-species fixture corpus (`fixtures/dossiers/`), enough to run everything and to test
with no network. `docs/ARCHITECTURE.md` ends with how to build a few real species on your own machine.

## Where to read more

- `docs/ARCHITECTURE.md`: how the parts fit and where each lives. Start here.
- `docs/METHOD.md`: the climate method in five minutes. `/about/how` in the app has the rules in full.
- `/about/formats`: the backup file, the change log and the sync wire format, so you can read your data without the app.
- `/about/data`: what of the reference can be downloaded, under which licence, and how to cite it. `CITATION.cff` cites
  the software.
- `docs/DEPLOY-CHECKLIST.md`: deploying and refreshing the corpus. `docs/DEPLOY.md` is the full reference.
- `docs/REVIEW-ROUND-<n>.md`: what each round of work changed and why. `docs/DEVLOG.md` is the earlier log.
- `SECURITY.md`: what the design promises, and where to report a fault.

The code has been written largely with AI coding agents (Claude) working to the author's briefs and under the author's
review. `docs/DEVLOG.md` says which rounds.

## Licence

The app is AGPL-3.0 (see `LICENSE`). The scripts under `scripts/` are MIT (see `scripts/LICENSE`), but most of them import
modules under `src/`, which are AGPL-3.0, so running them brings in AGPL code (see `NOTICE`). The data the reference is
built from carries its own licences, listed in `NOTICE` and on every page that shows it.
