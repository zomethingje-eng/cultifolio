# Round 169: what a stranger could abuse on the growers' server

Built in the clone on 3 December 2026, from the review hand-off's round 61 ("close what a stranger can abuse today").
Posting has been open on the live site since 2 December and no report has been posted, so nothing was lost; all of it
matters the day posting is announced. Each finding was read against the code at fb53d01 before it was taken.

## What was done, in the hand-off's order

1. **The photograph check cannot loop** (findings 61.1, 61.11; `src/lib/growers/photo.ts`). A WebP chunk's length was
   read as a signed number: F8 FF FF FF gave -8, the walk added nothing and went round for ever on a 24-byte file;
   other negative lengths sent it backward. Lengths are now read unsigned, RIFF's own length must be the file's, every
   chunk must fit the file, and every step moves forward, so the walk always ends. The growers' bucket is counted by
   its IPv6 /48 and its IPv4 /24 too (`src/lib/server/sync.ts`, `UPSTREAM` and `BY_V4_NETWORK`): it had neither, so each
   address of a block had the bucket's whole allowance.
2. **The example collection cannot post** (61.3, 61.5; rule 7). In the example the report form walks to the preview and
   says "This is the example's plant. Leave the example and write from your own." in place of "Post the report"; the
   moment and loss offers are not drawn there (and the server is not asked whether posting is open); and the client's
   post call (`sendReport`) refuses in the example tab before anything is sent, so no other door reaches the server.
3. **The desk cannot publish a withdrawn report** (61.4). Waiting is now a report waiting or held, or a live report's
   photograph; a withdrawn or taken-down report is not in it. Each desk act runs only from the states it is for:
   Accept from waiting or held; Restore from down; Take down from waiting, held or live; the photograph's acts on a
   report that has one and is not withdrawn or down; Keep on a live or held report.
4. **The desk's secret** (61.7). Only a generated editor's key opens the desk ("DESK-" and six groups of five from the
   vault key's alphabet, about 147 bits; `src/lib/growers/desk-key.ts`, made by `scripts/desk-key.ts`). A passphrase is
   refused before it is hashed, whatever the Worker's hash. At 147 bits a SHA-256 is as safe to hold as a stretched
   hash, so `EDITOR_KEY_HASH` keeps its form and posting stays open while it is set. Five wrong keys an hour from one
   address; the sixth request is refused (429) whatever it carries, the right key included, until the hour has passed
   (the hour is read across midnight UTC). Each wrong key is counted twice for the owner: the desk shows the day's count
   at its top, and the Worker counts a fault of the kind `desk` with the others (`ops:faults:<day>`). `/desk` is sent
   `noindex` (the PRIVATE pattern in `src/hooks.server.ts`, and a robots meta) and has a title.
5. **A rename is logged and can be held** (61.8). Every rename, by the rename route or by a post carrying a new name,
   goes in the desk's log with the old name and the new. A rename that reads as another accepted grower's name (NFKC,
   case folded, spaces collapsed) is held: the cards keep the old name, and the desk's Waiting shows the name asked for
   with "Accept the name" and "Keep the old one", each logged. A new grower whose first name reads as an accepted
   grower's is marked on the desk ("This name reads as another accepted grower's"); their first report waits for the
   editor anyway. Format characters (`\p{Cf}`, such as a right-to-left override or a zero-width joiner) and C1 controls
   are refused in names. `holdReason` now reads the species' name as the grower wrote it ("Written as").
6. **A flag's reason reaches the editor** (61.9). The reason (and the "other" note) is kept with the report, the last
   20, with its day, and shown on the Flagged card as text. Flagged lists a report with a flag about a person or abuse
   first.
7. **The sweep guard** (61.10). The `Counters` class's midnight sweep judges keys by prefix, and the registry's `g:` and
   `d:` and a species object's `c:` and `h:` would all have read as stale. The first call through `growers()` or
   `species()` writes `kind`; `wake`, `tick` and `sweep` do nothing in an object that holds it, and a tick there clears
   any alarm. The registry keeps its own two-day sweep.
8. **The photograph check reads what it passes** (61.11). A JPEG needs a frame header and a scan before its end
   marker, and nothing after the end marker; every segment must fit the file; fill bytes are passed. The pixel size is
   read from the JPEG's frame header or the WebP's VP8, VP8L or VP8X header, and over 1,600 px on the long edge is
   refused, the device's rule now held on the server too.
9. **Addresses from Helpful presses and flags** (61.13) are swept on the same two days as the others: the registry's
   sweep runs once a UTC day from the first post, problem, flag, Helpful press or desk key, whichever comes first.
10. **Housekeeping** (61.12). `/.well-known/security.txt` is served (the contact in SECURITY.md, `Expires` 3 December
    2027, which must be moved on before it passes; served by a route, since the build copies no folder whose name begins
    with a dot). `.dev.vars` is in `.gitignore`.

11. **Crawlers cannot loop in the browse filters** (61.11, the owner's item of 3 December, from Cloudflare's figures:
    1.74 million requests in a day, about a third from three addresses of OpenAI's GPTBot, each a `GET /browse` with a
    query; no entry in the findings). robots.txt adds `Disallow: /browse?` and, beyond the hand-off, `Disallow:
    /region/*?`, `/genus/*?` and `/family/*?`: those pages hold the same filter, sort, map and page links on their own
    path (measured live the same day: /genus/copiapoa 17 such links, /region/southern-america 17 with `?at=48`,
    `?in=8` and `?view=map`, /family/cactaceae 19), so `/browse?` alone would have left a crawler a loop on every
    region, genus and family; round 171's CPU measure saw a robot on /region/jamaica too. A
    robots rule matches path and query, so each page's own address stays open, as do the front page's
    `/?by=family&open=` and `/?by=genus&open=` (one address a family or genus, no filter links onward) and every species
    page (the sitemap names each). The four pages' filtered views are sent `noindex, nofollow` in place of `noindex,
    follow`, for crawlers that read the page and not the robots file. The robots route's comment, which said everything
    public may be crawled, now says what is kept out and why. Crawlers are not answered differently by user agent;
    round 78's caching of the list pages is not brought forward. No about page says what crawlers may read (searched:
    "crawl", "robots", "search engine"), so no sentence changes; /changes says it in a line.

## Left out, and why

- **The photograph set to down on withdraw and take-down** (61.4's last sentence). The hand-off's own text for the round
  asks only that such reports leave the queue and that Accept refuse; both are done. A withdrawn or taken-down report's
  photograph is not served by `/api/growers/photo` (it serves only a live, unhidden report's live photograph), and
  marking it down would have made Restore bring a report back without the photograph the editor had accepted. Pushed
  back.
- **Cloudflare Access in front of the desk** (61.7's alternative): not needed with a generated key and the lockout, and
  it is the owner's dashboard.
- **A fault kind in `FAULTS`** (`sync.ts`): the desk's count goes through the same `Counters.fault`, which takes any
  kind; adding `desk` to the list the vault code uses would change nothing it reads.

## The owner's, not done here

- The CPU limit (`limits.cpu_ms` in `wrangler.jsonc`).
- The HTTPS and www redirects (Always Use HTTPS; www to the apex, 301), then HSTS with `includeSubDomains` once every
  subdomain serves HTTPS, and `nosniff` on img.cultifolio.com by a transform rule.
- The open npm advisories (round 79's, `package.json` and the lock file).
- **The editor's key** (his decision of 3 December: "Set a new one"). His passphrase of 2 December no longer opens the
  desk once this round is live. Posting stays open meanwhile and nothing waits on the desk. He runs, on his own screen:

  ```
  npx tsx scripts/desk-key.ts
  npx wrangler secret put EDITOR_KEY_HASH
  ```

  The first prints a key (into his password manager) and its hash; the second asks for the value (the hash). Nothing is
  written to disk and the key is never seen here.

## Rule 5: the sentences changed (/about/how)

- Before: "A photograph is drawn again on the device, 1600 px on its long edge at most, so nothing of where it was taken
  goes with it, and the server refuses one that carries any metadata block."
  After: "... so nothing of where it was taken goes with it. The server reads the file through to its end and refuses
  one that carries any metadata block, one with anything after the picture, and one over 1600 px on its long edge."
- Before: "... and any words with a web address, an email address or a phone number, whoever wrote them."
  After: "... whoever wrote them, the species' name as the grower wrote it included."
- New (#names): "A grower may change the name they sign with. Every change is in the editor's log with the old name and
  the new. A new name that reads as another accepted grower's (the same letters, whatever their case or form) waits for
  the editor, and the cards keep the old one until then. A name may not hold an invisible character."
- New (#example-no-post): "Nothing can be posted from the example collection: its plants and their records are made
  up, so a report from them would be no one's. Its report form goes as far as the preview and says so in place of Post;
  it offers no report at a moment; and the app's post call refuses there, so nothing is sent."
- Before: "'Report a problem' sends a reason to the editor." (untrue: the server checked it and threw it away)
  After: "'Report a problem' sends a reason to the editor, who sees it on the report: the last 20 are kept with it, and
  those about a person or abusive are read first."
- Before: "`cultifolio.desk`: ... the passphrase that opens the desk". After: "... the key that opens the desk".
- "Addresses are counted for these limits as for sync's, and kept as long": unchanged words, true now (item 9).
- **Waits on the owner:** "The two cookies, sent over HTTPS only" is untrue while plain HTTP answers 200 (61.6). It is
  not changed; it becomes true when he turns the redirect on.

## Calls made for the owner

- The lockout counts by address and refuses the right key too inside the hour: otherwise a guesser learns nothing from
  the sixth answer, but neither does the lockout stop anything. The e2e server, which sends every engine's request from
  one address, raises the figure with a Worker variable (`DESK_FAILS_PER_HOUR`, as `GROWERS_PER_ADDRESS` is).
- The growers' bucket counted by /24 as well as /48 (the finding asked for both).
- A first name that copies an accepted grower's is marked, not held: the first report waits for the editor already.
- Twenty flag reasons kept a report, as the finding proposed.

## Tests

- `tests/unit/r169a-growers-guards.test.ts` (19): the exact 24-byte WebP, with its RIFF length true and not, refused in
  under 50 ms; a backward length; a chunk past the file with EXIF behind it; VP8, VP8L and VP8X sizes, 1,601 px
  refused; a JPEG's end marker before any scan, a scan with no frame header, bytes after the end, a segment past the
  file, 2,400 px refused; a withdrawn report out of Waiting and Accept refused; Restore only from down; a sixth wrong key
  refused whatever it is, another address and the next hour not, across midnight; both through the route (403s, then
  429, a fault each); a passphrase whose hash is the secret refused; a rename logged, one to another accepted grower's
  name in full-width letters held, then refused; a post's new name logged; a new grower's copied name marked; format
  characters refused; flags' reasons kept (20) and ordered; a flag and a Helpful press sweeping with no post between;
  a registry and a species object keeping every row through a tick with no alarm left; the growers' network windows; a
  web address in the species' name held. FAILED on fb53d01.
- `tests/unit/r169d-crawlers.test.ts`: robots.txt read through its route, each address matched as RFC 9309 matches
  (the longest rule wins, Allow on a tie): /browse?in=4, ?view=map, a region's `?at=48`, a genus's `?in=1`, a family's
  sorted page, the CSV and /api/ kept out; /browse, /region, each region, genus and family page, the front page's family
  and genus lists, a species page and the sitemap open. FAILED on fb53d01.
- `tests/unit/r169b-example-post.test.ts`: the post call refuses in the example tab and sends nothing.
- `tests/e2e/r169c-example-desk.spec.ts`: from the example collection, three plants' pages ask no moment and no loss and
  ask the server nothing; the Copiapoa's report form reaches the preview with the example's line and no Post; nothing
  is posted. `/desk` has its title and `x-robots-tag: noindex`; security.txt is served; a filtered or mapped view of /browse, a region, a genus and a family is sent
  `noindex, nofollow`, and each page's own address no robots meta. `r87c` 6 moved (`noindex, nofollow`).
- Moved: `tests/unit/r139a-reports.test.ts` and `r140a-growers-server.test.ts` (their photographs given a frame header,
  a true RIFF length and a key frame's header, as real files have; the editor's key in the generated form);
  `server-r60.test.ts` (the growers' bucket among those a /48 stops); `tests/e2e/helpers/editor.ts` and
  `r140b-desk.spec.ts` (the e2e editor's key in the generated form, "not the editor's key").
