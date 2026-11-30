# Round 140: the server, and what waits and what appears (GROWERS rounds 34 and 35)

The growers' hand-off, its rounds 34 and 35, built in the clone on 29 November 2026. Posting stays closed on the live
site: the server refuses every post until the editor's secret is set on the Worker, and the owner sets it only after
round 143 puts the about pages' words and the posting terms on the site. No reader sees anything of this round.

## Done

- **On what is bound, nothing new** (the hand-off's call 13): the `Counters` class gains two entry points, `growers` and
  `species` (`src/lib/server/growers-do.ts`), and STORE holds the documents. `wrangler.jsonc` is unchanged: no binding,
  no class, no migration. The object named "growers" holds the growers (the token's hash, the name, the first day, the
  state, photographs trusted, Recognised), each report's index (its grower, species, state, the photograph's state, the
  reason, its flags), the drafts, the desk's log and the limits' counts; an object per species, "species:<page key>",
  holds that species' live reports as its page will draw them and their Helpful counts, so the page reads one object.
  Durable Objects take one request at a time, so two posts to one species in the same second cannot cross.
- **A grower's key** (`src/lib/growers/key.ts`): the vault key's shape, made from its own random symbols, derived under
  its own salt (`cultifolio-grower-v1`): a token the server checks and an id ("g" and 26 symbols) made from the token. It is
  kept in the collection's record (the setting `grower`, with the name signed with), so it syncs sealed and is in the
  backup. The server keeps the id and a hash of the token; no vault id is stored for a grower, nor the reverse.
- **A post** (`/api/growers/post`, `src/lib/server/growers.ts`): the token and its id; the document against round 139's
  allow-list and limits, refused naming the field; the species by the index (the key, else the exact name or a synonym
  one page alone holds); the photograph by its first bytes, 1.5 MB at most, refused with any metadata block; the name, 2
  to 40 characters, at the first post. The words are kept as text. A post of a draft the grower already has replaces
  that report and keeps its address, the earlier text a revision.
- **The rules** (35 b): a grower with no accepted report waits; an accepted grower's report or change is live at once;
  words holding a web address, an email address or a phone number are held whoever wrote them; a photograph waits unless
  the editor trusts the grower's; a held grower's new reports wait again; a blocked grower's token is refused, and what is
  live stays unless taken down. The author sees their own with its state and any reason (`/api/growers/mine`). A
  withdrawn or taken-down report's address says which, with the reason (410), never as if nothing had been there.
- **Flags** (35 c, `/api/growers/flag`): the six reasons, "other" with 60 characters; three from growers with an
  accepted report hide a report until the editor looks; any number from others reach the desk and hide nothing.
- **Helpful's server** (round 40's, `/api/growers/helpful`): once per reader's id, pressed again taken back, never on
  one's own report, counted exactly in the species' object; a hidden report keeps its count. The press itself comes with
  round 143.
- **The limits** (34 d, `caps.ts`): ten reports posted or changed a grower a day; five new growers an address a day, the
  network four times that, as new vaults; 50,000 reports in all; 60 Helpful marks and 10 flags an address a day. A refusal
  says which limit and that it lifts at midnight UTC; the counts are swept after two days. A `growers` request window
  besides, as sync's.
- **The editor's desk** (35 d, `/desk`, `/api/growers/desk`): opened with the editor's passphrase, asked once and kept on
  that device (`cultifolio.desk`), compared on the Worker with `EDITOR_KEY_HASH`, the SHA-256 the owner sets there. With
  none set, posting is closed and the desk with it, and a post is refused with words saying reports are not being taken
  yet (`/api/growers/open` says so). Waiting (first reports, photographs, held reports) with Accept and Take down… (the six
  reasons); Flagged with Keep and Take down…; Growers found by name, to hold, block, trust photographs, mark Recognised and
  undo each; the Log. Accepting a first report accepts the grower. Settings shows the desk's link and Today "N waiting at
  the desk" only on a device holding the passphrase. A waiting photograph is shown to the editor behind the passphrase.
- **A report's card in words** (`src/lib/growers/card.ts`): the title by rule (the species, how raised, the setting, how
  long held), the facts line, the medium, the cause, the chips, the words cut at a sentence end; used by the desk now
  and the species page in round 141.
- /about/how names `/api/growers` (none taken yet) and `cultifolio.desk`; /about/formats the grower's key, its salt and
  the `grower` setting record. Round 141 writes the rest of /about/how's account.

## For the owner, when round 143 is live (not now)

Set the editor's secret on the Worker. In PowerShell, in the project folder: it asks for the passphrase without showing
it, sends only its SHA-256 to Cloudflare as the secret `EDITOR_KEY_HASH`, and keeps nothing:

```powershell
$p = Read-Host "The editor's passphrase" -AsSecureString; $s = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p)); (-join ([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($s)) | ForEach-Object { $_.ToString('x2') })) | npx wrangler secret put EDITOR_KEY_HASH; Remove-Variable s, p
```

Then open /desk on your own device and type the passphrase once.

## Calls made, said so they can be reversed

- **The secret is the passphrase's hash,** so the Worker never holds the passphrase itself.
- **The reads are not cached** (`no-store`): a report accepted or taken down shows at once; each is one object read.
- **A flag from a grower counts only with their token,** sent by their device; a reader without one is "anyone else".
- **50,000 reports in all** as the ceiling, a figure to raise when it is near.

## Tests

- r140a (unit, 13): with no secret, "not yet"; a wrong token, a field outside the list, an unknown species, an over-long
  text, a photograph with metadata, one that is not one, a first post with no name: each refused with its reason; a
  first report waits and its author sees it; Accept: live, the next live at once, the grower's count redrawn on every
  card; a web address held, a year span and a pot size not; a photograph waits until trusted; a change keeps the
  address and the earlier text, a withdrawal says withdrawn; held and blocked growers; three accepted growers' flags hide,
  thirty others' do not; the flags' limit at its edge; two posts in the same instant both listed; ten a day and five new
  growers an address, at the edge; the desk without, with a wrong and with the passphrase, every act logged with its
  reason; the grower's key is not the sync key, and nothing stored holds a vault id or the token. FAILED on ab59c84.
- r140b (browser): on the running Worker with the e2e server's own secret: a first report waits and the species shows
  nothing; the desk refuses a wrong passphrase, opens with the right one, Accept makes it live, the log says so, and the
  desk opens again without asking. FAILED on ab59c84.
- Moved: the fold rules' hash (the setting's `key` and `name`); r62w excuses the grower's salt as the vault's; the e2e
  server starts with the test editor's hash (playwright.config.ts).

## Gate and deploy

With round 138's: see docs/REVIEW-ROUND-138.md, "Gate and deploy".
