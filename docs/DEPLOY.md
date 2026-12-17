# Deploying Cultifolio

This is the reference. The steps in order, for each kind of release, are in `docs/DEPLOY-CHECKLIST.md` (round 217); start there. The section numbers below are the ones the scripts print.

The app is a SvelteKit Worker on Cloudflare. The corpus (one JSON per species plus an index) lives in R2 and is read by the Worker; encrypted sync vaults live in the same bucket under `vault/`; KV holds the small counters (storage allowance, rate limit); a Durable Object counts new vaults per address, per day and in all. Nothing else runs anywhere. The climate grid is a build-time input only and is never uploaded.

Every command below runs from the project folder. In cmd, `npx` works as written. In Windows PowerShell 5 the `npx.ps1` shim is blocked by the default script policy: either write `npx.cmd` in place of `npx`, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. PowerShell 5 also has no `&&`; separate commands with `;`. Where a line differs between the two shells, both are given; a line given once is the same in both.

## 1. Once: the Cloudflare side

R2 has to be enabled in the dashboard before the API will create a bucket (R2 Object Storage → the one plan on offer; it asks for a payment method even though the corpus fits the free allowance, and the CLI reports `code: 10042` until it is done). Then:

```
npx wrangler login
npx wrangler r2 bucket create cultifolio
npx wrangler kv namespace create QUEUE
```

Both create commands offer to add a binding to `wrangler.jsonc`. For the bucket say no: the binding is already there as `STORE`, which is the name the code uses, and wrangler would add a second one. For the namespace say yes, binding `QUEUE`, and no to "connect to the remote resource for local dev" (local dev must not write real counters); check afterwards that `kv_namespaces` holds exactly one entry and that its id is your namespace's: the id in the repository's `wrangler.jsonc` is the author's, which no other account can deploy under. Do not skip the id: without the namespace the Worker refuses every vault creation (a 503, "not taking new vaults for now"), with or without the counter object, since KV is also where the per-address byte allowance and the request windows live; that is the right behaviour and also a site where sync does not work.

Set an R2 spend alert now, before anything is uploaded: Cloudflare dashboard → Notifications → add a notification of type "Billing usage" (or the R2 storage/operations alert your plan offers) at a threshold you would want to hear about. The storage allowance in the Worker caps each vault at 2 GB and each address at 3 GB a day, but a cap in code is not a bill you have seen.

## 2. Once per corpus: the upload

The corpus on disk is `static\s\v3\` since round seventy-eight (8,945 dossiers, each named by its page's id, `k<Kew plant_name_id>.json` or `g<GBIF key>.json`, plus `index.json`, `manifest.json`, the products under `p\`, the genus records under `g\` and `report.txt`; `static\s\v2\`, round seventy-seven's, named by GBIF key, is what it was written from). It is gitignored and, with `static/.assetsignore`, excluded from the Worker's static assets, so the only way it reaches the site is R2. Uploading nine thousand objects one `wrangler r2 object put` at a time takes hours; rclone does it in minutes and is Cloudflare's own recommendation for bulk R2 work.

Install rclone once (`winget install Rclone.Rclone`, then a new terminal window so it is on the path), then make an R2 API token in the dashboard (R2 → Manage R2 API tokens → Create Account API token, permission "Object Read & Write", "Apply to specific buckets only" → `cultifolio`, no TTL). The token page shows the two keys once and the endpoint URL with the account id in it. Configure a remote:

```
rclone config create r2 s3 provider=Cloudflare access_key_id=<key> secret_access_key=<secret> endpoint=https://<accountid>.r2.cloudflarestorage.com acl=private
```

A token scoped to one bucket cannot list buckets, so `rclone lsd r2:` answers 403; the check is `rclone ls r2:cultifolio`, which is silent on an empty bucket. Then, after `npm run dossier -- --index`, upload as section 5 says: everything but the manifest, then the manifest. `copy` is incremental, so a daily `--fill inat` followed by `--index` and those two lines is the whole refresh. Check it landed with `npm run live-check`, or:

```
npx wrangler r2 object get cultifolio/s/v3/manifest.json --remote --pipe | more
```

The Worker re-reads the manifest each minute per isolate, so a new corpus is live within a minute of the upload finishing.

Never upload `static\s\v1` or `static\s\v2` again (older schemas; the Worker reads only `s/v3/`), and never upload `bulk\`, `climate\` or `static\s\v3\report.txt`. Once the site serves `s/v3/` (round seventy-eight's step below, then a week), round seventy-seven's `s/v2/` can go from the bucket: `rclone purge r2:cultifolio/s/v2` (never before the deploy: until then the live Worker reads it).

Turn off Cloudflare's own page-view beacon for the zone: the dashboard's Web Analytics "automatic setup" injects `static.cloudflareinsights.com/beacon.min.js` into every HTML response at the edge, which is analytics under a site that says it has none (round eight, 1). Dashboard → Analytics & Logs → Web Analytics → the site → Manage site → disable automatic setup (or remove the site). The Content Security Policy blocks the script from running either way, but it must not be served at all. Check from outside, with an HTML Accept header (a bare `curl` does not get the injection):

```
curl -sH 'accept: text/html' https://cultifolio.com/ | grep -c cloudflareinsights
```

must print `0`.

## 3. Every deploy

### The gate, since round 174 (the review hand-off's 79a; the owner's yes of 3 December 2026)

Before a commit and a deploy: `node scripts/predeploy.mjs --tier=smoke` (from PowerShell, with `PW_WORKERS=2`,
`PW_WEBKIT_WORKERS=1`, `PW_FIREFOX_WORKERS=1` as before). It runs svelte-check, every unit test, then the smoke tier's
browser tests (`tests/e2e/smoke-tier.txt`: the paths a grower or a reader takes, round 63's corpus read through its
files among them) in every engine, strict: a test that passes only on its retry fails it. It ends "the deploy may go
ahead" and stamps the code, and `node scripts/deploy.mjs` then leaves out svelte-check and the unit tests for that code.

Since 5 December 2026 (the owner's rule: "nothing deploys without the full gate passing in every browser") the gate
before every deploy is `--tier=app`, the whole suite in every engine, strict; the smoke tier stays as a quick check,
never as the gate. Round 174's nightly run of the whole suite on GitHub (`.github/workflows/nightly.yml`) and the note
`node scripts/deploy.mjs` printed from it were removed in round 243: they ran a second time what the PC now runs before
every deploy, and failed each night from 4 to 8 December, emailing the owner.

Away from the PC, also since round 174: the type check and the unit tests run on every push (`checks.yml`), and the live
check runs every hour against cultifolio.com (`live-check.yml`, checked once more two minutes after a failure before the
run fails). A failed run of any of the three emails the owner; no address is written in the repository.

A test is in the smoke tier when a grower would lose work or a reader a page if it broke in one engine. Add a line to
`smoke-tier.txt` (the start of the test's title); `tests/unit/r174a-smoke-tier.test.ts` checks every line starts a title
and the filter picks nothing else.

```
node scripts/corpus-ready.mjs && npm run deploy
```

The first part, `scripts/corpus-ready.mjs` (round seventy-eight), asks the bucket for `s/v3/manifest.json`, the corpus this Worker reads, and stops the deploy, deploying nothing, while the bucket does not hold one, since a Worker deployed before its corpus would answer every species page with "could not be read"; `npm run deploy` alone does not ask (package.json is unchanged). Then `npm run deploy` runs `svelte-check`, the unit tests, the build, `wrangler deploy` and then `scripts/live-check.mjs` against `https://cultifolio.com` (another deployment sets `LIVE_CHECK_ORIGIN=https://your.site` in the environment, or passes the origin as the script's argument; the species page it checks is the first in the site's own sitemap unless `LIVE_CHECK_SPECIES=<slug>` names one; a deploy whose `/api/corpus` answers the fixture id fails the check, because that is a Worker with no corpus in R2), in that order, and stops at the first failure. The live check is the set of requests made by hand after every deploy since round fifteen: the name service three times (200 each, and it says whether the edge answered), the two headers on a prerendered page, a species page, the offline page and an API route, the beacon check, the reference under a stale corpus id (must be `no-store`), a forecast, and the vault route's 400 on a JSON null. Since round sixty-two every build ends with `scripts/check-bundle.mjs` (run by `scripts/attach-do.mjs`): it records a hash of the sources and fails the build when the root layout imports a module under src/lib/backup/ or src/lib/ui/grow/ (bar the few grow modules it draws on purpose, named in the script with their reasons), read by module path from the sources the build was made from and from the build's own entries, so the unit test's skip on a stale build no longer matters. Before a deploy, run the browser suite once in strict mode on a quiet machine: `node scripts/predeploy.mjs` starts its own fresh server, runs every browser test with `CI_STRICT=1` on four workers (`PW_WORKERS` to change it; WebKit is held to two of its own, `PW_WEBKIT_WORKERS`, and since round seventy-five Firefox to two of its own, `PW_FIREFOX_WORKERS`; the script says what each engine runs at before it starts), and exits non-zero on any failure or on a test that passes only on its retry. A round names its tier: `node scripts/predeploy.mjs --tier=corpus` after a round that changed only the corpus builder (the unit tests, then Chromium and the Chromium phone), `--tier=app` after a round that changed pages or the app (the unit tests, then every engine), and `--tier=launch` once before the public launch (svelte-check, the unit tests, then every engine on two workers). Each stops at its first failing step and says which. Since round sixty-seven a plain `npx playwright test` is strict as well: a test that passes only on its retry fails the run. That server asks no outside service (`--var E2E_OFFLINE:1`, from `playwright.config.ts`), so a PC that can reach GBIF runs the suite as the sandbox does. The strict run also runs the tests tagged `@phone` on a Chromium phone at Safari's page size on an iPhone (390 x 664, touch, Safari's user agent; round sixty-three). Safari's engine and Firefox run when named: install them once with `npx playwright install webkit firefox`, then `node scripts/predeploy.mjs --browsers=all` (or `--browsers=webkit`; `PW_BROWSERS=webkit,firefox` in the environment does the same). Naming WebKit also runs the phone tests on the real iPhone profile in WebKit. `--project webkit` is Playwright's filter: it runs Safari's engine alone (its desktop tests and, added by the script, its phone tests), with no Chromium and no Chromium phone, so it checks one engine and is not the run before a deploy; the script says so when it starts. An engine named but not installed stops the script before the build, with that install line. Tests that need Chromium's own features (a CDP session, a Chrome profile's text size, a layout-shift reading, `page.pdf`) are listed in `tests/e2e/helpers/engines.ts` or tagged `@chromium`, and are left out of WebKit and Firefox. The run starts only when the local server has answered its front page (`webServer.url`), not when its port opens, so no test pays the server's start. Each browser test that makes a sync vault does so from its own documentation address (`tests/e2e/helpers/address.ts`), so the five-a-day limit per address is never met by accident. It can be run alone with `npm run live-check`, or against a preview with `node scripts/live-check.mjs https://<worker>.workers.dev`. A failure after `wrangler deploy` means the new version is live and wrong: fix forward, unless section 6's checklist says a rollback is safe (round 197). The first deploy creates the Worker at `cultifolio.<account>.workers.dev`; the custom domain is added once in the dashboard (Workers → cultifolio → Settings → Domains & Routes → add `cultifolio.com`), after which every deploy serves both.

`SYNC_OPEN` is `"1"` in `wrangler.jsonc`: any vault can sync. Set to `"0"` in the file and deployed, a new vault is still made (and still counts toward an address's five a day) but its sync is refused with a 402, while vaults made before keep syncing (never delete it: `keep_vars` keeps a deployed variable the file no longer names, and a dashboard value is replaced by the file's on the next deploy, so the file is the one place that decides `SYNC_OPEN`). The vault-creation counters live in a Durable Object (`COUNTERS`, class `Counters`; `scripts/attach-do.mjs` exports the class from the built worker after every build), so a burst of creations is counted exactly; without the binding the KV counters bound approximately. The binding and its migration are these two entries in `wrangler.jsonc`, after `kv_namespaces`:

```
"durable_objects": { "bindings": [{ "name": "COUNTERS", "class_name": "Counters" }] },
"migrations": [{ "tag": "v1", "new_sqlite_classes": ["Counters"] }]
```

New vaults are also bounded: 5 per address a day and 20 per IPv6 /48 (a 429), and for everyone by a day's ceiling and a ceiling in all, 200 a day and 2,000 in all by default (a 503 whose sentence the sync page shows: "Sync has taken all the new vaults it can today…" for the day, "Sync is not taking new vaults for now…" for the total, and "Sync could not count new vaults just now…" when the counter object cannot be reached); the last two can be raised without a deploy by setting `SYNC_VAULTS_PER_DAY` and `SYNC_VAULTS_MAX` on the Worker (dashboard → Settings → Variables; `wrangler.jsonc` has `keep_vars: true` so the next deploy does not wipe them; a value that is not a whole number is ignored and the default holds). The launch's are 1,000 a day and 20,000 in all (round seventy-three, the owner's decision): set both before the announcement, and read them back on the dashboard. Every sentence on /about/formats that states one names the default and says the deployment may set more, so the about page stays true whatever the variables say, and the running totals live in the counter object (`Counters.totals(day)`; the KV keys `vaults:all:<day>` and `vaults:all` are the counts from before round twenty-one, and `vaults:all` seeds the object's total once). The object drops address keys older than two days by a daily alarm, and sleeps once nothing it sweeps is left (since round sixty-one the places are swept too, so the `vaults` object wakes every midnight while any vault holds one). Addresses are counted as an IPv4 address or an IPv6 /64.

Since round sixty the day's places and the places in all (`SYNC_VAULTS_PER_DAY` and `SYNC_VAULTS_MAX`, 200 and 2,000 by default) are both taken at a vault's first stored batch or photograph, not at its creation, so empty vaults made by a script spend neither. Past either, a vault that holds nothing yet has its first upload refused (503, with Retry-After to UTC midnight for the day's, a day for the total's). A counter object that does not answer refuses that first upload too ("The site could not count this vault just now; try again in a minute.", Retry-After 60): nothing is stored uncounted. A vault whose first upload was counted and then did not land gives its place back, unless another upload of it is still landing. Since round sixty-one a vault's meta says `filled` only once an object has landed, so a Worker stopped between the count and the write leaves a vault whose next upload is checked again.

Since round sixty-one a place is also reclaimed: a vault with no upload for 90 days gives its place back at the counter object's midnight sweep (the object keeps the day of each vault's last upload in `f:<vault>`), and its next upload takes a place again, under the ceiling in all but not under the day's (it is not a new vault). Nothing the vault holds is touched; reading it needs no place. If the places are full when it comes back, that upload is refused with "Sync is full for now. This vault had no upload for 90 days, so its place was given back…" (503, Retry-After an hour) until one is free or `SYNC_VAULTS_MAX` is raised. Since round sixty-two a place is given back only on evidence: the sweep writes `reclaimedAt` into the vault's `meta.json` (a conditional write; a vault whose meta cannot be written keeps its place until the next sweep), then, in one storage transaction per page of a thousand keys, deletes `f:<vault>`, writes `r:<vault>` and lowers `all`, so a sweep cut short loses no place. The transaction reads each judged place again and keeps any an upload touched while the metas were being marked; that vault's meta keeps `reclaimedAt` until its next write, which then asks the counter object and clears it. The `r:<vault>` notes are kept until the vault takes a place again, and never swept. A vault with no place entry and neither mark (counted at its creation before round fifty-eight, or first filled under round fifty-eight) is adopted at its next upload and not counted again, and a meta from before round fifty-eight is written `filled: true`. A write to a vault whose meta says `reclaimedAt` needs a checked place: a counter that throws or cannot answer refuses it (503, Retry-After 60); reads never need one. Places recorded before round sixty-one start their 90 days at the first midnight after the deploy. The KV fallback (no counter object) counts each vault once by its own key (`vaultplace:<id>`, kept for good, given back with the day's count when its first upload fails) and does not reclaim places. When the 2,000 run short, raise `SYNC_VAULTS_MAX`.

Each vault's counter object also holds what is being uploaded as leases of ten minutes (`p:<id>`), so an upload whose Worker died is not counted for good; a log line "an upload's lease was not released" is that case and needs nothing done. A removal and an upload of the same photograph wait for each other through the same object (since round sixty-two always a 503 with Retry-After 10, which the device retries without stopping the vault's other uploads). A removal holds a lease of no bytes (`p:rm:<receipt>`) from just before its R2 delete until its give-back, and a listing is not written while any lease is live, and is not made either (`generation()` says `busy`), so a request that would have listed while another upload is in flight asks `take` again without a listing, or is answered 503; a recount can neither count an upload twice nor take a removal off twice. The site's own calls to other services are capped in the counter object named `upstream` (round sixty-one): MET Norway, the NWS and GBIF each have a share of 600 calls a minute for every address together, and one address (an IPv4 address or an IPv6 /64) may take at most a tenth of a share in a minute, an IPv6 /48 four tenths. A US forecast takes from both MET's share and the NWS's, both or neither, so a refusal always names MET. A forecast whose NWS alerts were refused is kept at the edge and on the device for five minutes, not the hour. The cap constants live in `src/lib/server/caps.ts`. The count is kept in that object's memory for the current minute, so a restart of the object (a deploy) forgets at most one minute. A call held back is answered 503 "not asked: this site's calls are used up for this minute" (429 when one address has used its part), with Retry-After to the next minute; the frost watch then says the site held the call back, never that the source did not answer. Without the binding, or while the object does not answer (a log line says so), each isolate counts in its own memory and shares the count through KV once a second (`rl:upstream:<service>:<minute>` and `rl:upstream:<service>:<address>:<minute>`): exact for one isolate, rough for the site, since isolates that open the same minute each pass a share before they see one another's counts.

A vault's counter object marks its total stale when an upload's lease lapses, so the next request lists the vault again rather than keep the lapsed bytes counted for up to an hour. A listing that an upload landing (or a removal) crosses is never written; after two crossed listings the request is answered 503, "The site could not count this vault just now…", Retry-After 30 seconds, and the device tries again. The midnight sweep reads its keys a thousand at a time and at most a hundred thousand a run; past that it runs again a second later from where it stopped (`s:<prefix>` holds the place, deleted once done). Since round sixty-two each page of the sweep, its cursor included, is one storage transaction, and an expired lease's deletion and the stale mark are one too. An open of a vault whose two listings were refused answers the total already put right that day, when there is one.

A photograph's removal is decided by claims alone (round sixty-one): an upload that stores a photograph, or finds it already there with the same removal proof, claims its name for two days (`c:<key>`), and a removal the device made before that claim is answered 409 and asked again on a later run; once the claim is swept, it goes through. The proof is checked before anything else. Since round sixty-two photographs are stored by generation: the first under `vault/<id>/photo/<photoId>.bin` as before, a photograph stored again after its removal under `.g<digits>`, named by a pointer `vault/<id>/photoref/<photoId>.json` that a removal moves to its receipt by R2's conditional write before it deletes the generation it saw. Nothing needs migrating: objects stored before are their name's first generation, read where they are, and a pointer is written at a name's first removal under this code. Names removed before this deploy have no receipt. A photograph whose name holds a receipt is stored again only with the removal's proof (403 otherwise). An upload with the proof that finds the photograph already there writes the pointer too, naming the generation it found (`{ g: 'bin' }` for the first), so a removal whose conditional pointer write stalled past its hold fails its condition and answers 409. The receipt names the generation it removes (`was`), so a removal cut off after the pointer moved (an R2 delete that failed, the counter object throwing, the Worker stopped) is finished by the device's retry with the same proof, answered 200. Bytes no pointer names (a generation an upload stored and never named; a `.bin` left after a receipt), once ten minutes old, are removed at the next removal or upload of that photograph; until then they count against the vault. The pointers themselves are never deleted and not counted: each removal leaves about 150 bytes in `photoref/`.

The sync engine sends `X-Cultifolio-Sync: 1` on every request (round sixty-two); a write with `Origin: null` and no `Sec-Fetch-Site` (a browser from before `Sec-Fetch-Site`) is accepted only with it. A device still running the old engine in such a browser is refused as before until it loads the new build.

### Logs, faults and the operator's records (round sixty-seven)

Workers Logs is off (`"observability": { "enabled": false }` in `wrangler.jsonc`; a unit test, `tests/unit/r67s-server.test.ts`, fails while it or its invocation logs are on). With it on, Cloudflare kept every request's URL for days, the search typed into the picker, a grower's rounded site and every vault id among them, while `/about/how` says the server does not log paths. Do not turn it on in the dashboard either. `npx wrangler tail` still shows the Worker's log lines live, and keeps nothing.

What the server wants you to hear of is counted instead, by kind alone, in the counter object named `vaults` (`e:<day>`, kept a week) and mirrored to KV:

```
npx wrangler kv key list --binding QUEUE --prefix ops: --remote
npx wrangler kv key get --binding QUEUE "ops:faults:2026-10-10" --remote
```

`ops:faults:<day>` is `{ kind: count }` for that UTC day. The kinds: `release` (an upload's lease not released; it lapses in ten minutes), `giveback` (an address's bytes not given back after a failed upload; they come back at midnight), `hold` and `unhold` (a photograph's name could not be held or freed), `mark` (a photograph could not be marked for the sweep; the request waited), `strays` (unnamed bytes not removed at a touch; the sweep tries again), `creation` and `place` (the vault-creation or place counter did not answer; the request was refused for a minute or let go), `upstream` (the counter of outside calls did not answer; each process counted alone), `listing` (a vault's listing could not be counted; it went ahead), `reclaim` (a vault's meta could not be marked reclaimed; its place is kept), `sweep` (a photograph the sweep could not read on seven nights; its mark was dropped). A few a day are the platform's own blips. A kind that climbs day after day is a fault to look into with `wrangler tail`.

### New vault places: the attack and the remedy (round sixty-seven)

The day's new-vault places and the places in all (200 and 2,000 by default; the launch sets 1,000 and 20,000) are what bound spend, and they are also a switch anyone can throw: a place costs one vault creation and one stored object of a few bytes. Before this round forty IPv4 addresses (one /26) or ten IPv6 /48s spent the whole day by noon, every new grower that day was refused ("Sync has taken all the new vaults it can today…"), ten days of it filled the 2,000 then in all, and one tiny upload per vault every 89 days keeps the places for good.

Since this round each network (an IPv4 /24 or an IPv6 /48 around the uploading address) may take 10 of the day's places (`MAX_NEW_VAULTS_PER_NETWORK_PER_DAY` in `src/lib/server/sync.ts`); past that its first uploads are refused until midnight UTC with "Sync has taken all the new vaults it takes from this network today…". It now takes twenty networks to spend a day of the default 200 (a hundred at the launch's 1,000). And when half the day's places are taken, the counter object records it once, with the networks that took the most (`o:<day>`, kept to the end of the next day as the address keys are), mirrored to KV:

```
npx wrangler kv key get --binding QUEUE "ops:vaults:2026-10-10" --remote
```

`{ at, count, perDay, networks: { "<network>": places } }`. A quiet launch day stays far below half. If the record appears:

1. Read it. Networks near 10 places each, many of them new that day, and `wrangler tail` showing uploads of a few hundred bytes, are the attack; a spread of networks at one or two places each is real growers, and the answer is to raise `SYNC_VAULTS_PER_DAY` (dashboard → Workers → cultifolio → Settings → Variables; no deploy needed).
2. Block the attacking networks for `/api/sync/*` with a WAF custom rule (Security → WAF → Custom rules: `ip.src in { 203.0.113.0/24 2001:db8:7::/48 }` and `starts_with(http.request.uri.path, "/api/sync/")`, action Block). A rate-limiting rule on `/api/sync/vault` (POST, per IP, a few an hour) slows a spread-out attack.
3. Before the places in all fill (`SYNC_VAULTS_MAX`, 2,000 by default), raise it; it costs only storage, which the per-vault 2 GB still bounds (20,000 vaults could hold 40 TB at most, so the R2 spend alert of section 1 is what tells you first). Places held by attack vaults go back 90 days after their last upload; a vault kept alive by tiny uploads keeps its place. Nothing in the site removes a place by hand, by design; if an attack goes on past the blocks and the raised ceiling, it needs a change in code (a minimum of stored bytes before a vault holds a place against the ceiling in all is the next step the review of round sixty-six named).

Keep Cloudflare's "Pseudo IPv4" setting (Network) off: it replaces `CF-Connecting-IP` for IPv6 visitors with an IPv4 address of class E, which destroys the /64 and /48 grouping every count here relies on.

### Listings, limits and their words (round sixty-seven)

A vault's listings of its log (`GET /api/sync/log`) are counted in its own counter object: at most 1,200 R2 list calls an hour per vault (`LIST_PAGES_PER_HOUR`); past that the listing is refused 503 with Retry-After to the end of the hour and "Receiving is refused for now: this vault was listed as often as the site allows in an hour…". The walk cannot start at the cursor, because a batch's name begins with the hour of its last change, not of its arrival, and an offline device's batches arrive late with old hours. This bounds R2's Class A list operations at about 29,000 a day per vault, so by the ceiling of vaults; a holder of a token who grew a vault to fifty thousand tiny batches made every pull cost fifty. A counter object that does not answer lets the listing go (fault `listing`).

A /48's twenty new vaults a day are refused as "too many new vaults from this network today" (429); this and the address's own five and the day's ceiling all wait until midnight UTC (`Retry-After` to then; it was an hour, and the retry was refused again). A log batch of 16 KB or less is not counted against its address's 3 GB or its /48's 12 GB a day, so one heavy neighbour on a shared address no longer stops everyone's record sync until midnight; it still counts against its vault's 2 GB. A photograph whose pointer cannot be read is answered 503 with Retry-After 10 on GET and HEAD, never 404, and an upload of it waits the same way. New photographs get random ids; old ids are accepted as before.

The adapter's own cache at the edge answers a repeated public GET by its full URL before the Worker runs. The client names its build in those URLs (`v=<version>`), and an answer is kept only under the build that made it (`src/lib/server/build.ts`), so a deploy is not answered from the old build's copies. What the edge keeps, by URL: a search, a name lookup, an entries or sheets bucket, a window of catalogue rows, the sitemap's files (each under an address that names the corpus, `/sitemap-<corpus id>-<n>.xml`, since round eighty) and `robots.txt` for a day; the sitemap index `/sitemap.xml` for five minutes (a day before round eighty); a forecast for an hour (five minutes when the NWS refused or did not answer for its alerts); `/api/index` for five minutes; the world maps for a day; the build's own files for a year. Besides those, the Worker's own copies: the name lookups and old-name checks by query for a day, the sheets by bucket for a day, a forecast by rounded site for the hour, a search by query for a day, the front page and species pages as rendered for a minute.

### A cold start's CPU and memory (rounds seventy-three, seventy-six and seventy-seven)

Since round seventy-six the first request a fresh copy of the Worker answers reads only what it needs, by name: the manifest, the genera file (21 KB), and for a species page the card files of its address, its own species and each near species (about 14 KB each, since round seventy-seven; round seventy-six read name files of about 113 KB), its dossier and its genus's row file. It no longer reads the species index (5.8 MB) or builds name maps from it. Since round seventy-seven's corpus step the search does not read it either: a first search reads the search's directory files and one or a few key files. Measured in node on round seventy-two's corpus (`scripts/dev/scale/cold-routes.mjs`; round seventy-seven's figures in `scripts/dev/scale/results/r77m-cold.txt`): a cold first search for "aloe" took 132 ms and held 3.6 MB, where round seventy-six's took 240 ms and 12 MB, and at 50,000 made-up species 144 ms and 4.4 MB, where it took 959 ms and 54 MB; a cold species page took 67 ms and held 3.2 MB (round seventy-six's 86 ms and 5.5 MB; round seventy-five's 550 ms and 45 MB). On Cloudflare, after round seventy-six's deploy, a `wrangler tail` showed every request `ok`, with at most 298 ms of CPU; an uncached species page took 50 to 300 ms. Measure it once after a deploy, and again after any round that changes what a cold request reads.

1. Deploy with `npm run deploy`. A deploy starts fresh copies, so the next requests are cold ones.
2. Open a second window (cmd or PowerShell: the lines below are the same in both, with `npx` in PowerShell as the top of this file says) in the project folder and type `npx wrangler tail cultifolio --format json > tail.json`. It prints nothing; it writes every request to `tail.json`. Leave it running. (Windows PowerShell 5.1 writes the file in UTF-16 and cmd in UTF-8; the summary reads either.)
3. In a private browser window open `https://cultifolio.com/species/copiapoa-cinerea`, then the same page again, then `https://cultifolio.com/`, then `https://cultifolio.com/api/search?q=aloe`.
4. Wait ten seconds, go back to the second window and press Ctrl-C (in cmd, answer `Y` if it asks "Terminate batch job").
5. Type `node scripts/tail-summary.mjs tail.json`, in either shell. It prints:
   - how many requests the file holds, and how many came from search engines' crawlers (Googlebot, bingbot) rather than from you: a deploy is soon followed by crawlers on species pages, so most lines are often theirs;
   - a table by kind of page (species page, front page, catalogue, search, dossier API, other): the count, then the middle (median), the 90th percentile and the most CPU time, the same for wall time, all in milliseconds, and how they ended;
   - the five slowest requests by CPU, each with its address;
   - between rows of `!!!`, above and below the rest, every request that did not end `ok`;
   - a last line saying what to do next, by the rules below.

   `--all` after the file's name lists every request, one a line (it does so anyway when there are 20 or fewer).

The first request of a fresh copy has the largest CPU time; the second visit to the same page takes a few milliseconds. Requests can reach more than one copy, so there may be more than one large figure, and an uncached species page a crawler asks for costs what a cold one does (50 to 300 ms). When to act (the summary's last line says the same):

- Any outcome other than `ok`, in particular `exceededCpu` (the browser shows "Error 1102") or `exceededMemory`: act now. Note the address and tell the developer.
- On the Workers Free plan, a request may use 10 ms of CPU, which a cold start cannot meet. Move to Workers Paid before the launch: Cloudflare dashboard → Workers & Pages → Plans.
- On Workers Paid, a request may use 30 s of CPU by default. A cold species page under 300 ms, and a first search under 1,000 ms, need nothing. Over that, write it in the round's notes with the figures `tail-summary.mjs` printed.

If the summary says the file holds no CPU times (an older wrangler), the dashboard shows the same: Workers & Pages → cultifolio → Metrics → CPU time, whose highest percentile is the cold starts. If it says the file holds no requests, wrangler tail was not running while the pages were opened, or was stopped before they answered: do steps 2 to 5 again.

### The memory test at 50,000 species (rounds seventy-six and seventy-seven)

The scaling study (`docs/SCALE-STUDY.md`, section 2) found that the Worker as it was could not hold the reference past 25,000 to 40,000 species in Cloudflare's 128 MB, and that a Worker that holds no whole-index structure can. This test puts a made-up reference of 50,000 species behind a second copy of the Worker and reads whether Cloudflare ran it in its memory. It uses a bucket and a Worker of their own, `cultifolio-scale`, and never touches the live bucket, the live Worker or its counters. It takes about an hour, most of it the upload: about 2.5 GB in 69,000 files since round seventy-seven, whose search files are most of it (260 MB in 2,300 files before). Do it once, after round seventy-seven is deployed and its corpus step is done.

1. **Make the bucket.** In cmd or PowerShell in the project folder (every line of this test is the same in both): `npx wrangler r2 bucket create cultifolio-scale`
2. **Make the made-up corpus** from the corpus on disk (`static\s\v3`, after round seventy-eight's corpus step). Two commands; the second takes three minutes or so and prints `50000 species → scale\c50k/s/v3: corpus …, … products and … search key files`:

   ```
   npx tsx --tsconfig tsconfig.scripts.json scripts/dev/scale/synth-index.ts static/s/v3/index.json 50000 scale/index-50000.json
   node --max-old-space-size=8192 --import tsx scripts/dev/scale/synth-corpus.ts scale/index-50000.json static/s/v3 scale/c50k k2735933 k298116
   ```

   The first 8,945 species are the real ones; the rest are real entries with made-up epithets. Only two species have their data files: Copiapoa cinerea (k2735933) and Aloe vera (k298116).
3. **Upload it to the scale bucket**, the files first and the manifest last:

   ```
   rclone copy scale\c50k\s\v3 r2:cultifolio-scale/s/v3 --transfers 32 --checkers 32 --exclude manifest.json --s3-no-check-bucket --stats-one-line --stats 30s
   rclone copy scale\c50k\s\v3\manifest.json r2:cultifolio-scale/s/v3 --s3-no-check-bucket
   ```

   Check the bucket name twice: `cultifolio-scale`, never `cultifolio`.
4. **Deploy the scale Worker**: `npm run build`, then `npx wrangler deploy --config wrangler.scale.jsonc`. Its last lines give its address, `https://cultifolio-scale.<your subdomain>.workers.dev`.
5. **Watch it**: in a second window, cmd or PowerShell, `npx wrangler tail cultifolio-scale --format json > tail-scale.json`.
6. **Open, in a private window, one after another**: `<address>/species/copiapoa-cinerea`, `<address>/`, `<address>/api/dossier/k2735933`, `<address>/api/search?q=aloe`, `<address>/api/search?q=aloe%20verra` (a typing error, the search that reads most), and `<address>/species/aloe-vera`. Then wait ten seconds and press Ctrl-C in the second window.
7. **Read it**: `node scripts/tail-summary.mjs tail-scale.json`. Each request ended `ok` or, where the copy ran out of memory, `exceededMemory` (the page shows an error), which the summary prints between rows of `!!!`. Paste all it printed back to the developer. What the developer measured here, in Cloudflare's own runtime run locally (`wrangler dev`, which does not enforce the limit): see `scripts/dev/scale/results/workerd-heap.txt` (round seventy-six), `r77-workerd-heap.txt` and `r77-workerd-worst.txt` (round seventy-seven's search: at most 52 MB taken by the 200 typing errors that read most).
8. **Remove it all**: `npx wrangler delete cultifolio-scale` (answer `y`), then `rclone purge r2:cultifolio-scale`, then `npx wrangler r2 bucket delete cultifolio-scale`, and delete the folder `scale`.

### A test that passed only on its retry: `scripts/flake-check.mjs` (round seventy-five)

The strict run fails when a test passes only on its retry, and does not say whether that test fails one time in five or one time in five hundred. Before reading anything into such a test, or after a round that says it fixed one, run it many times:

1. In a cmd or PowerShell window in the project folder, type `node scripts/flake-check.mjs`. With nothing more, it runs the six tests that were flaky once in round seventy-four (the four still open, and two whose faults were fixed, as checks) in Firefox and WebKit, 20 times each, at two workers, with no retries.
2. Its first lines say what it will run and how long it should take (between one and a half and two hours for the whole list, most of it WebKit's 400-plant backup). It builds and starts its own server, as predeploy does; leave the window open until it ends.
3. At the end it prints one line per test and engine, such as `webkit   r64f 7: on a first visit …  19 passed, 1 failed`, and under it each failure's run number and first line. Send those lines back, with the `test-results` folders that hold a `trace.zip` (a failed Firefox or WebKit test keeps its trace).

To run fewer, name them: `node scripts/flake-check.mjs --engine=firefox --repeat=5 "r62bg 1"` runs one test in Firefox five times (the start of a title is enough; several names may be given). `--engine=` takes `firefox`, `webkit` or `chromium`, `--repeat=` the runs per test, and `--dry-run` prints the plan and the time without running anything. It is not the run before a deploy: it never retries and never stops early, and it exits with 0 only when every run passed. The deploy still waits for `node scripts/predeploy.mjs --tier=app` to pass strictly.

## 4. After the first deploy, once, by hand

Open the site in a private window and walk it: a species you know (the climate, the marker caption, the photographs and their credits), search for a species, add a plant, follow another, `/` shows your list, export a backup, `/about/how`. Then on a phone: the same species page, the climograph legible, no horizontal scroll. Then sync: create a vault on one device, join from the other with the key, edit on both, watch them agree. Then check `npx wrangler tail` for a minute while doing it; the only errors should be the ones you caused.

Then the three things the code cannot do for you: confirm in the dashboard that the R2 bucket is private (no public bucket URL, no r2.dev subdomain), that the KV namespace holds `bytes:` and `rl:` keys after the sync test, which proves the binding is the real one, and that the `cloudflareinsights` check in section 2 prints `0`.

## 5. Refreshing the corpus later

**The corpus step is one command (round seventy-two).** `node scripts/corpus-step.mjs` runs the round's plan (`scripts/corpus-plan.txt`) in order: a backup, the fills, the rebuilds, `--index`, the upload and the live check. Everything it prints also goes to `corpus-step.log` in the project folder, and each finished step is recorded in `corpus-step.json`, so the same command carries on where it stopped. It stops with one sentence and the command to type next. The day's answers of GBIF, Wikidata, Kew and the rest are kept in `cache\upstream\` for that day only, so running it again the same day asks only what did not answer; the folder can be deleted at any time. Type it with `node`, not `npm run`: under `npm run`, Ctrl-C asks "Terminate batch job (Y/N)?" (either answer is safe). The steps below are round seventy-nine's full build, then round seventy-eight's, round seventy-seven's, round seventy-six's and round seventy-three's; the next section's two rclone lines and `--keep-list` are what the command runs, kept for reference.

### Round seventy-eight's corpus step: pages keyed by Kew's plant_name_id

**What changes, and why.** A species page's id was GBIF's backbone key, which GBIF has frozen since 2023 and calls obsolete. Now it is Kew's: `k` and the plant_name_id of the taxon Kew's World Checklist accepts for the page (`name.kew.entry`, which `--fill kew-names` reads), where that taxon is the page's alone; otherwise `g` and the page's GBIF key. Addresses do not change (they are names), and a grower's plants keep the GBIF keys they hold: each page's files hold its GBIF key beside its id, and a GBIF key finds its page. The dossier's shape changed, so the corpus is dossier version 3, under `static\s\v3` and the bucket's `s/v3/`, written once from `static\s\v2`, offline, in a few minutes. Nothing is asked of any source.

On the corpus of 8,945 pages, 8,916 take Kew's id and 29 keep their GBIF key, each listed with why in `ids-gbif.txt`: 15 whose Kew rows do not decide which taxon the page is (Harpephyllum caffrum, Aphelandra squarrosa, Handroanthus impetiginosum and others), and seven pairs that Kew holds as one taxon (Ceropegia melanops and C. nigra, Copiapoa calderana and C. boliviana, Weingartia pulchra and W. canigueralii, Drosera parvula and D. paleacea, Echeveria peacockii and Dudleya pulverulenta, Ceropegia cereiformis and C. nubica, Echeveria sessiliflora and E. pinetorum). Which of a pair is Kew's is not guessed: a merge decides it, and the kept page takes the Kew id at the next `--index`. You decided to merge all seven (2026-10-19), each into the page under Kew's accepted name; they were listed in `scripts/merged-pages-79.txt`, are in `scripts/merged-pages.txt` since round seventy-nine, and are applied by its full build, not by this step, which changes no page's content. Until then each of the fourteen keeps its GBIF key.

**The order: this step first, then the deploy. It is checked.** Round seventy-seven's Worker, live now, reads only `s/v2/`; this step writes and uploads `s/v3/` and touches neither `static\s\v2` nor the bucket's `s/v2/`. This round's Worker reads only `s/v3/`. Deployed first, it would find no corpus of its version. So this round's deploy command is `node scripts/corpus-ready.mjs && npm run deploy`: `scripts/corpus-ready.mjs` stops it unless the bucket holds `s/v3/manifest.json`. A plain `npm run deploy` does not check (package.json is unchanged), and a Worker deployed without the check answers 503 "The reference could not be read just now", never the four test species. What the live site serves at each point:

| After | The bucket holds | The live Worker | The site serves |
|---|---|---|---|
| nothing yet | `s/v2/` | round seventy-seven's | round seventy-seven's corpus from `s/v2/`, as now |
| steps 1 and 2 (backup, `--rekey`, review) | `s/v2/` | round seventy-seven's | the same: nothing has left the PC |
| step 3 (the upload) | `s/v2/` and `s/v3/` | round seventy-seven's | the same: that Worker never reads `s/v3/` (measured: 0 reads of `s/v3/` and every answer byte for byte the same with both in the bucket) |
| step 4 (`node scripts/corpus-ready.mjs && npm run deploy`) | `s/v2/` and `s/v3/` | this round's | the same species, pages and addresses from `s/v3/`, each page under its new id; a page's GBIF key in `/api/dossier/<key>` moves to its id |
| the purge, a week later | `s/v3/` | this round's | the same |

**Going back.** Until `s/v2/` is purged, `npx wrangler rollback` brings back round seventy-seven's Worker, which reads `s/v2/` as it did; nothing of `s/v2/` is deleted by this step. The purge, once you are happy and no sooner than a week after the deploy, ends that way back: `rclone purge r2:cultifolio/s/v2`.

**Step 1.** In the project folder, type `node scripts/corpus-step.mjs`. The backup step says `static\s\v3` is not there yet and that `static\s\v2`, which this step only reads, is the backup. Then `--rekey` writes every dossier of `static\s\v2` under its id in `static\s\v3`, copies the genus records, and writes the index, the products and the manifest of version 3. Its lines include:

```
  page ids: 8916 by Kew's plant_name_id, 29 by GBIF's key (ids-gbif.txt says why); 8945 dossiers written under a new id
  … genus records copied to static/s/v3/g
  index: 8945 species
  corpus …: 8945 species in 32 buckets, 64 posting files, … search key files (… MB) → static/s/v3/p/ (… files written, …); manifest.json names it
```

**Step 2. Review.** It stops with "Review before going on". Good looks like this: the four lines above, `ids-gbif.txt` listing 29 pages, the review line saying "0 dossiers differ from the backup of corpus … apart from their ids", and no `drops.txt`. On the dry run of round seventy-seven's copy here (8,947 species, round seventy-three's two merged pages not yet pruned, so 31 kept their GBIF key), it said 8,947 dossiers written under a new id, 1,321 genus records copied, 13,899 product files written (365 MB), and "0 dossiers differ from the backup … apart from their ids"; a second `--index` wrote nothing and every file was the same. Then `node scripts/corpus-step.mjs --go-on`.

**Step 3. The upload.** It runs by itself: every file of `static\s\v3`, about 24,000 files and 660 MB this once (289 MB of dossiers, 365 MB of products, 5 MB of genus records), since every dossier has a new name and the products are under the new folder. Later refreshes upload only what changed, as before.

**Step 4. The deploy.** The step stops again: "The corpus is in the bucket under s/v3/, which the site does not read yet". Now deploy as section 3 says (`node scripts/predeploy.mjs --tier=app`, then `node scripts/corpus-ready.mjs && npm run deploy`); its first line says "corpus-ready: the bucket holds corpus … under s/v3/". Then `node scripts/corpus-step.mjs --go-on`: the live check, which must find the site serving the corpus on disk.

**Afterwards.** The prune (`--prune`) is of `s/v3/p` now. `s/v2/` can be deleted from the bucket a week later with `rclone purge r2:cultifolio/s/v2` (section 2), and `static\s\v2` from the PC once you no longer want it as the backup.

### Round seventy-eight: the build's sources and the species list

**Nothing more to run for these parts.** The step above writes every page again under its id and builds nothing: no source is asked and no page's content changes, so a page keeps its papers, photographs and summary as they are until it is built again. What the build now does differently, for the next build:

- **Literature is off** (your decision 2). The build asks OpenAlex nothing, and `OPENALEX_KEY` is read by nothing. A page built from now on shows, under Papers, "Not checked. Papers are not yet asked for this reference; a later fill takes them from OpenAlex's free snapshot." A page built before keeps its papers until it is built again; an offline re-derivation (`--offline`, `--rederive`) carries them, as it carries everything it does not ask. `--fill openalex` says this and stops.
- **Wikidata and Wikipedia are asked in batches**, 500 species ahead of the build: one SPARQL query for the items of 200 GBIF keys, one read of 50 items, one read of 20 Wikipedia leads. Their answers stand in for the requests the build made species by species. On 50 real species (`scripts/dev/scale/r78b-batch-proof.ts`, 2026-10-19), Wikidata and Wikipedia went from 158 requests to 14, and the dossiers were the same, field for field, for 42; the other 8 differ only in the summary's text, which is now Wikipedia's lead as written, brackets kept ("Heptapleurum actinophyllum (formerly Schefflera actinophylla) is a tree…"), where the per-species summary left them out. `--no-batch` asks species by species, as before.
- **Wikimedia's sites are paced as one**: Wikipedia, Wikidata and Commons together at most one request every 0.35 s (171 a minute), under Wikimedia's 2026 allowance of 200 a minute for a named client across all its sites. Each was paced on its own at 0.25 s before, which together could pass it.
- **Kew's names come from Kew's file** when the build has it (`--bulk bulk`): the IPNI and POWO numbers a page links, the name it cites, and every Kew reading of a proof, which GBIF's copy of Kew's checklist answered once a species or more. On 155 names it gives the same rows as GBIF's copy, 12 of them in another order (`scripts/dev/scale/r78b-kew-proof.ts`). `--kew-api` asks GBIF's copy, as before.
- **iNaturalist's day is kept across runs**: every run of a UTC day together asks iNaturalist at most 4,000 times (9,000 before round eighty; "Round eighty: iNaturalist", below) (counted in `cache\day-budget\`, which can be deleted at any time; `--inat-budget <n>` names another number), then the run stops with exit 3 and the same command the next day goes on. `--fill inat --cultivated` asks the cultivated photographs alone.
- **Cultivated photographs by your rule of 2026-10-19.** The build asked iNaturalist for research-grade observations marked captive, and iNaturalist makes every captive observation casual (3 such plant observations in all of iNaturalist; none of today's 8,947 pages had a cultivated photograph). It now asks for observations marked captive or cultivated with open-licence photographs (`captive=true`, `photo_license=cc0,cc-by,cc-by-sa`, `photos=true`, `identifications=most_agree`) and takes one only when its identifications agree: at least two current identifications, the community taxon its own taxon, and none disagreeing (`identifications[].current`, `community_taxon_id`, `num_identification_disagreements`, `taxon.ancestor_ids`). The page marks them "cultivated", and "in cultivation" in their credits, as before. On 100 real species, `--fill inat --cultivated` made 101 requests and 33 species gained 567 photographs. Every page's cultivated record of the rule before is asked again by the next `--fill inat`.

- **The species list** (agent S; your decisions 1 and 5, and your clause "and every species already in the reference"). `scripts/species-list.txt`, written by `scripts/select-species.ts`, holds 48,368 species: every species Kew accepts with at least three cultivated records (iNaturalist's observations marked captive or cultivated and GBIF's living-specimen records of living collections, genebank and germplasm datasets not counted, each dataset listed with why in `scripts/counted-datasets.txt`, `excluded-datasets.txt` and `undecided-datasets.txt`), every accepted species of the 173 collector genera, and every species already in the reference. Each line gives Kew's plant_name_id, the name, why it is there and its GBIF key; 46,041 have a GBIF key. It changes nothing live: the site's pages are today's until round seventy-nine builds from it. To make it again (only when you want fresher counts; the committed one is complete): `npm run bulk -- wcvp` if `bulk\wcvp_names.csv` is not there, GBIF's backbone export `simple.txt.gz` into `bulk\backbone\` (https://hosted-datasets.gbif.org/datasets/backbone/2023-08-28/simple.txt.gz), then `node --max-old-space-size=4096 --import tsx scripts/select-species.ts` (about 20 minutes the first time, about a minute after).
- **The build and the bulk fetch read the list by GBIF key.** `npm run dossier -- scripts/species-list.txt …` builds each species by the GBIF key on its line, and `--index` names its page by Kew's id; a species the list gives no GBIF key (2,327) was built only where a page on disk had its id (none is matched by its name, rule 3); since round seventy-nine each is built from Kew's file (below). `npm run bulk -- gbif scripts/species-list.txt` asks GBIF's download for the list's 46,041 keys and matches no name.

### Round seventy-nine: the full build of the species list

**What waits on what.** The full build of `scripts/species-list.txt` (48,357 species since round eighty, 46,022 with a GBIF key) waits only on GBIF's occurrence records for the list. You asked GBIF's helpdesk on 2026-10-20 to enable SQL downloads for your account. If they do, the **SQL download** (about 4.8 GB, with an images' download of about 1.5 GB beside it) replaces the **Darwin Core Archive** (DWCA, about 65 GB), which is the fallback if they refuse or are slow. The build reads either, and both give the same pages from the same records (the proof is in the GBIF part below). Everything else is ready: the 2,327 species without a GBIF key (your decision 1), the seven merges (decision 2), iNaturalist's open data and the budgeted fill (decision 3), the institution rule from the cross-checks (decision 5), and the index, upload and Worker at the full size.

This section is one walk, in the order you type it. The parts after it give each step's detail, what good output looks like and what to do when something else comes back. Every time and size is an estimate from a rate measured here or on your PC, each part says whose, until your PC measures it: there is no `occurrence.zip` or climate grid here, so the build, the fills and the upload could not be run at this size.

**The walk.**

| Step | What you type | How long | Disk on the PC |
|---|---|---|---|
| 0. This round's Worker, on the corpus live now (any day before step 5's upload; now is best) | `node scripts/predeploy.mjs --tier=app`, then `node scripts/corpus-ready.mjs && npm run deploy` | as long as your last `--tier=app` run, then a few minutes | none |
| 1. GBIF's counts (any day, no account) | `npm run bulk -- gbif-count scripts/species-list.txt` | about 45 minutes (53 here) | small |
| 2a. GBIF's records, SQL route (once SQL downloads are enabled) | `npm run bulk -- gbif-sql scripts/species-list.txt --wait`, and in a second window `npm run bulk -- gbif-media scripts/species-list.txt --wait` | GBIF's preparing time (not known; round seventy-two's 12.7 GB DWCA took 67 minutes), then about 10 minutes to fetch at 100 Mbit/s | about 4.8 GB and 1.5 GB |
| 2b. GBIF's records, DWCA route (if GBIF refuses or is slow) | `npm run bulk -- gbif scripts/species-list.txt --wait` | GBIF's preparing time, then about an hour and a half to fetch at 100 Mbit/s, seven hours at 20 | about 65 GB |
| 3. iNaturalist's open data (any day; the export of 2026-09-27, the next due about 27 October) | the four `curl` lines of the iNaturalist part, then `npx tsx scripts/inat-open-load.ts bulk\inat-open` | about 45 minutes to download at 100 Mbit/s, then under an hour to read | 34.1 GB of downloads (keep 36 GB free), and the 1.1 GB file it writes |
| 4. GBIF's backbone export, if `bulk\backbone\simple.txt.gz` is not there from round seventy-three | the address in round seventy-eight's list part | minutes | 466 MB |
| 5. The plan, to the first upload | `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt`, and the same with `--go-on` at each of its two review stops (each stop prints the command) | a day to a day and a half (below) | about 10 GB besides the downloads |
| 6. The list's paragraph, deployed | commit `src/routes/about/how/+page.svelte`, then `node scripts/predeploy.mjs --tier=corpus`, then `node scripts/corpus-ready.mjs && npm run deploy` | as long as a `--tier=corpus` run, then a few minutes | none |
| 7. The cultivated fill, over about five more days from round eighty's code ("Round eighty: iNaturalist") | `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt` once a day after midnight UTC, until it goes past the fill; then the same with `--go-on` at its last review stop | about three hours a day (one request every 2 s, at most 4,000 a day, round eighty), unattended, then minutes for the second upload | small |
| 8. The cold-start check | section 3, "A cold start's CPU and memory" | minutes | none |
| 9. The prune, a day or more after the last upload | `rclone version` (1.65 or later), then `node scripts/corpus-step.mjs --prune`, then `node scripts/corpus-step.mjs --prune --go-on` | minutes | none |
| 10. The purge of `s/v2/`, on or after 26 October (your reminder; a week after round seventy-eight's deploy) | `rclone purge r2:cultifolio/s/v2` | a minute | none |

**Step 0. This round's Worker first, on round seventy-eight's corpus.** Round seventy-eight's Worker cannot read a page without a GBIF key: its schema requires one, so it answers 503 "This species page could not be read just now" for each of the 2,327 (measured here: round seventy-eight's build, given a corpus holding K's Hesperocyparis lusitanica, answered 503 for its page and its `/api/dossier/k457911`, and everything else as this round's did). And the upload's last file, the manifest, is what switches the live site to the new corpus. So this round's Worker goes live first, on the corpus live now, which it serves as round seventy-eight's Worker does. That was measured too: both Workers, built from r79base and from this round, answered all 18,285 paths of round seventy-seven's corpus written as round seventy-eight wrote it (every species page's HTML and data, every `/api/dossier/<id>`, 300 lookups by GBIF key, the front page, the sitemaps, `/api/corpus`, 14 searches, every entry and sheet bucket and the three catalogues) the same, once this round's changes to every page on purpose are set aside: the species page's held "Your notes: none yet" line and the styles that hold it (agent F's), and the empty places of agent K's not-checked lines (`scripts/dev/scale/r79m-worker-proof.mjs`, `scripts/dev/scale/results/r79m-worker-proof.txt`). `/api/corpus` also says `"keyless": true`. **It is checked:** the plan's upload step asks the live `/api/corpus`, and while the corpus on disk holds a page without a GBIF key and the live Worker does not say `"keyless": true`, it stops, uploads nothing, and says: "Deploy this round's Worker first, on the corpus live now (node scripts/predeploy.mjs --tier=app, then node scripts/corpus-ready.mjs && npm run deploy), then run: node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt". `corpus-ready` passes, since the bucket holds round seventy-eight's `s/v3/manifest.json`. Good output: the deploy's live check passes, and the site shows the same pages as before.

**Steps 1 and 2. GBIF's records.** The counts first, by either route; then whichever download GBIF lets you have. Each request asks for the list's 46,041 keys and, since your decision on K's offer, for the 1,956 keys of `scripts/extra-keys-kew.txt` too (the names Kew's file holds as 1,415 of the species without a GBIF key); the first line says so: `… of the 2327 species with no GBIF key in the list, 1415 are asked by the 1956 keys Kew's synonymy gives them (scripts/extra-keys-kew.txt), never by their name; the other 912 are left out of the download …`. They add little (GBIF's count API, 2026-10-20, `scripts/dev/scale/results/r79m-kew-keys.txt`): 1,944 of the keys hold at most 100,000 records each, 3.9 million records in all, so about 1.8 GB more DWCA or about 0.13 GB more SQL download, and the request is 47,114 keys, still within one request; the other 12 keys hold more than 100,000 each and go to the API path, as the list's heaviest species do; the images' download gains at most 1.25 million records with images (fewer without iNaturalist's dataset), at most about 0.6 GB. 1,356 of the 1,415 pages get records; 59 read keys that hold none, and say so ("none", having been asked). Each `--wait` request writes its request file first, asks GBIF, then checks every 30 seconds and fetches it to `bulk\occurrence.zip` (and `bulk\media.zip` on the SQL route). If GBIF answers 403 to `gbif-sql`, SQL downloads are not enabled yet: take the DWCA route, or wait; nothing is lost. The GBIF part below says every answer GBIF may give and what to do. Delete round seventy-two's 12.7 GB `bulk\occurrence.zip` once the new one is fetched: the build refuses it.

**Step 3. iNaturalist's open data.** The four files, then one read of them, which writes `bulk\inat-wild.jsonl`. The plan's wild pass reads that file; nothing asks iNaturalist for a wild photograph again.

**Step 5. The plan, to the first upload.** `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt` runs `scripts/corpus-plan-full.txt` in order, with its stops. Each finished step is kept in `corpus-step.json`, so after any stop the same command carries on. Every stop prints the command to type next, with its `--plan`; and given no `--plan`, a run carries on with the plan the last run left unfinished, so a `--go-on` typed without it does not start round seventy-eight's plan instead:

| Plan step | What it does | How long | Disk |
|---|---|---|---|
| backup | copies `static\s\v3` (round seventy-eight's 8,945 pages, corpus `c14b776c7296ad11`) to `backups\v3-c14b776c7296ad11` | a minute or two | 0.7 GB |
| `--list-extra-keys scripts/species-list.txt` | the other GBIF keys each page reads, the merged pages' among them, from Kew's file and the backbone export, for every page the build will write (round eighty: 1,348 keys on 1,206 pages) | about three minutes (measured here at the list's size) | small |
| the build (`--renew`) | every species of the list, round seventy-eight's pages among them (round eighty): the records and GBIF's photographs from `bulk\`, the institution rule, Kew's range and names, the climate, GBIF's three requests a species, Commons, POWER's new cells, Wikidata and Wikipedia in batches; the 2,327 species without a GBIF key from Kew's file, 1,415 of them with GBIF's records under the keys Kew's synonymy gives them, the other 912 "not checked"; nothing of iNaturalist yet | reading the download first (the SQL download about 10 minutes, the DWCA about an hour), then about 19 hours (1.4 s a species, agent B's), plus up to 12 hours of POWER's new cells (the scaling study's bound) | dossiers 1.5 to 1.9 GB; `cache\upstream\` a GB or two for the day; POWER's cells up to about 3 GB |
| review | the build's lines (below) | you | |
| `--prune-followed` | the merged pages leave, but Echeveria peacockii (round eighty, below) | seconds | |
| `--fill inat --wild --bulk bulk` | iNaturalist's wild photographs from the open data, every page, no request to iNaturalist | about 20 minutes (3.6 for 8,947 pages here) | |
| `--index` | the index, the products, the manifest | 10 to 30 minutes (17 here at 48,368, 1.8 GB of heap) | products about 2.5 GB |
| review | the index's lines and the list's paragraph (below) | you | |
| upload | about 117,000 objects and 4.4 GB to `s/v3/`, the manifest last; only once the live Worker is this round's | half an hour to an hour (an estimate) | |
| live-check | the site serves the corpus on disk | minutes | |

On disk at the most, then: on the SQL route about 6.3 GB of GBIF's downloads, on the DWCA route about 65 GB; plus iNaturalist's 35 GB until step 7 is done; plus about 10 GB for the backup, the dossiers, the products, the day's cache, POWER's cells, Kew's files and the backbone export.

**The first review: good looks like this.** The build's lines say:

- `GBIF occurrences from bulk/occurrence.zip (… MB zipped, 00…-26….csv streamed)` on the SQL route, or `(… occurrence.txt streamed)` on the DWCA route, then `… rows → … taxa, … rows kept (≤2000 each)`;
- the photographs: `GBIF photographs' records from bulk/media.zip …; iNaturalist's dataset left out of it` and `… image rows → … species with openly licensed photographs` (SQL), or `GBIF photographs from multimedia.txt of bulk/occurrence.zip…` (DWCA). If it says GBIF's photographs are not asked, run `npm run dossier -- --fill gbif --bulk bulk` before going on;
- `scripts/species-list.txt: a species list of 48357 species: 46022 built by their GBIF key, 2335 with no GBIF key in the list … built from Kew's file by their plant_name_id, never matched to GBIF by their name`, and `2335 species without a GBIF key read from Kew's file, to be built from it` (the counts since round eighty, below);
- `Kew's names: … answered from Kew's file`;
- about 48,357 species built (or kept, after a stop);
- near the end, `Institution rule (Wikidata's 6656 botanic gardens, herbaria and zoos, 1 km): …`. Expect records left out on about a third of the species that have records (on round seventy-seven's corpus, 2,651 of 7,776 species, 1.8% of the open points), and read its list of species that lost their habitat climate whole if it names more than a few dozen;
- `drops.txt`, if it is there, naming nothing unexpected.

Then `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt --go-on`.

**The second review: good looks like this.** `index: <n> species`, n about 48,350 (the list's 48,357 less the merged pages that left at `--prune-followed` and any the build said it could not build); `page ids: … by Kew's plant_name_id`; the corpus line, about 64,000 search key files and about 2,100 MB; nearly every dossier differs from the backup, since every page is built anew. Then, in the same window, the list's paragraph for `/about/how` (agent F's script; seconds, offline):

```
node scripts/about-how-r79.mjs
node scripts/about-how-r79.mjs --write
```

The first says what it would write: `about-how: the list holds 48,357 species; the reference (static/s/v3/index.json, N pages) holds 48,357 of them, every one; Aloe 199 of 611, Euphorbia 401 of 2118.` If it says the reference holds fewer and asks for the reason, use `--write --why "<the build's own words>"`. The page is deployed in step 6, once the corpus it describes is live. Then `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt --go-on`: the upload (which stops at once if step 0 was not done) and the live check, which must find the site serving the corpus on disk.

**Step 6. The list's paragraph, deployed.** Commit `src/routes/about/how/+page.svelte` (the only file `--write` changed), then `node scripts/predeploy.mjs --tier=corpus` (only an about paragraph changed) and `node scripts/corpus-ready.mjs && npm run deploy`. Its live check passes, and `/about/how` says the reference holds the list's species.

**Step 7. The cultivated fill, over about six days.** After the live check, the plan goes on with `--fill inat --bulk bulk`: iNaturalist's API for the cultivated photographs of every page, and the taxon of a page without one (most of the 2,327 without a GBIF key, whose wild photographs then come from the open data file too), about 49,000 to 54,000 requests at 9,000 a UTC day. Each day it stops at the allowance with "the day's allowance is spent … Run the same command again tomorrow, after midnight UTC"; type the same command the next day. Meanwhile the site serves the corpus of step 5, each page's cultivated set "not checked" until its turn. From round eighty's code on, the same step also asks the API for the 24 most-voted wild observations of each page whose taxon the open data holds more than 24 of ("Round eighty: the most-voted wild photographs", below), and asks several taxa a request, at most 4,000 a day, so the rest of the fill is about five days ("Round eighty: iNaturalist", below). When the fill has finished (`… filled. Every dossier has been asked for its photographs.`), the plan runs `--index` again, stops for a last review (the same species count as at the first upload), then uploads only what changed and runs the live check. Then delete `bulk\inat-open` (34 GB).

**Step 9. The prune.** At least a day after the last upload (the prune leaves anything uploaded less than a day ago), so round seventy-eight's products leave the bucket. It needs rclone 1.65 or later since this round (`rclone version`; `winget upgrade Rclone.Rclone`); an older one stops at the listing with nothing deleted. The index part below says what its dry run prints.

**Step 10. The purge of `s/v2/`.** Round seventy-seven's corpus, which no Worker since round seventy-eight reads: `rclone purge r2:cultifolio/s/v2`. It does not wait on the build: on or after 26 October, before or after the upload. It keeps two corpora around a refresh (about 7 GB) inside R2's free 10 GB.

**What the live site serves at each point.**

| After | The bucket holds | The live Worker | The site serves |
|---|---|---|---|
| nothing yet | `s/v2/`, and `s/v3/` with round seventy-eight's 8,945 pages | round seventy-eight's | round seventy-eight's corpus |
| step 0 | the same | this round's | the same pages, data and addresses (measured, above); the species page holds its notes line while the collection opens |
| steps 1 to 4, and step 5 to its second review | the same | this round's | the same: nothing has left the PC |
| step 5's upload and live check | `s/v3/` with the full corpus, and round seventy-eight's products until the prune | this round's | about 48,360 pages, among them the 2,327 without a GBIF key, 1,415 of them with GBIF's records under the keys Kew's synonymy gives them; wild iNaturalist photographs from the open data; cultivated sets "not checked" |
| step 6 | the same | this round's, with the list's paragraph | the same, and `/about/how` says how many of the list's species the reference holds |
| step 7 | the same, the fill's changes added | this round's | the cultivated photographs, and iNaturalist's photographs on most pages without a GBIF key |
| steps 9 and 10 | `s/v3/` only, and only the files the live corpus names | this round's | the same |

**Going back.** Before step 5's upload, `npx wrangler rollback` brings back round seventy-eight's Worker, which serves the same corpus. After it, round seventy-eight's Worker would answer 503 for the 2,327 pages without a GBIF key, so go back by the corpus instead, with this round's Worker kept: copy `backups\v3-c14b776c7296ad11` back into `static\s\v3` and upload it (the two `rclone copy` lines of section 5 and the manifest last), which serves round seventy-eight's corpus again.

#### GBIF's records, by either route (agent D)

**Both routes.** The **SQL download** (format `SQL_TSV_ZIP`), which GBIF's helpdesk enables per account, or the **Darwin Core Archive** the build has always read, which needs nothing enabled. Both are asked for exactly the same records (the list's keys, with coordinates, no geospatial issue, present), and the build reads the same columns from each, so the pages are the same by either route ("The proof" below). The difference is size and photographs: the SQL download holds only the 15 columns the build reads and none of GBIF's photographs, so beside it you fetch a small DWCA of the records with images (the images' download).

**Your GBIF account, once per window.** In cmd, in the project folder (`cd /d "C:\path\to\AI Work\cultifolio"`):

```
set GBIF_USER=yourname
set GBIF_PASSWORD=your password
set GBIF_EMAIL=you@example.org
```

`GBIF_USER` is your GBIF user name, not your e-mail address. No space after `=`.

**The counts (walk step 1; no account needed, about 45 minutes, any day).** `npm run bulk -- gbif-count scripts/species-list.txt`. It counts the list's records with GBIF's count API, one request a second, and keeps the counts in `bulk\counts.json` and `bulk\media-counts.json`, so a second run is quick and the requests below reuse them. Good output ends like this (here, 2026-10-20):

```
  45170 species with 142.3 M records go in the download; 871 species with more than 100000 records each (307.4 M in all) are left to the API path, listed in bulk/api-path.txt
  records: 142.3 M … by the species facet
  the Darwin Core Archive (gbif): about 64.9 GB
  the SQL download (gbif-sql): about 4.8 GB
  records with images, human observations: 40,240,751; iNaturalist's dataset 37,000,387, the others 3,240,364
  the images' download (gbif-media): about 1.5 GB without iNaturalist's dataset, 18.3 GB with it (--with-inat)
```

The 871 species with more than 100,000 records each (common trees and weeds: 307 million records between them) are left out of either download, as since round sixty-seven; the build asks GBIF's API for a few hundred records of each.

**The SQL route (walk step 2a, once GBIF has enabled SQL downloads).** Two requests, which GBIF prepares side by side (it lets an account have three in preparation, or one when it is busy; a request past that waits a minute and asks again, by itself):

```
npm run bulk -- gbif-sql scripts/species-list.txt --wait
npm run bulk -- gbif-media scripts/species-list.txt --wait
```

Run the second in another cmd window (with the three `set` lines) while the first waits, or after it. Each first writes its request to `bulk\request-sql.json` and `bulk\request-media.json` (that file is exactly what is sent; add `--dry-run` to write it and send nothing), then asks GBIF to check the SQL ("GBIF's validation accepted the SQL (HTTP 201)"), then sends it, says `download requested: 00…-26…`, and checks every 30 seconds until GBIF has made it. Then it fetches it to `bulk\occurrence.zip` (about 4.8 GB, an estimate) and `bulk\media.zip` (about 1.5 GB, an estimate: 3.2 million records with images at the DWCA's 456 bytes a record; more if they carry more images than the average) and ends with "… ready (… MB, … records). Cite as https://doi.org/10.15468/dl.…". How long GBIF takes is not known; round seventy-two's 12.7 GB DWCA took 67 minutes, and an SQL download is a newer service. If a window is closed while it waits, `npm run bulk -- gbif-status --wait` (the records) and `npm run bulk -- gbif-media-status --wait` (the images) carry on from `bulk\download.json` and `bulk\media-download.json`. The SQL is one `SELECT` on GBIF's `occurrence` table, written by `scripts/gbif-request-lib.ts` (`sqlQuery`):

```
SELECT gbifid, occurrence.gbif_classification.specieskey AS specieskey, occurrence.gbif_classification.taxonkey AS taxonkey, occurrence.gbif_classification.acceptedtaxonkey AS acceptedtaxonkey, decimallatitude, decimallongitude, coordinateuncertaintyinmeters, coordinateprecision, "year", countrycode, basisofrecord, license, datasetkey, establishmentmeans.concept AS establishmentmeans, degreeofestablishment.concept AS degreeofestablishment FROM occurrence WHERE occurrence.hascoordinate = TRUE AND occurrence.hasgeospatialissues = FALSE AND occurrence.occurrencestatus IN ('PRESENT', 'DETECTED') AND EXISTS(occurrence.gbif_classification.taxonkeys, taxonkey -> taxonkey IN ('2650087', '2650105', …))
```

with the list's keys in the `IN` (508 KB of SQL). The three keys are read from `gbif_classification`, GBIF's backbone, because the table's own `specieskey` and `taxonkey` are now Catalogue of Life's and the build is by backbone key; the reader stops with a sentence if a download ever holds the other kind. The `WHERE` is GBIF's own translation of the DWCA's filter (GBIF's `/occurrence/download/request/sql` gives these four clauses for it), with the keys' clause written since round eighty as GBIF's data analyst advised on 2026-10-21, `EXISTS(… taxonkey -> taxonkey IN (…))` in place of GBIF's translation `ARRAYS_OVERLAP(occurrence.gbif_classification.taxonkeys, ARRAY(…))`: the same records, and the download asked in the older form ran 23 hours and was cancelled. Since round 292 the status is asked as either of two words, `IN ('PRESENT', 'DETECTED')`: GBIF's translation gave `= 'PRESENT'`, and on 17 December 2026 its table read DETECTED, so a request in that form came back with no record (docs/REVIEW-ROUND-292.md). GBIF's validation accepted the whole query in the new form on 2026-10-22, as it accepted the older one on 2026-10-20 (a check of the SQL, not a run; `scripts/dev/scale/results/r80o-gbif-validate.txt`). Nothing else the build applies is applied by GBIF, on purpose: the build keeps a uniform sample of 2,000 records a species by a hash of each record's id, then judges each kept record, and a record GBIF left out would change the sample. SQL cannot take the sample itself (no sub-queries, `HAVING` or `QUALIFY`).

**What GBIF may answer, and what to do.**

- `GBIF refused the SQL download (HTTP 403): SQL downloads are not enabled for this account yet`: the helpdesk has not enabled it. Wait for their answer, or take the DWCA route below now. Nothing is lost: the counts stand, and the build reads whichever arrives.
- `GBIF's validation refused the SQL (HTTP 400): …`: GBIF has changed its SQL. Paste the line back.
- `download … FAILED`: GBIF could not make it. Ask it again in four parts, `npm run bulk -- gbif-sql scripts/species-list.txt --parts 4 --wait`: four requests of about 11,300 species each, fetched to `bulk\occurrence-1.zip` … `occurrence-4.zip`, which the build reads in turn (each page cites its own part's DOI). If that fails too, take the DWCA route.
- "GBIF holds three of your downloads in preparation already: waiting a minute": as it says; it asks again by itself.
- HTTP 401: the user name or password is wrong (the user name, not the e-mail address).

**The DWCA route (walk step 2b, if GBIF refuses or is slow).** `npm run bulk -- gbif scripts/species-list.txt --wait`. The same as round seventy-two's, for the list: one request of 45,170 keys, which is 45,173 of the 101,000 items GBIF allows in one request (the Occurrence API reference, "Occurrence Download Limits", https://techdocs.gbif.org/en/openapi/v1/occurrence#limits), so it is not split. It writes `bulk\request-dwca.json` first, waits, and fetches `bulk\occurrence.zip`: about 65 GB (142.3 million records at round seventy-two's 456 bytes a record, an estimate), so check the disk first. At 100 Mbit/s that is about an hour and a half to fetch; at 20 Mbit/s about seven hours. It carries GBIF's photographs, so no images' download is needed. If you took the SQL route and then also fetched a DWCA, the newer `bulk\download.json` decides which `occurrence.zip` is read; keep one.

**Either way: the old download is refused.** Round seventy-two's `bulk\occurrence.zip` (12.7 GB, for 8,900 species) is still on your PC. The build of the list now stops on it ("… does not say how many species its download was asked for …"), and on a download asked for and not yet fetched ("… asked for and not fetched yet …"), and beside an SQL download on an images' download asked for fewer species, rather than ask GBIF's API for the 36,000 species it lacks. Delete it once the new one is fetched (the new one overwrites it anyway).

**The photographs, plainly.** Today's 8,947 pages hold 61,190 photographs taken from GBIF's download, on 5,158 pages. 54,833 of them (90%) are iNaturalist's (iNaturalist Research-grade Observations, GBIF's dataset `50c9509d…`), on 5,021 pages; 23,489 of those are on their page as iNaturalist's own photographs too, and on 606 pages (8,891 photographs) GBIF is the only way iNaturalist's photographs reach the page today. The other 6,357, on 1,316 pages, come from Pl@ntNet observations (5,669 on 1,186 pages), ALA species sightings and OzAtlas (363), the Norwegian Species Observation Service (150), Meise Botanic Garden Herbarium (68), Observation.org (37), MINKA (21), the Prairie Fen Biodiversity Project (20) and six more with fewer than ten each (`scripts/dev/scale/results/r79d-photographs.txt` lists them). The SQL download carries none of them. iNaturalist's are in iNaturalist's open data, which agent P's pass reads; so by default the images' download leaves iNaturalist's dataset out and asks only for the others: 3,240,364 records with images, about 1.5 GB. With it, a page's GBIF photographs are drawn from the other datasets alone, so they differ from the DWCA route's (which draws its forty photographed records from all datasets, most of them iNaturalist's), and iNaturalist's come through P's pass instead. For the DWCA route's photographs exactly, add `--with-inat`: 40,240,751 records, about 18.3 GB. If you start the build before `bulk\media.zip` is there, the build says "the SQL download carries no photographs and bulk/media.zip is not there: GBIF's photographs are not asked" and marks them not asked (never "none"); once it is there, run `npm run dossier -- --fill gbif --bulk bulk` before `--index`.

**The proof that both routes give the same pages** (`scripts/dev/scale/r79d-sql-proof.ts`, 2026-10-20; results in `scripts/dev/scale/results/r79d-sql-proof.txt`). Real records of seven species (1,108 records, 523 of them photographed observations) were read from GBIF's occurrence search and written in both shapes: a DWCA under all 230 of GBIF's interpreted columns in GBIF's order, with multimedia.txt; and an SQL download in the form GBIF writes one (lower-case names, empty for null, Java's doubles, GBIF's licence codes, the rows in another order) with the images' download beside it (the records in a third order). The build's own reader read each and the build's own builder built each species from each. With the images' download holding iNaturalist's dataset, all seven pages were the same, field for field, by both routes, with the build's cap of 2,000 records and again with a cap of 100 (so the sample was drawn, not kept whole). Without iNaturalist's dataset in it, the records and every other field were still the same, and the GBIF photographs differed as said above (Sedum potosinum's and Drimia ciliata's 24 were all iNaturalist's, so they had none from GBIF; their iNaturalist photographs come through agent P's pass). Since a page's thirty GBIF photographs were the first thirty in the file's order, and two of GBIF's files hold the same records in different orders, they are now the first thirty by the record sample's own order, whatever order the file gives (`MediaIndex`): the same set by either route, and by two DWCAs made on different days of the same records.

**What the build asks, a species at a time and in batches** (agent B's measures of round seventy-eight, on a sample of 12 species, every request counted, multiplied out to the list's 48,368):

| | The build before round seventy-eight | After round seventy-eight |
|---|---|---|
| Requests a species (12-species sample, no download) | 14.4 | 8.7 by key (10.7 by name; the list gives the key) |
| Wikidata and Wikipedia | 3.0 a species: 145,000, at least 12 hours at Wikimedia's allowance | 0.28 a species: 13,500, about 1.3 hours |
| Commons (pages with fewer than 12 photographs) | 0.33: 16,000 | the same, now paced with the above: 1.6 hours |
| Kew's names via GBIF | 1 a species: 48,000, 3.4 hours at 0.25 s | none: Kew's file, 15 seconds to read, about 300 MB |
| OpenAlex | 48,000: $48, or 48 days on a free key | none |
| GBIF's species record, synonyms and common names | 3 a species: 145,000, 10 hours at 0.25 s | the same (the common names have no bulk source: below) |
| iNaturalist, in the build | 2.83 a species: 137,000, 15 days | none (`--skip inat`) |
| iNaturalist, the fill after it | | about 2 a species: 97,000, 11 days at 9,000 a day, about 4 hours a day; the cultivated set alone 1.01 a species: 49,000, 6 days, about a third of species gaining photographs |

**Common names stay a request a species.** GBIF's backbone archive (`backbone.zip`, 2023) holds 41,604 common names for today's species where GBIF's API gives 103,389, has no "preferred" mark, and has no English name for 1,711 species that have one today. Taking them from it would lose names, so the build still asks GBIF's API, which sets no daily limit.

#### The species without a GBIF key (agent K)

**Your decision 1.** The list's 2,327 species that GBIF's backbone gives no one key (the lines of `scripts/species-list.txt` whose last column is `-`) are now built, from Kew's file, and are never matched to GBIF by their name. Of them, GBIF's backbone (the copy the list was made from) holds 1,758 only as a synonym of another species, 564 not at all (79 of those it spells otherwise, such as Viburnum davidi for Kew's Viburnum davidii and the 2024 correction of "caffra" to "afra"), and 5 only as several doubtful names. Most are in by their own records (1,763), 504 by their collector genus alone, 60 by both; Cactaceae 226, Asteraceae 150, Apocynaceae 143. Among them are some of the most grown plants on the list: white spruce as Kew names it (Picea laxa, 5,919 records), Mexican, Monterey and Arizona cypress (Hesperocyparis lusitanica, macrocarpa, arizonica), Nootka cypress, Viburnum davidii, leek (Allium porrum), salad burnet, Opuntia cespitosa and Adenium multiflorum.

**What such a page holds, and what it says.** Its id is `k` and Kew's plant_name_id; its name, author, family, older names and range are Kew's; its Wikidata item is the one carrying Kew's IPNI or POWO identifier (and Wikipedia through that item); iNaturalist's taxon only where its name is the species' own or one of Kew's; Commons as any page. **Its GBIF records, by your decision of 2026-10-20 on K's offer:** read only under GBIF's keys for the names Kew's file holds as this plant, by round seventy-three's rule (the entry's own name and author, a spelling Kew files under it, or a name it files under it and marks homotypic, or an autonym of one; a key no other page holds or is filed under), never a name matched. Those keys are `scripts/extra-keys-kew.txt` (1,956 keys on 1,415 of the 2,327 pages, written by `npx tsx scripts/kew-extra-keys.ts --bulk bulk --backbone bulk\backbone\simple.txt.gz` from the list, Kew's file and GBIF's backbone export, and committed), and every GBIF request asks for them with the list's own, so their records are in the download. Such a page has the map, the marker, the habitat climate and the record counts from them, names each key with Kew's reading of it, and keeps no GBIF key of its own and no GBIF photographs. Of the 1,758 the backbone holds only as another species' synonym, 1,141 gain keys (237 by GBIF's usage of their own name and author, 904 only by names Kew files under them); of the 564 it holds no name of, 270 (by names Kew files under them: a homotypic synonym, or a spelling); of the 5 doubtful, 4. The other 912 read no key: 633 because GBIF files every key of theirs under another page of the reference (so its records are that page's already, and a record is never on two pages), 42 because only heterotypic synonyms were left (not read, as round seventy-three's rule has it), 17 for other refusals and 220 for want of any usage of their names; they have no points on the map, no marker, no habitat climate and no species of nearest climate, and each says "not checked", with the reason, never "none". Measured on all 2,327 (2026-10-20): Wikidata finds one item for 1,868 (80%), two for 12 (not taken), none for 447; of the 1,868, 734 have an English Wikipedia article and 1,018 an iNaturalist id, 847 of which pass the name rule as they stand. iNaturalist's name search found a taxon by the rule for 78 of a sample of 120 of the rest. So about four in five of these pages will have iNaturalist's photographs once the fill has run.

**Nothing separate to run.** The plan's build step (walk step 5) builds them in the same run, from the same command, because it is given `--bulk bulk`:

```
node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt
```

Its build step's first lines then say:

```
scripts/species-list.txt: a species list of 48357 species: 46022 built by their GBIF key, 2335 with no GBIF key in the list (its lines whose last column is "-") built from Kew's file by their plant_name_id, never matched to GBIF by their name
  2335 species without a GBIF key read from Kew's file, to be built from it
  1415 of them read GBIF's records under 1956 keys Kew's synonymy gives them (scripts/extra-keys-kew.txt); the other 920 say GBIF's records not checked
```

and each such species' line reads like `✓ Hesperocyparis lusitanica [k457911] 0 photos, 312 open/40 restricted in range, climate ok (… ms)` for one that reads keys, or `… 0 open/0 restricted in range, climate pending` for one that reads none: no photographs yet, since the build skips iNaturalist and `--fill inat` adds them over the following days; "climate pending" is the record's word, and the page says "not checked" with the reason. A line `… plant_name_ids of the list Kew's file of … does not hold as an accepted species, not built` names any the Kew file in `bulk\` has moved since the list was written; rerun `scripts/select-species.ts` if it is more than a handful. Reading Kew's file for them takes about 20 seconds; building them about 1 to 2 seconds a species (Wikidata 47 queries and about 38 item reads in batches, Wikipedia about 40 reads, Commons one request a species), so under an hour of the build's 19.

**To build only these first, as a check** (optional, before the full build; under an hour, with no GBIF download needed):

```
node -e "const fs=require('fs');const t=fs.readFileSync('scripts/species-list.txt','utf8').split(/\r?\n/);fs.writeFileSync('kew-only.txt',t.filter(l=>l.startsWith('#')||l.endsWith('\t-')).join('\n')+'\n')"
npm run dossier -- kew-only.txt --bulk bulk --skip inat
```

The first line writes `kew-only.txt`, the list's header and its 2,335 lines without a GBIF key (2,327 before round eighty). The build says "a species list of 2335 species: 0 built by their GBIF key, 2335 with no GBIF key in the list…", writes them to `static\s\v3\k<id>.json`, and is kept by the full build after it ("kept (clean)"). Delete `kew-only.txt` afterwards.

**The fills.** `--fill inat` asks each such page's iNaturalist taxon by its own and Kew's names (its Wikidata item's id checked the same way), and then its photographs, inside the day's 9,000 requests; `--fill inat-ids`, `--fill wikidata`, `--fill gbif-open` and `--names` pass these pages by and say how many ("… pages without a GBIF key passed by"), since each reads GBIF's answers by the page's key.

**The deploy order** is walk step 0: this round's Worker live before the upload of a corpus that holds such pages, since round seventy-eight's answers 503 for each of them. The corpus stays version 3 (`s/v3/`), so `corpus-ready` passes on round seventy-eight's corpus, and this round's Worker serves that corpus as it is (measured; the walk says how). The plan's upload checks it.

#### iNaturalist's photographs (agent P)

**What changes, and why** (your decision 3). A page's wild iNaturalist photographs now come from iNaturalist's open data: the export iNaturalist publishes each month in the public Amazon bucket `inaturalist-open-data`, read once on the PC, in one pass, with no daily limit and no request to iNaturalist. Only the cultivated photographs, and the taxon of a page that has none yet, are still asked of iNaturalist's API, within the day's 9,000 requests.

**What the open data holds.** Four of its files are read (the export of 2026-09-27; the next is due about 27 October):

| File | Size | Columns |
|---|---|---|
| `taxa.csv.gz` | 40.0 MB | taxon_id, ancestry, rank_level, rank, name, active |
| `observers.csv.gz` | 17.4 MB | observer_id, login, name |
| `observations.csv.gz` | 13.42 GB | observation_uuid, observer_id, latitude, longitude, positional_accuracy, taxon_id, quality_grade, observed_on, anomaly_score |
| `photos.csv.gz` | 20.67 GB | photo_uuid, photo_id, observation_uuid, observer_id, extension, license, width, height, position |

It has a quality grade, each photograph's own licence, the observer's name and login for the credit, and iNaturalist's own taxon ids (the API's). It has no captive or cultivated flag, which is why the cultivated set stays with the API; the wild set needs none, since iNaturalist never makes a captive observation research grade. It has no observation number (so a photograph's page is its observation's address by uuid, `https://www.inaturalist.org/observations/<uuid>`), no place name and no votes.

**What a page shows differently.** Checked on 50 real species against the API itself, one request every two seconds (`scripts/dev/scale/r79p-inat-open-proof.ts`; the answers and the comparison are in `scripts/dev/scale/results/r79p/`). Where a species has 24 such observations or fewer, the page shows the same photographs by either route: 29 of 30, and the 30th lacks one observation made on 14 October, after the export. Where it has at most 200, the whole set is the same for 37 of 42; each of the other five differs by an observation made or identified again since the export (four), or by one the API counts that the export did not hold as qualifying (one). Of the 719 photographs both routes chose, every field the page shows is the same (address, size, licence, date, author) but three: the photograph's page is its observation's by uuid rather than number (the same page); the place name is gone, since the export has none (701 of the 719 had one); and one credit names the observer's account name where the API names the photograph's own record ("A4"). Within an observation, the photographs are in the export's `position` order, which differs from the API's for 54 of 427 observations with two or more (the same photographs, another first). Where a species has more than 24, the page shows the 24 newest, not the 24 most voted: on 20 such species, 209 of the API's 480 choices are among them. On today's corpus (8,947 pages, filled from the export here in 3.6 minutes): 5,549 pages have wild iNaturalist photographs (5,110 before; 439 gain them, which showed only GBIF's copies, since the API was not asked where GBIF's download gave six or more); no page loses all of them; 777 show ten or more fewer, because the most-voted observations carry more photographs each (2.6 against 1.8), and in all 193,015 against 186,756.

**Download the four files** (walk step 3; once a refresh; 34.1 GB, about 45 minutes at 100 Mbit/s, an hour and a half at 50). In the project folder, in cmd (curl is part of Windows 10 and 11; `-R` keeps the files' dates, which name the export, and `-C -` carries on a download that stopped):

```
mkdir bulk\inat-open
curl -R -C - -o bulk\inat-open\taxa.csv.gz https://inaturalist-open-data.s3.amazonaws.com/taxa.csv.gz
curl -R -C - -o bulk\inat-open\observers.csv.gz https://inaturalist-open-data.s3.amazonaws.com/observers.csv.gz
curl -R -C - -o bulk\inat-open\observations.csv.gz https://inaturalist-open-data.s3.amazonaws.com/observations.csv.gz
curl -R -C - -o bulk\inat-open\photos.csv.gz https://inaturalist-open-data.s3.amazonaws.com/photos.csv.gz
```

Or with the AWS command line, which needs no account: `aws s3 cp s3://inaturalist-open-data/photos.csv.gz bulk\inat-open\ --no-sign-request`, and the same for the other three. About 34.1 GB in all; with the file written in step 2, keep about 36 GB free (the file is 1.1 GB). These are the export's tables, not photographs: iNaturalist's limit on media downloads (5 GB an hour, 24 GB a day) is about image files, and nothing here downloads one. The reader reads the four tables, and the pages store each photograph's address, which a visitor's browser loads as it does today.

**Read them** (walk step 3; under an hour on the PC; measured here at 49 minutes, reading both big files straight from the bucket on a shared two-core machine, at most 1.05 GB of memory):

```
npx tsx scripts/inat-open-load.ts bulk\inat-open
```

Good output ends like this (the export of 2026-09-27, read here):

```
iNaturalist's open data of 2026-09-27 in bulk\inat-open: reading the plant taxa, then observations and photographs together (one pass), then observers…
  501 M photographs, 283 M observations read; 10.78 M research-grade plant observations with an open photograph; 48.5 min
  282933221 observations and 501256126 photographs read (0 observations with no photograph row); 64366921 research-grade observations of a plant at species rank or below, 10789509 of them with a CC0, CC BY or CC BY-SA photograph
  398211 plant taxa; 115849 at species rank or below have wild photographs; 1201219 observations kept (at most 24 a taxon)
  a photograph's observation was found at most 23049 observations back (the window holds 500000)
  398211 taxa written to bulk/inat-wild.jsonl (1111.1 MB) in 48.8 min. Next: npm run dossier -- --fill inat --wild --bulk bulk
```

If it stops with "photograph rows name an observation not found near them", the export's two big files are further out of step than this one's were: run it again with the `--window` it names. If it stops with "no column …", iNaturalist has changed a file's columns: stop and tell the developer.

**The wild photographs, every page, in one pass** (the plan's wild pass in walk step 5, after the build; no request to iNaturalist; 3.6 minutes for today's 8,947 pages here, so about 20 at 48,368):

```
npm run dossier -- --fill inat --wild --bulk bulk
```

It says how many dossiers have an iNaturalist taxon the file holds, and "… wild sets read from iNaturalist's open data". A page without an iNaturalist taxon is left for the cultivated fill, which asks its taxon by name; so is a page without a GBIF key whose taxon its Wikidata item gave, until the cultivated fill has checked it against Kew's names. Each page's record says "from iNaturalist's open data of 2026-09-27: research-grade observations with an open-licence photograph, the 24 whose photographs iNaturalist received last (the open data holds no votes); filled <day>".

**The cultivated photographs, over days** (walk step 7: the API, within the day's 9,000):

```
npm run dossier -- --fill inat --bulk bulk
```

It asks iNaturalist only for what the open data cannot give: the cultivated set of each page, the taxon of a page without one (and that page's wild set is then read from the file), and the wild set of a taxon newer than the export. At the day's allowance it stops (exit 3); the same command the next day goes on. About 49,000 to 54,000 requests in all: the cultivated set, one a page, and the taxon of a page without one (one page in eight on today's corpus; a species without a GBIF key costs 1.8 requests, measured on 25 of them). So about six days at 9,000 a day, about four hours a day (one request every 1.5 s, round eighty). Round eighty's code asks several taxa a request, one every 2 s and at most 4,000 a day: "Round eighty: iNaturalist", below, for its numbers.

**Afterwards.** `bulk\inat-wild.jsonl` is read by the fills only; once the cultivated fill has finished, delete the downloads: `rmdir /s /q bulk\inat-open` (34 GB), and `del bulk\inat-wild.jsonl` if you will not fill again before the next export. Nothing on a page depends on either: each page's record names the export's day.

#### The cleaning of the records: botanic gardens, herbaria and zoos (agent Q)

**Nothing to run for it.** Every build now leaves out a GBIF record within 1 km of a botanic garden, arboretum, herbarium or zoo on Wikidata's list of them (CC0), and counts it: such a record is most often a planted plant, or a specimen placed at the address of the herbarium that keeps it, and its climate is not the wild plant's. The list is `scripts/institutions.txt` (6,656 places), committed, so the build asks nothing for it. The rule reads only a record's coordinates, which both of GBIF's routes give. Each page's record of GBIF's occurrences says how many records it left out, by kind of place. The full build's log ends with one more paragraph, for example:

```
  Institution rule (Wikidata's 6656 botanic gardens, herbaria and zoos, 1 km): 41210 records of 5212 species left out; 4630 of those species have a habitat climate; beside the pages the build before wrote without the rule (whose records may differ for other reasons too), 4402 kept a habitat climate, on 812345 grid cells where they had 830211, and 9 lost it:
    Gasteria glauca [k…]: 2 records left out; climate none, 1 cell before
```

The figures above are invented, to show the form. On round seventy-seven's corpus the rule removed 1.8% of the openly licensed points that were kept, from 2,651 of 7,776 species. Five species lost every point: four Gasterias whose only kept points were samples and sheets of 2010 placed at Kirstenbosch, and Prunus laurocerasus, whose one point lay 98 m from a botanic garden in Ljubljana. Six more fell under three points, one of them wrongly: a 2025 observation of Haemanthus pumilio lay 1 km from Stellenbosch University's garden (Wikidata's Q7607242), and the species' other two points lie 2 and 13 km from it. Expect about the same share at 48,368 species. The climate's effect can only be measured on your PC, where the grid is, and this paragraph is that measure. If "lost it" lists more than a few dozen species, send the paragraph back before the upload. If the line instead says `Institution rule not applied`, the file is missing: restore it with `git checkout scripts/institutions.txt` and build again.

**To refresh the list** (only when you want to; the committed one is from 2026-10-20). This asks Wikidata's query service three times and takes a minute or two:

```
npx tsx scripts\institutions-fetch.ts
```

Good output lists the three kinds with their counts (about 3,650 botanic gardens, 290 herbaria and 2,700 zoos) and ends with the file written. Commit the new `scripts\institutions.txt`. The next build reads it.

**The cross-checks are not yours to run.** `scripts/dev/r79q-*` compared this round's rules with CoordinateCleaner's tests and Kew's ranges with rWCVP's reading of the same names. Those scripts need R and two GPL packages, which were installed in the review workspace only. Nothing in the build or the site needs them.

#### The index, the upload and the Worker at the full list's size (agent Z)

Nothing to type beyond the plan: its `--index`, upload and live-check steps are the ones below. What to expect, measured by the developer on a corpus made to the list's size (48,368 dossiers, 1.9 GB, made from round seventy-seven's real ones with the list's names, ids and Kew's ranges, 2,326 of them without a GBIF key; `scripts/dev/scale/r79-full-corpus.ts` and `r79-keyless.ts`), on the review machine's two shared cores:

- **`--index`** (the plan's index step; alone, `npm run dossier -- --index`): 17 minutes here, 9 of them CPU; plan on 10 to 20 minutes. Node held at most 1.8 GB of heap (2.5 GB in all), inside the 8 GB the command allows; before this round it held every dossier parsed at once (1.9 GB of them as text) while it marked the photographs two pages share. Good output has, in order, `page ids: …`, `nearest habitat climates for about 38000 species (…)` (under a minute here; 30 minutes before this round), `index: 48368 species`, `photograph judgement: … on 48368 pages …`, then a line like `corpus <id>: 48368 species in 256 buckets, 512 posting files, about 64000 search key files (about 2100 MB) → static/s/v3/p/ …`.
- **What the upload carries the first time:** about 117,000 files and 4.4 GB, of which 48,368 dossiers (1.9 GB, median 37 KB, largest 166 KB), 1,321 genus records (0.7 MB), `index.json` (37 MB) and `p\` with 67,500 files (2.5 GB): 63,800 search key files (2.1 GB; median 7 KB, largest 0.96 MB), 256 entry and 256 sheet buckets (30 and 74 MB), 1,024 card files (21 MB), 512 older-name files (52 MB), 768 row files (66 MB), 512 posting files (31 MB), 516 search directory files (4 MB), the 9 catalogues (4 MB) and 2 sitemap files. The bucket then holds about 5 GB, inside R2's free 10 GB; a refresh adds only what changed until the prune.
- **The sitemap** is two files, `/sitemap-1.xml` with 40,000 addresses and `/sitemap-2.xml` with 14,901, each under the protocol's 50,000; `/sitemap.xml` names both (since round eighty as `/sitemap-<corpus id>-1.xml` and `-2.xml`; below, "Round eighty: operations").
- **The upload's time, estimated, not measured on your line:** 117,000 files at 32 transfers and about 150 ms a file is about 10 minutes; 4.4 GB is 12 minutes at 50 Mbit/s and 30 minutes at 20 Mbit/s. Plan on half an hour to an hour for the first upload, then a few minutes for `rclone check`.
- **The prune** (`node scripts/corpus-step.mjs --prune`) needs rclone 1.65 or later since this round (`rclone version`; `winget upgrade Rclone.Rclone`): it lists the bucket with each file's upload time and gives rclone the files to delete as `prune.txt`. Its dry run says, as before, `the bucket's p/ holds … files; keep.txt keeps …; named by none: …, of which … more than a day old would be deleted now`. An older rclone stops it with "the bucket could not be listed. Nothing was deleted." The manual lines of section 5 still work but are slow at this size (about half an hour to an hour each `rclone delete --exclude-from`).
- **The Worker** at this size, in Cloudflare's runtime run locally (`scripts/dev/scale/workerd-heap.mjs` and `page-cpu-workerd.mjs`): a cold species page took 88 to 229 ms of CPU (median 165), a cold front page 158 ms, a cold first search at most 381 ms ("rose"; "cactus" 199, "aloe" 209, "aloe verra" 277, "red rose" 302), a lookup by GBIF key or by page id under 80 ms, and a fresh copy held at most 19.5 MB after any one of them. One copy answering 56 requests in a row (24 species pages, the front page and two catalogue views, the lookups, the sitemap files and fourteen searches) held at most 66 MB in use. After the deploy, the cold-start check above (section 3, "A cold start's CPU and memory") is the one to run, with the same limits: a cold species page under 300 ms, a first search under 1,000 ms.

#### The review, the plant and species pages, and the list's paragraph (agent F)

**Nothing to run for the review.** The corpus step's review now compares a photograph's `shared` list (the other pages that hold it) as a set of GBIF keys: the same pages in another order are the same page, and a page more or fewer is a difference it names. On round seventy-eight's run it said Melia azedarach and Eucalyptus robusta differed "apart from their ids": the index had sorted their lists by id, and the order was part of each page's fingerprint, so `--index` stamped both changed that day. The fingerprint now reads the list as a set, so the order moves no page's day; the rekey writes the lists in the index's order, and the index does not rewrite a list of the same pages. Every list already in the index's order keeps its fingerprint, so this round's build moves no day for it.

**The list's paragraph on /about/how, at the plan's second review, after the build's `--index` and before the upload** (a few seconds, offline; walk steps 5 and 6). It is written from the list and the corpus on disk, never by hand:

```
node scripts/about-how-r79.mjs
```

Good output starts `about-how: the list holds 48,357 species; the reference (static/s/v3/index.json, N pages) holds 48,357 of them, every one; Aloe 199 of 611, Euphorbia 401 of 2118.`, then the paragraph, then "Nothing written". If it says the reference holds fewer of the list's species, it asks for the reason: give it as the build's own line says it, then write the page:

```
node scripts/about-how-r79.mjs --write
node scripts/about-how-r79.mjs --write --why "the build stopped before them"
```

The second form only when the first refuses. It says `written into src/routes/about/how/+page.svelte.`; commit that file and deploy it once the upload's live check has passed (walk step 6; its test run checks the page). It refuses, writing nothing, with no `static\s\v3\index.json`, with the fixture's or round seventy-eight's corpus on disk, or if the page's paragraph has changed since round seventy-eight.

**Nothing to run for the pages.** With the reference's photographs switched on, a plant page now keeps the species photograph's room while it asks for the sheet, so the photograph's arrival moves neither the card nor the buttons under a finger; a species page keeps "Your notes: none yet"'s line while the collection opens, so the cultivation cards do not move. In the owner's WebKit runs a press made in that moment was lost (r69p P5, and r73p keys 1 on the front page, whose test now waits for the collection).

### Round eighty-five: the owner's walk

This is the whole of round eighty-five for you, in order, from where your PC is now: round eighty-four's Worker (`63ab1f88`) over corpus `8520c2875b2699ba` (48,357 species), your head `08094db`, no `corpus-step.lock`, nothing running. The agents' sections after it are notes, for reference; where one says otherwise about when to run something, this walk is the one to follow.

**The rule for every step: one thing at a time.** Nothing else runs while a step runs: no second window with a script, no `predeploy` beside a corpus step, no backup software filling the disk. Every `corpus-step.mjs` run but `--status` and `--compare`, and every `npm run dossier -- …` typed by hand, takes `corpus-step.lock`; a second refuses with `Another run holds corpus-step.lock in this folder … Nothing was run.` (exit 2). If that appears with no other window running a script, delete `corpus-step.lock` and type the command again.

**What each step brings.** (a) brings every page and app change at once, right over today's corpus: whose verdict an old name is, the add form's older-name line and its key, the plant page finding its page, the phone's first screen, the maps' per-region files, the extremes kept within 1.5 °C, the about pages, the sync card, the crumb, species pages kept over an update, the live check on an edge hit. (c) to (e) bring what is read when a page is derived or indexed: the border rule, the islands, TDWG's shapes, the sample by cell, the hemispheres, Kew's names everywhere, the new pages, the renamed pages asked again, the summaries' revisions, the credits' days, the GBIF-name copies of sheets.

**(a) The delivery and the deploy** (one evening; about two and a half hours, most of it the tests).

1. **The delivery.** Extract the round's zip over the project folder, replacing files when asked. It holds every file added or changed since `08094db` (`docs/REVIEW-ROUND-85.md`, section 6). Two files are gone; delete them by hand: `del tests\unit\fixtures\r84a-search-examples.json static\app\maps\regions50.svg` (the second is the 436 kB map every page fetched; each page now fetches its own regions' files). Nothing is renamed. It does not hold `scripts\corpus-plan-full.txt` or anything a plan wrote. A few seconds.
2. **The tests, every engine, strict:**

   ```
   node scripts\predeploy.mjs --tier=app
   ```

   About your last `--tier=app` run plus fifteen minutes: this round adds 9 browser spec files and changes about 40, and the unit tests now open Chromium for Q's component tests (`tests\unit\helpers\mount.ts`; Playwright's Chromium is already installed). Good: the last line is `predeploy: every test passed first time in every engine; the deploy may go ahead`. Any other last line: do not deploy, paste the end back. The specs that have run only in Chromium here and lean most on WebKit: `r85k-add` and `r85k-plant` (the picker under held answers), `r85e-species` (the phone's first screen, 44 px taps, print), `r85u-frame` (the sync card, the crumb, the arrow keys), `r85a-about` (the folded rules), and `r69p-disclosure` (now 83 disclosures, the about pages' 47 among them). A `lost-release` annotation in WebKit's report is the Windows tap quirk, recorded and pressed once more (Q); a failure naming `missed` is a real one: send its trace (`test-results\…\trace.zip`).
3. **The dashboard step, and how to confirm it.** You set the zone's Browser Cache TTL to "Respect Existing Headers" and purged `/api/index` and `/api/counts`. Confirm it before the deploy (four requests):

   ```
   curl -s -o NUL -D - https://cultifolio.com/api/counts | findstr /i "cf-cache-status cache-control"
   curl -s -o NUL -D - https://cultifolio.com/api/counts | findstr /i "cf-cache-status cache-control"
   curl -s -o NUL -D - https://cultifolio.com/api/index | findstr /i "cf-cache-status cache-control"
   curl -s -o NUL -D - https://cultifolio.com/api/index | findstr /i "cf-cache-status cache-control"
   ```

   Good: each second answer says `cf-cache-status: HIT` and `cache-control: public, max-age=300`. A HIT that says `max-age=14400` means the setting has not reached the edge: wait five minutes, purge both again, ask again. (The index is 40 MB; these are its headers only, `-o NUL` drops the body.)
4. **The deploy:**

   ```
   node scripts\corpus-ready.mjs && npm run deploy
   ```

   The gate runs svelte-check and the unit tests again (about ten minutes), then the build and `wrangler deploy`, then the live check. Good: `corpus-ready: the bucket holds corpus 8520c2875b2699ba …`, and every live-check line passing, among them `ok  /api/index: an edge hit (after N GETs) says "public, max-age=300", within the 5 minutes promised` and the same for `/api/counts`. If it stops at `… on an edge hit: it says max-age=14400`, do not roll back: step 3 has not reached the edge; repeat it, then `npm run live-check`.
5. **On the site, after the deploy** (about ten requests, a few minutes):

   ```
   curl -s -o NUL -w "%{http_code} %{redirect_url}\n" https://cultifolio.com/species/ceropegia-alstonii
   curl -s -o NUL -w "%{http_code} %{redirect_url}\n" https://cultifolio.com/species/conophytum-calculus-vanzylii
   curl -s "https://cultifolio.com/api/search?q=mamilaria&shape=2&n=3"
   curl -s "https://cultifolio.com/api/search?q=tulip&shape=2&n=3"
   ```

   Good: a 302 to `/species/hoodia-alstonii?was=Ceropegia%20alstonii`; a 302 to `/species/conophytum-calculus-subsp-vanzylii?was=…`; Mammillaria with `"relaxed":{"query":"Mammillaria"}`; Tulipa first. Then in a browser:
   - `/species/hoodia-alstonii?was=Ceropegia%20alstonii` reads "Ceropegia alstonii is GBIF's name for this plant, and GBIF's backbone accepts it. Kew's World Checklist holds it as a synonym of Hoodia alstonii, which heads this page", never "the GBIF backbone accepts this species as";
   - `/species/cedrus-deodara` shows its record low again (the gap was 0.7 °C, within the 1.5 °C margin); `/species/solanum-lycopersicum` still says "extremes set aside: two sources disagree" (4.2 °C);
   - on the iPhone, `/species/sempervivum-tectorum`: the habitat's four figures above the tab bar, the other names behind one "MORE" line; the network panel (or simply the page's speed) shows small `/maps/w/w-…svg` files, not `regions50.svg`;
   - on Add a plant, type `Aloe vera`, then `Echeveria elegans`: no "An older name of" line, one press of Add files each;
   - the front page's chip reads "No climate, …, 920 not asked" once (c)'s index is up; before it, "920 not checked or not asked" (the catalogue files written before this round do not tell the two apart);
   - `/about/how` opens each section on a short summary, "The rules in full" one tap away.

**(b) Round eighty-four's prune, if not yet run** (ten minutes, nothing else running). Round eighty-four's corpus files no manifest names, under `s/v3/p/`:

```
node scripts\corpus-step.mjs --prune
```

Good: `The prune's dry run: … Every file the live manifest 8520c2875b2699ba … names is in the bucket.` Then, having read it, `node scripts\corpus-step.mjs --prune --go-on`. Good: `The prune is done …`. If round eighty-four's upload wrote `bucket-unlisted.txt`, its dossiers are deleted as round eighty-four's (f) 1 says. Run (b) before (c): the prune refuses while an upload is part way (`upload-partial.json`).

**(c) The plan: every page derived again, the new pages, the online fills** (about sixteen hours of the PC: a night for the walk, then a day for the online steps; nothing else running meanwhile; the PC kept from sleeping). The credits' days (decision 7) take two or three days of iNaturalist's allowance, so they are their own plan after this one's upload: (g). First, the files the plan reads, each must be listed:

```
dir bulk\backbone\simple.txt.gz bulk\wcvp_names.csv bulk\occurrence.zip scripts\default-points.txt
```

Then:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r85.txt
```

| Step | Good output | Time |
|---|---|---|
| `backup` | `done: to go back, delete static/s/v3 and copy backups/v3-8520c2875b2699ba in its place.` | 5 to 15 minutes |
| `dossier --walk --offline --grid climate --bulk bulk` | `the walk begins … : 0 pages derived since, 48357 to derive → rebuild-walk.txt` (rule r85: round eighty-four's `walk.json` is done, so it begins by itself); the download read once; a line a page; at the end `bulk: … requests to the APIs` | about an hour for the download, then six to seven hours |
| `dossier --fill gbif-infra --bulk bulk` | `… names of species rank filed under them on … pages` | 10 to 20 minutes |
| `dossier --fill kew-names --bulk bulk` | `… of GBIF's names Kew places only in another plant (not the page's)`; `Kew's entry is now Stapelia hirsuta …`; `2 pages no longer headed by Kew's name` (the autonyms, re-keyed); `… of GBIF's names on … pages left out` | 5 to 15 minutes |
| `dossier scripts/species-new-r85.txt --grid climate --bulk bulk` | `18 species without a GBIF key read from Kew's file … 4 of them read GBIF's records under 4 keys …; the other 14 say why GBIF's records were not asked`; `18 built` | a few minutes, online |
| `dossier --list-renamed` | `about 500 pages headed by Kew's name to build online by it → rebuild-renamed.txt` | seconds |
| `if-exists rebuild-renamed.txt dossier --keys rebuild-renamed.txt --grid climate --bulk bulk` | a line a page, then **a stop at `drops.txt`** (see below) | about 45 minutes, online |
| `dossier --fill summary-revisions` | `… summaries read: … unchanged, their revision recorded; … refreshed, the lead having changed` | about six hours (one Wikipedia request a summary), online |
| `dossier --index` | the index written; `the about pages' search examples: 20 queries …` and any `NOT TRUE of this index: …` lines; `… pages headed by Kew's name whose figures a plant of its GBIF key finds under GBIF's name too` (about 500) | about 20 minutes |
| `dossier --check-ranges` | see (d) | a few minutes |
| `review` | the stop: see (d) | |

**The stop at `drops.txt` after the renamed pages, expected.** Asked again by Kew's name (decision 6, D3), a renamed page's sources can answer otherwise: its Wikidata item may be Kew's name's (`identifier wikidata changed (Q… before, Q… now)`), and a page that held another species' photographs under GBIF's lumped name holds fewer (`photographs fell by more than half`: Echinopsis macrogona gives San Pedro's to Echinopsis pachanoi's own page). The scratch run here stopped so on 2 of 24 renamed pages, both of these kinds. Read every line: those two kinds are expected on renamed pages; anything else (a summary or a range lost, a source turned refused) is not: paste it back. Then carry on with the plan's own line, `node scripts\corpus-step.mjs --plan scripts\corpus-plan-r85.txt --go-on`.

**If it stops anywhere else.** Type the same command again: every step resumes where it stopped (the walk lists only the pages not derived since it began; the renamed list only the pages not yet built by Kew's name; the revisions and credits only the pages with none recorded today). A stop that says `a source did not answer` (exit 3) is a source's allowance or a page GBIF's download lacks: the same command later carries on. Do not start the walk again from the beginning (`--again`) unless asked.

**(c′) At the review stop: the renamed and new pages again, by Kew's same-type names** (round eighty-five, H; about an hour and a quarter, online; nothing else running; before `--go-on`). Your run of (c) found the renamed pages matched on Wikidata only by their GBIF key or Kew's identifiers for Kew's accepted name, so an item filed under an older combination of the same plant was lost, and the summary and iNaturalist taxon it gave: `drops.txt` named Hibiscus acetosella [k3330712], Pseudofumaria lutea [k2561323], Crossostephium chinense [k3109316], Ceropegia tanzaniensis [k3313620] and Ceropegia triebneri [k506553], and seven pages whose IPNI link was another name's record (`IPNI 77188032-1 is not POWO's 3311202-4`). This round's code also reads the names Kew's file holds with the same type as the page's entry (its basionym, or the name a replacement name replaced, the names moved from it, and the synonyms Kew marks homotypic), by their identifiers only, and a page that is Kew's entry links Kew's IPNI record of its name or none. Build those pages again with it, then the index and the check, one line:

```
npm run dossier -- --keys rebuild-renamed.txt --grid climate --bulk bulk && npm run dossier -- --keys scripts\species-new-r85.txt --grid climate --bulk bulk && npm run dossier -- --index && npm run dossier -- --check-ranges
```

- Use `rebuild-renamed.txt` as (c) wrote it (one line a page, `<GBIF key><tab><Kew's name> (GBIF: <GBIF's name>)`, which `--keys` reads by the key). **Do not run `--list-renamed` again:** every renamed page now says it was built by Kew's name, so the list would be empty and the file deleted. If `rebuild-renamed.txt` is not there, stop and paste back `dir rebuild-renamed.txt`. The two files cannot share one `--keys` (`a.txt,b.txt`): `species-new-r85.txt` is a species list, read by its own parser, so it is its own command. Neither skips iNaturalist, as the plan's lines did not.
- Good, the first command: `Kew's names for the links and proofs: … rows of Kew's file of 2026-06-04, in place of GBIF's copy; the same-type names of about 500 pages' Kew entries`, a line a page, about 45 minutes. The second: `18 species without a GBIF key read from Kew's file …`, `18 built`, a few minutes. Then `--index` (about 20 minutes, the lines of (c)'s `dossier --index` row) and `--check-ranges`, whose good output is (d) 1.
- Each `--keys` compares every page with the page as your run of (c) left it, so the items, summaries and taxa it finds again are not losses and `drops.txt` names none of the five pages above, nor the seven IPNI lines (an IPNI that was another name's record, beside Kew's own POWO number, is not counted lost when it goes; the page's Wikidata row says the item's numbers). On the pages the rule touches, their rows say it: `found by Kew's identifier 559896-1 for Hibiscus acetosella Welw. ex Hiern, which Kew holds as this species' basionym (same type)`. A `drops.txt` that names anything stops the line there (the build ends with exit 1): read it, paste back anything that is not one of (c)'s two expected kinds, and type the rest of the line again from the command after the one that stopped.
- Checked offline afterwards (seconds): `node -e "const d=require('./static/s/v3/k3330712.json');console.log(d.ids.wikidata,d.summary&&d.summary.title,d.ids.ipni)"` prints `Q5750828 Hibiscus acetosella 77361045-1`; the same for `k3313620` prints `Q88970625 undefined 77334149-1`, and for `k3311202`, `Q95984205 undefined undefined`.

Then (d) as written, and (e)'s `--go-on`.

**(d) The checks before the upload** (the review stop; fifteen minutes of reading).

1. **`--check-ranges`.** Good: `48375 dossiers read (shapes rule r85, 366 regions with a shape): 0 with a typical cell outside every native region, 0 whose records were not tested by rule r85, 0 with an open record outside every native region, 0 with a climate cell off the shapes beyond its reason's reach, 0 not counted by reason, 0 whose open records' reasons differ`; two count lines, `in-range records by reason: … inside, … by the margin, … off a coast, … on an island` and the same for climate cells; then nine lines each starting `fixed:` (Aloe vera, Dracaena trifasciata, Cordyline fruticosa, Xeronema callistemon, Veronica bollonsii, Ficus elastica, Galanthus nivalis, Melissa officinalis, Indigofera taiwaniana), then `ready to upload`. `check-ranges-cells.txt`, if written, names typical cells whose middle lies on another region's land within half a cell of a native one: read it, it is not a fault. **Expected, as round eighty-four's:** some pages listed `records not tested by shapes rule r85 (carried from a build before)` (about 150, whose range comes through GBIF's older names): derive them again online, then the index and the check, one line:

   ```
   npm run dossier -- --keys check-ranges.txt --grid climate --bulk bulk --skip inat && npm run dossier -- --index && npm run dossier -- --check-ranges
   ```

   If anything reads `NOT FIXED` after this, paste the check's lines back and do not upload. (Here, without the climate grid, the two island lilies read `NOT FIXED: … no climate (pending)` while their records were in range by the island rule, 37 and 56 on an island: on your PC the grid gives their climate.)
2. **The compare with the backup**, printed at the stop. A count of dossiers that cannot be read, or fewer species than 48,375, is never passed by `--go-on`: paste it back.
3. **By hand, offline** (seconds each):

   ```
   node -e "const d=require('./static/s/v3/k298116.json');console.log(d.name.scientific,d.climate.status,JSON.stringify(d.climate.at),d.occurrences.admitted)"
   node -e "const d=require('./static/s/v3/k2783547.json');console.log(d.name.scientific,d.photos.length,d.occurrences.unread&&d.occurrences.unread.kind,d.summary&&d.summary.revision)"
   node -e "const d=require('./static/s/v3/k291500.json');console.log(d.name.scientific,d.climate.status,d.occurrences.admitted)"
   ```

   Good: Aloe vera's climate `ok` with a spot in Oman (south of 26.4 N, east of 52 E, not in the Emirates) or `none`, and its admissions counted; `Echinopsis pachanoi <n> lumped <a revision number>`, with n above 0 (photographs from its own iNaturalist taxon: 12 in the scratch run here; the reason names Echinopsis macrogona); Xeronema callistemon `ok` with records on an island.
4. **The about pages' examples.** If `--index` printed `NOT TRUE of this index:` lines, the about pages say something the new index does not: note them for the next round; the upload may go on (the pages' other words are true of either index).

**(e) The upload and the live check** (half an hour to an hour; nothing else running). Having read (d):

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r85.txt --go-on
```

The upload asks `--index-ready` first, which now also reads every product file the manifest names and checks each against its name (`every product file the manifest names is whole: … read and checked by their MD5`; a minute or two longer), then copies, checks and sends the manifest last; until the manifest is up, `upload-partial.json` marks the upload as part way, and `--status` says so. The live check names the new corpus. Then commit the two files the index wrote (A):

```
git add tests/unit/fixtures/about-search-examples.json src/lib/ui/about-counts-on.json
git commit -m "The about pages' examples and counts, from the index of <day>"
```

On the site (about eight requests):

```
curl -s -o NUL -w "%{http_code}\n" https://cultifolio.com/species/echinopsis-pachanoi
curl -s -o NUL -w "%{http_code} %{redirect_url}\n" https://cultifolio.com/species/dypsis-lutescens
curl -s "https://cultifolio.com/api/search?q=San%20Pedro&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=saffron&shape=2&n=3"
curl -s https://cultifolio.com/api/dossier/k298116 | findstr /c:"admitted"
```

Good: 200; a 302 to `/species/chrysalidocarpus-lutescens?was=Dypsis%20lutescens`; Echinopsis pachanoi among the three; Crocus sativus first; Aloe vera's admissions. In a browser: `/species/echinopsis-pachanoi` says plainly why it has no map or climate ("GBIF's backbone files this species' own names … under Echinopsis macrogona …"); `/species/echinopsis-macrogona` no longer lists Trichocereus pachanoi among its older names; `/species/xeronema-callistemon` has its climate and its island records as rings on the map; the summary line of any page reads "revision N" linked; the front chip reads "920 not asked" (or a few more: the 14 new lumped pages).

**Going back.** Before (e): nothing is live; copy `backups\v3-8520c2875b2699ba` back over `static\s\v3`. After (e): the same copy back, then `npm run dossier -- --index && node scripts\corpus-step.mjs --plan scripts\corpus-plan-upload.txt`. The Worker of (a) reads either corpus.

**(g) The credits, read again and dated** (decision 7; review B2), after (e) and before or after (f), on two or three days; an hour or two of the PC each day, nothing else running meanwhile:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r85-credits.txt
```

The fill reads every iNaturalist and Commons credit again and stamps it with the day it was read. It stops at iNaturalist's day (exit 3, `… today's allowance of 4000 requests is spent (UTC <day>); asked again tomorrow`): type the same command the next day (UTC) and it goes on where it stopped. When the fill is done the plan writes the index, checks, stops at its review (read the fill's last line and the check's lines), and `--go-on` uploads and runs the live check. Good, on the site: `curl -s https://cultifolio.com/api/dossier/k2850448 | findstr /c:"Sumalinog"` prints the corrected credit, and a page's gallery credits end "Credits as read from iNaturalist on <day>". Then commit the two files the index wrote, as (e) says.

**(f) Cleaning up** (a day after (e), with its live check passed; ten minutes).

1. **The bucket:** `node scripts\corpus-step.mjs --prune`, then, having read the dry run, `--prune --go-on`. If (e)'s upload wrote `bucket-unlisted.txt` (the two autonym pages re-keyed, k507290 and k512041), delete those dossiers as round eighty-four's (f) 1 says.
2. **The backups.** Keep `backups\v3-8520c2875b2699ba` until the next round; delete `backups\v3-e8885155673882ba` (round eighty-four's, before its walk) once (e)'s live check has passed: `rmdir /s /q backups\v3-e8885155673882ba`.
3. **Scratch files** nothing reads again: `del rebuild-walk.txt rebuild-renamed.txt check-ranges.txt drops.txt keep.txt prune.txt`. Keep `walk.json`, `corpus-step.json` and `corpus-step.log`.
4. **GBIF's occurrence download** stays: the next derivation reads it. The next download asks for the 4 new keys too (`scripts\extra-keys-kew.txt`).

### Round eighty-five: the add form and the plants' names (agent K)

What changes, and which step brings it:

- **Step 1, the deploy (right over today's corpus):** the add form's "An older name of" line only for a name no page heads and a page holds as an older name (never another author's same spelling), a merged page first; the reference's own key filed for a name it heads, whichever answer came first; one plant per Add; GBIF's name service waited for ten seconds at most, by the device and eight by the server; the list narrowed to the name typed in full, and never under the pinned bar; „…“, «…», ‚…‘ and ‹…› read as a cultivar's quotes; a plant number of at most 32 characters and 15 digits in a row; a plant kept as typed after the line carries the page (`olderOf`), which its page shows at once; a paste's lines imported before can be added as new plants.
- **Step 2, the walk's `--index`:** the sheets of each page Kew's name heads are filed under GBIF's name for its key too (`via: 'gbif'`), so a plant recorded under the old heading, with the page's own key, opens on that page. `--index` prints "N pages headed by Kew's name whose figures a plant of its GBIF key finds under GBIF's name too". Expect about 500 (74 among the 1,523 dossiers the reviewers saved).

1. **The tests in every engine** (about three minutes):

   ```
   npx playwright test tests/e2e/r85k-add.spec.ts tests/e2e/r85k-plant.spec.ts tests/e2e/r84k-picker.spec.ts tests/e2e/r84k-plant.spec.ts --project webkit --project phone-webkit --project firefox
   ```

   They block the service worker and answer `/api/search`, `/api/names` and `/api/sheets` by routes, the search held 600 or 800 ms and the name service failing, held for ever or answering with GBIF's synonym key. `r85k 3` taps Add twice by its place, 120 ms apart, with the plant page's code held: one plant must be filed.
2. **After the deploy, on the phone:** on Add a plant type `Aloe vera`, then `Crassula ovata 'Gollum'`: no line under the field, and one press of Add files each. Type `Crassula ovata`: the list holds one row, and a tap on Acquired reaches it.
3. **After step 2's upload, on the phone:** open a plant recorded under an old heading (a stapeliad under Ceropegia, Avonia, Chamaecereus, Sprekelia): it reads "Filed under GBIF's name for its key; the reference heads its page …", with the habitat beside its space.

### Round eighty-five: the collection, the frame, the service worker and operations (agent U)

**The dashboard step first, before the deploy** (the owner's decision 9; reviews A18, B5, C5). The zone answers `/api/index` and `/api/counts` from its cache with `public, max-age=14400`, its Browser Cache TTL, where the routes say 300. In the Cloudflare dashboard: zone `cultifolio.com`, Caching, Configuration, Browser Cache TTL, choose "Respect Existing Headers". Then Caching, Configuration, Purge Cache, Custom Purge, and purge `https://cultifolio.com/api/index` and `https://cultifolio.com/api/counts`. This round's live check reads both routes until the edge answers each from its cache, and judges that answer: it no longer passes on a miss, so without this step the deploy's live check stops at `/api/index's cache lifetime on an edge hit: it says max-age=14400`. Do not roll back for that line: do the step above, then `npm run live-check`.

**What changes, and which step brings it.** All of it comes with the round's deploy (step 1 of the round's order), right over today's corpus; none of it needs the new corpus, and the walk (step 2) runs none of the Worker's code. Two parts change the corpus step's own scripts, and act at step 2's index and upload:
- `--index` writes each product file under `p/` whole or not at all, and writes again one that a stopped run left cut off (`scripts/product-files.ts`); `--index-ready`, which the upload asks first, now reads every product the manifest names, the search's key files among them, and refuses one that is not the content its name says. Good: the upload's first line after the index check reads `every product file the manifest names is whole: <n> read and checked by their MD5 in <s> s` (a minute or two on the full corpus, an estimate).
- An upload that stops part way is said until it is finished: `upload-partial.json` in the project folder marks it from the first copy until the manifest is up, `node scripts/corpus-step.mjs --status` and every run print "An upload of corpus <id> began copying at <time> and has not finished: …" with the command that finishes it, and `--prune` refuses while it is there. The upload is still not one transaction: between the first copy and the manifest the site serves new dossiers under the old index and search.

On the site, after the deploy: the sync page's status card says "N photographs were not received this run; asked for again at the next sync" when the server failed to hand some over; Today and Backup say "a backup of a date this device cannot read" for a mark they cannot read, never "today"; a plant filed under its genus has a genus tile on the front page, not "loading…"; the desktop compare tray's "pick one more ›" leads to the compare page, and a species page's button reads "Remove from compare" once it is in the tray; the top bar's crumb ends in an ellipsis when cut, shows only the page's name on a phone, and is not drawn at 640 x 400, where the five places are; My plants holds still as the fonts arrive; the search box's Down arrow reaches the matches; a letter of the index shows it is fetching. Species pages read before this deploy are read again by the new service worker, the last fifty, so they stay readable offline after it; this works from this deploy on for pages read under round eighty-four's worker too.

**What good looks like.** The deploy's live check ends with two lines of this round: `ok  /api/index: an edge hit (after 1 GET) says "public, max-age=300", within the 5 minutes promised` and the same for `/api/counts` (after 2 GETs is as good: the first was a miss). On a phone, the species page you read before the deploy opens with the network off after it, from the offline page ("This page is kept on this device; opening it…").

### Round eighty-five: geography, records and climate (agent G)

**What changes, and which step brings it.**

1. **The border rule** (the owner's decision 1). A record inside a region's shape is that region's, native or not. The 0.05° margin and the coast reach take a record only when it lies on no region's land, and only when its stated country (where GBIF gives one) is the region's. Aloe vera's record at Khor Fakkan (Sharjah), Cordyline fruticosa's at Tweed Heads (New South Wales) and the snake plant's at Bukavu (Rwanda's side) are out. Step 2 (the walk), restricted records included.
2. **Islands too small to draw** (decision 2). Beyond every drawn coast's reach, a record counts for a native region when it lies on one of Natural Earth's minor islands placed in that region, or states that region's country and lies within half a degree of its shape or inside its box. The Poor Knights lily and Veronica bollonsii regain their islands. Step 2.
3. **The shapes follow TDWG's scheme** (decision 3; `scripts\tdwg3-shapes.json`, rule `r85`). Morocco's southern provinces are parted at the Western Sahara line, 27°40' N (Tarfaya to Morocco, the rest to Western Sahara); Darjeeling is the East Himalaya's (TDWG's EHM-DJ); the Aru Islands, Costa Rica's Cocos Island and the Venezuelan Antilles go where TDWG's gazetteer files them; every island in no region's box goes to its own country's nearest shape. The Snares stay New Zealand South's, as the gazetteer files them. Step 2.
4. **The extremes' margin** (decision 4). The daily extremes are set aside only when the weather cell's nights are more than 1.5 °C warmer than the habitat's coldest month (before: by any amount). Step 1 shows them again on the live pages set aside by less (24 of the 84 set aside in the reviewers' sample, Cedrus deodara and Aloe vera among them); step 2 writes it. The record of sources says "read, and set aside" with the reason, never "nothing to report" (step 2).
5. **The record sample** (decision 5). From the download, a species over 2,000 records keeps one record of every 0.05° cell before a second of any; through GBIF's search, past 900 records, each of up to five native regions is asked for its own. Step 2 for the download; a page built online for the search.
6. **Smaller.** A species with records on both sides of the equator reads its climate from one side, however few cells the other holds (D8; step 2). Each record's reason (inside, margin, coast, island) is counted in the dossier, and `--check-ranges` tests every climate cell off the shapes and every open record again (step 2). The few-records notice names the typical spot's place, "São Paulo, Brazil" (step 2's data, step 1's words). A page's basionym held apart by Kew takes the range away only when the two ranges differ (step 2).
7. **The maps** (step 1). Each page fetches its own regions' outlines, one small file each (`/maps/w/` and `/maps/r/`), instead of 554 kB for every page; the close-up of a small region is fine and keeps its islands; region names never run together, over the scale bar or over one of a few records; the range is drawn at 3:1 against land in light and dark; a record off the drawn coast is a ring, and the map's key says so (step 2's data).

**For the PC.** Nothing to run for the shapes or the maps: both files come with the delivery. The walk is `scripts\corpus-plan-r85.txt`, with N's steps (see N's section):

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r85.txt
```

Round eighty-four's `walk.json` names rule r84, so the walk begins anew by itself; if it stops, the same line resumes it. At the review step, read the nine "fixed:" lines and the two count lines (records and climate cells by reason, which say how many the margin, the coasts and the islands took). `check-ranges-cells.txt`, if written, lists typical cells whose middle lies on another region's land within half a cell of a native one: not a fault, but read it. If anything reads "NOT FIXED", stop and paste the end of `corpus-step.log` back.

### Round eighty-five: the species page and its words (agent E)

**What changes.** Every change is the Worker's, right over today's corpus (step 1); nothing is derived again for it.

- A page reached by an old name says whose verdict the name is: on the 501 pages Kew's name now heads, "Ceropegia alstonii is GBIF's name for this plant, and GBIF's backbone accepts it. Kew's World Checklist holds it as a synonym of *Hoodia alstonii*, which heads this page". Never "the GBIF backbone accepts this species as". GBIF's own name has its own line under Names, not among GBIF's synonyms.
- The range note names the name the range was reached by, and is gone where Kew's entry is the heading's own (no more "Kew holds Hoodia alstonii as a synonym of Hoodia alstonii").
- The record of sources: NASA POWER's extremes read and set aside are "answered", with why; the shapes' source in a few words; no "(--fill inat)"; no OpenAlex promise; a row kept from an earlier build says so in a reader's words.
- The phone's first screen: the name, one English name, a folded line for the rest of the names and the classification, Add, then the habitat in four figures, then Sow seed, Follow, Compare, Share card. A shallower photograph band on phones under 740 px tall.
- 44 px for "Figures ›", the few-records mark (now a link), the DLI help and the page's "How" links, under a finger.
- Figures by month: months as rows, whole on a desktop and on paper; print asks for the gallery's photographs.
- The chart scales with the reader's text size; with scripts off a phone gets a chart drawn for a phone.
- The lead photograph states a size at the floor where any does, and is the first of its observation; an upright lead is shown whole over a blurred fill.
- The gallery's credits say the day each source was read, and the lead's full credit; the summary says its revision (where the fill recorded it) and the day read, and how an article under another title was reached; licence links.
- The build writes OpenAlex's row as "the reference does not ask OpenAlex for papers" (step 2 brings it to every page; step 1 already shows it).

**What you run.** Nothing of its own.

**What good looks like.** After step 1:

- `/species/ceropegia-alstonii` opens Hoodia alstonii with the GBIF's-name line above; `/species/aeonium-tabulaeforme` says "GBIF's spelling".
- `/species/solanum-lycopersicum`, Where this page came from: "Daily extremes (NASA POWER) … answered … read, and set aside, so no cold floor is shown: …" (Cedrus deodara, whose gap was 0.7 °C, now shows its extremes: G's 1.5 °C margin).
- `/species/sempervivum-tectorum` on an iPhone SE (320 by 568): "Habitat in short" whole above the tab bar.
- `/species/abies-marocana`: "English names not taken: two Wikidata items carry Kew's identifier for this plant (…)".
- Print a species page: twelve rows of figures by month, and the gallery's photographs.

After step 2's fills (N's): the summary line shows "revision N" linked to that revision, and photographs' credits their own read day.

### Round eighty-five: names, the index, search and the online fills (agent N)

**What changes, and when.**

- **With the deploy (step 1), over the live corpus:**
  - an old heading's address that two pages hold goes to the page it headed (`/species/ceropegia-edulis`, `/species/ceropegia-penduliflora`, `/species/erythrina-caffra`);
  - GBIF's name for a page's own key goes to that page (`/species/conophytum-calculus-vanzylii`), unless Kew's file holds the name for another plant;
  - a misspelt genus is read as the one it is nearest ("mamilaria", "euforbia obesa"), and a reading of fewer letters answers only as written;
  - "x Gasteraloe" is no longer read as "gasteral";
  - "Sulcorebutia" lists the Weingartia first, "tulip" the tulips among the common names;
  - Delphinium × barlowii shows its sign.
- **With the walk's Kew step and the index (step 2):**
  - every name GBIF gives a page that Kew's file places only in another plant leaves that page (decision 6): about 15,000 names on the live index, Echinopsis pachanoi among them;
  - the autonym pages are headed by their species (Stapelia hirsuta, Huernia barbata);
  - the g pages Kew reads by a spelling take Kew's entry (Tylecodon cacalioides and ten more);
  - Kew's family heads every k page;
  - each former heading stays an address;
  - Kew's homonyms of another page's name are said as another author's;
  - growers' counts break the search's ties ("saffron" is Crocus sativus, "baobab" Adansonia digitata);
  - "Beet" heads Beta vulgaris alone.
- **Online, before the index (step 2):**
  - the new pages of decision 6 (Echinopsis pachanoi first);
  - the renamed pages asked again by Kew's name, with fresh credits;
  - every summary's revision;
  - every iNaturalist and Commons credit read again, with its day.

**What to run.** The lines are in `scripts/corpus-plan-r85.txt` (G's file, N's steps marked). By hand, after the walk:

```
npx tsx scripts/build-dossiers.ts --fill gbif-infra --bulk bulk
npx tsx scripts/build-dossiers.ts --fill kew-names --bulk bulk
npx tsx scripts/build-dossiers.ts scripts/species-new-r85.txt --grid climate --bulk bulk
npx tsx scripts/build-dossiers.ts --list-renamed
npx tsx scripts/build-dossiers.ts --keys rebuild-renamed.txt --grid climate --bulk bulk
npx tsx scripts/build-dossiers.ts --fill summary-revisions
npx tsx scripts/build-dossiers.ts --fill credits
```

Each online step resumes where it stopped: run it again.

- `--fill credits` stops at iNaturalist's day (exit 3); the same line the next day goes on.
- `--list-renamed` lists only the pages not yet built by Kew's name.

**Good output.**

- `--fill kew-names`:
  - "… of GBIF's names Kew places only in another plant (not the page's)";
  - lines "not this plant's names by Kew's file: …";
  - "Kew's entry is now Stapelia hirsuta: Stapelia hirsuta var. hirsuta kept as a former heading";
  - "2 pages no longer headed by Kew's name": k507290 and k512041, which the index then gives the species' ids, k507289 and k512033.
- `--index`:
  - "… of GBIF's names on … pages left out: Kew's file places each only in another plant (name.kew.elsewhere)";
  - "… species with a count of observations marked cultivated";
  - the page ids line names the new pages by Kew's plant_name_id.
- `--fill summary-revisions`: "… unchanged, their revision recorded; … refreshed, the lead having changed".
- `--fill credits`: "… credits read again and stamped <day>, … corrected, … photographs dropped". Hibiscus rosa-sinensis's two photographs 480095081 and 480095850 are corrected to "Casey Clark G. Sumalinog" (B2).

**After the upload, on the site** (seven requests):

```
curl -sI https://cultifolio.com/species/echinopsis-pachanoi
curl -sI https://cultifolio.com/species/dypsis-lutescens
curl -sI https://cultifolio.com/species/conophytum-calculus-vanzylii
curl -s "https://cultifolio.com/api/search?q=San%20Pedro&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=saffron&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=mamilaria&shape=2&n=3"
```

Good:

- The first answers 200, Echinopsis pachanoi's own page.
- The second answers 302 to `/species/chrysalidocarpus-lutescens?was=Dypsis%20lutescens`.
- The third answers 302 to `/species/conophytum-calculus-subsp-vanzylii?was=…`.
- "San Pedro" lists Echinopsis pachanoi among the three, where its Wikidata item gives the name.
- "saffron" lists Crocus sativus first.
- "mamilaria" lists Mammillaria with `"relaxed":{"query":"Mammillaria"}`.
- The last prints the corrected credit.

### Round eighty-five: the about pages, NOTICE and the glossary (agent A)

**What changes (step 1, the deploy).** /about/how and /about/formats open each section on its plain summary; the rules are folded under "The rules in full" (on /about/formats, "The format in full"), one tap away, opened by print and by any link to a rule inside them. The pages say this round's rules (the border rule, the islands, TDWG's shapes, the 1.5 °C margin, the sample by grid cell, Kew's names everywhere, the dates of credits and summaries, the edge cache), with no "built before" sentence left. `NOTICE` names the national checklists, iNaturalist's counts and Natural Earth's minor islands, and no longer OpenAlex.

**Step 2 (the walk's `--index`) does one more thing.** After it writes `index.json`, the index step runs `scripts\about-examples.ts` on it: it writes `tests\unit\fixtures\about-search-examples.json` (the entries the about pages' search examples reach) and `src\lib\ui\about-counts-on.json` (the index's counts and day, which /about/how says before `/api/counts` answers), and prints any example the new index answers otherwise, as `NOT TRUE of this index: …`. Run from the repository's folder, as always:

```
npm run dossier -- --index
```

If it printed a `NOT TRUE` line, reword that example on the about page (or tell the next round) before the next deploy; `npx vitest run tests/unit/r85a-about.test.ts` fails until then. Commit the two files it wrote with the corpus's other products:

```
git add tests/unit/fixtures/about-search-examples.json src/lib/ui/about-counts-on.json
git commit -m "The about pages' examples and counts, from the index of <day>"
```

The same can be run by hand on any index: `npx tsx scripts\about-examples.ts static\s\v3\index.json --check` writes nothing and lists the examples it answers otherwise.

### Round eighty-four: the owner's walk

This is the whole of round eighty-four for you, in order, from where your PC is now: round eighty-three's Worker (`ba78fb9`) deployed over corpus `e8885155673882ba` (48,357 species), the full plan finished, no `corpus-step.lock`, nothing running. The agents' sections after it are notes, for reference; where one says otherwise about when to run something, this walk is the one to follow.

**The rule for every step: one thing at a time.** Nothing else runs while a step runs: no second window with a script, no `predeploy` beside a corpus step, no game or backup software filling the disk. Every `corpus-step.mjs` run but `--status` and `--compare`, and every `npm run dossier -- …` typed by hand, takes `corpus-step.lock`; a second refuses with `Another run holds corpus-step.lock in this folder … Nothing was run.` (exit 2). If that appears with no other window running a script, delete `corpus-step.lock` and type the command again. The long steps are chained with `&&` on one line, so a failure stops the rest.

**What each step brings.** (a) brings every page and app change at once, right over today's corpus: the search's order, the picker, the plant page, the species page's words, the maps' shapes, the phone's habitat line, the about pages, the collection's dates, the frame, sync. (c) to (e) bring what is read when a page is derived or indexed: Kew's names as headings, the regions' shapes for every record, the varieties' names in the search, the shared one-word names, the front page's strip, the merged pages' words, the tiles' leads.

**(a) The delivery and the deploy** (one evening; about two hours, most of it the tests).

1. **The delivery.** Extract the round's zip over the project folder, replacing files when asked. It holds the 225 files added or changed since your tree `ba78fb9` (listed in `docs/REVIEW-ROUND-84.md`, section 6). This round deletes and renames nothing, so there is nothing to delete by hand. It does not hold `scripts\corpus-plan-full.txt`, `scripts\default-points.txt` or anything a plan wrote. A few seconds.
2. **The tests, every engine, strict:**

   ```
   node scripts\predeploy.mjs --tier=app
   ```

   About as long as your last `--tier=app` run plus ten minutes: this round adds 6 browser spec files and changes 14. Good: its last line is `predeploy: every test passed first time in every engine; the deploy may go ahead`. Any other last line names what the run proved and what it did not: do not deploy then. If a test fails, paste the end back and do not deploy. The specs that have run only in Chromium here and lean most on WebKit are `r84k-picker` (the Add press, the WebKit labels failure's state), `r84k-plant`, `r84u-frame` (My plants' positions, frame by frame) and `r84e-species` (print); if one fails only in WebKit or Firefox, send its trace (`test-results\…\trace.zip`).
3. **The deploy:**

   ```
   node scripts\corpus-ready.mjs && npm run deploy
   ```

   The gate runs svelte-check and the unit tests again (about ten minutes), then the build and `wrangler deploy` (a few minutes), then the live check. Good: `corpus-ready: the bucket holds corpus e8885155673882ba …`, and every live-check line passing, among them `ok  index: cached as the route says (public, max-age=300 …)`. **If the live check stops at the index** (`/api/index's cache lifetime: it says max-age=14400`), do not roll back: it is Cloudflare's zone setting, not this Worker. In the dashboard, zone `cultifolio.com`, Caching, Configuration, Browser Cache TTL: "Respect Existing Headers"; then Purge Cache, Custom Purge, `https://cultifolio.com/api/index`; then `npm run live-check` again.
4. **On the site, after the deploy** (about ten requests, a few minutes):

   ```
   curl -s "https://cultifolio.com/api/search?q=snowdrop&shape=2&n=3"
   curl -s "https://cultifolio.com/api/search?q=lithops%20lesleyi&shape=2&n=3"
   curl -s "https://cultifolio.com/api/counts"
   ```

   Good: Galanthus nivalis first; Lithops lesliei with `"relaxed":{"query":"lithops lesle"}`; `{"corpus":"e8885155673882ba","species":48357,…}`. Then in a browser: `/species/eulychnia-acida`'s Temperature card reads "extremes set aside: two sources disagree"; `/species/echinopsis-thelegona`'s "extremes set aside: weather cell 1,257 m higher"; `/species/aloe-framesii`'s map draws the Cape Provinces as their coast, not a box; on the iPhone, `/species/copiapoa-cinerea` shows "Habitat in short" above the photographs, and its climate chart's labels are readable; printing `/species/sempervivum-tectorum` (Save as PDF is enough) shows Seasons, Rain, Light and Warmth and air open; on Add a plant type `Haworthia`, put the keyboard away, wait two seconds: no list over Space; type `Crassula ovata ’Gollum’` with the iPhone's own quotes: the pills read "cultivar"; `/about/how` opens with three short sentences per section and its counts line reads "The reference now holds 48,357 species pages…".

**(b) Round eighty-three's prune, if not yet run** (one evening; about ten minutes, nothing else running). Two parts; skip either you have already run since round eighty-three's upload.

1. **The products no manifest names** (the corpus before `e8885155673882ba`, under `s/v3/p/`). The prune deletes only what the live manifest does not name, and stops before deleting anything when the site serves another corpus than the bucket's manifest:

   ```
   node scripts\corpus-step.mjs --prune
   ```

   Good: `The prune's dry run: the bucket's p/ holds … files; keep.txt keeps …; named by none: …, of which N more than a day old would be deleted now. Every file the live manifest e8885155673882ba … names is in the bucket.` Then, having read it:

   ```
   node scripts\corpus-step.mjs --prune --go-on
   ```

   Good: `The prune is done: files no manifest names and more than a day old are deleted from the bucket.`
2. **The 18 dossiers no index lists** (`bucket-unlisted.txt`, from round eighty-three's upload). The prune does not touch them (it deletes under `p/` only); the site answers each with a 404 already. In **PowerShell**, in the project folder, one line at a time:

   ```
   Get-Content bucket-unlisted.txt | Where-Object { Test-Path "static\s\v3\$_.json" }
   Get-Content bucket-unlisted.txt | ForEach-Object { "$_.json" } | Set-Content -Encoding ascii unlisted-files.txt
   rclone delete r2:cultifolio/s/v3 --files-from-raw unlisted-files.txt --dry-run
   rclone delete r2:cultifolio/s/v3 --files-from-raw unlisted-files.txt
   rclone lsf r2:cultifolio/s/v3 --files-only --files-from-raw unlisted-files.txt
   ```

   Good: the first prints nothing (a key it prints is still on disk: stop and paste it back); the dry run names the 18 files (`g2695104.json`, `g2747305.json`, …) and nothing else; the last prints nothing. Seconds.

Run (b) before (c): after (e) the round eighty-three corpus's own files are unnamed too, and (f) prunes them.

**(c) The walk: every page derived again** (one evening and the night; about nine hours; nothing else running, the PC kept from sleeping). First, three files the walk reads, each must be listed:

```
dir bulk\backbone\simple.txt.gz bulk\wcvp_names.csv scripts\default-points.txt
```

GBIF's backbone export (`simple.txt.gz`, 489 MB, of 2023-08-28) is read only for the names GBIF files under a species' varieties and subspecies (San Pedro's "Trichocereus pachanoi"). Its age means: a name GBIF filed so after 2023-08-28 is not among them, so the search does not find the species by it. Nothing a page shows comes from the file, and a name in it that is another page's own name is left out. Then, with nothing else running:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r84-walk.txt
```

It runs, in order, each step saying its progress, and stops at the review:

| Step | Good output | Time |
|---|---|---|
| `backup` | `done: backups\v3-e8885155673882ba-…` | 5 to 15 minutes |
| `dossier --walk --offline --grid climate --bulk bulk` | `the walk begins … : 0 pages derived since, 48357 to derive → rebuild-walk.txt`; the download read once; then a line a page (`[n/48357] ✓ …`); at its end Kew's names over what it built (`… headed …`, about 500, and `linked Kew's entry …`) and the varieties' names | about an hour for the download, then six to seven hours |
| `dossier --fill kew-names --bulk bulk` | `48357 dossiers read, 0 changed …` after a walk that ran in one go; after a walk that stopped and resumed, the pages of the first run headed now | 5 to 15 minutes |
| `dossier --fill gbif-infra --bulk bulk` | `… N names of species rank filed under them on M pages, searched as a name typed (name.infra)`, then `0 changed` after a walk in one go | 10 to 20 minutes |
| `dossier --index` | the index written (the first time in full: `… not headed by a one-word name another species of the genus is given more often …`, `the front page's strip: from the 118 popular genera …`) | about 17 minutes |
| `dossier --check-ranges` | see (d) | a few minutes |
| `review` | the stop: see (d) | |

**If it stops.** Type the same command again: every step resumes where it stopped (the walk lists only the pages not derived since it began, `walk.json`; `rebuild-walk.txt` is what is left). A stop that says `a source did not answer` (exit 3) is a page whose record GBIF's download lacks; the same command again later carries on. A stop at `drops.txt` (exit 2: a page lost photographs, an identifier, the summary or the range, or a source turned refused) is not expected: paste its first twenty lines back and do not go on. Do not start the walk again from the beginning (`--again`) unless asked.

**(d) The checks before the upload** (the review stop; ten minutes of reading).

1. **`--check-ranges`**, printed by the plan's step before the stop. Good, at the end of (d): `48357 dossiers read (shapes rule r84, 366 regions with a shape): 0 with a typical cell outside every native region, 0 whose records were not tested by rule r84, 0 with an open record outside every native region`, then five lines each starting `fixed:` (Aloe vera k298116, Ficus elastica k2810307, Galanthus nivalis k307568, Melissa officinalis k124103, Indigofera taiwaniana k2864797), then `ready to upload`.

   **Expected the first time: some pages listed** as `records not tested by shapes rule r84 (carried from a build before)`. These are pages whose range comes through GBIF's older names (Monsonia lheritieri), which an offline build does not ask, so the walk carried their range and records as they were: on the 617 live pages the merge walked, 2 (Conophytum tomasii and Monsonia lheritieri), so about 150 of 48,357. They are derived again **online** (GBIF's API for their names, the download for their records; about two seconds a page, so a few minutes), then the index and the check again, one line:

   ```
   npm run dossier -- --keys check-ranges.txt --grid climate --bulk bulk --skip inat && npm run dossier -- --index && npm run dossier -- --check-ranges
   ```

   If the first part stops at `drops.txt` (exit 1), read it: lines `native range lost` with `wcvp.distribution turned ambiguous … the page's basionym …` are the rule for a page whose basionym Kew holds apart (outside review A6b: Monsonia lheritieri loses Sarcocaulon spinosum's range), expected; then type the rest, `npm run dossier -- --index && npm run dossier -- --check-ranges`. Any other line in `drops.txt`: paste it back and stop. Then the plan command again. If `NOT FIXED:` remains, or the counts are not 0 after this, paste the check's lines back and do not upload.
2. **The compare with the backup**, printed at the stop: up to every dossier differs (each says it was derived again). A count of dossiers that cannot be read, or fewer species than 48,357, is never passed by `--go-on`: paste it back.
3. **By hand, offline** (a few seconds each), the five cases and the headings:

   ```
   node -e "const d=require('./static/s/v3/k298116.json');console.log(d.name.scientific,d.climate.status,d.climate.at)"
   node -e "const d=require('./static/s/v3/k506502.json');console.log(d.name.scientific,d.slug,d.name.synonyms.includes('Ceropegia alstonii'))"
   node -e "const d=require('./static/s/v3/k307568.json');console.log(d.name.scientific,d.occurrences.rangeRule,d.climate.at)"
   ```

   Good: `Aloe vera ok { lat: 2…, lon: 5… }` with the spot in Oman (south of 26.4 N and east of 52 E, not 25.4 N 56.2 E), or `none`; `Hoodia alstonii hoodia-alstonii true`; `Galanthus nivalis r84` with a spot outside Belgium (not 50 to 51.5 N, 2.5 to 6.4 E).

**(e) The upload and the live check** (half an hour to an hour; nothing else running). Having read (d):

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r84-walk.txt --go-on
```

The upload first asks whether the index on disk is the one the dossiers on disk would write (`--index-ready`) and uploads nothing when it is not; then it copies, checks, and sends the manifest last; the live check names the new corpus. Good: `upload: … the manifest last`, then every live-check line passing with the new corpus id. Then on the site (about eight requests):

```
curl -sI https://cultifolio.com/species/ceropegia-alstonii
curl -s "https://cultifolio.com/api/search?q=Trichocereus%20pachanoi&shape=2&n=3"
curl -s https://cultifolio.com/api/dossier/k298116
curl -s https://cultifolio.com/api/dossier/k3313620
curl -s https://cultifolio.com/ | findstr /c:"Rosa mollis" /c:"Carex appressa" /c:"Rubus arcticus"
```

Good: a 302 to `/species/hoodia-alstonii?was=Ceropegia%20alstonii`; Echinopsis macrogona first (Kew's name for GBIF's Trichocereus macrogonus); Aloe vera's `climate.at` not in the UAE; k3313620 headed Ceropegia dodomaensis Heiduk & D.Styles; the last prints nothing (the strip's species now come from the Popular genera). In a browser: `/species/indigofera-taiwaniana` has its Kenting records inside the range and a climate; `/species/ferocactus-hamatacanthus`'s record of sources says its records are read "under the GBIF key of a page merged into this one"; `/about/how`'s counts line names the new corpus.

**Going back.** Before (e): nothing is live; copy `backups\v3-e8885155673882ba-…` back over `static\s\v3`. After (e): the same copy back, then `npm run dossier -- --index && node scripts\corpus-step.mjs --plan scripts\corpus-plan-upload.txt`. The Worker of (a) reads either corpus.

**(f) Cleaning up** (a day after (e), with its live check passed; ten minutes).

1. **The bucket**, the round eighty-three corpus's files no manifest names now:

   ```
   node scripts\corpus-step.mjs --prune
   ```

   then, having read the dry run, `node scripts\corpus-step.mjs --prune --go-on`. If (e)'s upload said the bucket holds dossiers no index lists (a page whose id the walk moved), its `bucket-unlisted.txt` names them: the same PowerShell lines as (b) 2, the count being the upload's.
2. **The backups.** Keep this round's `backups\v3-e8885155673882ba-…` (the corpus before the walk) until the next round. Delete the two older ones once (e)'s live check has passed: `rmdir /s /q backups\v3-7a1b94be6920ef3f-r83c` and `rmdir /s /q backups\v3-9f88d4de481d58f3-filled` (several GB each).
3. **Scratch files** the steps wrote and nothing reads again: `del rebuild-walk.txt check-ranges.txt keep.txt prune.txt`. Keep `walk.json` until the next round (it says when this walk began), `corpus-step.json` and `corpus-step.log`.
4. **GBIF's occurrence download** (`bulk\occurrence.zip`, 65 GB, of 2026-10-21) stays: the next derivation reads it.

### Round eighty-four: geography (agent G)

**What changes.**

1. **The regions' shapes** (`scripts\tdwg3-shapes.json`, made by `scripts\dev\r80a-tdwg-shapes.py`). 366 of Kew's 369 regions now have a shape, against 244: 122 of the 125 regions tested by their box get one. One remote island no longer keeps a whole region out (Marion Island goes to its own region, not the Cape Provinces; the Bonin Islands to Ogasawara-shoto, not Japan; Socotra, Svalbard, Labrador, Easter Island and the Aleutians the same), and the provinces that were not placed are placed (TDWG's own gazetteer for Russia's oblasts and for Jersey, Guernsey, Sint Maarten and Navassa; the area each box holds for Great Britain's south coast, Taiwan's cities, Turkey's Thrace and Sinai). Latvia and Belarus, which TDWG's tables file under Russia's code, were in no shape and now are. The three left are Cocos (Keeling) and Christmas Islands, which Natural Earth's provinces do not draw, and the South China Sea, whose Spratly Islands TDWG gives no country. So France's shape no longer holds Belgium (the snowdrop), Japan's no longer holds Korea, the Cape Provinces' no longer hold Namibia.
2. **A box is tested with the same 0.05° margin as a shape**, so a record on Taiwan's southern tip (Indigofera taiwaniana's, at 21.927° N) is no longer outside Taiwan's box, which ends at 21.928° N. **And a record at sea, or on an islet Natural Earth does not draw** (the Iles d'Hyeres, the Frioul islands, the skerries off Finland), counts for the region whose coast is nearest, when that coast is within about 17 km; a record on another region's land never does.
3. **Every record is tested by the shapes, restricted ones included, and each page says so**: its record of the occurrences reads "records tested against the native regions' shapes, openly licensed and restricted alike (…; shapes rule r84)", and the dossier carries `occurrences.rangeRule: "r84"`. No page is built without the shapes file.
4. **The maps draw the regions' shapes**, not rectangles, from two files kept a day like the coastline (`static\app\maps\regions110.svg` and `regions50.svg`); a close-up whose whole view lies in one region says "Inside …".
5. **Smaller:** a page that loses its GBIF key keeps none of the records read under it (Xanthoceras sorbifolium); "N in-range records, none placed to within 10 km" counts records, not places, and says it is the rule's reading; every listing stops, writing nothing, at a dossier it cannot read; an upload refuses an index older than the dossiers it would publish.

**Which step brings what.** The deploy (step 1) brings the maps: they read the boxes today's dossiers already hold, so they are right over the live corpus. Everything else reaches the pages only by the walk below (step 2): until then the live pages are as they are.

**Keep your `scripts\default-points.txt`** (5,187 points): the delivery does not carry it, and the walk reads it.

**The walk** (the owner's decision 2: every page derived again offline by this round's code). One evening and the night with nothing else running: about an hour to read the download, six to seven hours for the 48,357 pages, then the index, the check and the upload. In the project folder, after this round's delivery is extracted and deployed:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-r84-walk.txt
```

It runs, in order, and says each step's progress:

| Step | Good output | Time |
|---|---|---|
| `backup` | `done: backups/v3-<id>-…`, the corpus live now | 5 to 15 minutes |
| `dossier --walk --offline --grid climate --bulk bulk` | `the walk begins … : 0 pages derived since, 48357 to derive → rebuild-walk.txt`, the download read once, then a line a page; it ends with the index | about an hour, then six to seven hours |
| `dossier --index` | `not written again`, or the index | seconds to 17 minutes |
| `dossier --check-ranges` | `48357 dossiers read (shapes rule r84, 366 regions with a shape): 0 with a typical cell outside every native region, 0 whose records were not tested by rule r84, 0 with an open record outside every native region`, then five lines, each starting `fixed:` (Aloe vera, Ficus elastica, Galanthus nivalis, Melissa officinalis, Indigofera taiwaniana), then `ready to upload` | a few minutes |
| `review` | it stops: read the five lines and the count of dossiers that differ from the backup (nearly all: each page says it was derived again). Then `node scripts\corpus-step.mjs --plan scripts\corpus-plan-r84-walk.txt --go-on` | |
| `upload`, `live-check` | the upload asks first whether the index is the one the dossiers on disk would write, then copies, checks, sends the manifest last; the live check names the new corpus | half an hour to an hour |

**If it stops.** Type the same command again: a stopped walk resumes with the pages not derived since it began (`walk.json` keeps when it began; `rebuild-walk.txt` is what is left). If `--check-ranges` stops the run (exit 2), `check-ranges.txt` lists each page and why; derive those again online, as the owner's walk (d) 1 says (`npm run dossier -- --keys check-ranges.txt --grid climate --bulk bulk --skip inat`: the merge found that a page whose range comes through GBIF's older names is carried by an offline build), then `npm run dossier -- --index` and `npm run dossier -- --check-ranges`, then the same plan command. A page whose records GBIF did not answer for keeps its last build's records ("carried"), and the check lists it: that list is the one to paste back if it does not empty. A listing that meets a dossier it cannot read now stops and names it: rebuild it with `--keys` and its id, or copy it back from the backup.

**By hand instead** (the same steps, without the review stop): `npm run dossier -- --walk --offline --grid climate --bulk bulk` (again after a stop), `npm run dossier -- --index`, `npm run dossier -- --check-ranges`, then `node scripts\corpus-step.mjs --plan scripts\corpus-plan-upload.txt`. The plan sizes the builder's heap from your PC; `npm run dossier` gives it 8 GB, which the full build did not always have room in.

**Then on the site** (about six requests): `https://cultifolio.com/api/dossier/k298116` (Aloe vera) has its `climate.at` in Oman (about 23 N, 57 E) or no climate; `/api/dossier/k307568` (Galanthus nivalis) has no cell in Belgium; `/species/indigofera-taiwaniana` shows the Kenting records inside the range; `/species/aloe-framesii` draws the Cape Provinces as their coast, not a box over the sea. A day later, the prune (`node scripts\corpus-step.mjs --prune`, then `--prune --go-on`).

**Going back:** copy `backups\v3-<id>-…` back over `static\s\v3`, `npm run dossier -- --index`, then `node scripts\corpus-step.mjs --plan scripts\corpus-plan-upload.txt`.

**Nothing else to run.** The shapes and the maps' files are committed. To make them again from the sources (TDWG's `tblLevel3.txt`, `tblLevel4.txt` and `tblGazetteer.txt` of github.com/tdwg/wgsrpd, Natural Earth's `ne_10m_admin_1_states_provinces.geojson` 5.1.1): `python scripts\dev\r80a-tdwg-shapes.py tblLevel3.txt tblLevel4.txt ne_10m_admin_1_states_provinces.geojson scripts\tdwg3-shapes.json tblGazetteer.txt --report shapes-report.json --draw draw.json`, then `python scripts\dev\r84g-region-maps.py draw.json`; `--r83` in place of the gazetteer writes round eighty-three's file byte for byte. The report names how each province and island was placed, moved, cut to its region's box or left out.

**The tests:** `tests\unit\r84g-shapes.test.ts` (46), `r84g-records.test.ts` (8), `r84g-walk-check.test.ts` (11), `r84g-maps.test.ts` (6), `tests\e2e\r84g-maps.spec.ts` (Chromium and the phone; WebKit and Firefox on your PC). Every one fails on the tree before this round.

### Round eighty-four: names, the index and search (agent N)

**What changes, and when.**

- **With the deploy (step 1), over the live corpus:** the search's order for the names growers type ("snowdrop" is Galanthus nivalis, "saffron" Crocus sativus within the first two, "pepper" Capsicum annuum then Piper nigrum, "century plant" Agave americana, "houseleek" Sempervivum tectorum, "lithop" Lithops before Lithophragma); a query that finds nothing is read again from fewer letters of its last word ("lithops lesleyi" answers Lithops lesliei, and the page says "Showing results for “lithops lesle”"); "aster" no longer offers Easter Is.; a pasted sentence is not retried on "this is"; a hybrid page that links IPNI alone links POWO too; a quoted summary that stops mid-sentence ends "…" with "More on Wikipedia"; an English name in another script is not shown on a species page.
- **With the re-derivation and its index (step 2):** Kew's accepted name heads every `k` page (decision 1: about 500 headings change, Hoodia alstonii for Ceropegia alstonii, Manfreda for Agave, Weingartia fidana), each with its slug, and GBIF's name for the key is an older name of the page, so its old address moves to it; every `k` page links its Kew entry's POWO and IPNI pages; a one-word name several species of a genus share heads only the one its sources give it most (D9); a page whose basionym Kew holds apart takes no range (A6b); the names GBIF files under a species' varieties are searched (San Pedro: "Trichocereus pachanoi", "Echinopsis pachanoi"); the front page's strip comes from the Popular genera (decision 4: Rosa rugosa, Salvia rosmarinus, Prunus serrulata, Acer palmatum … where it was Carex appressa, Eucalyptus resinifera …).

**Nothing extra to run.** Decision 2's pass reaches all of it: the `--keys … --offline --grid climate --bulk bulk` build runs Kew's names over what it built (which heads the pages and links their entries), and, where `bulk\backbone\simple.txt.gz` is there (the file `--list-extra-keys` reads), the names under the varieties; `--index` then writes D9's marks into the few dossiers they change and the strip from `scripts\most-grown-genera.txt` and `scripts\species-list.txt`. Check the file is there before the pass:

```
dir bulk\backbone\simple.txt.gz
```

If it is elsewhere, add `--backbone <path>` to the `--keys` command. If it is missing, everything else still happens; then, after the pass and before `--index`:

```
npx tsx scripts/build-dossiers.ts --fill gbif-infra --backbone <path to simple.txt.gz>
```

**Good output.**

- The build's Kew step lists one line a page whose heading changed, `Hoodia alstonii [k506502]: linked Kew's entry 506502; headed Hoodia alstonii (GBIF: Ceropegia alstonii)`: about 500 "headed", and some 5,800 "linked" (pages that linked a synonym's number, or none: 73 of the 603 `k` pages among the 617 live dossiers the reviewers read, where 8 headings changed).
- With the export: `… varieties and subspecies of the pages' species; N names of species rank filed under them on M pages, searched as a name typed (name.infra)`.
- `--index`: `K pages not headed by a one-word name another species of the genus is given more often, or as often (name.shared)` (on round seventy-seven's 8,947 pages, 129, of which 10 headlines change), and `the front page's strip: from the 118 popular genera, each by its species most observed in cultivation (43541 species counted in scripts/species-list.txt)`.
- `kew-shared.txt` stays empty: a heading never gives two pages one name (none on the live index).

**After the upload, on the site** (seven requests):

```
curl -sI https://cultifolio.com/species/ceropegia-alstonii
curl -s "https://cultifolio.com/api/search?q=Trichocereus%20pachanoi&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=snowdrop&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=pepper&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=lithops%20lesleyi&shape=2&n=3"
curl -s https://cultifolio.com/api/dossier/k3313620
curl -s https://cultifolio.com/ | findstr /c:"Rosa mollis" /c:"Carex appressa" /c:"Rubus arcticus"
```

Good: the first answers 302 to `/species/hoodia-alstonii?was=Ceropegia%20alstonii`; the second's first hit is Echinopsis macrogona (Kew's name for GBIF's Trichocereus macrogonus); the third's Galanthus nivalis; the fourth's Capsicum annuum, then Piper nigrum within the three; the fifth's Lithops lesliei with `"relaxed":{"query":"lithops lesle"}`; the dossier is headed Ceropegia dodomaensis Heiduk & D.Styles, with no older name Ceropegia tanzaniensis (Kew holds that name under Ceropegia cordiloba) and a `kew.names` row saying so; the last prints nothing (the strip shows twelve of its 48 a day, each the most grown species of a popular genus, and none of the wild ones it showed).

**A grower's plants filed under an old heading.** Nothing in their records changes: a plant keeps the name it was filed under and its GBIF key, and its page finds the species by the key, now headed by Kew's name; its link to the species goes by the old address, which moves to the page. The one page whose old address is no older name of it is k2734813 (GBIF's "Conophytum calculus vanzylii", now "Conophytum calculus subsp. vanzylii"): its old address is moved by GBIF's name service, as an address no page holds is.

### Round eighty-four: the add form and the names a grower types (agent K)

What changes, all in the app (step 1, the deploy; nothing for the corpus, and right over today's corpus and the re-derived one alike): the species picker's list opens only while its field has focus and closes on a tap outside it; Add waits for the reference's own search before it asks "Add as typed"; the words under the field hold their height under a press, so Add never moves from under a finger. A cultivar in any quotes (’Gollum’, “Gollum”) is a cultivar, and one under a genus alone ("Echeveria ’Lola’") is "a cultivar, species not stated", never a hybrid; a plant an earlier version filed as a hybrid that way is read as written and its page offers "File it as a cultivar". A name that is an older name of a reference page is asked about once on Add, naming the page, and a plant already filed under one says so when the grower asks ("Is it an older name?") and files it there in one tap. Back with Record open keeps what was typed. A blank field number reads "not stated".

1. **The tests in every engine** (about two minutes):

   ```
   npx playwright test tests/e2e/r84k-picker.spec.ts tests/e2e/r84k-plant.spec.ts --project webkit --project phone-webkit --project firefox
   ```

   They block the service worker, answer `/api/search` and `/api/names` by routes, and wait on the line they read. `r84k-picker` 2 is the state of the WebKit labels failure: Add pressed with the name service answered and the reference's search held back; it must add the plant on one press. `r84k-picker` 3 holds a mouse press on Add while the check's words arrive; Safari's engine reads the same rule.
2. **After the deploy, on the phone** (no request of the test's own): on Add a plant type `Haworthia`, put the keyboard away, wait two seconds: no list over Space. Type `Crassula ovata ’Gollum’` with the iPhone's own quotes: the pills read "cultivar" and the plant's page heads "Crassula ovata ‘Gollum’".

### Round eighty-four: the species page and the climate's words (agent E)

**What changes.** A species page whose daily extremes were set aside says which of the three checks set them aside, on the habitat card (a link to the climate section's notice), the sheet, a plant's page, compare and the share card: a weather cell over 1,000 m above or below the typical spot, or the cell's nights and the habitat's monthly lows disagreeing (a record low, or a 1-in-100 night, warmer than the coldest month's mean nightly low), said as a check that two sources disagree, not a proof. The climate chart is drawn at a phone's own width down to 260 px. On a desktop the four habitat figures fill their row, the season card under them. On a phone a "Habitat in short" box (cold figure, rain, open-sky light, season, each with its source) sits above the photograph strip. Print opens the four cultivation sheets and the table of figures and leaves the screen's buttons off. "Not checked" is said once per source; the box under the name of a page without GBIF's records is one line with "Why" behind it. Sentences written for the author are reworded; Wikidata's names line moves to "Names & registers". The maps are described by their captions; "Where this page came from" shows that it opens. The lead photograph is never one its source states under 640 px on its long side where a larger one exists; the first row of photographs takes one per observer first; the hero's credit says the licence once.

**What reaches the corpus.** Three rules are read at derive or index time as well as by the pages: the words of a merged page's key (`extraWhy`, "the key of a page merged into this one", no repository path), a plant's sheet carrying the extremes set aside (`sheetOf`, so a plant's page names the cause), and the lead photograph (`heroOf`, the tiles' thumbnails). Before the re-derivation the Worker says all three right over today's corpus: it rewords the old merged-key words where it shows them, a plant's page says "set aside (the species page says why)" from an old sheet, and the page's own lead follows the new rule at once. The re-derivation and `--index` (decision 2) bring them into the files.

**What you run.** Nothing of its own: the merged deploy (step 1) and the whole re-derivation (step 2).

**What good looks like.** After step 1: `/species/eulychnia-acida`'s card reads "extremes set aside: two sources disagree", linking to the notice; `/species/echinopsis-thelegona`'s reads "extremes set aside: weather cell 1,257 m higher"; at 360 px its chart's labels are readable; `/species/ferocactus-hamatacanthus` shows no "scripts/"; printing `/species/sempervivum-tectorum` shows Seasons, Rain, Light and Warmth and air open. The new spec `tests/e2e/r84e-species.spec.ts` has not run in WebKit or Firefox here: predeploy runs it there.

### Round eighty-four: the about pages and NOTICE (agent A)

**What changes (step 1, the deploy; nothing for the corpus).** /about/how and /about/formats are rewritten for a grower: each section opens with a plain summary of three sentences, the rules follow as lists of short sentences, the long technical lists fold away (print opens them), and a glossary defines every word of art. They say the round's rules as the merged code has them, with no "until the upload" left. The counts at the top of /about/how are the live reference's, read from a new route, `/api/counts` (the catalogue's genus rows: species, genera, and pages with a climate); before it answers, or offline, the page says the counts of 29 October 2026, as that day's. `NOTICE` names every source with its licence and the licences' addresses, ETOPO 2022, Wikidata, TDWG's tables and the frost watch's forecasts among them.

**Nothing to run on the PC.** After step 2 (the re-derivation and its upload), open https://cultifolio.com/about/how: the line under "In brief" should read "The reference now holds 48,357 species pages in …" with the new corpus's counts. The page's dated sentences ("On the reference of 29 October 2026, 4,839 of the 37,727 pages …") stay true as dated; to restate them for the new corpus, change `COUNTS_ON` in `src\lib\ui\about-counts.ts` and the few-records sentence together, with `tests\unit\r84a-about.test.ts`.

### Round eighty-four: the collection, the frame and operations (agent U)

**What changes.** All Worker-side and device-side; nothing in the corpus. Today, the backup page and "synced N d ago" read every instant on the device's own calendar ("backup -1 d ago" after 8 pm in Pittsburgh is gone). A restore that counts as a backup says so on /backup at once. A Replace from a backup writes the plant and batch numbers given on this device that the file does not carry into the log, as one `setting` record (`numbers-kept-…`), so they are never given again even if `meta['issued:accession']` is lost. Sync reads only a request that failed on the way as "not reached"; a photograph the server answers with a 5xx waits for the next run instead of ending this one. The frost bar's 72 hours count from now. A restored site name is cut to 120 characters. My plants holds its footer until its list is drawn, and its backup line is drawn under the search with the list, not above the title. The five places are in the top bar at 640 x 400 and on short phones in landscape, set closer under 960 px so the bar clears the notch. The compare tray is shown on species pages only. A link-like button in a sentence takes a finger's height without making its line taller. The app's icons carry no C2PA manifest, and the web manifest names the PNGs only. `node scripts/predeploy.mjs` ends with a sentence that says what the run proved: only the whole suite in every engine says "the deploy may go ahead". The live check fails when `/api/index` is answered with a lifetime over five minutes.

**What you run.** Nothing of its own: the round's `npm run deploy` (section 3), before the re-derivation (step 1 of the round's order). None of it needs the new corpus, and none of it changes what the corpus step reads.

**If the live check stops at the index.** `live-check FAILED: /api/index's cache lifetime: it says max-age=14400` is Cloudflare's zone setting overriding the Worker's five minutes on an answer from its cache (outside review B9), not the Worker just deployed: do not roll back. In the Cloudflare dashboard, open the zone `cultifolio.com`, then Caching, Configuration, Browser Cache TTL, and choose "Respect Existing Headers". Then Caching, Configuration, Purge Cache, Custom Purge, and purge `https://cultifolio.com/api/index`. Run `npm run live-check` again; it reads `ok  index: cached as the route says (public, max-age=300, …)`.

**What good looks like.** After the deploy: on Today in the evening the keeping line says "backup today" for a backup taken that evening; My plants with five or more plants and no backup shows "N plants and no backup yet" under the search, and nothing moves as it opens; at 640 x 400 the top bar shows Species, My plants, My spaces, Propagation and Today; a plant's page and Today show no compare pill. The new specs `tests/e2e/r84u-frame.spec.ts` have run in Chromium and its phone only here; predeploy runs them in WebKit and Firefox.

### Round eighty-three: a merged page first for its old name (agent K)

What changes: searching "Echeveria peacockii" lists Echeveria desmetiana first, the page Echeveria peacockii was merged into, and Dudleya pulverulenta (under which Kew's file holds the name) second, where the alphabet put Dudleya first; "Bisnaga hamatacantha" lists Ferocactus hamatacanthus first; and so for every merge of `scripts\merged-pages.txt`, the name typed as a name or being typed ("Echeveria peacoc"), never a word alone or a similar spelling. The kept page's row says why, in the catalogue and in the species picker: "Echeveria peacockii is merged into this page". The mark is the index's (`merged` on the kept page's entry, from the keys it reads with an old address), carried in the search's key files.

**Safe mid-fill, and the date.** Nothing here changes `scripts\corpus-plan-full.txt`, `corpus-step.json` or a dossier; the fill (step 11) runs none of the changed code but the index it writes. Take it with this round's zip **before the fill's last day (about 27 October)**, on an evening between two fill days, as round eighty-two's walk (a) says: then the plan's own index writes, step 12's `--index` and (d)'s index carry the mark, and it reaches the site with the plan's own upload at no extra cost. Taken later, the app's part goes with the deploy and changes nothing until an index carrying the mark is uploaded (an index without it is searched as before; an app deployed before reads the mark as nothing, also as before).

1. **The first fill day after the zip** writes the index in full (the code changed) and says one line more, expected: `7 names of pages merged into another marked on the kept page, which the search lists first for it: …`, the seven earlier merges whose kept pages already read the old key, as the live pages show them (Ceropegia melanops, Copiapoa boliviana, Drosera parvula, Echeveria sessiliflora, Coryphantha macromeris, Weingartia pulchra, Rebutia fidana). Not the two of round eighty-two yet: their kept pages are built at (d).
2. **At (d)**, nothing to add: the online line builds the three kept pages still to come (Echeveria desmetiana and Ferocactus hamatacanthus, and Echidnopsis cereiformis from round eighty's list), so its index, and `--prune-followed`'s after it, name 11, with `Echeveria peacockii → Echeveria desmetiana`, `Bisnaga hamatacantha → Ferocactus hamatacanthus`, `Ceropegia cereiformis → Echidnopsis cereiformis` and `Ceropegia nubica → Echidnopsis cereiformis` among them. If `--prune-followed`'s index names fewer than 11, paste its lines back before `--go-on`. (Between the online line and the prune, the old page itself is first for its name and the kept page second, as it should be: the prune takes it within minutes.)
3. **The tests in every engine** (with round eighty-two's walk (a) 4, or alone, a minute):

   ```
   npx playwright test tests/e2e/r83k-merged.spec.ts --project webkit --project phone-webkit --project firefox
   ```

   The spec blocks the service worker, answers the search and the name service by routes, and waits on the very line it reads.
4. **After the upload, on the site** (four requests):

   ```
   curl -s "https://cultifolio.com/api/search?q=Echeveria%20peacockii&shape=2&n=3"
   curl -s "https://cultifolio.com/api/search?q=Bisnaga%20hamatacantha&shape=2&n=3"
   ```

   Good: the first hit of the first is Echeveria desmetiana, carrying `"merged":["Echeveria peacockii"]`, and the second hit Dudleya pulverulenta; the second's first hit is Ferocactus hamatacanthus with `"merged":["Bisnaga hamatacantha"]`. Then on the front page, type `Echeveria peacockii` in the catalogue's search: the first row reads "Echeveria desmetiana · Echeveria peacockii is merged into this page", and opens `/species/echeveria-desmetiana`; and on Add a plant, the same name typed in the species field lists Echeveria desmetiana first with "Echeveria peacockii is merged into this page; no key filed".

### Round eighty-three: the merged page's old address (agent A)

**What changes.** `/species/echeveria-peacockii` answered 404 ("Echeveria peacockii is an older name of two species of the reference, so this address leads to neither …"), because Kew's file also files the name, as Echeveria peacockii Croucher ex T.Moore & Mast., under Dudleya pulverulenta. A merged page's old address now leads to its kept page whatever other page holds the name: a 302 to `/species/echeveria-desmetiana?was=Echeveria%20peacockii`, as `/species/bisnaga-hamatacantha` leads to Ferocactus hamatacanthus. The Worker knows the merge from the kept page's own record (its `occurrences.keys` line for GBIF's key 7530398 carries the old address, `echeveria-peacockii`), so it decides with no new file (`mergedHolder` in `src/lib/server/lookup.ts`, used by the species route's shared-name answer). The kept page says under its name: "Echeveria peacockii is the name of a page merged into this one. It is also an older name of Dudleya pulverulenta, by another author (Echeveria peacockii Croucher ex T.Moore & Mast.)", with a link. The other ten merged addresses answer as before, and a name two pages hold that no merge made is the 404 that names both, as before.

**The Worker alone.** No `--index`, no upload, no page rebuilt: the live corpus `7a1b94be6920ef3f` already holds what the Worker reads. Any day, with `npm run deploy`. Safe whatever the plan is doing: nothing the plan runs reads the changed code.

1. **The tests in every engine** (a minute):

   ```
   npx vitest run tests/unit/r83a-merged-address.test.ts
   npx playwright test tests/e2e/r83a-merged-address.spec.ts --project webkit --project phone-webkit --project firefox
   ```

2. **After the deploy, on the site** (eleven requests), in PowerShell:

   ```
   foreach ($s in 'echeveria-peacockii','coryphantha-macromeris','rebutia-fidana','weingartia-pulchra','drosera-parvula','ceropegia-nubica','ceropegia-cereiformis','bisnaga-hamatacantha','ceropegia-melanops','copiapoa-boliviana','echeveria-sessiliflora') { curl.exe -s -o NUL -w "$s %{http_code} %{redirect_url}`n" "https://cultifolio.com/species/$s" }
   ```

   Good: every line `302`, the first to `/species/echeveria-desmetiana?was=Echeveria%20peacockii`, the others where they went before (Pelecyphora macromeris, Weingartia fidaiana, Weingartia canigueralii, Drosera paleacea, Echidnopsis cereiformis twice, Ferocactus hamatacanthus, Ceropegia nigra, Copiapoa calderana, Echeveria pinetorum). A browser that kept the 404 keeps it five minutes. Then open `https://cultifolio.com/species/echeveria-peacockii`: Echeveria desmetiana, with the line above under its name, and its link opens Dudleya pulverulenta.

**The 18 dossiers in the bucket that no index lists** (`bucket-unlisted.txt`). The plan's prune does not remove them: `corpus-step.mjs --prune` deletes only files under `s/v3/p/` that no manifest names (the products and the search's files), and the upload's report of the dossiers (`unlistedReport`) deletes nothing. The site answers each with a 404 whatever the bucket holds. To remove them, in PowerShell in the project folder, after the plan's last step:

```
Get-Content bucket-unlisted.txt | Where-Object { Test-Path "static\s\v3\$_.json" }
```

Good: it prints nothing. A key it prints is still on disk, and the next upload would copy it back: stop, and paste the keys back. Then:

```
Get-Content bucket-unlisted.txt | ForEach-Object { "$_.json" } | Set-Content -Encoding ascii unlisted-files.txt
rclone delete r2:cultifolio/s/v3 --files-from-raw unlisted-files.txt --dry-run
rclone delete r2:cultifolio/s/v3 --files-from-raw unlisted-files.txt
rclone lsf r2:cultifolio/s/v3 --files-only --files-from-raw unlisted-files.txt
```

The dry run names the 18 files (`g2695104.json`, `g2747305.json`, …) and nothing else; the last line prints nothing once they are gone. Seconds.

### Round eighty-three: the species page's weight (agent W)

**What changes.** A species page is lighter: `/species/sempervivum-tectorum` from 238 kB of HTML (47 kB gzipped) to about 162 kB (36 kB), a page of the median kind (24 photographs, 84 records) from about 131 kB (28 kB) to about 116 kB (25 kB). Nothing the page shows, says or does changes, by its address or by a link, with scripts or without, on paper, in the dark, on a phone or offline; the computed style of every element of ten species pages is the same as before.

1. **Each record on the regional map is a dot of one short path** (`src/lib/map/still.ts`, `dots`; its colours in `src/lib/ui/theme.css`), not a circle with its class and radius: Sempervivum tectorum's 1,052 were 73.7 kB of its page and are 28.7 kB. Each is still its own shape, so overlapping records darken as before.
2. **The regional map is drawn once, into the page's HTML**, and its records' places are no longer in the page's data a second time; nor are the common names in other languages, which nothing in the browser reads (`src/lib/server/drawn.ts`, the species load, `src/hooks.server.ts`). A move inside the app asks for the page's data as before and gets all of it, so a tab left open across the deploy, the offline page and a move between species all read what they always did.
3. **`src/app.html` sends no comment** (2.7 kB of every page of the site; what they said is in `svelte.config.js`), and the class that scopes a component's styles is `s<hash>` instead of `svelte-<hash>` (about 3 kB of a species page).
4. **The page's own stylesheets stay in its HTML.** As files they took 25.7 kB (5.2 kB gzipped) more off every page, but the page's first paint on a throttled phone came about 150 ms later (measured, the same build otherwise); `svelte.config.js` says so. The install now keeps the species page's own stylesheet, so a species page read by a link from another species page opens offline (it said "No connection": `scripts/offline-files.mjs`). The build's line reads `offline-files: the service worker caches 143 build files at install` (it was 142).
5. **The live check** says the page's weight: `ok  species page: … kB of HTML, the regional map drawn once`. Before this round's Worker is deployed it only notes `the deployed Worker is older than round eighty-three, and the page's weight is not checked`, so the plan's own `live-check` steps pass either way.

**When.** Any day between two fill days, with `npm run deploy`. **Safe mid-fill**: it is the Worker's code, its pages, the service worker's install list and the live check; nothing the fill, `--index` or section (d) runs reads any of it (the catalogue rows `--index` writes draw their world maps with `worldSvg`, which is unchanged), and `scripts/corpus-plan-full.txt` is not changed. No page needs rebuilding. A device's service worker updates as on every deploy; the pages it kept open offline until then, as before.

**After the deploy** (two requests), in PowerShell:

```
curl.exe -s -o NUL -w "%{size_download}\n" https://cultifolio.com/species/sempervivum-tectorum
curl.exe -s -o NUL -H "accept-encoding: gzip" -w "%{size_download}\n" https://cultifolio.com/species/sempervivum-tectorum
```

Good: the first prints about 162000 (it was 238280), the second about 36000 (it was about 47000). Then open the page in Safari on the iPhone and in Firefox: the close-up map shows its dots, densest where they overlap, as before; in the dark theme the dots stay the accent green.

**The browser suite** has `tests/e2e/r83w-weight.spec.ts`; in WebKit and Firefox its third test also proves that the engine paints a path of no length as a dot (it compares the map with its dots and without).

**For you to decide** (nothing to do unless you choose it): the page's own sheets as files. One line, `inlineStyleThreshold: 0` in `svelte.config.js`, takes another 25.7 kB (5.2 kB gzipped) off every species page and every other page's own sheets out of its HTML. Measured here it delayed the first paint on a throttled phone by about 150 ms, and the cascade then turns (the layout's sheet comes first and about 280 computed styles of ten species pages change), so it would also need the layout's sheet linked last; round eighty-three's report (W) has the figures and the code that did that.

### Round eighty-three: the dependency delivery

This replaces "Round eighty-one: the dependency delivery, after the upload" below; the owner's decision was to take it after the upload, which is now. It is `package-lock.json` alone. `package.json` does not change: every version below is within the range it already names. Made with `npm update devalue vite vitest @vitest/mocker wrangler source-map-js` (npm 11, so the lock keeps the `libc` marks your npm writes; npm 10's `npm ci` reads it unchanged), read against the registry and `npm audit` on 2026-10-29:

| Package | Was | Now | Why |
|---|---|---|---|
| devalue (in the Worker and the pages) | 5.9.2 | 5.9.4 | seven advisories up to 5.9.2, four high (GHSA-mcm9-63f2-9j32 among them) |
| vite | 8.3.0 | 8.3.5 | six advisories, 8.3.0 to 8.3.2, one high |
| vitest, @vitest/mocker | 5.0.0 | 5.0.5 | two moderate advisories before 5.0.3 |
| wrangler | 4.143.0 | 4.155.0 | its miniflare pins undici and sharp exactly |
| miniflare, workerd | 5.20260926.0-alpha, 1.20260926.1 | 5.20261023.2-beta, 1.20261023.1 | brought by wrangler |
| undici | 7.29.0 | 7.30.1 | eighteen advisories, six high; eight of them (four high) were published after round eighty-one's reading and need 7.30.1, which only wrangler 4.153.0 or later brings (4.149.0, round eighty-one's choice, brings 7.29.1) |
| sharp | 0.35.4 | 0.35.5 | one high advisory before 0.35.5 |
| source-map-js | 1.2.1 | 1.2.2 | one high advisory, 1.0.0 to 1.2.1 |
| @cloudflare/workers-types | 5.20260927.1 | 5.20261029.1 | wrangler 4.155.0 asks for 5.20261023.1 or later; types only |

With them move the build's own parts (rolldown 1.2.8 to 1.2.15, postcss 8.5.28 to 8.5.32, chai, tinybench and a few more of vitest's); siginfo and stackback go, vitest brings obug 3.0.0, and wrangler now uses the project's esbuild 0.28.2 instead of its own 0.28.1. No package with an install script is added. `npm audit signatures`: 155 packages with verified registry signatures.

**Left, all low, all needing SvelteKit 3** (a major version, not this delivery): cookie 0.6.0 (GHSA-pxg6-pf52-xh8x), two in SvelteKit 2 itself (GHSA-pfhg-q3qv-9q6r, a redirect through an enhanced form submission, and no page here uses `use:enhance`; GHSA-27mw-82g8-phjj, about a prerendered page's `cache-control` header) and deepmerge through the Svelte plugin (GHSA-gcqx-w48m-w2h4). `npm audit --omit=dev` finds nothing, before and after: every package here is a dev dependency, including those that end up in the Worker.

**Measured here on this tree:** the whole unit suite (4,753 passed, 3 skipped, 0 failed; with this round's `tests/unit/r83p-deps.test.ts`, 3 more, run after), `tsc`, `svelte-check` (0 errors, 0 warnings), the whole browser suite strict in Chromium and the Chromium phone (688 passed, 5 skipped, 0 failed, none only on its retry, on wrangler 4.155.0's local server), and a production build. The Worker's upload, by `wrangler deploy --dry-run`: 1,957.04 KiB (502.80 KiB gzipped), against today's 1,956.01 KiB (502.32 KiB); the service worker still caches 144 build files at install. WebKit and Firefox did not run here: step 3 runs them.

**When.** Any evening when no `corpus-step.mjs` or `npm run dossier` is running (`npm ci` replaces the `node_modules` they run from). About an hour, most of it the tests.

1. **The delivery.** Extract the zip over the project folder (it holds `package-lock.json`, and `docs\DEPLOY.md` with this section). Close any window running `npm run dev`, `wrangler dev` or `npm run preview`, and anything else that has a file open under `node_modules` (Windows will not let `npm ci` remove a running `workerd.exe`).
2. **The new tree:**

   ```
   npm ci
   npx wrangler --version
   ```

   Good: `npm ci` ends `added … packages` with no `ERR!` (it deletes `node_modules` and installs exactly the lock), and the second line prints `4.155.0`. A minute or two. If `npm ci` stops with `EPERM` or `EBUSY`, close what holds the file and run it again. Then, to check: `npm audit` prints `5 low severity vulnerabilities` (the four above and SvelteKit's adapter, which only depends on SvelteKit), and `npm audit --omit=dev` prints `found 0 vulnerabilities`.
3. **The tests, every engine, strict:**

   ```
   node scripts\predeploy.mjs --tier=app
   ```

   About as long as your last `--tier=app` run. Its unit tests now include `r83p-deps`, which fails with `node_modules is not the lock's tree: run npm ci` if step 2 was skipped. Good: every step passed and no test passed only on its retry. Wrangler's local server is the new one (workerd 1.20261023.1), so a failure only here and not on round eighty-three's first part is this delivery's: paste the end back and do not deploy.
4. **The commit, on its own** (commit `docs\DEPLOY.md` with the round's other files first, so that this commit holds the lock alone and step 7 can undo it by itself):

   ```
   git add package-lock.json
   git commit -m "Round 83: the dependency delivery (package-lock.json only)"
   git push
   ```

   `git push` only if your tree has a remote; nothing here needs one.
5. **The deploy:**

   ```
   node scripts\corpus-ready.mjs && npm run deploy
   ```

   It ends with the live check passing, as every deploy. What the pages say and do does not change; the build's file names do (a new vite), so devices fetch the service worker's 144 files again, as after any deploy.
6. **After it**, nothing more: no page needs rebuilding and nothing is uploaded.
7. **How to go back.** If the live check fails, roll the Worker back first (section 6: Workers → cultifolio → Deployments → roll back; live within a minute). Then put the old tree back:

   ```
   git checkout HEAD~1 -- package-lock.json && npm ci
   git commit -m "Back to the lock before the dependency delivery" package-lock.json
   ```

   (`HEAD~1` while the delivery's commit is the last one; after later commits, name the commit before it instead.) That is the lock you have now (wrangler 4.143.0). Paste the failure back.

### Round eighty-three: the climate review (agent C)

**What changes.** Three rules of the habitat climate, found by reading the live pages after the repair of 29 October:

1. **The regions' shapes hold the whole region** (`scripts\tdwg3-shapes.json`, made by `scripts\dev\r80a-tdwg-shapes.py`). TDWG's tables write the former Yugoslavia's units under YU, a code no state or province carries now, and Slovenia under SL (Sierra Leone's), so Yugoslavia's shape was Croatia and Macedonia: the repair took every record in Slovenia, Bosnia, Serbia, Montenegro and Kosovo out of those species' ranges (Picea omorika now says "the range and the records disagree"). Natural Earth gives Somaliland, South Sudan, Northern Cyprus, the West Bank and Gaza, Aland, Baikonur and Guantanamo Bay no code of TDWG's tables, so their regions' shapes left them out; and 570 islets were lost to the simplification. Of the 101 pages that lost their climate in the repair, 68 lost it to the shapes; about 20 of them get it back with this file.
2. **A record at a default point is kept when its dataset states it placed to within 10 km** (`src\lib\dossier\build.ts`). At 48,357 species the list your PC wrote holds 5,187 points; of 100 of them read on GBIF, 37 are survey plots and quadrats, 39 local floras' centres, 14 herbarium or municipal localities, 4 atlas grid cells, 2 published localities and 4 a country's or a territory's middle. A plot states where it is (10 m to 1 km); a middle does not (no figure, or 20 to 201 km).
3. **A 1-in-100 night warmer than the coldest month's mean nightly low sets the extremes aside** (`src\lib\core\lapse.ts`), as a record low warmer than it already did (Eulychnia acida: 7.5 °C against 6.8 °C). The page then reads its cold floor from the coldest mean night and says why. About 1 page in 80 with extremes.

**What the deploy does at once:** rule 3 (the reader applies it to every page as it is read) and /about/how. **What waits for the rebuild below:** rules 1 and 2, on about 14,000 pages.

**Keep `backups\v3-9f88d4de481d58f3-filled`** until the step below has run: it is the only copy that still holds the records the repair took out. (If it is gone, step 3 takes `none` in its place and lists about 20,000 pages instead.) This delivery does not carry `scripts\default-points.txt`; keep yours (5,187 points): the repo's has 19.

**The repair** (one evening with nothing else running; about four and a half hours, five to six with the upload). In the project folder, after this round's delivery is extracted and deployed:

```
node scripts\corpus-step.mjs --backup r83c
git show 9823833:scripts/tdwg3-shapes.json > tdwg3-shapes-before.json
npm run dossier -- --list-r83-repair backups/v3-9f88d4de481d58f3-filled tdwg3-shapes-before.json
npm run dossier -- --keys rebuild-r83c.txt --offline --grid climate --bulk bulk
npm run dossier -- --fill inat-urls
npm run dossier -- --index
node scripts\corpus-step.mjs --compare backups\v3-7a1b94be6920ef3f-r83c
rclone copy static\s\v3 r2:cultifolio/s/v3 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v3\manifest.json r2:cultifolio/s/v3 --s3-no-check-bucket -P
npm run live-check
```

| Line | Good output | Time |
|---|---|---|
| `--backup r83c` | `done: backups/v3-<id>-r83c`, the corpus as it is live now | 5 to 15 minutes |
| `git show 9823833:…` | writes `tdwg3-shapes-before.json` (about 2.2 MB), the file the repair used; `9823833` is your head before this round | seconds |
| `--list-r83-repair` | `about 14,000 pages to derive again: about 2,200 with a record inside a native region's shape now and outside them before, about 13,500 with records left out at a default point → rebuild-r83c.txt` (here, on 702 live pages and their copies of 23 October: 204, 32 and 196). It reads both folders and asks nothing | a few minutes |
| `--keys rebuild-r83c.txt --offline …` | as (d)'s offline line: the download read once, then the pages, then the index; drops.txt, if written, names a page that lost photographs, an identifier or its range: paste it back | about an hour for the download, about two hours for the pages, then up to 17 minutes for the index |
| `--index` | `not written again`; if it writes, let it | seconds |
| `--fill inat-urls` (M) | mends the iNaturalist photograph addresses written for a file with no extension (`photos/1223631/square./large.jpg`, a 404; the live check of 29 October failed on it): `N iNaturalist photograph addresses mended on M pages`, then the index. Offline; a second run says 0 | a minute, then the index (up to 17 minutes) |
| `--compare …-r83c` | up to about 14,000 dossiers differ (a page the rules leave as it was is written the same); no row "error" | 5 to 10 minutes |
| the two rclone lines, then `npm run live-check` | the live check passes and names the new corpus id | half an hour to an hour, then a few minutes |

Then on the site (about six requests): `https://cultifolio.com/api/dossier/k380733` (Picea omorika) has `"climate":{"status":"ok"` and open records in Serbia; `/species/primula-carniolica` and `/species/salvia-somalensis` show a habitat climate; `/species/eulychnia-acida` (at once, after the deploy) shows no cold floor and says the 1-in-100 night was set aside. The front page's "No climate" chip falls from 9,745. Delete both backups once the site looks right, and a day later run the prune (`node scripts\corpus-step.mjs --prune`, then `--prune --go-on`) for the old products.

**Going back:** copy `backups\v3-<id>-r83c` back over `static\s\v3` and upload it with the two rclone lines (the manifest last).

**The tests:** `tests\unit\r83c-climate.test.ts` (13; 8 fail on the tree before this round, and the file does not load there without `src\lib\dossier\repair-r83.ts`). No browser spec: the page's words for extremes set aside are round eighty's, unchanged.

### Round eighty-two: the owner's walk

This replaces "Round eighty-one: the owner's walk" below, from where your PC is now: round eighty-one is deployed (Worker `87f265f3`), the full plan (`scripts\corpus-plan-full.txt`) is at step 11 of 15, the cultivated-photograph fill, with about 33,000 pages and about three fill days left, and the revert of the FUZZY hotfix is committed (your tree is `r82pc`, commit `15496d8`). It is the whole of round eighty-two for you, in order. The agents' sections after it are notes, for reference; where one says otherwise about when to run something, this walk is the one to follow.

**The rule for every step: nothing here runs while `node scripts\corpus-step.mjs` is running.** Each step goes on an evening after a day's run has ended (it ends "Run the same command again tomorrow", exit 3) and before the next day's run starts after 00:00 UTC, or on a day you run nothing. Every `corpus-step.mjs` run but `--status` and `--compare`, and every `npm run dossier -- …` typed by hand, takes `corpus-step.lock`, and a second one refuses with `Another run holds corpus-step.lock in this folder … Nothing was run.` (exit 2); if that appears with no other window running a script, delete `corpus-step.lock` and type the command again. `npm run deploy` and `node scripts\predeploy.mjs` take no lock: keeping them off fill hours is yours.

**The one date that matters.** Deliver before the fill's last day (about 26 October), so that the fill's last run, step 12's `--index` and (d) run this round's code: then the index-time changes (the older names by another author, the hybrid formulas, the lead photographs and "author not stated" on the tiles, the merged pages' old names, `kew-shared.txt`) reach the site with the plan's own upload at no extra cost. Never skip a check to make the date: delivered later, the app's changes still go with the deploy, and the index's follow at the next `--index` and upload.

**(a) The delivery and the deploy** (one evening between two fill days; about two hours, most of it the tests).

1. **The delivery.** Let the day's run end. Extract the round's zip over the project folder, replacing files when asked. It holds the 141 files added or changed since your tree `r82pc` (listed in `docs/REVIEW-ROUND-82.md`, section 5); this round deletes and renames nothing, so there is nothing to delete by hand. It does not hold `scripts\corpus-plan-full.txt`, so your plan file stays the one your run started with, nor anything the plan wrote (`corpus-step.json`, the corpus, `backups\`, `cache\`). A few seconds.
2. **The plan's record, read only:**

   ```
   node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --status
   ```

   Good: lines 1 to 10 `done`, line 11 `unfinished`, `dossier --fill inat --bulk bulk`, lines 12 to 15 `to do`, and **no line starting `Note:`**. It writes nothing. A `Note:` means the plan file is not the one the run started with: put it back from your last delivery before anything else, and paste the note back. Seconds.
3. **Optional, one comment in `wrangler.jsonc`** (agent O; only you change that file). Open it in Notepad and replace line 18, the `SYNC_OPEN` comment, with:

   ```
   // SYNC_OPEN decides what a NEW vault is made with: exactly "1" and it syncs; unset or anything else, and it is made but every request with its token is refused with 402. Vaults made before keep syncing.
   ```

   Nothing reads it; it goes with the deploy. A minute.
4. **The tests, every engine, strict:**

   ```
   node scripts\predeploy.mjs --tier=app
   ```

   `--tier=app` runs Chromium, its phone, WebKit, its phone and Firefox; do not add `--browsers=` (it refuses the two together). About as long as your last `--tier=app` run, a few minutes more: this round adds 6 browser spec files and changes 6. Good: every step passed and no test passed only on its retry. If a test fails, paste the end back and do not deploy. The four that have run only in Chromium here and lean most on WebKit are `r82d-replace-tabs` (a second tab during a Replace), `r82d-record`, `r82o-worker` (the real service worker) and `r82u-pages`; if one fails only in WebKit, send its trace (`test-results\…\trace.zip`).
5. **The deploy:**

   ```
   node scripts\corpus-ready.mjs && npm run deploy
   ```

   The gate runs svelte-check and the unit tests again (about ten minutes), then the build and `wrangler deploy` (a few minutes), then the live check. Good: `corpus-ready: the bucket holds corpus a27e34d376199544 …`, the build's `offline-files: the service worker caches 142 build files at install`, and the live check's lines all passing.
6. **After the deploy, the checks** (a few minutes, about a dozen requests):

   ```
   curl -s "https://cultifolio.com/api/search?q=peppermint&shape=2&n=3"
   curl -s "https://cultifolio.com/api/search?q=echeveria&shape=2&n=3"
   curl.exe -sI https://cultifolio.com/ | findstr /i content-security-policy
   curl.exe -s -o NUL -w "%{http_code}\n" https://cultifolio.com/api/sync/vault
   ```

   Good: the first's first hit is Mentha piperita; the second's Echeveria elegans; the policy line names `object-src 'none'`; `405`. Then in a browser: `/species/echeveria-alpina` says "GBIF's records not checked." once, under the name, and has no Papers tab; the front page's chips read "Popular genera" and "No climate" with "920 not checked" under its count; `/species/peperomia-graveolens` reads "from few records" beside "Habitat figures"; `/compare?s=echeveria-agavoides,echeveria-affinis` says under "Rain" what each total is; in Settings, switch the units once, and the browser's cookie list (F12, Application, Cookies) shows `cultifolio.units` with Secure ticked; with a few photographed plants, a Replace from a backup with the app open in a second tab: the second tab says it waits, then shows every photograph.

What the deploy changes at once, with no rebuild: the search's order (a headline typed, a genus word), the picker's rank words (S); the Replace's lock, the reminders, the batch's first line, the frost bar, the toast and the pinned bar, sync's refused change (D); every page change of agent U, "author not stated" on the pages and on today's tiles; "answered" rows that show nothing say what was found (F); the service worker's caches, the /24 window, the cookies and the policy (O); /about/how and /about/formats. What waits for the plan's own `--index` and upload: older names by another author set apart in the search's rows (`hom`), the hybrid formulas out of the older names, the tiles' lead thumbnails, the merged pages' old names in the search; and for (d): the two merges, the pages with no reason, `kew-shared.txt` emptied.

**(b) The one-off steps:** none of its own. Round eighty-one's Wikidata retry is in (d)'s online line, as before.

**(c) The daily fill, to its end** (about three more days, about two and a half hours a day). Once a day after 00:00 UTC, as now:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt
```

Good: a day ends `The day's allowance is spent (…); not a throttle. … filled; … still to do; run this again tomorrow (UTC)` (exit 3), then its index. **The first day after the delivery writes the index in full** (about 12 minutes), because the code changed, and it now says two things more, each expected: `3 Kew entries are held by two pages or more → kew-shared.txt …` (505095, 2778991 and 327347, all settled by (d)); and `… older names on … pages spelt as another page's accepted name, by another author …` (about 3,400 to 3,500 names on about 2,900 to 3,000 pages). A day after it, an index unchanged is `not written again`. Keep the PC from sleeping; if it loses its network the run stops within five pages, charges nothing and ends `a source did not answer … Run the same command again in an hour or so`: type it again once the connection is back. If iNaturalist throttles before 4,000 on several days, type `set CULTIFOLIO_INAT_BUDGET=3000` before the command; never edit the plan file.

On the last day the fill's last line is `… Every dossier has been asked for its photographs.`, then the same run goes on to step 12, `--index` (`not written again`, seconds), and stops at step 13's review (exit 2). Read the review line: the count of dossiers that differ from the backup (nearly every one), any rows a source did not answer (a few is normal; hundreds means a day lost its network: paste the line back before (d)), and `kew-shared.txt 3 Kew entries held by two pages or more (…)`, which (d) settles.

**(d) At the review stop: the copy, the repair, then the upload** (one fill-free evening; about four and a half hours before the upload, five to six with it, on your Darwin Core Archive; about four with an SQL download). Type each line alone, in order, in the project folder; wait for each to end before the next:

```
node scripts\corpus-step.mjs --backup filled
npm run dossier -- --list-default-points
npm run dossier -- --list-range-shapes
npm run dossier -- --list-wikidata-retry
npm run dossier -- --list-no-reason
npm run dossier -- --keys scripts/r80-repair-keys.txt,scripts/r82-repair-keys.txt,rebuild-wd-retry.txt,rebuild-no-reason.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-shapes.txt --offline --grid climate --bulk bulk
npm run dossier -- --prune-followed
npm run dossier -- --index
node scripts\corpus-step.mjs --compare backups\v3-<the id the first line named>-filled
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --go-on
```

| Line | What it does, and good output | Time |
|---|---|---|
| `--backup filled` | a copy of the filled corpus, `static\s\v3` to `backups\v3-<id>-filled`; says `done: backups/v3-<id>-filled`. It keeps a copy already there and does not touch the plan's record | 5 to 15 minutes |
| the three listings of round eighty-one | read the dossiers and ask nothing. `--list-range-shapes` writes `rebuild-shapes.txt`, about 12,000 pages; `--list-wikidata-retry` says how many it wrote (`0 pages` writes no file, and the online line then says `rebuild-wd-retry.txt is not there: it names no page` and goes on) | a minute or two each |
| `--list-no-reason` (new, F) | reads the dossiers, asks nothing: `N pages with a row not ok and no reason (wcvp.distribution …, wikidata …) → rebuild-no-reason.txt`, N about 50; a page that leaves by a merge is not listed (Bisnaga hamatacantha, the review's case); `0 pages` writes no file | a minute or two |
| the online `--keys` line | round eighty's 12 repair pages, `scripts/r82-repair-keys.txt`'s two (Echeveria desmetiana, which reads GBIF's key 7530398 and answers `/species/echeveria-peacockii`; Ferocactus hamatacanthus, which reads 7281739 and answers `/species/bisnaga-hamatacantha`), the Wikidata retry's pages and the no-reason pages: GBIF, Wikidata, Wikipedia and Commons asked once a page, iNaturalist's sets carried; one read of the download for all. Good: `… built`, no error lines | about an hour for the download, about 2 s a page, then its index (up to about 17 minutes) |
| `--keys rebuild-shapes.txt --offline …` | as in round eighty-one: about 12,000 pages re-derived from the download and the climate grid. drops.txt, if written, lists a page that lost photographs, an identifier or its range: paste it back | about an hour for the download, about 80 minutes for the pages, then its index |
| `--prune-followed` | `4 dossiers of pages merged into another deleted (9574874, 9592399, 7530398, 7281739)`, then the index: four species fewer, about 48,357. If it says one is still waiting (`… [7281739] into k2808164`), the online line did not build that page: paste its lines back | seconds, then 12 to 17 minutes |
| `--index` | `not written again`; if it writes, let it. Its lines no longer name `kew-shared.txt`: if they do, paste them and the file back before `--go-on` | seconds |
| `--compare backups\v3-<id>-filled` | what the repair changed against the filled copy: about 12,000 dossiers differ, and any rows "error"; changes nothing, takes no lock | 5 to 10 minutes |
| `--go-on` | passes the review, uploads (the dossiers first, the manifest last), then the live check. Good: `the site serves corpus <id>, the one on disk` and `every step is done`. If the upload stops, type the same line again at once | half an hour to an hour, then a few minutes |

If `--compare` shows something you did not expect (pages that lost photographs or names), stop before `--go-on` and paste it back: `backups\v3-<id>-filled` is the corpus as the fill left it, and copying it back over `static\s\v3` undoes the repair.

Then on the site (a few minutes): `/species/echeveria-peacockii` leads to Echeveria desmetiana, which lists GBIF's key 7530398 among its keys, and Dudleya pulverulenta lists no key 7530398; `/species/bisnaga-hamatacantha` leads to Ferocactus hamatacanthus, which lists GBIF's key 7281739 and now has GBIF's records and a habitat climate where it said "not checked"; `https://cultifolio.com/api/search?q=Bisnaga%20hamatacantha&shape=2&n=3` names Ferocactus hamatacanthus; `https://cultifolio.com/api/search?q=Sempervivum%20montanum&shape=2&n=3` lists Sempervivum montanum first, and Sempervivum tectorum carries `"hom":["Sempervivum montanum"]`; round eighty-one's checks (Crocus nudiflorus at `k327378`, `/species/ceropegia-cereiformis` leading to the kept page, `https://cultifolio.com/api/search?q=mentha%20piperita&n=1` naming Mentha × piperita with its sign). Delete `backups\v3-<id>-filled` once the live check has passed and the site looks right.

**(e) After the upload** (four short evenings; the plan has finished, so nothing here meets a `corpus-step.mjs` run, but run none while one does).

1. **The dependency delivery** (round eighty-one's review C4; the owner's decision: after the upload). A second, small zip holding `package-lock.json` alone, with the versions in "Round eighty-one: the dependency delivery" below. Extract it, then `npm ci` (a few minutes), `node scripts\predeploy.mjs --tier=app` (as in (a) 4), and `node scripts\corpus-ready.mjs && npm run deploy` (as in (a) 5). Good: the same passes as in (a), and `npm audit --omit=dev` reports no high advisory. About two hours.
2. **The prune, a day after the upload** (minutes): `node scripts\corpus-step.mjs --prune`, a dry run naming what it would delete (round seventy-eight's products, about 0.35 GB), then `node scripts\corpus-step.mjs --prune --go-on`.
3. **The `s/v2` purge, on or after 26 October** (a minute): `rclone purge r2:cultifolio/s/v2`. It ends the way back to round seventy-seven's Worker and nothing else.
4. **The WebKit walk** (about ten minutes, about 240 requests to the site), with round eighty-one's `webkit-walk.mjs`, from the project folder: `node <path>\webkit-walk.mjs --budget 260`. Good: each step prints `ok`; a verdict in capitals ("LEFT THE PLANT", "NOT KEPT", "ADD COVERED", "MENU RUNS OFF THE SCREEN") is a fault. Send back its console lines and `webkit-walk-<date>\webkit-walk.json` with its PNGs.

**The calendar, if the zip is extracted on the evening of Saturday 24 October** (after that day's run, before 00:00 UTC): (a) that evening; fill days 25 to 27 October, the last ending at the review stop (a day either way); (d) the evening of 27 or 28 October; then (e). Extracted on the 25th, everything moves a day; it must come before the fill's last day.

**Proved before delivery** (round eighty-two's merge, `docs/REVIEW-ROUND-82.md` section 4): on a copy made like your PC at step 11 (your tree `r82pc` with its plan file, real pages, the plan's record), this delivery extracted over it, then `--status`, a fill day with iNaturalist unreached, a fill day with iNaturalist stubbed, the lock and an unchanged index, all with `scripts\corpus-step.mjs` run for real.

### Round eighty-two: the build and the reference's data (agent F)

What changes, and when it reaches the site. **Every change is safe to take between two fill days**: none changes `scripts\corpus-plan-full.txt`, `corpus-step.json` or the dossiers' form (two optional fields are added, `name.kew.heldBy` and `summary.cut`, which a dossier on disk simply lacks), and the fill (step 11) runs none of the builder code changed here but the index. Take it before the fill's last day (about 26 October), so that the plan's own `--index` (step 12) and (d) run it.

1. **Echeveria peacockii merges into Echeveria desmetiana** (the owner's decision on review 1's 4), not Dudleya pulverulenta: `scripts\merged-pages.txt` now reads `7530398 k2781125 Echeveria peacockii except:5690759`. What GBIF files under 7530398 is Kew's Echeveria desmetiana (E. desmetiana by both citations, its subsp. columnaris, Cotyledon desmetiana, E. subsessilis), so only Cotyledon peacockii, GBIF's pro parte synonym, is left out. Note for the record: Kew's file of 2026-06-04 itself files the bare name Echeveria peacockii Croucher ex T.Moore & Mast. under Dudleya pulverulenta (2781292 under 2778991), and k2778991 keeps it among Kew's names for its plant; the merge is the owner's claim about GBIF's key. Reaches the site with (d) below: k2781125 rebuilt reads the key and answers `/species/echeveria-peacockii`, then `--prune-followed` takes g7530398.
2. **No page is given a Kew entry another page holds.** Every build given `--bulk` (and `--fill kew-names`) leaves a page whose name Kew's rows read to the entry of a page on disk (`k<entry>.json`) without that entry or its names, says so in its record ("Kew's rows read this name to the entry 2778991, which is page k2778991's: not given to this page …") and in `ids-gbif.txt` (`kew-held`). Builds only.
3. **The check: `kew-shared.txt`.** Each index written lists the Kew entries two pages or more hold (a page holds the entry its `k` id names and the one its record names), says `N Kew entries are held by two pages or more → kew-shared.txt …`, and the review stop counts them (`kew-shared.txt N Kew entries held by two pages or more (…)`). On the live corpus there are three, all settled by (d): 505095 (k505095 and the two Ceropegias merged into it), 2778991 (k2778991 and g7530398) and 327347 (the two Croci, Crocus nudiflorus repaired). **After (d)'s `--index` the file should not be there**, and `--compare` then says nothing of it; if it is, paste its lines back before `--go-on`. Index-time; safe mid-fill (it only reads).
4. **A range or Wikidata "none" says why** (review 1's 7, its real remainder). Kew's file holding no row of the name now says so, with what GBIF's older names gave ("Kew's file of 2026-06-04 holds no row of Bisnaga hamatacantha (Muehlenpf.) Orcutt, and GBIF lists no older name for it; …"), and a Wikidata row with no item says the words `--fill wikidata` writes. New listing: `npm run dossier -- --list-no-reason` writes `rebuild-no-reason.txt`, the pages built before with such a row (10 of the reviewers' 9,463 live pages: Bisnaga hamatacantha's and Soehrensia tarijensis's ranges, eight Wikidata rows; about 50 on the corpus). Builds only; the listing reads and asks nothing.
5. **The index's older names leave out hybrid formulas** (review 1's 27): "Mentha aquatica × spicata" was shown as Mentha × piperita's older name "Mentha aquatica", and the species' own name spelt with an "x" ("Fragaria xananassa") as an older name. 12 of the 9,463 pages lose such a name. Index-time: reaches the site with the plan's own `--index` and upload, safe mid-fill.
6. **Wikipedia's extract is cut where a sentence ends** within 1,500 characters, never mid-word, and marked `cut` so the page links "More on Wikipedia" (review 1's 36). No live summary reached 1,500 characters (the longest of 4,767 was 1,465). Builds and `--fill summaries` only.
7. **An "answered" row the page shows none of says what was found** (review 1's 29), in "Where this page came from": GBIF media with no photograph credited to GBIF, daily extremes set aside (sea, or the lapse rule's own words), Kew's range with no native region. Read from the dossier when the page is shown: with the app's deploy, every page, no rebuild.
8. **/about/how**: the Wikidata sentence says when a page with a Kew id is matched by its label (Kew giving its name no identifier, or a record from before round eighty, carried), which its record says (review 1's 6); the climate sentence says the grid cell's elevation is its land's, the sea floor left out (review 1's 39). /about/formats names the two new fields. With the app's deploy.

**In (d), with this round's code on the PC** (round eighty-one's walk, (d)): one listing more before the online line, and that line reads two files more. The block becomes:

```
node scripts\corpus-step.mjs --backup filled
npm run dossier -- --list-default-points
npm run dossier -- --list-range-shapes
npm run dossier -- --list-wikidata-retry
npm run dossier -- --list-no-reason
npm run dossier -- --keys scripts/r80-repair-keys.txt,scripts/r82-repair-keys.txt,rebuild-wd-retry.txt,rebuild-no-reason.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-shapes.txt --offline --grid climate --bulk bulk
npm run dossier -- --prune-followed
npm run dossier -- --index
node scripts\corpus-step.mjs --compare backups\v3-<the id the first line named>-filled
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --go-on
```

| Line | What it does, and good output | Time |
|---|---|---|
| `--list-no-reason` | reads the dossiers, asks nothing: `N pages with a row not ok and no reason (wcvp.distribution …, wikidata …) → rebuild-no-reason.txt`, N about 50; `0 pages` writes no file, and the next line says it is not there and goes on | a minute or two |
| the online `--keys` line | as before, and `k2781125 Echeveria desmetiana` (scripts/r82-repair-keys.txt), built from Kew's file and reading GBIF's key 7530398 with its old address, and the listed pages, asked GBIF, Wikidata, Wikipedia and Commons once each (iNaturalist carried) | about 2 s a page more: a few minutes |
| `--prune-followed` | `3 dossiers of pages merged into another deleted (9574874, 9592399, 7530398)`, as before; then the index, whose lines no longer name `kew-shared.txt` | as before |

Then on the site: `/species/echeveria-peacockii` leads to Echeveria desmetiana, whose page lists GBIF's key 7530398 under "Other GBIF keys"; Dudleya pulverulenta's page lists no key 7530398 (round eighty's repair line would have put it there).

### Round eighty-one: the owner's walk (superseded)

Superseded by "Round eighty-two: the owner's walk" above, which starts from where your PC is now; kept for the record.

This replaces "Round eighty: the owner's walk" below, from where your PC is now: round eighty's delivery is deployed (Worker `00830b85`), its one-off steps (b) 1 to 3 are done (`--fill inat-restore`, `--fill wikidata-names`, `--fill kew-why`), and the full plan (`scripts\corpus-plan-full.txt`) is at step 11 of 15, the cultivated fill, with day 1 of round eighty's code done (6,820 pages filled, 39,528 to do). It is the whole of round eighty-one for you, in order. The sections after it are each agent's notes, for reference; where one says otherwise about when to run something, this walk is the one to follow.

**The rule for every step: never while `node scripts\corpus-step.mjs` is running.** Each step goes on an evening after a day's run has ended (it ends "Run the same command again tomorrow", exit 3) and before the next day's run starts after 00:00 UTC, or on a day you run nothing. This round's code also keeps the rule for you (review B6): every `corpus-step.mjs` run but `--status` and `--compare`, and every `npm run dossier -- …` typed by hand, takes `corpus-step.lock` in the project folder, and a second one refuses with `Another run holds corpus-step.lock in this folder: "…" (process …, since …). Nothing was run.` (exit 2). If that ever appears with no other window running a script, delete `corpus-step.lock` and type the command again. `npm run deploy` and `node scripts\predeploy.mjs` take no lock: keeping them off fill hours is yours.

**(a) The delivery and the deploy** (one evening between two fill days, before the fill's last day; about two hours, most of it the tests).

1. **The delivery.** Let the day's run end. Extract the round's zip over the project folder, replacing files when asked. It holds every file added or changed since your head `0349d13` (the list is in `docs/REVIEW-ROUND-81.md`, section 5); this round deletes and renames nothing, so there is nothing to delete by hand. It does not hold `scripts\corpus-plan-full.txt`, so your plan file stays the one your run started with, nor anything the plan wrote (`corpus-step.json`, the corpus, `backups\`, `cache\`). A few seconds.
2. **The plan's record, read only:**

   ```
   node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --status
   ```

   Good: lines 1 to 10 `done`, line 11 `unfinished`, `dossier --fill inat --bulk bulk`, lines 12 to 15 `to do`, and **no line starting `Note:`**. It now writes nothing (review B5): no record renamed, no line in the log. A `Note:` means the plan file is not the one the run started with: put it back from your last delivery before anything else, and paste the note back. Seconds.
3. **Optional, the hybrids' table against your copy of Kew's file** (ten seconds, no requests):

   ```
   npx tsx scripts/hybrid-names.ts --bulk bulk --check
   ```

   Good: `… is the list's and Kew's: 485 hybrids`.
4. **The tests, every engine, strict:**

   ```
   node scripts\predeploy.mjs --tier=app
   ```

   About as long as your last `--tier=app` run (it passed 1,622 tests first time); this round adds 8 browser spec files, run in WebKit, its phone and Firefox too (one P7 test is Chromium's alone, by its tag). Good: it ends with every step passed and no test passed only on its retry. If a test fails, paste the end back and do not deploy. The seven search-route tests (review C3) run when `static\s\v2\index.json` is on the PC (your round seventy-seven corpus); without it they are skipped and say why, which is not a failure.
5. **The deploy:**

   ```
   node scripts\corpus-ready.mjs && npm run deploy
   ```

   The release gate runs svelte-check and the unit tests again (about ten minutes), then the build and `wrangler deploy` (a few minutes), then the live check. Good: `corpus-ready: the bucket holds corpus a27e34d376199544 …`, the build's `offline-files: the service worker caches 140 build files at install`, and the live check's lines all passing.
6. **After the deploy, the checks** (a few minutes, about a dozen requests; each is in its agent's section below):

   ```
   curl -sI "https://cultifolio.com/species/mentha-x-piperita" | findstr /i "location"
   curl -s "https://cultifolio.com/species/mentha-piperita" | findstr /c:"hybrid-parents"
   curl -s "https://cultifolio.com/species/fragaria-ananassa" | findstr /c:"hybrid-links"
   curl -s "https://cultifolio.com/api/search?q=hens%20and%20chicks&shape=2&n=10" | findstr /c:"Sempervivum"
   curl -s "https://cultifolio.com/api/search?q=rose&shape=2&n=3"
   ```

   Good: `location: /species/mentha-piperita`; the "A hybrid: M. aquatica × M. spicata" line; the "POWO and IPNI by the numbers of Kew's entry for this hybrid" line; Sempervivum tectorum; three roses (Rosa) first. Then in a browser: `https://cultifolio.com/?q=echeveria` opened in a new tab lists "30 of 259 matches" (or near it), not "Nothing in the reference matches"; `/species/senecio-vulgaris` shows no care group under its name; `/species/copiapoa-cinerea` says "… listed under the genus Copiapoa in the archetype table, and Kew describes it as “succulent subshrub”"; no page says "grown indoors is"; on a phone, with one species in the compare tray, "Add a plant" shows its Add button uncovered.

What the deploy changes at once, with no rebuild: the hybrids' sign on their species pages, Kew's links and the "x" addresses (H); the care groups by Kew's lifeform, the four temperatures gone, the labels' whole clauses, the one-word names on the species pages, the Wikidata line (A, B); a reloaded or shared search, Back to a search, older names on hits and in the import, plurals and "rose", the searches that hung (S); the compare tray, the pill, offline pages read by a link, the share card, the menu in landscape, the notch, Back closing what is open, HEIC, tap targets, names for screen readers (U); the `/about/how` sentences on what reaches the live pages with the upload (B). What waits for the plan's own `--index` and upload at the end of the fill: the sign and the one-word rule in the search's rows and the tiles, the new order of a very common word's kept hundred, and Kew's older names in the search.

**(b) The one-off steps left: the Wikidata retry** (nothing to type now). Round eighty's walk (b) 4, A's retry of the Wikidata batches that timed out at the build, is the one-off step not yet run. With this round's code it goes into (d)'s first online line (`--keys scripts/r80-repair-keys.txt,rebuild-wd-retry.txt …`, review B8), which reads the GBIF download once for both: typed now on its own it reads the download an extra time, about an hour on your Darwin Core Archive, for the same pages. If you would rather see its count now, this reads the dossiers and asks nothing (a minute or two; between two fill days):

```
npm run dossier -- --list-wikidata-retry
```

Good: `… N pages … rebuild-wd-retry.txt`, or `0 pages`, which writes no file. (d) lists it again in any case.

**(c) The daily fill, to its end** (about four more days, about two and a half hours a day). Once a day after 00:00 UTC, as now:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt
```

Day 1 spent about 1,300 of its 4,000 requests checking every iNaturalist id, so each day now fills about 10,000 pages: 39,528 left is about four days, the last a day either way by iNaturalist. Good: a day ends `The day's allowance is spent (…); not a throttle. … filled; … still to do; run this again tomorrow (UTC)` (exit 3), then its index (written, about 12 minutes, since the day changed pages). Keep the PC from sleeping while it runs (Settings, System, Power: when plugged in, sleep after "Never"). If it loses its network anyway, the run now stops within five pages, charges nothing to the day, leaves those pages to be asked again and ends `a source did not answer … Run the same command again in an hour or so` (review B2): type the same command once the connection is back, that day or the next. Lines `iNaturalist is throttling this address (…): waiting 30 minutes, then going on` are the fill waiting out a throttle: leave it running. If iNaturalist throttles before 4,000 on several days, type `set CULTIFOLIO_INAT_BUDGET=3000` before the command; never edit the plan file.

On the last day the fill's last line is `… Every dossier has been asked for its photographs.`, then the same run goes on to step 12, `--index`: it says `not written again` and takes seconds (the day's own index already holds every page; your queued item), and stops at step 13's review (exit 2). Read the review line: the count of dossiers that differ from the backup (nearly every one), and any rows a source did not answer (`… pages hold a row a source did not answer ("error": …)`): a few is normal; hundreds means a day lost its network, so paste the line back before (d).

**(d) At the review stop: the copy, the repair, then the upload** (one fill-free evening; about four and a half hours before the upload, five to six with it, on your Darwin Core Archive; about four with an SQL download). Type each line alone, in order, in the project folder; wait for each to end before the next:

```
node scripts\corpus-step.mjs --backup filled
npm run dossier -- --list-default-points
npm run dossier -- --list-range-shapes
npm run dossier -- --list-wikidata-retry
npm run dossier -- --keys scripts/r80-repair-keys.txt,rebuild-wd-retry.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-shapes.txt --offline --grid climate --bulk bulk
npm run dossier -- --prune-followed
npm run dossier -- --index
node scripts\corpus-step.mjs --compare backups\v3-<the id the first line named>-filled
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --go-on
```

| Line | What it does, and good output | Time |
|---|---|---|
| `--backup filled` | first, a copy of the filled corpus (review B4): `static\s\v3` (about 48,000 files, 2.0 GB; 87 GB free) to `backups\v3-<id>-filled`; says `done: backups/v3-<id>-filled`. It keeps a copy already there and does not touch the plan's record | 5 to 15 minutes (an estimate) |
| the three listings | read the dossiers and ask nothing. `--list-range-shapes` writes `rebuild-shapes.txt`, about 12,000 pages; `--list-wikidata-retry` says how many it wrote (`0 pages` writes no file, and the next line then says `rebuild-wd-retry.txt is not there: it names no page` and goes on) | a minute or two each |
| `--keys scripts/r80-repair-keys.txt,rebuild-wd-retry.txt …` | A's 13 repair pages (round eighty's section "the reference's data": Xanthoceras sorbifolium from Kew's file, Crocus nudiflorus, seven ranges, Datura innoxia, the merges' kept pages) and the Wikidata retry's pages, online (GBIF, Wikidata, Wikipedia, Commons; iNaturalist's sets carried): one read of the download for both (B8). Good: `13 built` plus the retry's pages, `1 species without a GBIF key read from Kew's file` | about an hour for the download, about 2 s a page, then its index (up to about 17 minutes) |
| `--keys rebuild-shapes.txt --offline …` | re-derives the records, marker and climate of about 12,000 pages from the download and the climate grid (NASA POWER only for a cell not yet cached); keeps each keyless page's Wikidata names with their record (B1) and each filled iNaturalist set settled, with its own day (B3). drops.txt, if written, lists a page that lost photographs, an identifier or its range: paste it back | about an hour for the download, about 80 minutes for the pages, then its index |
| `--prune-followed` | `3 dossiers of pages merged into another deleted (9574874, 9592399, 7530398)`, then the index (three species fewer, about 48,358, which the corpus step expects) | seconds, then 12 to 17 minutes |
| `--index` | `not written again` (the index the line before wrote stands); if it writes, let it | seconds |
| `--compare backups\v3-<id>-filled` | what the repair changed against the filled copy: about 12,000 dossiers differ, and any rows "error"; changes nothing, takes no lock | 5 to 10 minutes (an estimate) |
| `--go-on` | passes the review, uploads (the dossiers first, the manifest last: it now says so as it starts, review B7), then the live check. Good: `the site serves corpus <id>, the one on disk` and `every step is done`. If the upload stops, type the same line again at once: until the manifest is up the site serves the new dossiers under the old index and search | half an hour to an hour, then a few minutes |

If `--compare` shows something you did not expect (pages that lost photographs or names), stop before `--go-on` and paste it back: `backups\v3-<id>-filled` is the corpus as the fill left it, and copying it back over `static\s\v3` undoes the repair. Round eighty's extra `--fill wikidata-names` line (review B1) is not needed with this round's code on the PC.

Then on the site (a few minutes): Crocus nudiflorus at `k327378`; `/species/ceropegia-cereiformis` leads to the kept page; Dracaena trifasciata's marker is not at Nairobi; the tomato's page has no cold floor and says why; an Echinocactus chrysacanthus search finds Ferocactus chrysacanthus; `/species/echinocereus-canus` names and links Echinocereus viridiflorus; Allium porrum still shows "Garden leek" with its Wikidata line; `https://cultifolio.com/api/search?q=mentha%20piperita&n=1` names Mentha × piperita with its sign; no tile is headed "Cycad". Delete `backups\v3-<id>-filled` once the live check has passed and the site looks right.

**(e) After the upload** (four short evenings; nothing here runs while a `corpus-step.mjs` run does, though the plan has finished by now).

1. **The dependency delivery** (review C4; the owner's decision: after the upload). A second, small zip holding `package-lock.json` alone, with the versions in "Round eighty-one: the dependency delivery" below. Extract it, then `npm ci` (a few minutes; it reinstalls `node_modules` from the lock), `node scripts\predeploy.mjs --tier=app` (as in (a) 4), and `node scripts\corpus-ready.mjs && npm run deploy` (as in (a) 5). Good: the same passes as in (a), and `npm audit --omit=dev` reports no high advisory.
2. **The prune, a day after (d)'s upload** (minutes): `node scripts\corpus-step.mjs --prune`, a dry run naming what it would delete (round seventy-eight's products, about 0.35 GB), then `node scripts\corpus-step.mjs --prune --go-on`.
3. **The `s/v2` purge, on or after 26 October** (a minute): `rclone purge r2:cultifolio/s/v2`. It ends the way back to round seventy-seven's Worker and nothing else.
4. **The WebKit walk** (about ten minutes, about 240 requests to the site), with the file handed over with this round (agent U's `webkit-walk.mjs`), from the project folder:

   ```
   node <path>\webkit-walk.mjs --budget 260
   ```

   Good: each step prints `ok`, among them A10 "Back closed the viewer", C03 "the species page read by links opened offline", A16 "two side by side" and "Add uncovered", A17 "menu fits" and "Back closed the menu". A verdict in capitals ("LEFT THE PLANT", "NOT KEPT", "ADD COVERED", "MENU RUNS OFF THE SCREEN") is a fault. Send back its console lines and `webkit-walk-<date>\webkit-walk.json` with its PNGs.

**The calendar, if the zip is extracted on the evening of Friday 23 October** (before 00:00 UTC): (a) that evening; fill days 24 to 27 October, the last ending at the review stop (a day either way); (d) the evening of 27 or 28 October; then (e): the dependency delivery, the `s/v2` purge (from 26 October), the prune a day after the upload, and the WebKit walk. Extracted a day later, everything moves a day; it must come before the fill's last day, so that the fill's last run, step 12 and (d) run this round's code.

**Proved before delivery** (round eighty-one's merge, `docs/REVIEW-ROUND-81.md` section 4): on a copy made like your PC at step 11 (your code, your plan file, 40 real pages, the record of day 1), this delivery extracted over it, then `--status`, a fill day with the network gone, a fill day with iNaturalist answered by a stub, and the review stop, all with `scripts\corpus-step.mjs` run for real.

### Round eighty-one: the dependency delivery, after the upload (review C4)

Replaced by "Round eighty-three: the dependency delivery" above, which takes wrangler 4.155.0 (undici 7.30.1) instead of 4.149.0, because of advisories published after this reading.

The owner's decision: the advisories review C found in `package-lock.json` are fixed in a separate small delivery **after the fill's upload**, not in round eighty-one, so nothing the fill, the index or the upload runs changes mid-plan. That delivery is `package-lock.json` alone: `package.json` does not change, since every version below is within the range it already names. Read by agent B from the lock, review C's `npm audit` and the registry on 2026-10-23:

| Package | In the lock now | Brought by | Needs | Take |
|---|---|---|---|---|
| devalue | 5.9.2 | `@sveltejs/kit` and `svelte` (both `^5.8.1`); shipped in the Worker | above 5.9.2 (seven advisories, GHSA-mcm9-63f2-9j32 high) | 5.9.4 (2026-09-18) |
| vite | 8.3.0 | devDependency `^8.3.0` | 8.3.3 or later | 8.3.5 (2026-10-21) |
| vitest, @vitest/mocker | 5.0.0 | devDependency `^5.0.0` | 5.0.3 or later | 5.0.5 (2026-10-15) |
| wrangler (and its miniflare, which pins undici and sharp exactly) | 4.143.0 (miniflare 5.20260926.0-alpha, undici 7.29.0, sharp 0.35.4) | devDependency `^4.143.0` | wrangler 4.149.0 or later (miniflare 5.20261006.1-alpha: undici 7.29.1, sharp 0.35.5) | 4.149.0 (2026-10-08) |
| source-map-js | 1.2.1 | postcss `^1.2.1` | 1.2.2 or later | 1.2.2 (2026-09-30) |
| cookie | 0.6.0 | `@sveltejs/kit` 2.x (`^0.6.0`) | 0.7.0 or later (low) | not in this delivery: it needs SvelteKit 3 (3.1.0 takes cookie `^2.0.1`), a major version |

- **A Wrangler bump is needed** (4.143.0 to 4.149.0): undici and sharp move only with it. **No SvelteKit bump is needed** for devalue; only cookie's low advisory waits for SvelteKit 3.
- The lock is made with one command and no `package.json` change: `npm update devalue vite vitest @vitest/mocker wrangler source-map-js`. It is checked to hold devalue 5.9.4, vite 8.3.3 or later, vitest 5.0.5, wrangler 4.149.0 or later, undici 7.29.1, sharp 0.35.5 and source-map-js 1.2.2, and then the whole unit suite and the browser suite in every engine are run on it before it is handed over.
- On the PC: walk (e) 1 above (`npm ci`, `node scripts\predeploy.mjs --tier=app`, `node scripts\corpus-ready.mjs && npm run deploy`).

### Round eighty-one: the build

Its owner's steps are in "Round eighty-one: the owner's walk" above, whose (c) and (d) are this section's walk (c) and (d) as they were written here; this section says what changed and why. Your PC is at step 11 of `scripts/corpus-plan-full.txt`, the cultivated fill, and this round's build changes reach it as one delivery between two fill days, never while `node scripts\corpus-step.mjs` runs. **Take this round's delivery before the fill's last day**: its three fixes of the repair (B1 to B3 below) must be on the PC before (d), and the fill and the plan's `--index` then use them too.

**What changes, and whether it is safe to take mid-fill** (each is; none changes `scripts\corpus-plan-full.txt`, the dossiers' form or `corpus-step.json`, so the next day's command goes on at step 11 where the last one stopped):

1. **A rebuild that asks no source keeps a keyless page's Wikidata names** (review B1). (d)'s `--offline` line rebuilt a page without a GBIF key from Kew's file with no names, under a record still saying "2 English names taken". The names now go with their record. Only builds run this; the fill does not.
2. **A fill that loses its network** (review B2). A request that reached no server (a PC asleep, Wi-Fi or a cable dropped) is not charged to the day's 4,000. A page iNaturalist did not answer is left as it was, to be asked again, never written "error" and counted done. Five such pages in a row stop the day's run: `iNaturalist did not answer 5 pages in a row (api.inaturalist.org fetch failed): the connection may be down …; run --fill inat again once the connection is back` (exit 3), and the corpus step says `a source did not answer … Run the same command again in an hour or so`. An error iNaturalist itself answers (a 500) is recorded; met again on a later day, it is taken as that page's answer, so one page cannot hold the fill for ever. The fill's last line says `Every dossier has been asked for its photographs.` only when every page has its answer. Safe mid-fill: the fill reads the rows on disk as before, and any row day 1 left "error" is asked again.
3. **A rebuild that skips iNaturalist keeps a filled set settled** (review B3). The cultivated and wild rows keep their words, the day they were filled and the mark of Kew's file, with `; kept by the build of <day> (this build: …)` after them; before, every page (d) rebuilt would have been asked again by the next fill or refresh, and its Provenance named a build that never read the set. Builds only.
4. **No index written again for nothing** (your queued item). The index, its products and the manifest leave a stamp, `cache\index-stamp.json`. An index asked for when no dossier and none of the builder's code has changed since is not written again: `index: <n> species`, then `… are as written <time> UTC: no dossier and none of the builder's code has changed since, so they are not written again`. A fill day that stopped at once at the allowance, and the plan's step 12 after the fill's last run, now take seconds where each took about 12 to 15 minutes. Any change writes it as before (so a fix this round makes at index time still reaches the index); deleting the stamp writes the next one whatever. Measured here on round seventy-seven's 8,947 pages: 105 s the first time, 0.6 s the second.
5. **One run at a time** (review B6). Every run of `corpus-step.mjs` but `--status` and `--compare` takes `corpus-step.lock` in the project folder, and so does every builder step typed by hand. A second window then says `Another run holds corpus-step.lock in this folder: "…" (process …, since …). Nothing was run.` (exit 2). A lock left by a run that ended (a window closed, the PC switched off or restarted) is taken by the next run, which says so. If one is ever refused with no other window running, delete `corpus-step.lock` and type the command again.
6. **`--status` changes nothing** (review B5): no record renamed, no line in the log. Where the plan's steps are not those of the record, it says so: `Note: the steps of … are not those of the run recorded …: a run now would put the record aside and start the plan again at step 1.` Put the plan file back if you see it.
7. **A stopped upload** (review B7). The dossiers go up first, the manifest last; until the manifest is up, the site serves each new dossier under the old corpus's index and search. Each species page stays whole (it reads its own dossier), but the catalogue and the search are the old corpus's. The upload now says so as it starts, and a stop says: run the same command again now, and it copies only what is not up yet, then the manifest.
8. **The copy of the filled corpus, and what the repair changed** (review B4): `node scripts\corpus-step.mjs --backup filled` and `node scripts\corpus-step.mjs --compare backups\v3-<id>-filled`, below. Neither touches the plan's record.
9. **`--keys a.txt,b.txt`** (review B8): both files' pages in one build, so the download is read once. A file of the list that is not there names no page, and is said.
10. **The review stop counts the rows a source did not answer**: `…; <n> pages hold a row a source did not answer ("error": inat.photos.cultivated <n>, …; k…, …), each said "did not answer" on its page until a fill or a build asks it again`. Nothing is said when there are none.

**The walk.** Walk (c), the daily fill, and walk (d), the repair at the review stop with its table of times, are in "Round eighty-one: the owner's walk" above.

### Round eighty: the owner's walk (superseded)

**Superseded by "Round eighty-one: the owner's walk" above**, from where your PC is now (round eighty's delivery deployed, (b) 1 to 3 done, the fill at step 11). Kept for reference.

Your PC is at step 11 of `scripts/corpus-plan-full.txt`, the cultivated fill, about 5,176 of 48,361 pages done. This is the whole of round eighty for you, in the order to do it. The sections after this one are each agent's notes, for reference; where one of them says otherwise about when to run something, this walk is the one to follow.

**The rule for every step below: never while `node scripts\corpus-step.mjs` is running.** Each step goes on an evening after a day's run has ended ("Run the same command again tomorrow", exit 3) and before the next day's run, or on a day you run nothing.

**(a) The delivery and the deploy (one evening, about two hours, most of it the tests).**

1. Let the day's run end. Extract the round's zip over the project folder, replacing files when asked. It holds every file changed since your last delivery; it does not hold `scripts\corpus-plan-full.txt`, so your plan file is the one your run started with, and nothing of yours that the plan wrote (`scripts\extra-keys.txt`, `corpus-step.json`, the corpus, `backups\`) is in it.
2. Delete the nine app files that moved to `static\app\` (the zip brings the new copies; extracting deletes nothing, and the unit tests check `static\` holds only `app` and `s`). In the project folder, in cmd:

   ```
   del static\favicon.svg static\icon-192.png static\icon-512.png static\icon-maskable-512.png static\manifest.webmanifest static\og.png static\.assetsignore
   rmdir /s /q static\maps
   ```

   (in PowerShell: `Remove-Item static\favicon.svg, static\icon-192.png, static\icon-512.png, static\icon-maskable-512.png, static\manifest.webmanifest, static\og.png, static\.assetsignore; Remove-Item -Recurse static\maps`). `dir /a static` should then list only `app` and `s`.
3. `node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --status`. Good: lines 1 to 10 `done`, line 11 `unfinished` (or `to do`), `dossier --fill inat --bulk bulk`, lines 12 to 15 `to do`. If every line says `to do`, stop and paste it back: the record from before is the newest `corpus-step.<date>.<number>.json`, and copying it over `corpus-step.json` puts it back.
4. `node scripts\predeploy.mjs --tier=app`: the unit tests, then the browser suite in every engine, strict; about as long as your last run of it, less the minutes its server took to start. Its server no longer copies the corpus (agent O): it answered in about 20 s here with 25,860 corpus files on disk (agent O measured 29 s with 145,000), where at your corpus's size the build had been copying 4.5 GB twice. The first build after the delivery clears the last build's two copies (about 9 GB) once, which is slow; every build after it writes about 630 files. If a test fails, paste the end back and do not deploy.
5. `node scripts\corpus-ready.mjs && npm run deploy` (the release gate runs the unit tests again, about ten minutes, then a few minutes for the deploy). The build prints `offline-files: the service worker caches 138 build files at install` (agent U). Then S's two checks after the deploy (section "Round eighty: search and the catalogue"): `x-search-total` on an Echeveria search, Quercus under "Most grown".

What the deploy changes at once, with no rebuild: the search's count, paging, regions and speed (S); the app's pages and the phone (U); the sitemap's lifetimes, the sync server's fallback, the about pages' caching and Cloudflare's error-report sentences (O); the cold floor set aside where the weather cell's ground is more than 1,000 m from the typical spot's (A, about 570 live pages); the common name that is the species' own or an older name, not shown on the species page (A); the plant page's notice for a keyless species (A); the not-checked pages' own reasons and the Wikidata names line, as soon as the one-off fills below write them (R, N).

**(b) The one-off steps, between two fill days (the same evening as (a), or the next; about two hours in all, most of it the last one).** Each is typed alone in the project folder. None changes the plan's record, and each page they write reaches the site with the plan's own `--index` and upload at the end of the fill.

1. **The 475 lost iNaturalist ids** (agent I; offline, under a minute). First `findstr backupDir corpus-step.json`, which prints the backup step 1 made, then:

   ```
   npm run dossier -- --fill inat-restore backups\v3-<the id that line names>
   ```

   Good: `N pages without an iNaturalist id had one in backups\v3-…: M given back (not yet checked: the next --fill inat checks each …)`, M about 475 less any the fill found since, and `inat-restored.txt` naming each. Run it once, before the next fill day, so the fill checks and fills them.
2. **English names from Wikidata for the pages without a GBIF key** (agent N; about 15 seconds of Wikidata's query service, a few minutes reading the dossiers, then the index, 10 to 30 minutes). After the deploy of (a), since the Worker before says on `/about/how` that every common name is GBIF's:

   ```
   npm run dossier -- --fill wikidata-names
   ```

   Good: `… 2335 without a GBIF key; 1868 Wikidata items asked in 10 queries …` and `249 pages given English names from Wikidata …` (the counts move a little as Wikidata is edited). If it ends "Wikidata did not answer" (exit 3), type it again an hour later: pages not answered are left as they were. Do not run `scripts\corpus-plan-r80-names.txt` now: its upload would go up in the middle of the fill. The flag `--keyed` stays off (your decision, in N's section).
3. **The not-checked pages' own reasons** (agent R; seconds, offline, then the index):

   ```
   npm run dossier -- --fill kew-why
   ```

   Good: `920 pages without a GBIF key read no key; 908 changed: 643 lumped, 210 none, 46 other-type, 8 other-author, 1 other say why for themselves (scripts/extra-keys-kew-none.txt), 12 the general reason (not in the file)` (Xanthoceras sorbifolium, the file's 909th, gets its reason when (d) builds it from Kew's file). The twelve are pages whose list lines lost their GBIF key just before the build (agent X's homonym fix), for which the rule now finds keys the download did not ask: they say the general reason until the next refresh asks them. A second run says `0 changed`. Do not run `scripts\corpus-plan-r80r.txt` now, for the same reason as above.
4. **Wikidata's batches that timed out at the build** (agent A; reads the download, so about ten minutes for the SQL download or an hour for the Darwin Core Archive, then about 2 s a page and the index, about 17 minutes):

   ```
   npm run dossier -- --list-wikidata-retry
   npm run dossier -- --keys rebuild-wd-retry.txt --grid climate --bulk bulk --skip inat
   ```

   The first says how many pages Wikidata did not answer (the full build's 22, and the pages with a Kew id whose item a label refused); skip the second if it says `0 pages`. The rebuilt pages keep their iNaturalist ids and photographs (agent I's carry), so the fill goes on with them as before.

**(c) The daily fill, until it ends (about five more days, about three hours a day).** (Superseded: "Round eighty-one: the owner's walk" above gives (c) and (d) as this round's code runs them.) Once a day after midnight UTC, as now:

```
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt
```

The fill now asks iNaturalist several taxa a request, one request every 2 s, at most 4,000 a UTC day (agent I), where one search a page met iNaturalist's throttle: about 16,000 requests are left, about five days, where the code before had about twelve. The first day begins `first, the … iNaturalist ids no build or fill has checked, checked with iNaturalist (thirty a request)` (about 1,400 requests), then the pages. A day ends at the allowance with `The day's allowance is spent (…); not a throttle. … filled; … still to do; run this again tomorrow (UTC)` (exit 3). Lines `iNaturalist is throttling this address (…): waiting 30 minutes, then going on` are the fill waiting out a throttle: leave it running. Keep `bulk\inat-wild.jsonl` until the fill ends. If iNaturalist throttles before 4,000 on several days, type `set CULTIFOLIO_INAT_BUDGET=3000` (PowerShell `$env:CULTIFOLIO_INAT_BUDGET=3000`) before the command; never edit the plan file.

The last fill day does not stop at the fill. The fill's last line is `… Every dossier has been asked for its photographs.`, then the same run goes on with step 12, `--index` (17 to 30 minutes at 48,000 pages), and stops at step 13's review (exit 2): `Review before going on: corpus-step.log: the fill's last line …, the --index step's "index: <n> species" …`. That stop, before the upload, is where the repair goes.

**(d) At the review stop: agent A's repair, then the upload (one fill-free evening, about four to six hours).** A's repair must run after the fill (it rebuilds about 12,000 pages, which the fill would otherwise read and write the same evenings) and before the corpus goes up, so that one upload carries the filled and the repaired pages. Type it by hand at the stop, not as `scripts\corpus-plan-r80-repair.txt`: that plan is for a corpus whose full plan has finished, and run now it would make its own upload first (this round's `corpus-step.mjs` would keep the full plan's run aside and take it up again after, agent O's fix, but the full plan would then upload a second time).

```
npm run dossier -- --list-default-points
npm run dossier -- --list-range-shapes
npm run dossier -- --list-wikidata-retry
npm run dossier -- --keys scripts/r80-repair-keys.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-wd-retry.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-shapes.txt --offline --grid climate --bulk bulk
npm run dossier -- --prune-followed
npm run dossier -- --index
node scripts\corpus-step.mjs --plan scripts\corpus-plan-full.txt --go-on
```

- The three listings ask nothing, a minute or two each. `--list-wikidata-retry` should now list none or few (step (b) 4 did the rest): skip the second `--keys` line if it says `0 pages`. `--list-range-shapes` writes `rebuild-shapes.txt`, about 12,000 pages.
- The first `--keys` line rebuilds the 13 pages of `scripts\r80-repair-keys.txt` online (Xanthoceras sorbifolium from Kew's file, Crocus nudiflorus, seven ranges, Datura innoxia, the two merges' kept pages): the download (ten minutes to an hour), about 2 s a page, then its index (about 17 minutes). The `--offline` line re-derives the records, marker and climate of `rebuild-shapes.txt`'s pages from the download and the climate grid: the download again, about 80 minutes for the pages, NASA POWER for a cell not yet cached, then its index. In all about three to five hours; good output for each is in A's section.
- `--prune-followed` says `3 dossiers of pages merged into another deleted (9574874, 9592399, 7530398)`; the index typed after it then holds three species fewer than the review stop's (about 48,358), which is expected.
- `--go-on` passes the review and runs the upload (about half an hour to an hour: the fill rewrote nearly every dossier and the repair about 12,000 more) and the live check (a few minutes). Good: `the site serves corpus <id>, the one on disk` and `every step is done`.

Then on the site: A's checks (A's section: Crocus nudiflorus at `k327378`, `/species/ceropegia-cereiformis` leading to the kept page, Dracaena trifasciata's marker not at Nairobi, the tomato's page with no cold floor and why), S's two checks after the upload (an Echinocactus chrysacanthus search finding Ferocactus chrysacanthus; "cape provinces" with its total and region), R's (`/species/echinocereus-canus` naming and linking Echinocereus viridiflorus), N's (a keyless page such as Allium porrum with "Garden leek" and its Wikidata line).

**(e) The bucket's housekeeping (two short evenings).**

- **The `s/v2` purge, on or after 26 October** (any evening, before or after the upload; a minute): `rclone purge r2:cultifolio/s/v2`. It ends the way back to round seventy-seven's Worker and nothing else (O's section).
- **The prune, a day after (d)'s upload** (minutes): `node scripts\corpus-step.mjs --prune`, which is a dry run naming what it would delete (round seventy-eight's products, about 0.35 GB), then `node scripts\corpus-step.mjs --prune --go-on`. Optional: the 11 dossiers the index does not list, by O's `rclone delete --files-from-raw` lines.

**The calendar, if the zip is extracted on the evening of Friday 23 October:** (a) and (b) that evening; fill days 24 to 28 October, the last ending at the review stop (a day either way, by iNaturalist's throttle); (d) the evening of 28 or 29 October; the `s/v2` purge any evening from 26 October; the prune on 30 October or after.

**Proved before delivery** (round eighty's merge, `scripts/corpus-step.mjs` run for real on a copy made like your PC): a 24-page corpus of round seventy-seven's real pages at step 11 (steps 1 to 10 done, the fill unfinished at the allowance, your plan file of the last delivery, two pages without the iNaturalist id their backup held), the code of your last delivery, then this round's files extracted over it with the plan file left out and the nine moved files deleted. `--status` said lines 1 to 10 `done`, 11 `unfinished`; `--fill inat-restore` gave the two ids back; the daily command at an allowance of 3 went on at step 11 (no backup, no build), checked the 18 ids not yet checked and stopped at the allowance (exit 3); the next run finished the fill (2 batched searches for 15 sets), ran `--index` and stopped at step 13's review (exit 2); A's listings, `--prune-followed` and `--index` ran at the stop; `--go-on`, with the upload's commands stubbed, ran the upload and the live check, and every step was done. The same copy given this round's plan file too carried on at step 11 (V's fix); the code of your last delivery given this round's plan file started again at step 1, which is why the zip leaves the plan file out.

### Round eighty: round seventy-nine's build path, reviewed before the build (agent X)

Six faults in round seventy-nine's build path were found before the build started (four below, two more in the species list after them), each put right in a commit of its own (round eighty, X). Take them before you start the plan: with round seventy-nine's code the build would stop in its first hour, or build a reference that is not the one the walk describes. Nothing else in the walk changes; the plan file carries the two changed lines, so type the same command.

1. **Memory.** The download's sample of records (up to 2,000 a key) held each record as 241 bytes. At the list's size that is about 34 million records kept (726 a key, from GBIF's counts for a random 500 of the list's keys), about 8 GB, and the build's limit is 8 GB: it would have stopped with "JavaScript heap out of memory" while reading the download. A record is now 80 bytes (about 2.5 GB in all), and the build gives the same pages. See "The build that ran out of memory" below for what the builder holds now.
2. **The other GBIF keys.** The plan's `--list-extra-keys` read only the 8,945 pages on disk. It now reads the species list too (`dossier --list-extra-keys scripts/species-list.txt …`): 1,348 keys on 1,206 pages, where it gave 338 on 311, and none of them a key GBIF files under another of the list's species (21 of the 338 were, so those records would have been on two pages). Their records are not in the download (it was asked before they were known), so the build asks GBIF for them, up to 900 records a key: about 4,000 more requests, 20 minutes more of the build.
3. **Round seventy-eight's pages are built again.** The build keeps a page on disk whose climate is settled, which is every one of round seventy-eight's 8,945: they would have stayed as they are, with September's records and none of this round's rules (the botanic gardens' rule, the other keys, the merges). The plan's build now has `--renew`: a page built before the day GBIF made the download is built again, and one built since is kept, so after a stop the same command still goes on where it stopped.
4. **The download's day.** Every page states the day its records are of. The build read it from the download's key, and "0036848-260928105237408" was made on 2026-10-20, not on 2026-09-28. `bulk-fetch.ts` now keeps GBIF's own day when it fetches, and for a download fetched before (with round seventy-nine's code) the build asks GBIF once.

**The build that ran out of memory** (your run of 21 October, the Darwin Core Archive route: "JavaScript heap out of memory" in step 3, while reading `multimedia.txt`, before any species was built). A text field the build keeps, cut from a line of a file, kept the whole 64 KB piece of the file it was read in alive: the photographs' index (30 a species) kept the whole of `multimedia.txt`'s text, and each of Kew's indexes its own copy of Kew's names file. Each now keeps its own copy of what it keeps, and a build that skips iNaturalist no longer reads Kew's names below species. Measured here on the loading phase, Kew's real files and GBIF's records made up at your download's counts (45,648 species, 34.85 million records kept, about 44 million photograph rows): before, about 4.1 GB of heap before the records were read and the whole of `multimedia.txt` after; now about 2.8 GB of heap, plus about 2.6 GB for the records themselves, which is memory outside the heap's limit. The corpus step now sizes the builder's heap from your PC: the larger of 8,192 MB and 70% of its memory (at most 32,768), said on the step's first line (`the builder's heap: … MB`). To set another, type `set CULTIFOLIO_HEAP_MB=12000` in the same cmd window first. **What to do:** take round eighty's newest commits and type the same command again, `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt`; it goes straight to the build (the backup and the extra keys are done and kept), reads the download again (about an hour on your PC) and builds. Nothing was written by the run that stopped.

**Two more, in the species list itself** (agent R's findings, put right the same way: a rule in the code, a test, the committed list rewritten by the rule):

5. **Eleven plants were on the list twice.** A page of the reference that matches no species Kew accepts by its own name (listed by its GBIF key, "-" for plant_name_id), whose range the build reads through a Kew entry (Kew's spelling of its name, Kew's synonym of it, or an older name GBIF gives it that Kew accepts), and a line without a GBIF key for that same entry, which the build would have made a second page of. They are Ceropegia ananthapuramensis, hadramautica, linophylla and marnierana, Conophytum tomasii, Cyphostemma degraerii, Dorstenia poinsettifolia, Handroanthus impetiginosum, Harpephyllum caffrum, Monsonia lheritieri and Tylecodon cacaliodes: each keeps its page, and the second line is left out (`heldThroughRange`, which `select-species.ts` and the build both apply). Bisnaga hamatacantha and Ceropegia macrocarpa are not such pairs by Kew's file (it holds no row of the first name, and the second only by another author), so they stay as they are.
6. **Twenty GBIF keys were homonyms.** The list took the one accepted usage of a name's words whatever its author; for 20 lines Kew's file reads that usage, by GBIF's author, as another species' name (Gymnosporia acuminata: GBIF's is "(L.fil.) Szyszyl.", which Kew files under Maytenus acuminata). Now such a key is not taken: 19 of those species have no GBIF key, are built from Kew's file and say GBIF's records "not checked"; Prunus glandulosa Thunb. takes GBIF's usage of Kew's own author (3022160), whose records the build asks GBIF for.

So the list is **48,357 species, 46,022 with a GBIF key and 2,335 without** (1,415 of those read GBIF's records under the 1,956 keys of Kew's synonymy, as before; the other 920 say not checked). Your download need not change: it holds every key the list gives but Prunus glandulosa's new one, and a few keys no page reads now cost nothing.

**What the build's first lines now say**, besides those of the walk above: `the day GBIF made the download, asked of GBIF: 0036848-260928105237408 2026-10-20 (kept in bulk/download.json)` (only when it was fetched with round seventy-nine's code), then `--renew: every page built before 2026-10-20, the day GBIF made the download, is built again; a page built since is kept`, and at the end `48… built, 0 kept` (after a stop, the pages built before it are "kept (clean)"). The extra keys' step says `scripts/species-list.txt: 48368 species; <about 37,100> pages by their GBIF key not on disk yet, read with the <about 8,945> on disk; …` and about 1,350 keys; ignore its "run --keys rebuild-extra.txt" sentence, which the plan's build does.

**One merge waits for round eighty.** `--prune-followed` deletes each merged page whose kept page now reads its key, but Echeveria peacockii into Dudleya pulverulenta (7530398 into 2985894): Kew writes its author "Croucher ex T.Moore & Mast.", GBIF "Croucher", and the rule reads no GBIF key for it. Its line ends `not yet, the kept page not rebuilt with it (--keys rebuild-extra.txt): Echeveria peacockii [7530398] into 2985894`; leave it, and go on. Its page stays as it is live now, and the index holds one page more than the merges would leave.

**Disk, if you need it.** Once `bulk\inat-wild.jsonl` is written, nothing reads `bulk\inat-open` again (the wild pass and the cultivated fill read the `.jsonl`), so its 34 GB may be deleted before the build rather than after the fill.
### Round eighty: the most-voted wild photographs

**What changes, and why.** iNaturalist's open data holds no votes, so where a taxon has more than 24 qualifying observations (research grade, with a CC0, CC BY or CC BY-SA photograph, of the taxon or one below it), round seventy-nine's wild pass gives a page the 24 whose photographs iNaturalist received last, where the API gave the 24 it puts first by votes. Now the cultivated fill, the plan's `--fill inat --bulk bulk` of walk step 7, also asks the API that one request, once, for each such page, under the same 9,000 a UTC day, and writes its answer as the page's wild set. Everything else of the wild rule stays: research grade, the taxon or below, the three licences, at most 24 observations, the author's credit as iNaturalist writes it, and a photograph's page is its observation's by uuid, now by either route. A page whose taxon has 24 or fewer is never asked: the open data's set is then the whole set, the same set the API gives. A page whose wild set the API already answered is never asked again: its record says so (`from iNaturalist's API: … the observations iNaturalist puts first by votes, 24 of them (the open data of 2026-09-27 holds N, and no votes)`). No better rule exists from the open data alone: its columns (listed in the iNaturalist part above) hold nothing that says which photographs people chose, only dates, places, sizes and licences, so any other order would be a guess.

**How many, and the days it adds.** Of the list's 48,368 species, about 19,600 have more than 24 such observations (iNaturalist's own species counts with the wild request's filters, 2026-10-21: 19,218 found by the list's names, and on today's corpus matching by name finds 98% of the pages its iNaturalist ids find; `scripts/dev/scale/r80v-count-over-24.py`, `scripts/dev/scale/results/r80v/count-over-24.json`). So about 19,600 more requests: the fill goes from about 49,000 to 54,000 requests to about 68,600 to 73,600, from about six days to about eight, at about three hours a day. Until its turn a page shows the open data's 24 newest.

**Its place in the plan.** No new step and no new command: it is the plan's `dossier --fill inat --bulk bulk`, which you run daily anyway. If this round's code reaches your PC while that step is part way through, update the code and type the same command the next day: `scripts/corpus-plan-full.txt` changed only in a comment, and the corpus step now keeps a run's place when only a plan's comments change (before, any change to the plan's text started it again from its backup). The step needs `bulk\inat-wild.jsonl`, which says how many observations each taxon has, so keep it until the fill has finished; without it the fill asks for no most-voted set and says nothing of them.

**What good output looks like.** The fill's count line now reads, on the first day after this round's code arrives:

```
48360 dossiers on disk; N without iNaturalist's photographs (M of them for their 24 most-voted wild observations: the open data of 2026-09-27 holds more than 24 of their taxon); at most 9000 requests to iNaturalist today, …
```

M is about 19,600 less the pages already asked. Each day ends at the allowance with the stop you know ("the day's allowance is spent … Run the same command again tomorrow, after midnight UTC"). The last day's run ends `… filled; … wild sets read from iNaturalist's open data, K asked of its API for the 24 most voted (the open data holds more than 24). Every dossier has been asked for its photographs.`, where K counts only that run's. A run after that says `0 without iNaturalist's photographs` and asks nothing.

**Proved on real species** (`scripts/dev/scale/r80v-most-voted-proof.ts`, results in `scripts/dev/scale/results/r80v/`, 2026-10-21, one request every 2.1 s). The real fill ran on round seventy-seven's dossiers of agent P's 50 sample species, rekeyed to version 3, their wild sets first filled from P's open-data file by `--fill inat --wild`. It asked 70 requests: 20 most-voted wild sets, exactly the 20 species of more than 24, and 50 cultivated sets; the other 30 wild sets came from the file. Run again, it asked nothing. Then the API was asked the same 20 requests directly, and the builder's own reading of its answers gave the same photographs, field by field (address, size, licence, author, page, date, place), for all 20. On those 20 pages the open data's newest had 993 photographs, and the most voted have 1,038; 211 of the API's 480 observations were among the open data's 24 newest. Two things to know: only 78 of the 480 had any vote, so most of the API's 24 are observations of no votes in the API's own order; and that order moves from day to day (against agent P's answers of 2026-10-20, 3 of 20 sets came back in the same order and 460 of the 480 observations were the same), so a page shows the API's choice of the day it was asked.

### Round eighty: operations (agent O)

Six changes, none of which the fill runs, and the bucket's housekeeping. Each says whether it can reach your PC in the middle of the fill.

**1. The build no longer copies the corpus.** The app's own files (the icons, the two world maps, the link-preview image, `manifest.webmanifest` and `.assetsignore`) moved from `static\` to `static\app\`, and `svelte.config.js` names that folder as the app's files. The corpus stays where every script writes it, `static\s\v3\`, beside it and outside it. Until now every `npm run build` (each deploy, and the browser suite's server before each run) copied all of `static\`, the corpus's 4.5 GB and 145,812 files with it, twice: into `.svelte-kit\output\client\` and again into `.svelte-kit\cloudflare\`, for files `.assetsignore` then kept out of the deploy. `npm run dev` serves `static\s\` at `/s/` itself (`vite.config.ts`), as before. Nothing to type. The first build after this round's code arrives still has to clear the last build's two copies (about 9 GB), once; every build after it writes about 630 files and 10 MB. Safe to deliver mid-fill, but pull it between two days' runs, never while `corpus-step` runs (below), as every delivery.

**2. The sitemap index turns over within five minutes of an upload.** It was kept a day at the edge under an address that names no corpus, and after the first full upload one Cloudflare site served round seventy-eight's one-file index for most of a day (review C 2). Now `/sitemap.xml` is kept five minutes, and names its files `/sitemap-<corpus id>-1.xml`, `-2.xml`, which are new addresses with every corpus and are kept a day. The old names `/sitemap-1.xml` still answer, with the current corpus, kept five minutes. `robots.txt` and Search Console keep `/sitemap.xml`; nothing to change there. The live check reads the index's first file, whichever its name. Deploy only; safe mid-fill.

**3. Cloudflare's error reports (review C 5).** Cloudflare adds two headers to every answer, the collection's pages included: `Report-To` and `NEL`, its Network Error Logging. A Chromium browser then reports to `a.nel.cloudflare.com`, from the visitor's address and for a week, any request to the site that fails. The code cannot remove them (they are added after the Worker answers). `/about/how` now says so. To turn them off, if you want the site to send nothing of the kind: in Cloudflare's dashboard, the Network Error Logging toggle (Cloudflare's page says it is under Network; https://developers.cloudflare.com/support/network/understanding-network-error-logging/), or by the API, `PATCH /zones/<zone id>/settings/nel` with `{"value":{"enabled":false}}`. `npm run live-check` then says "no NEL header: network error logging is off for the site"; tell the developer, and the sentence on `/about/how` is taken out in the next round.

**4. Delivering this round's code to the PC while the fill runs (review C 1).** Agent V's fix in `scripts\corpus-step.mjs` keeps the plan's place when only the plan's comments change. A run reads the plan once, as it starts, and compares it with the record using the code on disk at that moment, so a changed plan must never arrive before the code that reads it. This round's delivery is a zip of the changed files without `scripts\corpus-plan-full.txt` (round eighty's merge), so the plan your run started with stays, and the question does not arise: "Round eighty: the owner's walk" (a) gives the steps, `--status` among them. Review C's simulation (`C-s/sim`), run again here against both versions of the code, and the merge's simulation of the zip on a copy made like your PC both show it.

**5. A repair plan between fill days no longer starts the full plan again.** One `corpus-step.json` holds one plan's run, and until this round running another plan (`--plan scripts\corpus-plan-r80-repair.txt`, say) put the full plan's record aside under a dated name, so the full plan run next started again at its backup and its build with `--renew`. Now an unfinished run of another plan is kept as `corpus-step.plan-corpus-plan-full.json` ("the unfinished run of scripts/corpus-plan-full.txt is kept in …") and taken up again where it stopped the next time that plan runs ("carrying on with the run of … that was kept in …"). A plan typed with backslashes is the same plan. This needs this round's code on the PC (item 4) before any repair plan runs; with the code before, run a repair only after the full plan's last step.

**6. GBIF's SQL request for later refreshes.** `npm run bulk -- gbif-sql …` now asks for the keys as GBIF's data analyst advised on 2026-10-21, `EXISTS(occurrence.gbif_classification.taxonkeys, taxonkey -> taxonkey IN (…))`, in place of `ARRAYS_OVERLAP(…)`, whose download ran 23 hours and was cancelled. The same records. GBIF's validation accepted it for the whole list on 2026-10-22 (`scripts\dev\scale\results\r80o-gbif-validate.txt`); a validation is not a run. Nothing to do now: this round's build already has its download.

**7. The sync server (review C 6).** Without the counter object (a deployment with no `COUNTERS` binding) two removals of one photograph at once could both take its bytes off the vault's running total. Not the live site's path, which has the object; deploy only.

**The bucket's housekeeping.**

- **What the prune clears.** `node scripts\corpus-step.mjs --prune` deletes from `s/v3/p/` only, and only files that none of three manifests names (the live one, and this folder's `manifest.json` and `manifest.prev.json`, with the search key files their search directories name) and that were uploaded more than a day ago. It never touches a dossier (`s/v3/<id>.json`), a genus record, `s/v2/` or a vault. It runs before the plan is read, so it does not disturb the plan's record.
- **When to run it.** After the plan's last step, the live check after the fill's upload, and a day after that upload. Run before, it clears little: while the fill runs, this folder's previous manifest is round seventy-eight's, so round seventy-eight's products (about 0.35 GB, measured on round seventy-seven's corpus of the same size: 13,915 product files, 0.354 GB) are still named and kept. Run after, it deletes them; the first full upload's products that the fill's index replaced are still named by this folder's previous manifest then, and go at the prune after the next refresh. The dry run says what it would delete; then `--prune --go-on`.
- **The 11 dossiers in the bucket that the index does not list** (the upload's `bucket-unlisted.txt`) are round seventy-eight's pages that are not pages of this build: merged into another page, followed to another name, or given another id (by GBIF key, 7 of round seventy-seven's 8,947 are in no live page, among them the two merges). The site answers each with a 404 whatever the bucket holds, and no prune deletes them. They take about 0.4 MB. To remove them, after the plan's last step: in PowerShell, `Get-Content bucket-unlisted.txt | ForEach-Object { "$_.json" } | Set-Content unlisted-files.txt`, then `rclone delete r2:cultifolio/s/v3 --files-from-raw unlisted-files.txt --dry-run` (it names each), then the same without `--dry-run`. Keeping them costs nothing that matters.
- **The purge of `s/v2/`, on or after 26 October:** `rclone purge r2:cultifolio/s/v2`, before or after the fill's upload. This round's Worker reads `s/v2/manifest.json` only to refuse when there is no `s/v3/` corpus; the purge ends the way back to round seventy-seven's Worker and nothing else.
- **R2's storage against the free 10 GB-month**, from the files' sizes: `s/v2/` 0.65 GB (round seventy-seven's corpus, 24,187 files, measured here); round seventy-eight's products in `s/v3/p/` about 0.35 GB; the full corpus 4.4 GB (agent Z's build to the list's size: 48,368 dossiers 1.9 GB, products 2.5 GB, index 37 MB; the live `index.json` is 37.4 MB); the fill's upload rewrites the dossiers in place (each larger by its cultivated photographs' credits) and adds the products that photographs change (entries, sheets, cards, rows, catalogues, the index: about 0.25 GB at Z's sizes; the search's key files do not change with photographs). About 5.7 GB in all before the prune and the purge, and about 4.7 GB after both, plus the vaults and the dossiers' growth. The fill's upload is about 50,000 writes (each changed dossier and product once), inside the free million a month.

**Measured here** (two shared cores, the corpus on disk made to the PC's size from round seventy-seven's real files, 145,122 files, hard links so no disk was spent): the browser suite's server (`npm run build`, the state reset and `wrangler dev`, timed to the front page's answer) started in 28.6 s with this round's code; with the code before, on half that corpus (72,561 files, 2 GB) it took 82.6 s and 77.0 s, and on none 23.6 s for the build alone, so about 18 s for each 24,000 files here, about 140 s at the PC's size before this round, on a fast Linux disk; the PC's Windows disk, with its virus scan, took minutes. The build's output is now 629 files (2.9 MB in `.svelte-kit\cloudflare`) whatever the corpus on disk.
### Round eighty: iNaturalist

This section's figures (4,000 a day, one request every 2 s, about five more fill days) replace those of the section above (9,000 a day, about eight days); its rule for which 24 wild observations a page shows stands.

**What changes, and why.** The fill of walk step 7 (`dossier --fill inat --bulk bulk`) was throttled on its first day: 5,273 requests at 1.1 s apart, then 429 on every call; later that day, at 1.5 s, again after about 350 pages. iNaturalist's practices (https://www.inaturalist.org/pages/api+recommended+practices) ask for "about 1 per second, and around 10k API requests a day", the highest `per_page`, and "a concatenated list of multiple IDs" in one request; the tolerance it showed your address was nearer 5,500 a day. Each page cost one observation search of the API's version 1, which returns every identification, taxon and user in full (313 KB for two observations). Now:

- **Several taxa a search.** The cultivated sets are asked up to 50 taxa a request, the most-voted wild sets 6 taxa of like size a request (by the open data's counts), 200 observations each, of the API's version 2 with only the fields the builder reads (3.5 KB for the same two observations). A page's set is its first 12 (or 24) observations of the answer, which is its own search's set; where the answer cannot say, the taxa not settled are asked again. A page found only in the fill (a taxon by name) is asked alone, of version 2 too.
- **One request every 2 s, at most 4,000 a UTC day.** About three hours a day.
- **A 429 is a throttle, said as one.** It is retried once, after a minute, then the fill waits 30 minutes, then 60, then 120, and goes on each time; only if iNaturalist still throttles after three and a half hours does the day's run stop (exit 3), saying "this is iNaturalist's throttle, not the day's allowance" with the day's count. The allowance's stop says "The day's allowance is spent … not a throttle".
- **Every id is checked before a set is asked of it.** The full build left iNaturalist to the fill and kept each Wikidata item's id unchecked, and the open data's pass read Iris germanica's inactive 57097 as "nothing to report". The fill now checks first, thirty ids a request, every id no build or fill has checked, and follows an inactive one to its current taxon by the build's rule (`--fill inat-ids`'s); the page's sets are then asked again. `--fill inat --wild` no longer writes "none" for an id not yet checked.
- **The sets read again.** A wild set the API gave before the open data (round seventy-eight's builds; 48 of 68 sampled old pages) is read as the rule now reads it: from the open data, at no request, where its set is the whole set, else the 24 most voted. A set with a CC0 photograph whose credit names no one is read again: a CC0 photograph's credit now names its observer ("Alan Weakley, no rights reserved (CC0)"). A page whose names Kew's file says can take in another species' observations is read with Kew's filter in the same pass, and marked, so the step after does not ask its taxon's children (a request a page, about one page in five).
- **The builder.** A build that skips iNaturalist keeps the id the page had, with its rows, and each iNaturalist row says why it was not asked.

**Delivering it.** Safe between any two fill days: the plan file is unchanged, the dossiers keep their form, and the fill goes on from where it stopped. Nothing to type for the change itself. The first day after delivery begins with the ids' check (about 1,400 requests for about 40,000 ids, under the day's 4,000) and then goes on with the pages.

**The one repair to type: the 475 pages that lost their id.** The fill asks a page without an id by its accepted name alone, so it does not find an id the build before had found by an older name. On an evening after a day's fill has ended and before the next (not while one runs), in the project folder:

```
findstr backupDir corpus-step.json
npm run dossier -- --fill inat-restore backups\v3-<the id that line names>
```

Offline, under a minute; nothing is asked of anyone. Good output: `N pages without an iNaturalist id had one in backups\v3-…: M given back (not yet checked: the next --fill inat checks each with iNaturalist, then asks its photographs), …` with M about 475 less those the fill has found since, and `inat-restored.txt` listing each page (and any not given back, with why: another page holds the id, or the fill's rule refused it). The next day's plan step checks and fills them; they reach the site with the plan's own last `--index` and upload. Run it once; a second run gives back nothing.

**What good output looks like.** The first lines of the day's fill:

```
48360 dossiers on disk; N without iNaturalist's photographs (… of them for their 24 most-voted wild observations: …) (… whose wild set the API gave before the open data, read again; … with a CC0 photograph whose credit names no one, read again; … without an iNaturalist taxon, asked by name; … read again against Kew's file of 2026-06-04, …); at most 4000 requests to iNaturalist today, 0 already made, one every 2 s, the observation searches several taxa a request; …
  first, the … iNaturalist ids no build or fill has checked, checked with iNaturalist (thirty a request), …
  … ids checked: … inactive ids followed to their current taxon (or taxa given back), …
```

then the progress line, and at the allowance `The day's allowance is spent (… today's allowance of 4000 requests is spent …): 4000 of the day's 4000 requests made (UTC …); not a throttle. … filled; … still to do; run this again tomorrow (UTC), and it goes on from here.` The last day's run ends `… filled; … wild sets read from iNaturalist's open data, … asked of its API for the 24 most voted …; … batched searches answered … sets, … asked alone. Every dossier has been asked for its photographs.`, then the descendants line, which should say nearly every page was read before.

**If iNaturalist throttles anyway.** Lines `iNaturalist is throttling this address (…): waiting 30 minutes, then going on` are the fill waiting; leave it. If a day stops on the throttle, run the plan the next day as usual. If it throttles on several days before 4,000, set a lower day before the plan's command, without touching the plan file (a changed step line starts the plan again): in cmd `set CULTIFOLIO_INAT_BUDGET=3000`, in PowerShell `$env:CULTIFOLIO_INAT_BUDGET=3000`.

**How many days.** About 16,000 requests are left after this round's code arrives (about 5,176 of 48,361 pages done), so about five fill days at 4,000 (the last one short). The code before, one search a page, had about 63,000 to 68,000 left: seven or eight days at 9,000 had iNaturalist allowed them, about twelve at the 5,500 it did:

| What | Pages | Requests |
|---|---|---|
| ids not yet checked, thirty a request, and the follows | about 40,000 | about 1,700 |
| a taxon by name, for a page without one (13% to 19% of pages) | 5,600 to 8,200 | 6,200 to 9,000 |
| cultivated sets, several taxa a search (0.085 a page measured), with the CC0 and Kew re-reads | about 39,000 | about 3,300 |
| the 24 most voted (agent V's pass, and the sets the API gave before the open data), 6 taxa a search | about 19,600 | about 3,500 |
| taxa newer than the export; children for the few pages not read with Kew's filter | | about 400 |

**Proved here** (`scripts/dev/scale/results/r80i/`, 2026-10-22, the real fill with one request every 2.05 s to iNaturalist and 1.05 s elsewhere):

- 300 random pages of round seventy-seven's corpus, rekeyed: 74 requests to iNaturalist where the code before asked about 300, one search a page and the same names (9 checks of 247 ids, 42 name searches and children, 23 observation searches for 269 cultivated sets), in 3 minutes 12 s; every page asked, 105 with cultivated photographs, every CC0 credit naming its observer. 40 of those pages asked again by their own search: 34 the same photographs; the other 6 differ only among observations with no votes, whose order iNaturalist changes from request to request.
- agent V's 50 pages with agent P's open data: 10 requests (2 checks; 8 searches for 20 most-voted and 50 cultivated sets) where V's run made 70. Every one of the 78 voted observations of V's answers of the day before is in the sets; 457 of their 480 observations, where two of the API's own answers a day apart shared 460.
### Round eighty: the reference's data (agent A)

**What changes.** Ten faults the reviewers found in the reference's data, each put right by a rule in the code with its test: a GBIF key filed in another order than Kew's genus is not a list line's key (Xanthoceras sorbifolium, whose 9479204 is a Poaceae oddity, is now built from Kew's file); a name Kew holds twice by one author links and cites the accepted entry (Crocus nudiflorus); records are tested against the regions' shapes (Natural Earth, public domain; 243 of the 369 regions, the rest by their boxes, as before), so Nairobi is no longer in Tanzania's range; daily extremes corrected by more than 1,000 m, or with a record low warmer than any month's mean night, are not used (the tomato's 18.9 °C); a plant whose species page has no GBIF key is told what that page read; a list page reads the range of its own Kew entry (seven pages had none); a page with a Kew id is matched on Wikidata by its identifiers, never its label, and links Kew's IPNI and POWO whatever Wikidata answers (Datura innoxia); a common name that is the species' own name or an older name, even a letter off, is not shown; a dataset's default point (a coordinate where the records of 20 species or more lie, nearly all undated) is left off the map, the marker and the climate; the owner's merges of the duplicate pages apply (Ceropegia cereiformis and C. nubica into Echidnopsis cereiformis, Echeveria peacockii into Dudleya pulverulenta); a Wikidata batch that does not answer is asked again in halves.

**Safe to take mid-fill.** Nothing here changes `scripts/corpus-plan-full.txt`, and the fill (`--fill inat`) and the plan's `--index` run none of the changed rules but these, which they read only as they read every page: `--index` shows the new common-name rule and the merges' page ids, and the Worker deployed with this round's code mends two things as it reads a page, with no rebuild (the extremes beyond the lapse rule are set aside, and the species page reads the common-name rule). `scripts/species-list.txt` (Xanthoceras's key), `scripts/merged-pages.txt` and the new `scripts/default-points.txt`, `scripts/tdwg3-shapes.json` and `scripts/r80-repair-keys.txt` are read by builds only, and the fill builds nothing. Take it any day; the repair below waits for the fill.

**The repair of the live pages** (at the full plan's review stop after the cultivated fill and its `--index`, step 13, as "Round eighty: the owner's walk" (d) says; or, if the full plan has already finished, `node scripts/corpus-step.mjs --plan scripts/corpus-plan-r80-repair.txt`, which runs the same lines and then the index, a review stop, the upload and the live check). While the full plan is unfinished, type the lines by hand rather than run that plan file: this round's corpus step would keep the full plan's run aside and take it up again after (agent O), but the repair plan's own upload would go up first and the full plan's again after it. Type, in the project folder:

```
npm run dossier -- --list-default-points
npm run dossier -- --list-range-shapes
npm run dossier -- --list-wikidata-retry
npm run dossier -- --keys scripts/r80-repair-keys.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-wd-retry.txt --grid climate --bulk bulk --skip inat
npm run dossier -- --keys rebuild-shapes.txt --offline --grid climate --bulk bulk
npm run dossier -- --prune-followed
```

then `npm run dossier -- --index` and `node scripts/corpus-step.mjs --plan scripts/corpus-plan-full.txt --go-on`: the full plan's upload and live check take the filled and the repaired pages to the site together. Skip a `--keys` line whose file the listing before it did not write (it says "0 pages").

- The three listings read the dossiers on disk and ask nothing: a minute or two each at 48,000 pages. `--list-default-points` writes `scripts/default-points.txt` (a point once listed stays listed) and says how many pages hold one; `--list-range-shapes` writes `rebuild-shapes.txt`, every page with an open in-range record outside every native region's shape or at a default point (round seventy-seven's corpus: 2,300 of 8,947 pages, so expect about 12,000); `--list-wikidata-retry` writes `rebuild-wd-retry.txt`, the pages Wikidata did not answer (the full build's 22) and the pages with a Kew id whose item a label refused.
- The first `--keys` line rebuilds 13 pages online (`scripts/r80-repair-keys.txt` names each and why): GBIF's species records, Wikidata, Wikipedia and Commons are asked, iNaturalist's photographs are carried. About 2 s a page, plus reading the download first (about ten minutes for the SQL download, an hour for the Darwin Core Archive), plus about 17 minutes for the index each build writes at its end. The second does the same for `rebuild-wd-retry.txt`.
- The `--offline` line re-derives the records, the marker and the climate of `rebuild-shapes.txt`'s pages from the download and the climate grid, asking nothing but NASA POWER for a cell not yet cached: about 0.4 s a page (round seventy-seven's offline re-derivation), so about 80 minutes, plus the download and the index. A page that loses records outside its range is what this is for; drops.txt lists a page that lost photographs, an identifier or its range, which this should not do: paste it back if it does.
- `--prune-followed` should say `3 dossiers of pages merged into another deleted (9574874, 9592399, 7530398)`; the index then holds three species fewer, which the corpus step expects.

**What good output looks like.** The first `--keys` run: `13 built`, among them `Xanthoceras sorbifolium` built from Kew's file ("1 species without a GBIF key read from Kew's file"), and for Echidnopsis cereiformis records of GBIF's keys 9574874 and 9592399, "the key of a page merged here by the owner's decision". After the `--index`: Crocus nudiflorus's page is `k327378` and Crocus mazziaricus's `k327347`; `/species/ceropegia-cereiformis`, `/species/ceropegia-nubica` and `/species/echeveria-peacockii` lead to the kept pages; Dracaena trifasciata's marker is no longer at Nairobi; the tomato's page has no cold floor and says why.
### Round eighty: search and the catalogue (agent S)

**What changes, and why.** Four things a grower meets in the catalogue's search, and the "Most grown" chip.

- **Kew's older names.** The index now carries, for each page, Kew's older names for the plant that GBIF's do not give (`kew` in the entry; 71,424 names on 10,673 pages at the full list's size, counted from Kew's file of 2026-06-04 over the live index). The search reads them as a name typed, the genus in full first: "Echinocactus chrysacanthus" finds Ferocactus chrysacanthus, "Aloe amoena" Aloe framesii, "Lavandula officinalis" Lavandula angustifolia, each after any species whose own name it is. They are kept in small files of their own, one per genus (`@<genus>` in the search's directories), and not in the word files, which they would have grown from 1,830 MB to 2,574 MB: with them the key files are 1,839 MB, 6,610 files more of 8 MB in all, the largest 51 KB. Nothing a page shows changes, nor any address, nor the photograph rules.
- **The count.** An answer says how many species match (`X-Search-Total`), and the front page says "30 of 259 matches" where it said "60 matches"; "Show more" brings sixty more at a time, and a genus typed alone links to its row of the catalogue. A word matched by more than 2,000 species keeps the reference's best hundred, as before, and the page says so.
- **Regions.** A region of origin typed whole whose every word is that common ("Cape Provinces") is answered from the build's own best hundred, with its count (34 such names at the full size); a query that names a region, even misspelt ("provinses"), says which broad region of the Origin grouping it is part of, linked.
- **Speed.** A search now reads its directories, the tables and the photograph blocks at once, beside the address's allowance, where it read them one after another, and the front page asks for 30 hits, not 60. Each hit shown is one more read of the bucket, and a Worker waits on at most six at once.
- **Most grown.** `scripts/most-grown-genera.txt` is counted again over the full list's 6,539 genera (6,449 counted, 90 refused, 2026-10-22, 227 requests to iNaturalist from the review workspace): the chip now holds 118 genera and 8,278 species, Quercus, Pinus and Phalaenopsis among them, where it held 95 genera and 6,853 species of the old 1,321.

**When it can be delivered.** Any time, the fill included: it is an app deploy (`npm run deploy`, as every round). `scripts/build-dossiers.ts` changes only in what `--index` writes into each index entry; the fill, the plan and `corpus-step.json` are not touched, and `scripts/corpus-plan-full.txt` is not changed. The Worker of this round reads today's live corpus as it was built: there are no Kew files in it yet, so a Kew name finds nothing until the next index, "Cape Provinces" still says "too many" (now with its region's link), and a word too common to list shows its first hundred, saying that more match. The new files arrive with the plan's own `--index` (step 12) and its upload; nothing extra is run, and no live page needs a repair.

**After the deploy, a check** (four requests):

```
curl -sI "https://cultifolio.com/api/search?q=echeveria&n=30" | findstr /i "x-search-total"
curl -s "https://cultifolio.com/?by=genus&chip=grown&from=Q" | findstr /c:"Quercus"
```

The first prints `x-search-total: 259` (or near it); the second finds the Quercus row under "Most grown". After the plan's `--index` and upload:

```
curl -s "https://cultifolio.com/api/search?q=Echinocactus%20chrysacanthus&shape=2"
curl -s "https://cultifolio.com/api/search?q=cape%20provinces&shape=2&n=3"
```

The first answers Ferocactus chrysacanthus; the second three species with `"total":` about 4,800 and a `regions` entry for Cape Provinces. The `--index` line `… search key files (N MB) …` should say about 1,840 MB at the full size.

**Running the count again** (only when the list's genera change; about ten minutes, about 230 requests at one every two seconds): `npx tsx scripts/most-grown-genera.ts --index static\s\v3\index.json`, then deploy. It writes the day and the genera it counted into the file, and `/about/how` names them; its test (`tests/unit/r75g-opening-rule.test.ts`) then says which sentence to change.
### Round eighty-two: search and the index's names (agent S)

**What changes, and why.**

- **A species' own headline typed** comes first (review 1's 2): "peppermint" lists Mentha × piperita, whose shown name is "Peppermint", first, where it was 18th of 19 after eleven Eucalyptus, and "rosemary" Salvia rosmarinus, where it was 28th. Round eighty-one's rule for a one-word name two genera share now sets back only species for which it is not the shown name.
- **A genus word alone** lists the genus by how many English names the sources give each species, then by its photographs, then the alphabet ("echeveria" is Echeveria elegans first, "crassula" C. ovata, "sempervivum" S. tectorum); so does the genus still being typed or misspelt where one genus answers. Several genera begun ("c") keep the alphabet.
- **Older names by another author** (review 1's 3): an older name spelt as another page's accepted name, by another author or with none in the record (Sempervivum tectorum's "Sempervivum montanum Sibth. & Sm."), leaves the index's `syn` and `older` for `hom`, with the record's authors in `homBy`. The search finds such a species only by the name typed, after the page of that name, and its row says "older name under another author: Sempervivum montanum Sibth. & Sm.". The photograph rules, the addresses and `?was=` read these names as before. The index's build says how many it moved.
- **The species picker** shows and writes a variety, subspecies or form with its rank word ("Lithops lesliei var. luteoviridis"), and files its key (review 1's 17).

**When it can be delivered.** The app's part (the order, the rows, the picker) any day between two fill days, with `npm run deploy`. The index's part (`hom`, and the best hundred kept for a word too common to list) reaches the site with the plan's own step 12 `--index` and upload, at no extra cost, if this code is on the PC before the fill's last day (about 2026-10-26). It is safe mid-fill: a fill's own index after this code holds `hom`, and the next fill day reads every name it read before (`heldNamesOf` reads `hom`); no dossier is written by it, and `scripts/corpus-plan-full.txt` is not changed. No live page needs a repair.

**What good looks like.** Step 12 prints `… older names on … pages spelt as another page's accepted name, by another author: searched only as a name typed, and said as another author's name (hom); … by that page's own author kept as older names`. On the live index's figures expect about 3,400 to 3,500 names on about 2,900 to 3,000 pages: the 3,520 names on 2,980 pages of `syn` and `older` that are another page's accepted name, less those the record writes by that page's own author (10 of 283 on round seventy-seven's corpus).

**After the deploy, a check** (two requests; the third after the upload):

```
curl -s "https://cultifolio.com/api/search?q=peppermint&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=echeveria&shape=2&n=3"
curl -s "https://cultifolio.com/api/search?q=Sempervivum%20montanum&shape=2&n=3"
```

The first's first hit is Mentha piperita (Mentha × piperita once the upload brings the sign); the second's Echeveria elegans. The third's first hit is Sempervivum montanum; after the upload, Sempervivum tectorum, further down, carries `"hom":["Sempervivum montanum"]` and no "Sempervivum montanum" in its `syn`, and the front page's row for it says "older name under another author".

### Round eighty-one: search and names typed (agent S)

**What changes, and why.**

- **A search opened by its address** (`/?q=…`, a reload, a shared or bookmarked link, a tab Safari reopens) lists its matches. The front page wrote the address before SvelteKit's router was up, threw, said "Nothing in the reference matches", and sent no search again until `/` was loaded fresh. Until an answer comes the page says "Searching…", never "nothing matches".
- **Back from a species page** returns to the search as it was: as many hits as "Show more" had shown, the hit left where it was on the screen; a grower's "Search the whole catalogue" keeps `?q=` in the address, so Back is the catalogue's answer, not the own-plants view.
- **Older names.** A hit found by an older name says "older name: Sansevieria trifasciata" and opens its page with `?was=`. The import says an older name is one ("an older name: the reference has this species as Aristaloe aristata"), never "ambiguous", and takes the reference's name on every such line with one press, or on every line of one name; each plant keeps the sheet's name as received. A plant filed under a name with no page says "No species page under this name".
- **Names typed.** In a phrase, a plural is read as its singular in the common names ("hens and chicks" finds the Sempervivums); a word typed whole that is a whole word of a common name comes before a genus that only begins with it ("rose" lists roses, not Rosenbergiodendron, first); a one-word name that two genera share ("Rose" on two Cotoneasters) no longer puts them first.
- **Searches that hung** (review-d 6): the Worker shared every bucket read in flight between requests. A read belongs to the request that began it and is cancelled when that request ends first, so a later request waiting on it was never answered. Reads in flight are now shared only within a request, the search's early reads are kept to their end (`waitUntil`), and the corpus load is held to the same rule.

**When it can be delivered.** Any day, between two fill days: an app deploy (`npm run deploy`). Nothing the fill, the index or the plan's remaining steps run is changed in a way that matters to them: `src/lib/core/search.ts` and `search-files.ts` are read by `--index` only for the best hundred answers it keeps for a word too common to list, whose order the new rules change; delivered before the fill's last day, step 12 writes them in the new order, at no extra cost. No live page needs a repair; `scripts/corpus-plan-full.txt` is not changed.

**After the deploy, a check** (three requests, and the front page in a browser):

```
curl -s "https://cultifolio.com/api/search?q=hens%20and%20chicks&shape=2&n=10" | findstr /c:"Sempervivum"
curl -s "https://cultifolio.com/api/search?q=rose&shape=2&n=3"
```

The first finds Sempervivum tectorum; the second's first three hits are roses (Rosa), not Rosenbergiodendron. Then open `https://cultifolio.com/?q=echeveria` in a new tab: it says "30 of 259 matches" (or near it), not "Nothing in the reference matches".

### Round eighty: the app's pages and the phone (agent U)

**What changes.** The app's pages only: Back from a species page to an opened catalogue row returns to the row or tile you left (it ran to the end of the list and kept loading rows); the plant page's card no longer covers its photograph strip, and its photograph fills its box on a phone; Compare, `/privacy` and `/frost` offline open the app's "No connection" page; the top bar's "‹" counts a browser Forward; notices sit at the window's foot on a desktop; the month table's row names stay put; and smaller layout and wording faults. The service worker's install now fetches only what the pages that work offline use: 146 requests where it was 170, about 550 kB compressed where it was about 900 kB (2.1 MB to 1.3 MB as files), with no share image, large icons, maps or WOFF fallbacks (each is kept the first time a page asks for it). The 12 pages it fetches from the Worker are unchanged.

**What you run.** Nothing of its own: it reaches the site with the next `npm run deploy` (section 3). It changes no dossier, no corpus file and nothing the plan's steps run (`scripts/build-dossiers.ts`, `src/lib/dossier/`, `scripts/corpus-step.mjs` and the plan files are untouched), so it can be delivered between two fill days, or mid-step, and the fill carries on where it stopped.

**What good looks like.** The build prints `offline-files: the service worker caches N build files at install` (138 on this round's code). If it prints `offline-files: no client manifest or no server build to hand the list to; the service worker caches the whole build` instead, the site still works offline, and each new device fetches the whole build again, as before this round: say so in the next round's notes. After the deploy, a device's next page loads the new worker; nothing is asked of you.
### Round eighty-one: the app's pages and the phone (agent U)

**What changes.** The app's pages and its service worker only. With one species in the compare tray, a species picked on the compare page joins it (the tray's species first) instead of replacing it. On a phone the tray's pill steps aside while the add form, the batch form or select mode shows its pinned bar, and the toast stands above the pill. Offline, a species page read by a link inside the app opens again by its address (a reload, Back after the installed app was closed, Safari reopening its tabs): the "No connection" page opens it from the copy of its data the device holds, once. "Share card" on a page left open across a deploy says, in words, that a newer version is out and offers a reload, instead of the browser's message with a file's address. In landscape the menu is no taller than the screen and scrolls itself; the top bar is padded by the notch's safe area. Back closes the photo viewer, the menu and the Record form and stays on the page. A HEIC photograph that cannot be read is named, with the way forward. Under a finger, at every width, Follow, the search boxes, "Show all", the photograph's credit, a plant's number chip and Compare's names take 44 px. A failed photograph's placeholder fills its frame. The plant log's "×" are named by their lines, the search results by their species, and the batch form's species field by "Species"; on a desktop the add form puts focus in the species field. `/about/how` says the species pages read by a link are kept too, until the app next updates itself.

**What you run.** Nothing of its own: it reaches the site with the next `npm run deploy` (section 3), any day, between two fill days or mid-step. It changes no dossier, no corpus file and nothing the plan's steps run (`scripts/build-dossiers.ts`, `src/lib/dossier/`, `scripts/corpus-step.mjs`, `scripts/export-corpus*.ts` and the plan files are untouched), so the fill carries on where it stopped.

**What good looks like.** After the deploy, on a phone: put one species in the compare tray and open "Add a plant": the Add button is uncovered and the pill is gone until you leave the form. Open a species page by a link, turn on flight mode and reload it: the page opens, not "No connection". Open a plant's photograph and press Back: the viewer closes and the plant stays. The share card's words need a page of this round's code left open across a later deploy, so they are first seen after the next one: a page left open across this deploy still runs round eighty's code and can still print the browser's message once.

**The WebKit walk, after the deploy** (the owner's walk runs it in (e) 4, after the upload). From the project's folder: `node <path>\webkit-walk.mjs --budget 260` (the file is handed over with this round; about ten minutes). The walk now counts the service worker's own install, about 93 requests that no page sees, which the reviewer's copy left out when the worker installed after its second step; so a cold run is about 240 requests to the site, and at the old 200 its last steps are skipped, each saying so. Send back its console lines and `webkit-walk-<date>\webkit-walk.json` with its PNGs. Each step prints `ok` or `FAILED`; these say round eighty-one's fixes in words: A10 "Back closed the viewer", C03 "the species page read by links opened offline", A16 "two side by side" and "Add uncovered", A17 "menu fits" and "Back closed the menu". A verdict in capitals ("LEFT THE PLANT", "NOT KEPT", "ADD COVERED", "MENU RUNS OFF THE SCREEN") is a fault to report, or the deploy not yet live. The notch (round eighty-one's P7) cannot be seen in headless WebKit: if an iPhone is at hand, turn it on its side on any page and check that the ✳ menu button and "+" are clear of the notch and the rounded corners.

### Round eighty-two: the device and the grower's record (agent D)

**What changes.** The app only, on the grower's device. A Replace from a backup now holds a Web Lock (`cultifolio-replace`) from its staging to the end of its switch: a second tab opened during the switch waits, says "A replacement from a backup is being copied in another tab of this browser", and opens on the finished copy, and the switch replaces the log in one write and deletes only the photographs the file does not hold, so two tabs copying at once (a browser without Web Locks) lose nothing either. One backup reminder at a time, none over an empty collection, and a Replace (or a Merge into an empty device) counts as a backup: the backup page says "last today, restored from a file". A batch's start is its log's first line; Today says "First cuttings struck" for cuttings. The frost bar under the top bar shows only a night within 72 hours of the forecast, or one below the floor of a space of the grower's, dated, and red only at or below freezing. The Undo toast lifts clear of a form's buttons, and the field being filled is brought above the add form's pinned bar when a phone's keyboard opens under it. Sync sends a refused change again a day later, not at every run, and "Waiting to send" is one count. Pixels nothing names are swept after a load and a Merge, sync or not; the snapshot after a Merge that parks is written.

**What you run.** Nothing of its own: it reaches the site with the next `npm run deploy` (section 3), any day, between two fill days or mid-step. It changes no dossier, no corpus file and nothing the plan's steps run (`scripts/build-dossiers.ts`, `src/lib/dossier/`, `scripts/corpus-step.mjs`, `scripts/export-corpus*.ts` and the plan files are untouched), so the fill carries on where it stopped. A device's collection is read as before (no new version of the database; the fold's rules number is unchanged).

**What good looks like.** After the deploy: with a few photographed plants, take a backup, start "Replace this device with the file" and open the app in a second tab while it runs: the second tab says it waits and then shows every photograph. On /backup after the Replace: "Take a backup · last today, restored from a file". With no plants, neither My plants nor Backup asks for a backup. A cold night above freezing a week out is not a bar on every page.

**In WebKit and Firefox.** `tests/e2e/r82d-replace-tabs.spec.ts` and `tests/e2e/r82d-record.spec.ts` run in both, as every spec does (PW_BROWSERS=webkit,firefox); they wait for the very line they read, count distinct photograph files, and block the service worker.
### Round eighty-two: the app's pages (agent U)

**What changes.** The app's pages, and two rules the index also reads. On a species page without GBIF's records, why they were not asked is said once, under the name card, and the cultivation, climate, map and related sections say "not checked" and point to it. A page whose papers are not asked has no Papers section or tab; its record of sources says why. The catalogue's climate chip is "No climate", with its "not checked" count on a line of its own, and the line under the chips counts none, not checked and pending apart. "Most grown" is "Popular genera", on the chip, its line and /about/how. The close-up habitat map names the page's native regions, with a scale bar and a light graticule. The section row marks the section a tab or an address went to, and a heading lands just under the row. Compare shows "+N" after two regions and says what each of its two rain totals is. The world map's caption says when a page has no native range, and why; the range's line says the regions are Kew's level-3 units, some under historical names. Running text on a desktop is 15 px. On a phone the welcome's first sentence says the app is a species reference and a record of your plants, and "See the example collection" is a 44 px button. A habitat climate read from fewer than 12 records or fewer than 5 grid cells is marked "from few records" on its figures and in its climate section, with the two counts, and shown as read. A photograph whose source names no author says "author not stated", on the page and on a tile, never the licence alone. Compare's photographs that fail no longer throw "TypeError: n is not a function". The lead photograph is the cultivated set's first where there is one, and never an upright photograph where one that is not is there.

**What reaches the index.** Two of these are read by `--index` as well as by the pages: the lead photograph (`heroOf`, which picks each tile's thumbnail) and a CC0 tile's credit ("CC0, author not stated", `tileCreditOf`). They change no dossier and no step of the plan; delivered before the fill's last day (about 2026-10-26), step 12's `--index` writes the index with them and the plan's upload carries it. Delivered later, the pages apply both at once (a tile whose index credit is a licence alone already reads "CC0, author not stated"), and the tiles' thumbnails follow at the next `--index`.

**What you run.** Nothing of its own: the next `npm run deploy` (section 3), any day, between two fill days or mid-step. It changes no file under `static/s/`, no dossier, and nothing the fill runs.

**What good looks like.** After the deploy: `/species/echeveria-alpina` says "GBIF's records not checked." once, under the name, and has no Papers tab; the front page's chips read "No climate" with "920 not checked" under its count; `/compare?s=echeveria-agavoides,echeveria-affinis` says under "Rain" that its figure is the twelve monthly medians added and the one above is the median of the cells' own yearly totals; `/species/albuca-longifolia`'s world map reads "No native range: WCVP publishes no distribution for this name"; `/species/peperomia-graveolens` (4 records) reads "from few records" beside "Habitat figures". The new spec `tests/e2e/r82u-pages.spec.ts` has not run in WebKit or Firefox here: predeploy runs it there.

### Round eighty: common names from Wikidata

**Your decision.** The 2,327 pages without a GBIF key had no common name: GBIF's vernacular names are read by the page's GBIF key, and they have none. They now take English names from their own Wikidata item, the one round seventy-nine's route took by Kew's IPNI or POWO identifier: its "taxon common name" statements (P1843) in English. `en` and every regional English (`en-gb`, `en-us`, `en-ca` and the others) are read as English; no other language is read. Refused, and listed with why in each page's record: a statement Wikidata ranks deprecated, a name with a letter outside the Latin script, the scientific name or one of Kew's names for it, a genus named on its own, and a scientific name the reference holds as another species. The rest go through the same common-name rule as GBIF's names (comma lists, pooled spellings, no generic noun as the headline, another genus set back). The headline is the name more references give (each reference naming a source outside Wikimedia counted once, Wikidata itself as one; "imported from English Wikipedia" or Wikispecies counts nothing), then a statement ranked preferred, then the alphabet. The page says under the name "English names from Wikidata, item Q…, read <day> (CC0)", and "not checked", with why, where Wikidata did not answer or no one item was taken.

**What it gives (measured 2026-10-21 on all 2,327, live).** 1,868 have one item; 250 of those items hold English names; 249 pages take at least one (Artocarpus mariannensis's only name, "artocarpus", is refused as a genus) and 243 show one; the other 6 take only ARKive's "Cactus", which is searched but never shown. 1,619 items hold no English name the rule takes, and 459 pages have no item (447 none, 12 two items), each saying why. Examples: Allium porrum "Garden leek", Blechnum spicant "Deer fern; Hard fern", Hesperocyparis macrocarpa "Monterey cypress", Sanguisorba minor "Small burnet; Salad burnet", Monotropa hypopitys "Yellow Bird's-nest; Pinesap", Cylindropuntia bigelovii "Teddy bear cholla", Picea albertiana "Interior spruce; Western white spruce". Most names come from the USDA PLANTS database through Wikidata (163 of 332 statements), then the IUCN Red List (27), ARKive (15) and iNaturalist (11); 27 have no reference, and 19 only "imported from" Wikispecies or English Wikipedia.

**When it runs.** During this round's fill, typed alone between two fill days after the deploy, as "Round eighty: the owner's walk" (b) 2 says (`npm run dossier -- --fill wikidata-names`), and not as the plan below, whose upload would go up in the middle of the fill; the plan is for a corpus whose full plan has finished. In either case after round seventy-nine's build and its upload, once round eighty's code is on the PC and **its Worker is live** (round seventy-nine's Worker would show the names but say on `/about/how` that every common name is GBIF's). The fill is small: it reads every dossier once, asks Wikidata's query service two hundred items a query (about 10 queries, about 15 seconds; 12.8 s here), paced with Wikimedia's other sites, and writes each page without a GBIF key; then the index, 10 to 30 minutes at 48,368 pages.

```
node scripts/predeploy.mjs --tier=app
node scripts/corpus-ready.mjs && npm run deploy
node scripts/corpus-step.mjs --plan scripts/corpus-plan-r80-names.txt
```

The plan is a backup, `npm run dossier -- --fill wikidata-names`, a review stop, the upload of what changed (about 2,327 dossiers and the index's products that hold names, a few minutes) and the live check. Good output from the fill:

```
  48360 pages read: 2327 without a GBIF key; 1868 Wikidata items asked in 10 queries (15 s).
  249 pages given English names from Wikidata (243 of them now show one; the others only a generic noun, which is searched and not shown); 1619 whose item holds none the rule takes; 459 with no item taken, each saying why; 2327 dossiers written:
    Allium porrum [k296308]: Garden leek (Q21870138: garden leek)
    …
```

(the counts move a little as Wikidata is edited). A line "… pages not checked: Wikidata did not answer" makes the step stop with "a source did not answer": those pages are left as they were, and the same command an hour later takes them up. A second run writes nothing that has not changed. Later builds keep the names without the fill: the builder reads them from the item it already reads for such a page (no extra request).

**Offered, not done: the same for pages with a GBIF key.** Of round seventy-seven's 8,947 keyed pages, 4,861 have no English name from GBIF, and 4,771 of those have a Wikidata item; by the same rule, 105 would gain names and 69 would show one (the other 36 take only ARKive's "Cactus", not shown). 29 of those 69 would be ARKive's "Pitcher plant" for Nepenthes species, a name of the genus, and a few others are of that kind too ("Stone plant", "Cone plant", "Bottle tree", Spanish "Biznaguita" for three Mammillaria); the rest are good (Eucalyptus camaldulensis "River redgum", Larrea tridentata "Creosote bush", Clivia miniata "Bush lily", Claytonia perfoliata "Miner's lettuce"). It is behind a flag, off unless you add it: `npm run dossier -- --fill wikidata-names --keyed`, after every build or `--names` run that rewrites those pages' names (the `--names` step and an offline re-derivation keep Wikidata's rows, a fresh build does not). If you turn it on, `/about/how`'s sentence "Pages with a GBIF key take no names from Wikidata." must be replaced (the report gives the words).
### Round eighty: the not-checked pages and the institution references

**Not before round seventy-nine's corpus is uploaded.** Nothing here changes what round seventy-nine's build writes: its code does not read the new file, and this round is delivered after its upload.

**What changes.** Of the species without a GBIF key, those that read no key under the keys of Kew's synonymy (912 of 2,327 on agent R's list; 921 of 2,336 on the list as round eighty leaves it, counts below as the file was made again at the merge) said one general sentence. Each now says why, for itself, from what GBIF's backbone holds of the names Kew's file gives it (`scripts/extra-keys-kew-none.txt`, committed; `npx tsx scripts/kew-extra-keys.ts` writes it beside `scripts/extra-keys-kew.txt`, by the same rule):

- 643 "lumped": GBIF files their names under another page here, as its synonyms or a taxon below it, so those records are that page's already. The page names and links that page, and where Kew accepts it apart from this one it says GBIF lumps what Kew splits. Example: Echinocereus canus, under Echinocereus viridiflorus.
- 210 "none": the backbone holds none of Kew's names for them.
- 46 "other-type": only names Kew files under them as of another type, or as names partly another taxon's.
- 9 "other-author": the words only by another author (Xanthoceras sorbifolium among them).
- 12 left to the general reason, named in the file's header: their list lines lost their GBIF key after `scripts/extra-keys-kew.txt` was made, and the rule now gives them keys the build's download did not ask.
- 1 "other".

No page gains records by it, and GBIF's download does not grow.

**The steps, after round seventy-nine's upload and its live check.** During this round's fill, type only `npm run dossier -- --fill kew-why`, between two fill days after the deploy ("Round eighty: the owner's walk" (b) 3): on the PC's corpus it says `920 pages … read no key; 908 changed …, 12 the general reason (not in the file)`, Xanthoceras sorbifolium's reason coming with A's repair. The plan below is for a corpus whose full plan has finished; its counts are those after A's repair (921, 909, 9 other-author). The file was made again at the merge on the list as it now is (909 lines, kinds 643, 210, 46, 9, 1); the twelve pages it leaves to the general reason are named in its header.

1. Deploy this round's Worker, as section 3 says (`node scripts/predeploy.mjs --tier=app`, then `node scripts/corpus-ready.mjs && npm run deploy`). Round seventy-nine's Worker reads the new field as nothing and shows the general sentence, so either order is safe, but the link to the other page needs this Worker.
2. `node scripts/corpus-step.mjs --plan scripts/corpus-plan-r80r.txt`. It makes a backup, runs `npm run dossier -- --fill kew-why` (seconds, offline, nothing asked of any source), then `--index`, stops for a review, uploads and checks the live site. The plan's review line says what good output is: "921 pages without a GBIF key read no key; 909 changed: 643 lumped, 210 none, 46 other-type, 9 other-author, 1 other say why for themselves …, 12 the general reason (not in the file)", about 909 dossiers differing from the backup, every one a `k` page, and the index's species count unchanged. Then `node scripts/corpus-step.mjs --plan scripts/corpus-plan-r80r.txt --go-on`.
3. Good output on the site: `/species/echinocereus-canus` says under its map "Records not checked: GBIF's backbone files this species' own names (Echinocereus canus (A.M.Powell & Weedin) D.Felix & H.Bauer; Echinocereus viridiflorus var. canus A.M.Powell & Weedin) under Echinocereus viridiflorus Engelm., a species with its own page here, …", with a line linking Echinocereus viridiflorus.

**Later builds** write the same words themselves: the build reads `scripts/extra-keys-kew-none.txt` (`--kew-no-keys <file>` names another). A second run of the fill says "0 changed". If you refresh the keys from a newer backbone (`npx tsx scripts/kew-extra-keys.ts --bulk bulk --backbone bulk\backbone\simple.txt.gz`), commit both files, then run the fill again.

**The institution references: nothing to run.** No list that is CC0, CC BY or public domain holds herbaria with coordinates of their own, so `scripts/institutions.txt` is unchanged. GBIF's GRSciColl states no licence, and Index Herbariorum (NYBG) is under NYBG's site terms, which forbid reuse without consent. BGCI's GardenSearch forbids commercial use and redistribution. Round eighty's report has two letters for you to send, asking GRSciColl and Index Herbariorum for a licence. GeoNames (CC BY 4.0) was measured: it would add 258 points at zoos, 2,059 at what it calls gardens and 3,457 at universities beyond Wikidata's. None of these is a herbarium, and many are wild records, so none is used.

### Round eighty-one: the reference's data (agent A)

**What changes.** A species page takes its care group only where Kew's own description of the species agrees (the owner's decision on review D2): the table's listing stands where Kew's lifeform says succulent or semisucculent (cactus or succulent), a geophyte, bulb, corm, tuber or caudex (bulb, tuber or caudex), an epiphyte (epiphyte), an epiphyte, lithophyte or climber (orchid), or, for the two groups that name a climate, where Kew's climate is tropical or temperate; ferns and carnivorous plants need a lifeform on file. Brocchinia and Catopsis are listed by their carnivorous species alone. The four group temperatures are gone from the code, the sheet, the labels and `/about/how`. A label's care line is printed in whole clauses, the last left off where the label is too small. A one-word name for a whole genus or family ("Cycad", "Snowdrop", "Sumac", "Pipevine", "Flameflower") and every other generic noun is searched but never shown as a species' name. Wikidata's names are said to be spelt as Wikidata spells them. A blank pre-treatment reads "not stated".

**Safe to take mid-fill, any day.** Nothing here touches `scripts/corpus-plan-full.txt`, `scripts/build-dossiers.ts` or what the fill writes. The care groups, the temperatures, the labels, the batch page and the Wikidata line are the app's, read from the dossiers already live (`distribution.kew` is on every page whose range is Kew's): they change with `npm run deploy`. The name rule (`englishNames`, `src/lib/dossier/index-entry.ts`) is read by the species page when it is served, so a page's heading changes with the deploy, and by `--index`, so the tiles, the search's names and the front page change with the next index: the one each fill day ends with, or the plan's step 12, and reach the site with the plan's own upload. No page is rebuilt.

**What good output looks like after the deploy.** `/species/senecio-vulgaris`, `/species/momordica-charantia` and `/species/ficus-carica` show no group under the name; `/species/copiapoa-cinerea` says "Grouped as a cactus or succulent, listed under the genus Copiapoa in the archetype table, and Kew describes it as “succulent subshrub”."; no page says "grown indoors is"; `/species/cycas-bougainvilleana` is headed "Pago sago" with no "Cycad" beside it. `/api/search?q=cycad` puts the cycads with fuller names before the 39 a source calls only "Cycad" at once (the search reads the list when it ranks); after the next `--index` and its upload their tiles carry no "Cycad" either, nor does Ceratozamia becerrae's, whose name is Wikidata's.

### Round eighty-one: hybrids (agent H)

**What changes, and why.** The 485 hybrids of the species list (473 such as Mentha × piperita, 12 such as × Astrolista bicarinata) were shown without their sign, as wild species, in their heading, title, tile and search, and some linked neither POWO nor IPNI (reviews W 3 and D 3). And a grower's own tiles named a hybrid "Aloe nobilis" for plants of Aloe × nobilis, and a plant filed under its genus ("Echeveria 'Perle von Nurnberg'") "Echeveria · not in the reference".

- `src/lib/core/hybrids.json` holds Kew's name, with its sign, for each of the 485, by Kew's plant_name_id (the page id without its `k`), with its Kew entry's IPNI and POWO numbers and its parents. `scripts/hybrid-names.ts` makes it from `scripts/species-list.txt` and Kew's `wcvp_names.csv`.
- **The app** (the Worker) shows a hybrid's page with the sign, says the parents Kew's file states, links its Kew entry's numbers where its record links neither, and moves an address written with an "x" (`/species/mentha-x-piperita`) to the page's own. The grower's tiles show the sign, a genus tile links the genus's row, and a plant of a named hybrid (Mentha × piperita) links its species page.
- **`--index`** writes the sign into the hybrids' index entries, so the search, the catalogue's tiles and the "your species" tiles name them so. Nothing else in the index changes; the photographs are judged with the names as before, and no dossier is written by it.
- **A rebuilt page** (section (d)'s rebuilds, and any build after) links its Kew entry's numbers by its id. No page needs rebuilding for any of this.
- **The device's database.** A species record keeps its id, which is the species' name without the sign as every hybrid page's address is. A record an older version named without the sign is read as its plants' name, and is not written again; nothing in your log changes (proved on a real backup of 300 plants made by the round-eighty app, `tests/unit/r81h-your-species.test.ts`).

**When it can be delivered.** Any day, the fill included: an app deploy (`npm run deploy`). In what the plan runs, only `--index` (step 12, and (d)'s `--index`) writes anything new, the sign on 485 entries; the fill does not read these files, and `scripts/corpus-plan-full.txt` and `corpus-step.json` are not touched. Delivered before the fill's last day, the plan's own `--index` and upload carry the sign into the index; the pages show it from the deploy on.

**After the deploy, a check** (three requests):

```
curl -sI "https://cultifolio.com/species/mentha-x-piperita" | findstr /i "location"
curl -s "https://cultifolio.com/species/mentha-piperita" | findstr /c:"hybrid-parents"
curl -s "https://cultifolio.com/species/fragaria-ananassa" | findstr /c:"hybrid-links"
```

The first prints `location: /species/mentha-piperita`; the second finds the line "A hybrid: M. aquatica × M. spicata, the parents Kew's World Checklist states for it", and the page's heading reads Mentha × piperita; the third finds "POWO and IPNI by the numbers of Kew's entry for this hybrid". After the plan's `--index` and upload, `https://cultifolio.com/api/search?q=mentha%20piperita&n=1` names "Mentha × piperita", and the `--index` lines are as before but for the corpus id.

**When the species list changes.** Make the file again, then deploy: `npx tsx scripts/hybrid-names.ts --bulk bulk` (ten seconds, no requests). `--check` says whether the file on disk is the list's and Kew's. `tests/unit/r81h-hybrids.test.ts` fails while it is not.

### Round eighty-two: operations, security and the service worker (agent O)

Every change is the app's (the Worker and the service worker) and its tests, and none is run by the fill, `--index` or section (d), except the care-group table, which `--index` reads and which changes no page. **All of it is safe to deliver mid-fill, on any day between fill days**, and reaches the site with `npm run deploy`. No page needs rebuilding.

1. **The service worker keeps less.** The build before this one is kept only while a tab that was open when this build took over is still open, and goes at the first request after the last of them has gone (it stayed until the next deploy reached the device). The species pages a device has read are capped at 200 entries (about a hundred pages and their data) and the reference's answers at 600, the oldest written going first. `src/lib/core/sw-keep.ts`, `src/service-worker.ts`.
2. **An IPv4 /24 is one network for the index and for sync** (opening, listing, pushing, single log batches and photographs), at four times one address's allowance, as an IPv6 /48 already was: 24 whole indexes per ten minutes for a /24, 2,400 sync requests and 12,000 batch and photograph requests. Past that, 429 with "too many requests from this network". The other request windows are as before.
3. **`GET /api/sync/vault` is gone** (a 405): nothing called it. The open (`POST`) answers `no-store`.
4. **Every render of `/compare` is counted** under the render bucket (1,200 per ten minutes per address, and per IPv6 /48 at four times that).
5. **The two cookies carry `Secure`** on the site, and the policy says `object-src 'none'`. HSTS is left at `max-age=31536000` without `includeSubDomains`: that would bind every subdomain of cultifolio.com to HTTPS for a year, with no way back, and only you know whether each one serves HTTPS.
6. **One line of `wrangler.jsonc` is untrue, and only you change that file.** Line 18 says unset or anything else "closes" sync; it closes sync only to vaults made after the change. Replace it with:
   `// SYNC_OPEN decides what a NEW vault is made with: exactly "1" and it syncs; unset or anything else, and it is made but every request with its token is refused with 402. Vaults made before keep syncing.`
   Nothing reads the comment; deploy it with the next deploy.

**After the deploy**, by hand (each one request):
- `curl.exe -sI https://cultifolio.com/ | findstr /i content-security-policy` names `object-src 'none'`.
- `curl.exe -s -o NUL -w "%{http_code}\n" https://cultifolio.com/api/sync/vault` prints `405`.
- In Settings, switch the units once; the browser's cookie list (F12, Application, Cookies) shows `cultifolio.units` with Secure ticked.

**In WebKit and Firefox:** `tests/e2e/r82o-worker.spec.ts` and `tests/e2e/r82o-csp.spec.ts` run in every engine with `node scripts/predeploy.mjs --tier=app` (which names every engine itself, and refuses `--browsers=` beside it; the merge). They were run here in Chromium only.

### Round seventy-seven's corpus step: the search from key files, and a species page's card files

**What changes, and why.** Until this round the search was the one thing that still read the whole species index (5.8 MB), on the first search a fresh copy of the Worker answered, and any unknown species address reached it too, through the 404's suggestions. At 50,000 species that first search took 97 MB of a copy's 128 MB. The build now writes the search's own files: `search/top.json`, sixty-four `search/<n>.json`, `search/genera.json`, `search/tables.json`, `search/blocks.json`, and the files they name under `p/`. For each beginning of a word there is a file of the species whose words begin so, holding only what the search's order reads (names, family and regions of origin), plus photograph counts and the species' entries in small blocks by position. A query reads a few small files and ranks them exactly as the whole index would. Under a manifest that names these files, nothing in the Worker reads or holds the index. A refresh that changes photographs or thumbnails rewrites none of the key files, only a few blocks.

The same step splits round seventy-six's name files (`names/`, 128 files of about 113 KB) in two: `cards/` (256 files of about 13 KB), what a species page reads, and `older/` (128 files of about 85 KB), the accepted and older names, read only for an address that is no page's and for a page reached by an older name. A species page the cache does not hold now reads card files of about 14 KB where it read name files of 113 KB, and the page carries its maps' points rather than the two maps drawn, which it draws itself. A copy of the Worker holds at most 12 MB of parsed files, where it held 24 MB, and over a crawl of 250 species pages its heap in use in Cloudflare's runtime run locally went from up to 126 MB to up to 80 MB (`docs/review-77/C.md`). Nothing is asked of any source: the step is one offline re-index, a review, the upload and the live check.

**One thing the search now says that it did not.** When every word of a query of two words or more begins the words of more than 2,000 species ("cape provinces", "a e"), or a word with a typing error does ("provinses"), or a typing error would have the search look through more than 12,000 species or put more than 2,000 in order (none of the round's 8,751 typing errors does today; a few dozen would at 50,000), the search lists nothing and the page says "Too many species match “cape provinces” to list them all. Type another letter or another word to narrow it." This is the scaling study's decision 6, which you approved in principle; the round's proof (`scripts/dev/scale/results/r77-proof.txt`) lists every query of its 69,021 that says it, on the real corpus.

**The order: deploy first, then this step.** Either order is safe, and the code makes it so:

- **Deploy first** (recommended). This round's Worker meets round seventy-six's corpus, finds no card files (`cards/`, `older/`) in its manifest, and reads that corpus through its index, pages and search alike, as every Worker did before round seventy-six (tested: `tests/unit/r77c-page-cpu.test.ts`, "a manifest of round seventy-six's layout", and `tests/unit/r77k-search-files.test.ts`, "a corpus built before"). Until the upload, a fresh copy's first request reads the whole index again, about half a second and 43 MB in node at today's size, which fits Cloudflare's 128 MB at 8,945 species; so run the step soon after the deploy, not days later.
- **Upload first.** Round seventy-six's Worker meets this round's manifest, finds no `names/` files in it, and reads the corpus through its index, as before round seventy-six; the manifest still names the postings and `short.json` it needs, and it passes by the new files. Until the deploy, it is the same half second and 43 MB.
- **Why deploy first:** the deploy's own live check (`npm run deploy` ends with `node scripts/live-check.mjs`) then runs against the corpus live now, and this step's live check, last, sees the new Worker on the new corpus, which is what stays. With the upload first, that last live check would see round seventy-six's Worker on the new corpus, a state that lasts only until the deploy.

So: `npm run deploy` as in section 3, then the steps below, then the cold-start measure in section 3. To go back after both, `npx wrangler rollback` is enough: round seventy-six's Worker reads the new corpus through its index, as above.

**Step 1.** In the project folder (in cmd `cd /d "C:\path\to\AI Work\cultifolio"`; in PowerShell `cd "C:\path\to\AI Work\cultifolio"`), type `node scripts/corpus-step.mjs`. It copies `static\s\v2` to `backups\v2-<the corpus id>`, then runs `--index` (a minute or two; the search files are most of it). Its lines include:

```
  index: 8945 species
  photograph judgement: … Commons files on 8945 pages read with the reference's names; 0 dossiers written anew
  corpus …: 8945 species in 32 buckets, 64 posting files, … search key files (… MB) → static/s/v2/p/ (… files written, …); manifest.json names it
```

**Step 2. Review.** It stops with "Review before going on". Good looks like this: "index: 8945 species"; "0 dossiers written anew"; about 13,200 search key files of about 280 MB, most of them a few kilobytes; the review line says 0 dossiers differ from the backup. On the dry run of round seventy-six's copy here (8,947 species), the corpus line said "13210 search key files (278.0 MB)" and "13662 files written, 238 already on disk under their hash, 16 of older corpora deleted"; the manifest named 690 files where it named 366: 452 added (256 `cards/`, 128 `older/`, and the search's 68: `search/top.json`, sixty-four `search/<n>.json`, `search/genera.json`, `search/tables.json` and `search/blocks.json`) and the 128 `names/` files gone, every other name the same by hash. `drops.txt` should not be there. Then `node scripts/corpus-step.mjs --go-on`.

**Step 3.** The upload and the live check run by themselves. The upload is larger than usual this once: on the dry run, 13,662 new files of 307 MB, 13,210 of them (278 MB) the search's. The bytes are about two minutes at 20 Mbit/s; the number of files makes it longer, by how much has not been timed here, so leave it running until it ends. Later refreshes upload little of them: a photograph fill of 1 per cent of species rewrote 99 of them, 0.8 MB (`scripts/dev/scale/results/r77-churn.jsonl`). Then measure the cold start (section 3, "A cold start's CPU and memory"); the first search should now read a few small files, not the index.

**The prune** (`node scripts/corpus-step.mjs --prune`) now also fetches the live manifest's search directories into `live-search\` before it makes `keep.txt`, so the key files they name are kept; if it cannot read them it stops and deletes nothing.

### Round seventy-six's corpus step: the Worker without the whole index

**What changes, and why.** Until this round every fresh copy of the Worker read the whole species index (5.8 MB) and built maps of every name from it before it answered its first page: 0.5 s and 43 MB in node, and at 50,000 species more memory than Cloudflare gives a copy (`docs/SCALE-STUDY.md`). The build now writes those maps as small files (the name files `names/`, the catalogue's row files `rows/`, `genera.json`, `featured.json` and the sitemap's files `sitemap/`), and stores in each dossier what the photograph rules made of its Commons files with every name the reference holds (`judged`). A page then reads one or two small files and its dossier; only the search still reads the index. Nothing is asked of any source: the step is one offline re-index, a review, the upload and the live check.

**The order: deploy first, then this step.** Either order is safe, and the code makes it so:

- A Worker of this round, deployed before the upload, finds a manifest without the new files and reads the live corpus as before, through its index (tested: `tests/unit/r76w-lookups.test.ts`, "the fallback").
- The Worker live now, if the upload comes first, reads the new manifest as before and passes by the new files and the new field.

So: `npm run deploy` as in section 3 (its live check runs against the live corpus), then the steps below, then the cold-start measure in section 3. To go back after both, `npx wrangler rollback` is enough: the Worker before reads the new corpus.

**Step 1.** In the project folder (in cmd `cd /d "C:\path\to\AI Work\cultifolio"`; in PowerShell `cd "C:\path\to\AI Work\cultifolio"`), type `node scripts/corpus-step.mjs`. It copies `static\s\v2` to `backups\v2-<the corpus id>`, then runs `--index` (about a minute). Its lines include:

```
  index: 8945 species
  photograph judgement: … Commons files on 8945 pages read with the reference's names; … dossiers written anew
  corpus …: 8945 species in 32 buckets, 64 posting files → static/s/v2/p/ (… files written, …); manifest.json names it
```

**Step 2. Review.** It stops with "Review before going on". Good looks like this: "index: 8945 species"; on the dry run of round seventy-two's copy here, 889 dossiers were written anew, each only gaining the judgement, and the review line said about 890 dossiers differ from the backup; the manifest names 227 more files than before (128 name files, 96 row files, the genera, the strip and one sitemap file). `drops.txt` should not be there. Then `node scripts/corpus-step.mjs --go-on`.

**Step 3.** The upload and the live check run by themselves, as in round seventy-three's step. On the dry run the upload's new or changed files were 892 dossiers and 242 products, 53 MB in all, besides the top-level index and the manifest. Then measure the cold start (section 3, "A cold start's CPU and memory"), and if you have half an hour, the memory test after it.

### Round seventy-three's corpus step, after `npm run deploy`

This round re-derives about 305 pages with the records and photographs of the other GBIF keys GBIF files their plant under, and merges two pairs of pages that are one plant. It takes about an hour: reading `occurrence.zip` once, then about 1,000 requests to GBIF's search API, made one after another. Keep the PC from sleeping while it runs; if it sleeps, run the same command again.

**What changes, and why.** GBIF files some plants' records under more than one backbone key. Myrica cerifera's page reads GBIF's key for "Myrica cerifera Bigelow" (292 records), while GBIF files the wax myrtle under Morella cerifera (L.) Small (18,590 records with coordinates). A page now also reads another key's records and photographs when, and only when, Kew's file holds that key's name and author as the page's own name or as a name of the same type (an orthographic variant, a synonym Kew marks homotypic, or an autonym of one), GBIF does not already file the key under the page's key, and the key is not another page's (or filed under one). Heterotypic synonyms, such as Lonicera pileata on Lonicera ligustrina, are not read: that is a taxonomic decision not made yet, and `extra-keys-refused.txt` lists them with "the owner's decision". `scripts/extra-keys.txt` lists every such key: 332 keys on 305 pages, made from Kew's file of 2026-06-04 and GBIF's backbone export. Each page says in its record which keys its records come from and why (`occurrences.keys`). Coryphantha macromeris joins Pelecyphora macromeris, and Rebutia fidana joins Weingartia fidaiana (`scripts/merged-pages.txt`): each kept page reads the other's key, the old name answers there as an older name, the old address and a grower's plant under the old name find the kept page, and the old dossier is deleted. The index then holds 8,945 species, two fewer, on purpose.

**Step 1. Open cmd or PowerShell in the project folder.** The quotes are needed because the folder's path has a space in it. In cmd:

```
cd /d "C:\path\to\AI Work\cultifolio"
```

In PowerShell, which has no `/d`:

```
cd "C:\path\to\AI Work\cultifolio"
```

**Step 2. Start the corpus step.**

```
node scripts/corpus-step.mjs
```

It first runs `svelte-kit sync`, then copies `static\s\v2` to `backups\v2-<the corpus id>` (`backups\v2-d60525499b8c8c20` for round seventy-two's corpus; a minute or two), then runs the steps one after another. Each step starts with a line like `=== 2026-10-17 09:12:03  step 2 of 12: dossier --list-extra-keys`.

**Whenever it stops, read its last sentence.** There are four kinds of stop:

- "a source did not answer … Run the same command again in an hour or so". Nothing is lost. Wait, then type `node scripts/corpus-step.mjs` again.
- "Review before going on: …" or "some species lost what the build before had". Read what it names, as the steps below say, then type `node scripts/corpus-step.mjs --go-on`.
- "it failed", "a dossier on disk could not be read", or "the index now holds fewer species than before". Do not go on. Open `corpus-step.log` (`notepad corpus-step.log`) and paste its last forty lines back.
- "Stopped by Ctrl-C". Type `node scripts/corpus-step.mjs` to carry on.

`node scripts/corpus-step.mjs --status` lists the steps and which are done, and changes nothing.

**Step 3. Review: the pages to re-derive.** The command stops after `--list-extra-keys`. Open the list:

```
notepad rebuild-extra.txt
```

Good looks like this: about 305 lines, each a key and a name, among them `11798439 Pelecyphora macromeris`, `7281301 Weingartia fidaiana`, `8038589 Myrica cerifera`, `8793122 Ixora coccinea` and `11869920 Eucalyptus camaldulensis`. Coryphantha macromeris and Rebutia fidana are not in it. If it holds a few dozen lines, or several thousand, stop and paste the first lines back. Otherwise go on:

```
node scripts/corpus-step.mjs --go-on
```

The re-derivation reads the download for each page's own key and asks GBIF for the other keys' records and photographs (none of the 332 is in `occurrence.zip`, which was made for the reference's own keys). Its lines read like `✓ Myrica cerifera [8038589] 49 photos, 412 open/…`.

**Step 4. Review: drops, if the re-derivation stops for them.** A rebuild that loses something the page had before writes `drops.txt` and stops.

```
notepad drops.txt
```

Good: every line names one of the pages just re-derived, and the change is the round's: a climate or a marker that moved because more records are read. Not good: a page losing all its photographs, its range or its records for no reason you can see. Paste those lines back and do not go on. If every line is expected:

```
node scripts/corpus-step.mjs --go-on
```

**Step 5. The merged pages and the check (no review).** `--prune-followed` deletes the dossiers of Coryphantha macromeris (3084426) and Rebutia fidana (7906297), and says "2 dossiers of pages merged into another deleted (3084426, 7906297)". It deletes one only when the page it joined records its key, so a re-derivation that stopped short leaves it, and says which. The second `--list-extra-keys` must say "0 pages to rebuild with their other keys"; if it names pages, the re-derivation did not finish them, and at the next review paste that line back rather than uploading.

**Step 5b. iNaturalist (no review).** `--fill inat --bulk bulk` asks iNaturalist again about some sixty pages once (Kew's names below species now read more exactly) and a few of them get new photograph sets; it takes a few minutes and says how many. Then `--fill commons-kind` reads the description of the few Commons files a new title rule would hide, so a file whose description names the species stays.

**Step 6. Review: before the upload.** After `--index` it stops with a sentence like "corpus on disk 1a2b…, was d60525499b8c8c20; 8945 species; about 370 dossiers differ from the backup …; drops.txt not there".

Good looks like this:

- 8945 species: the 8947 before, less the two merged pages. The step said so after `--prune-followed` ("2 pages merged into another left the index on purpose: 8945 species expected from here on"); any other shrink still stops it.
- The `--index` lines in `corpus-step.log` include "2 old addresses of pages merged into another answered by the kept page: coryphantha-macromeris, rebutia-fidana".
- No line in `corpus-step.log` says "could not be read".
- `drops.txt` is not there, or holds only lines you read in step 4.

Then upload:

```
node scripts/corpus-step.mjs --go-on
```

**To make the list of other keys again** (only when Kew's file or GBIF's backbone changes; it is offline and takes about five minutes): download GBIF's backbone export once, `simple.txt.gz` (466 MB) from https://hosted-datasets.gbif.org/datasets/backbone/2023-08-28/, into a folder `backbone`, then

```
npm run dossier -- --list-extra-keys --bulk bulk --backbone backbone\simple.txt.gz
```

It rewrites `scripts\extra-keys.txt`, lists the keys the rule did not take, and why, in `extra-keys-refused.txt`, and writes `rebuild-extra.txt`.

**Step 7. Upload and live check (no review).** The command does the rest:

1. It copies everything but the manifest.
2. It checks with `rclone check` that the bucket holds every file as it is on disk, and only then copies the manifest.
3. It lists the bucket's dossiers the index does not list into `bucket-unlisted.txt`. This is a report only: nothing is deleted.
4. It runs the live check, and then waits until the site serves the corpus on disk.

It ends with "the site serves corpus …, the one on disk" and "every step is done". A handful of keys in `bucket-unlisted.txt` (pages followed to another name in earlier rounds, and this round 3084426 and 7906297, the two merged pages) is expected: the site answers a key the index does not list with a 404 whatever the bucket holds. If the check fails, the manifest was not uploaded and the site still serves the corpus before; paste the end of the log back.

**Step 8. A day or more later: the prune.**

```
node scripts/corpus-step.mjs --prune
```

It reads the live manifest from the bucket, checks the site serves it, checks the bucket holds every file it names, and makes a dry run. Then it stops with a sentence like "the bucket's p/ holds 600 files; keep.txt keeps 256 (…); named by none: 344, of which 344 more than a day old would be deleted now. Every file the live manifest names is in the bucket."

Good: the kept number is between about 139 and 280, and the deleted number is what is left of the files. Each corpus uploaded since the last prune leaves about 117. If it stopped instead, saying the site serves another corpus or the bucket lacks a file, delete nothing and paste the sentence back. If it is good:

```
node scripts/corpus-step.mjs --prune --go-on
```

**To go back to the corpus before the step:**

```
rmdir /s /q static\s\v2
xcopy /e /i /q backups\v2-d60525499b8c8c20 static\s\v2
```

Then upload it with the two rclone lines under "The upload" below, and check it with `npm run live-check`.

The order of operations for a corpus refresh is always: build or fill on the PC, `npm run dossier -- --index`, the upload below (the folder is `static/s/v3` since round seventy-eight; the paths in the older rounds' sections say `v2`, as they were then). `--index` writes `static/s/v2/index.json` (the names file a rederive reads, and the Worker's fallback when the bucket holds no manifest), `static/s/v2/manifest.json`, and, under `static/s/v2/p/`, each of the build's products as a file named by the md5 of its content: the index again, the entries and the sheets of every bucket, the search's postings (64 files that say which species each short key of a word can match; `src/lib/core/postings.ts`), the short answers (`short.json`: the whole index's first hundred hits for every key of one or two letters, so a first keystroke costs a lookup; round fifty-eight) and the nine catalogues' rows. The manifest maps each product's name to its hash and so to its file; the Worker reads the manifest, takes the corpus id, the bucket count and the index from it, and reads every product of a request from the one manifest it began with. A manifest that does not name every product its counts call for is not adopted (round fifty-eight), so a half-written one leaves the corpus held before in place. The upload needs no deploy: `/api/corpus` reports the manifest's id and every reference request from a device carries it, so the Worker's own cache (the Cache API: held pages for a minute, search answers for a day, both keyed by the corpus id), each device's worker cache and the browser cache turn over on their own (the Worker re-reads the manifest within a minute). Cloudflare's edge does not keep a Worker's answers on its own; only what the Worker puts in the Cache API is kept, and the adapter puts there a public answer of status 200, 203, 204, 300 or 301 and nothing else, so no 404 and no 302 (round eighty, review C 2 and 4); among them the sitemap's index, whose address names no corpus, for five minutes, and its files under the corpus id, for a day. Dossiers (`/api/dossier/<key>`) are read from their fixed, overwritten place, not by hash, so they are answered `no-store`.

The upload: everything but the manifest, then the manifest alone, which names a corpus whose files are all there whatever order the first copy landed in:

```
npm run dossier -- --index
rclone copy static\s\v3 r2:cultifolio/s/v3 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v3\manifest.json r2:cultifolio/s/v3 --s3-no-check-bucket -P
```

A file already on disk under its hash is not written again, so the copy carries only the files whose content changed: a refresh that touched a few dossiers uploads the index (4 MB at nine thousand species), the entries and sheets buckets those species are in, and the postings (3 MB) and short answers whenever a field the search reads changed: a name, a common name, a family, an origin or an older name. The corpus id is a hash of every product's hash, so any change makes a new id. The bucket count is chosen for the corpus's size (32 up to about ten thousand species, doubling past that; `src/lib/core/bucket.ts`) and announced by `/api/corpus` as `buckets`, which every device reads before it hashes. Afterwards `npm run live-check` fails if `/api/corpus` does not say `"manifest":true`.

**Round sixty's corpus step, once, after `npm run deploy`: every English common name.** The index entry now carries every English common name a species has (`commons`, beside `common`, which stays the first), and the search and its postings read them all, so "string of pearls" finds Curio rowleyanus whichever name GBIF listed first. A Worker reads an index without `commons` as before (only the first name is searched), so the deploy goes first and the corpus follows: `npm run dossier -- --index` and the two-line upload above. No fill or rederive is needed; the names are already in each dossier. Afterwards a search for a species' second English name should find it.

**Round sixty-two's corpus step, once, after `npm run deploy`: GBIF's common names again.** The dossiers built before round sixty-two kept GBIF's vernacular names merged by spelling, with no preferred flag and no source count, so the common-name rule's second and third steps had nothing to read. `npm run dossier -- --names` asks GBIF's `vernacularNames` once per stored dossier (about nine thousand requests, paced at the build's GBIF pace), rewrites only each dossier's vernacular block and its `gbif.vernacular` record (`names fetched YYYY-MM-DD`, and `truncated` when GBIF had more than four thousand rows), then writes the index, its sheets, its products and its manifest as `--index` does. It is resumable: a dossier already carrying the mark is skipped, and if GBIF refuses it stops, says how many are left, and the same command continues. Then the two-line upload above. Keep the index from before it, and run `npx tsx scripts/audit-common-names.ts <the new index.json> --before <the old index.json> [--sample 40] [--json]` to see which species show another common name. A full build writes the mark too (`names fetched YYYY-MM-DD`), and an offline re-derivation carries it, so a later `--names` skips those dossiers. `/api/search`'s edge key is `search4` since this round, so answers kept under older readings are not served. Afterwards the live check, and the searches in `docs/review-61/corpus.md`.

A sheets bucket the Worker derives itself (no `sheets/<b>.json` in the manifest) with a dossier it cannot read is answered 503, and that isolate keeps the refusal for 30 s (Retry-After the time left). The log line `sheets: bucket <b> of corpus <c> refused; these dossiers could not be read: <key> (<slug>)` names the dossier, and the bucket stays refused until that dossier is uploaded again or rebuilt.

**Round sixty-seven's corpus step, once, after `npm run deploy`: 156 species rebuilt online, then the names.** Zip `static\s\v2` first (section 6) and keep the index from before (`Copy-Item static\s\v2\index.json $env:TEMP\index-before-r67.json`). The repair: `npm run dossier -- --keys r67-rebuild-keys.txt --grid climate --bulk bulk`.
- The list holds 156 backbone keys, one a line with the name after it. They are the species that an offline re-derivation left without a photograph (120) or with a refusal it never received (44); 8 are in both.
- `--keys` rebuilds just those, online and whatever is on disk, and keeps the rest.
- The run fails, and lists the species in `drops.txt`, when one loses every photograph or a source turns refused. Read that file before going on.

Then:
1. `npx tsx scripts/audit-common-names.ts --dossiers static\s\v2 --sample 40`. It says what this round's name rules change before the index is written: about 410 headlines and the names under about 805 titles, each by its cause, with the names it flags.
2. `npm run dossier -- --index`.
3. `npx tsx scripts/audit-common-names.ts static\s\v2\index.json --before $env:TEMP\index-before-r67.json --sample 40`. It fails on a species whose photographs dropped to none or whose climate turned refused.
4. The two-line upload above, and the live check.

The index grows by about 8% (every older name of species rank is searched, beyond the six shown), and the postings by about 7%. `/api/search`'s edge key is `search6` since this round.

On the iPhone, in airplane mode, before a deploy is called done: open a plant page never opened before (it opens from the section shell), then `/benches/x` (it lands on `/places/x` and says "Not here"). In Safari's engine the browser tests take the network away behind the service worker instead (`tests/e2e/r67h-offline.spec.ts`); this is the check on the device itself.

**Round sixty-nine's corpus step, once, after `npm run deploy`: photographs, identifiers, summaries and the older-name ranges.** The deploy alone corrects what a page shows of Commons (files that are not photographs of the species, credits, public domain, sizes, the lead): those rules act where a dossier is read. The steps below correct the files themselves. Zip `static\s\v2` first (section 6) and keep the index from before (`copy static\s\v2\index.json %TEMP%\index-before-r69.json`). Then, in order:
1. `npm run dossier -- --fill gbif-licence`: re-reads each stored GBIF photograph that is not iNaturalist's from its occurrence record and drops those whose own media item states no open licence. Resumable; if it says dossiers were left with none, `npm run dossier -- --fill gbif-open`.
2. `npm run dossier -- --prune-uncredited`: removes photographs whose credit names no author under CC BY or CC BY-SA, by the read's own rule ("Own work", "See above", "Unknown author" and the like).
3. `npm run dossier -- --fill inat-ids`, then `npm run dossier -- --fill inat`: inactive iNaturalist ids followed to their current taxon, then their photographs.
4. `npm run dossier -- --fill summaries`: drops a Wikipedia summary reached through a redirect to another title whose lead is not this species' (a genus of many species, another species), listing each one, and asks again for those an earlier run set aside, taking back the ones whose lead is this species' (a genus of one species, a crop's common name, the species in another genus). Read both lists.
5. `npm run dossier -- --list-rebuild`, then `npm run dossier -- --keys rebuild-keys.txt --grid climate --bulk bulk`: the ranges taken under older names and every dossier with exactly 50 stored synonyms, rebuilt under the new rules. Its `drops.txt` is expected to name Lantana strigocamara's native range (Kew holds it with none); read every line.
6. `npm run dossier -- --index`, `npx tsx scripts/audit-common-names.ts static\s\v2\index.json --before %TEMP%\index-before-r69.json --sample 40`, the two-line upload above, and the live check. `npx tsx scripts/audit-commons-photos.ts` lists, without changing anything, every Commons file the read now leaves out.

**Round sixty-three's corpus step, once, after `npm run deploy`: the year's rain, credits, sitemap days and common names.** Zip `static\s\v2` first (section 6). Keep the index from before (`Copy-Item static\s\v2\index.json $env:TEMP\index-before-r63.json`). Then the offline rederive (`npm run dossier -- static\s\v2\index.json --offline --grid climate --bulk bulk`, one to two hours), which writes each dossier's `climate.annualRain.p50` (the median of the cells' own yearly totals), the builder's refusal details as full clauses, and `changed` (the day the dossier's substance last changed, kept when a rebuild changes nothing). Then `npm run dossier -- --index` (a few minutes), which writes the index's `credit` (the thumbnail's licence and author for tiles) and `changed` (the sitemap's day), the sheets with the credit, and the common names read by round sixty-three's rules (a comma list split; a bare genus word the headline only when nothing fuller). `--index` writes the `changed` stamp into dossier files, so never run it from a copy of `static\s\v2` that is not the one uploaded. Then `npx tsx scripts/audit-common-names.ts static\s\v2\index.json --before $env:TEMP\index-before-r63.json --sample 40`, the two-line upload above (every dossier changes this once, so the whole corpus goes), and the live check. `/api/search`'s edge key is `search5` since this round. Before the rederive a species page still says "Rain a year (sum of monthly medians)", which is true of what it shows.

**Round sixty-three's backup version.** A backup that holds a change carrying its recorded time (`w`, written by every change this build makes) is format 3; a tab still running round sixty-two refuses it with "written by a newer Cultifolio". Sync batches are unchanged.

**Round sixty-two's database and wire versions.** The device database is version 4: a tab still running an older build is asked to let go, and reloads into the new one. A sync batch that carries a marked stamp, or parked stamps, is version 2, and a backup holding a marked stamp is version 2: a device still on round sixty-one sets such a batch aside until it updates, and refuses such a backup with a sentence. Update every device soon after the deploy.

What a corpus that cannot be read does now (round sixty): a manifest this build refuses, on an isolate that holds nothing, falls to the top-level `s/v3/index.json`; if that is missing or not a list too, every page and reference route answers 503 "The reference could not be read just now", and never the four fixture species. A refused manifest is read again after ten minutes, so a product put right under the identical manifest is taken then. An R2 error at the minute's check keeps the corpus held and asks again ten seconds later. A bucket that holds no corpus at all (a dev server's empty local bucket) is still the fixture, which `live-check` fails on; one that holds the version before's (`s/v2/manifest.json`) and none of this version's answers 503 (round seventy-eight).

A schema bump (`DOSSIER_V` in `src/lib/dossier/schema.ts`) changes the prefix (round seventy-eight's was `s/v2/` to `s/v3/`), needs the corpus written again (a rederive, `--offline` the fast one, or, as in round seventy-eight, `--rekey`), an upload to the new prefix, and a deploy, in that order (`node scripts/corpus-ready.mjs && npm run deploy`, so the bucket is checked first); the old prefix can be deleted from the bucket afterwards (`rclone purge r2:cultifolio/s/v2`), never before.

**One operator, one checkout.** The prune below, like the refresh, assumes a single person publishing from a single checkout. Two checkouts publishing to one bucket can each prune a product the other's manifest names (the live manifest is re-read before the delete, which narrows this to a refresh landing in the minutes between the re-read and the delete, but does not close it). If a second operator or machine ever publishes, agree who prunes, or stop pruning (round sixty; the second outside review, B13).

**Pruning the bucket's `p/`.** `--index` keeps the manifest before the current one as `manifest.prev.json` and deletes from `static\s\v3\p` any file neither of the two names, so the folder holds two corpora at most. The bucket keeps what was uploaded until it is told otherwise, and what it may lose is decided by the manifest it serves, not by this checkout (a prune from a second checkout, or after two refreshes in a day, could otherwise delete a file the live manifest names; round fifty-eight). A day or more after a refresh:

```
rclone copyto r2:cultifolio/s/v3/manifest.json live-manifest.json
npm run dossier -- --keep-list live-manifest.json
rclone delete r2:cultifolio/s/v3/p --exclude-from keep.txt --min-age 24h --use-server-modtime --dry-run
rclone copyto r2:cultifolio/s/v3/manifest.json live-manifest.json
npm run dossier -- --keep-list live-manifest.json
rclone delete r2:cultifolio/s/v3/p --exclude-from keep.txt --min-age 24h --use-server-modtime -P
```

`--keep-list` refuses a file the Worker would not accept as a manifest, and lists every file the live one names and every file this checkout's own `manifest.json` and `manifest.prev.json` name, so a corpus built here and uploaded since is kept too. The live manifest is read again just before the real delete, so a refresh that landed while you read the dry run is in the list. `--use-server-modtime` makes `--min-age 24h` mean "uploaded more than a day ago": without it rclone reads the age the file had on the PC, and a product built days before its upload counted as old the moment it landed (round fifty-nine; three reviews). Read the dry run's list before the real `delete`, and run the lines in one sitting. (`copyto`, not `rclone cat >`: PowerShell 5's redirect writes UTF-16.) Since round seventy-nine these lines are slow at the full list's size (rclone tries every line of keep.txt on every file: about half an hour to an hour each `delete`); `node scripts/corpus-step.mjs --prune` does the same in a minute or two, with the files to delete as a list.

**Rollback below round fifty-three is not possible on a device that has opened it.** Round fifty-three opens the vault at version 3 (the `order` store); the previous builds open version 2 and get a `VersionError` on a v3 vault. A rollback to an older build, or an older build's shell kept by the service worker, cannot open the collection on such a device until the current build is deployed again. Roll forward. The `order` store grows one row per change stored and is not pruned (about thirty megabytes at four hundred and fifty thousand changes); pruning needs a frontier every open tab agrees on, and is left for the round that needs it.

**Round fifty-seven: compatibility with earlier builds is gone.** Nobody used the app before launch, so the paths that read what earlier builds wrote were removed (docs/REVIEW-ROUND-57.md): the v2 importer, the changes-only JSON backup, `importedOn`, the free-text location, value mending, old batch names and unbound seals, a bucket request without its count. A device that had opened the app before keeps its log, folds it once under FOLD_RULES 3, and reads on; a test sync vault made by an earlier build will not open (its batches carry the old names or seals): Stop syncing on each device and create a new vault. From launch on, a format change is a migration, not a removal. The snapshot is now keyed to the fold rules rather than the build, so a deploy no longer makes every device fold its whole log; `tests/unit/fold-rules.test.ts` fails when the fold's source changes and FOLD_RULES does not, and its message says which to do.

**The one-off corpus steps of earlier rounds** follow, kept as a record; each has been run. Their upload lines are written as today's (everything but the manifest, then the manifest), not as they were run.

**Round sixteen's corpus step, once.** 2,935 photographs in 702 dossiers were published credited "unknown" under CC BY or CC BY-SA, which those licences do not allow (round sixteen, 3). The build no longer produces them; the ones on disk are removed with

```
npm run dossier -- --prune-uncredited
npm run dossier -- --index
rclone copy static\s\v2 r2:cultifolio/s/v2 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v2\manifest.json r2:cultifolio/s/v2 --s3-no-check-bucket -P
```

No API calls; a minute on the PC. 53 species are left without a photograph by it; all 53 have iNaturalist and Commons recorded as having nothing for them, so no fill can give them one until a source does (round seventeen, 13: the pass reopens a dossier's photo sources for the next fill only where a source had answered). Round seventeen's version of the pass also rewords the CC0 credits that read "unknown" to "author not stated" (1,018 photographs), so it is run once more, with `--index` and the two uploads after it. Round sixteen also adds a dev dependency (`fake-indexeddb`, for tests that run the real vault on an in-memory IndexedDB), so `npm install` once before `npm run deploy`.

**Round thirty-one's corpus step, once.** Four rules changed in the builder and take effect only when the dossiers are rederived: a record with no stated accuracy counts for the climate only as a human observation with coordinates to three decimals (round thirty, R2-11); a species with records on both sides of the equator in strength takes its envelope from the larger side alone and says so (round thirty-one, 1); the typical cell for the daily extremes is the nearest-to-median cell whose NASA POWER cell is mostly land, and the fraction is written when none is (round thirty-one, 2); and the index carries each species' older names, so the search and the picker find a species under a name it no longer has (round thirty-one, 3). The rederive is offline (the range, the records, the centre and the climate from the bulk files and the grid; no API calls), then the index, then the two uploads. Zip the current `static\s\v2` first, as section 6 says.

```
npm run dossier -- static\s\v2\index.json --offline --grid climate --bulk bulk
npm run dossier -- --index
rclone copy static\s\v2 r2:cultifolio/s/v2 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v2\manifest.json r2:cultifolio/s/v2 --s3-no-check-bucket -P
```

The rederive rereads the climate grid for every species (about nine thousand envelopes, each now sampling the grid around its typical cell), so expect it to take a while longer than the photograph pass; `report.txt` says what changed. The first two rederives with these rules (2026-09-29) found every POWER cell 100% land and no in-range cell at sea. The land sample first tested whether the grid had a cell at each point, and the file grid has one for every point in its extent; then whether the cell held figures, and CHELSA has temperatures and rain over the ocean (a probe at 30°N 40°W reads 20 °C days). Land is now the elevation layer, which the packer masks to land pixels, so a cell with no land has none: that rule is in `readCell`, so it also takes a record placed at sea out of the envelope (the source line says how many cells were left out), which had never happened before. Rederive once more with all four lines: the index carries each species' climate status and its "grows like" neighbours, and the sheets are built with it, so a rederive without `--index` and the index copy leaves the site disagreeing with itself (the first upload here did exactly that, and a reviewer caught it: round thirty-three, 6). Sanity counts afterwards: `(Select-String -Path static\s\v2\*.json -Pattern '"landFraction":0\.[0-4]' -List | Measure-Object).Count` was 89 on the rederive that went up (island and coastal species; Melocactus intortus 0.16); `-Pattern 'with records at sea'` 1,483 (a coastal species with a record a little offshore; Copiapoa cinerea lost one cell of 53, Yucca glauca none); `'"hemispheres"'` 210. A later rederive should land near these, not at zero and not at thousands for the first. After the upload, `/species/rhipsalis-baccifera` should carry the hemisphere line, `/species/melocactus-intortus` the sea-cell line under its cold floor, and a search for "haworthia attenuata" on the front page should list Haworthiopsis attenuata. No deploy is needed for the corpus; the deploy for the round's code changes goes first, since the pages that show the new fields must be live before the fields arrive.

**Round thirty-two's corpus step, once, after `npm run deploy` (round thirty-three's build rules ride with it: the typical cell within 2 °C of the median, the hemisphere split by cells poleward of 10°, the record count per cell, decimals on the raw coordinate).** GBIF's image cache stopped answering the bare address form, so every GBIF thumbnail in the corpus is written again in the occurrence form (the Worker mends a dossier's as it reads it, but the index's tile thumbnails and the sheets carry no occurrence key and need the rebuild), and a species the download has no observation photographs for drops the herbarium sheets an older build gave it. The same three commands as round thirty-one's, with `--index` this time, which is never skipped after a rederive (the front page said 5,523 with climate against a corpus of 5,521 when it was):

```
npm run dossier -- static\s\v2\index.json --offline --grid climate --bulk bulk
npm run dossier -- --index
rclone copy static\s\v2 r2:cultifolio/s/v2 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v2\manifest.json r2:cultifolio/s/v2 --s3-no-check-bucket -P
```

Before the upload: `(Select-String -Path static\s\v2\index.json -Pattern 'image/cache/fit-in/400x/https' -SimpleMatch -Quiet)` should print `False` (no bare-form thumbnail left; the first run printed `True` because 1,407 species with no coordinated record kept an old set, fixed in round thirty-three) and `(Select-String -Path static\s\v2\*.json -Pattern 'iiif.rbge.org.uk|medialib.naturalis.nl|sweetgum.nybg.org|oxalis.br.fgov.be' -List | Measure-Object).Count` should be far below its value before (herbarium hosts). After: the front page's tiles for Haworthiopsis attenuata and Acharagma aguirreana show photographs, `/species/albuca-yerburyi` has no herbarium sheet, and the live check's thumbnail check passes (`npm run live-check`).

**Round thirty-seven's corpus step, once, after `npm run deploy`: the index alone.** The sheet buckets were built before round thirty-five's sea rule and carry a sea cell's extremes raw, so plant pages and labels still printed them (round thirty-seven, R1-3). `sheetOf` reads a parsed dossier, which the rule is applied to, so rewriting the sheets is enough; no rederive, so the first of the four lines is left out:

```
npm run dossier -- --index
rclone copy static\s\v2 r2:cultifolio/s/v2 --transfers 32 --checkers 32 --exclude report.txt --exclude manifest.json --exclude manifest.prev.json --s3-no-check-bucket -P
rclone copy static\s\v2\manifest.json r2:cultifolio/s/v2 --s3-no-check-bucket -P
```

The copy uploads the 32 sheet files and the index; the dossiers are unchanged and skipped. Before the upload: `(Select-String -Path static\s\v2\sheets\*.json -Pattern '"extremesStatus":"sea"' -SimpleMatch -List | Measure-Object).Count` should be above zero (89 species have a cell under half land, spread over the buckets). After: a plant of Melocactus intortus on `/plants/<number>` says the daily extremes were read at a weather cell that is mostly sea and set aside, and its label prints no habitat night. A later full rederive writes `hemispheres.equatorial` and cuts the carried-row chains in the files themselves; until then the pages do both as they read.

## 6. If something is wrong after a deploy

Round 197 (the review hand-off's 79.2): a rollback past a storage change locks growers out of their collections, so
compare before rolling back. Every `node scripts/deploy.mjs` prints the three numbers for the build it replaced and the
build it deployed (`deploy: DB_V 5 -> 5`, from `.deploy-last.json`, written after each deploy whose live check passed).

1. **Read the deploy's three lines.** `DB_V` (the device's storage, src/lib/db/vault.ts), `FOLD_RULES` (the change log's
   rules, src/lib/core/log.ts), `BACKUP_V` (the backup file, src/lib/backup/format.ts). Without them, compare the three
   lines in the two commits (`git show <old>:src/lib/db/vault.ts | Select-String "const DB_V"` and so on).
2. **If `DB_V` rose: do not roll back. Fix forward.** A build older than the storage cannot open it: every grower who
   opened the new build sees "opened by a newer Cultifolio" and cannot reach the collection until the newer build is back.
   The collection is safe on the device; nothing is lost, it is only unreachable.
3. **If `FOLD_RULES` or `BACKUP_V` rose:** a rollback is possible but costs growers: changes made under the newer rules
   wait apart as ones this version cannot read, and a backup made by the newer build is refused. Prefer fixing forward;
   roll back only for a fault worse than that, and say so in the round's record.
4. **If none rose:** roll back. Workers → cultifolio → Deployments → roll back. HTML is cached for at most a minute and
   open pages reload on their next navigation, so a rollback is live within a minute.
5. **Never raise `DB_V` only to make open tabs reload;** the BroadcastChannel notice does that. Raise it only for a change
   of the storage's shape.

The corpus is not versioned by the deploy; a bad corpus upload is fixed by uploading the previous `static\s\v3` again
(`node scripts/corpus-step.mjs` takes a `backup` step first).

The growers' registry (the Durable Object class `Counters`, object "growers") is copied out once a UTC day to
`growers/v1/registry/<day>.json` in the bucket, and each desk act to `growers/v1/log/<time>.json` (round 197; 79.7). The
class is SQLite-backed, so Cloudflare's point-in-time recovery (30 days) can restore the object to an earlier minute: in
the Cloudflare docs, "Durable Objects, point-in-time recovery" (`ctx.storage.getBookmarkForTime` and
`onNextSessionRestoreBookmark`); no code here calls it. Never delete the class `Counters` or its migration: it holds the
growers' registry and the editor's log, not only disposable counts.
