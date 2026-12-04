# Round 192: the common dandelion, matched by hand

Built on track B on 4 December 2026 (on main 8ad255b), from the review hand-off's finding 67.8 and the owner's decision of 4 December
2026 ("Dandelion (67.8): yes", through the coordinator): give Kew's Taraxacum sect. Taraxacum page GBIF's Taraxacum
officinale key as a logged hand correction, listed on /about/corrections and said on the page; rule 3, a hand match, so
said where it shows. REVIEW put the finding to the owner and did not make it; round 176 left it with him.

## What was found

Kew's World Checklist accepts the common dandelion as Taraxacum sect. Taraxacum F.H.Wigg. (k2916959), a name at a rank
GBIF's backbone does not hold. The rule that gives a page without a GBIF key the keys of the names Kew's file holds as
its plant (round seventy-nine, `extra-keys.ts`) read none for it: scripts/extra-keys-kew-none.txt says "other-type" (the
usages Kew holds as this plant are of another type: Chondrilla taraxacum, Crepis taraxacum, Leontodon officinalis,
Leontodon taraxacum and its varieties), with "other-author" (GBIF's Taraxacum officinale Weber, 8121923, doubtful) and
autonyms beside it. So the page said "GBIF's records not asked", with no map, no habitat climate and no photograph,
for a plant with 1,398 cultivated observations on iNaturalist and 592,124 records under GBIF's Taraxacum officinale Weber
ex F.H.Wigg. (key 5394163, accepted; GBIF's API, 4 December 2026).

## What was done

1. **A third kind of hand-list entry, `keys`** (`corrections/hand-list.json`, `src/lib/core/hand-list.ts`): a page
   without a GBIF key, named by its slug and id, given one key by hand: the key, GBIF's name and status, the keys GBIF
   files under it that are left out record by record, the reason and the day. Checked as the other kinds are
   (`checkHandEntry`): an entry that does not hold is refused, never guessed at. It is the list's one kind that adds a
   match, so it is the owner's decision and says so wherever it shows; the list's other kinds still never add a name or a
   photograph.
2. **The dandelion's entry**: /species/taraxacum-sect-taraxacum (k2916959) reads 5394163, Taraxacum officinale Weber ex
   F.H.Wigg., ACCEPTED; day 2026-12-04; the reason names the finding and the owner's decision.
3. **What is left out** (rule 3): GBIF files 17 names under 5394163 (15 synonyms, 2 taxa below; GBIF's API). Five of
   them are names the repo's own record shows Kew holds as this plant (the usages extra-keys-kew-none.txt reads to
   k2916959: Chondrilla taraxacum 5700866, Crepis taraxacum 5394165, Leontodon officinalis 4253295, Leontodon taraxacum
   L. 8019272 and its var. vulgare Benth. 8053998): read. The other twelve were first left out, this track having no
   reading of Kew's file (it is in the project's bulk folder; POWO's API refused with a 403). The coordinator read them
   in Kew's file of 2026-06-04 (bulk/wcvp_names.csv, before the gate): ten are filed under 2916959, this plant, and are
   read too, by round seventy-nine's rule, which leaves out record by record only a name Kew holds as another plant:
   Taraxacum dens-leonis Desf. 5394164 and its subsp. officinale 9597125 (GBIF cites the basionym's author as Lyons, Kew
   as F.H.Wigg.; the same name and publishing author), T. officinale subsp. dens-leonis 6082486, subsp. vulgare Schinz &
   R.Keller 8559407 (Kew: Invalid), var. angustifolium Gray 12341308, T. palustre var. vulgare 5696569, Leontodon
   vulgaris Lam. 7677880 (Kew: Illegitimate; Kew's Leontodon vulgaris Kitt. is another plant, 3075076, and not GBIF's
   name here), T. taraxacum (L.) H.Karst. 11341168 (Invalid), T. vulgare Schrank 5394167 (Illegitimate) and its var.
   dens-leonis 12376617. Kew's status says how a name was published, not which plant it is, so an invalid or
   illegitimate name Kew files under this plant is read as the five are. Two are left out, as `except`, and the page says
   how many records that left out: T. officinale var. parvula Wall. ex Hook.f. 8658527 (Kew holds var. parvulum (DC.)
   Hook.f. under 3060117) and Leontodon taraxacum var. palustre Benth. 11074626 (Kew's var. palustris Benth., under
   3060570): spellings Kew files under other plants. The records under the key itself, nearly all of them, are read.
4. **The build reads it** (`scripts/build-dossiers.ts`): the hand list's keys join the keys Kew's synonymy gives (how
   "hand"), so a build reads the key's records and photographs as any other key's, from GBIF's search (the download holds
   no 5394163), and the page is built again whenever its keys differ from what it holds (`needsKewRebuild`, as before).
   Every build prints the entry (rule 6). The dossier's key carries `hand: true`; the record's words are "matched by hand,
   not by the rule: <reason> (the hand list, <day>)" (`extraWhy`).
5. **The page says it** (rule 3): above the records line, "The records and photographs are read under GBIF's key
   5394163 (Taraxacum officinale Weber ex F.H.Wigg.), matched to this page by hand, not by the rule, on the hand list",
   linking /about/corrections#hand-keys; the Evidence fold's Other GBIF keys line gives the same words with the reason.
6. **/about/corrections** lists GBIF keys matched by hand, each with its page, key, GBIF's name, the count left out, the
   reason and the day; the hand list's lead says a key given by hand is the owner's decision.
7. **/about/how** (rule 5): #keys-hand, folded, under GBIF keys; the visible words are unchanged at 7,239.
8. **/changes**: round 192's entry.

Left as they were: 67.8's second half (an English name from Wikidata's label or Wikipedia's title where no source gives
one, then the top 1,000 by hand) is not in the owner's decision and is not done; the dandelion's English names come
from where every keyless page's do.

## Tests

- `tests/unit/r192a-hand-key.test.ts`: the entry and its checks; the build's reading and the words; the schema's `hand`;
  what is left out (the two Kew holds as other plants; the fifteen it holds as this one, and the key, read); /about/corrections, /about/how and the page's line; the plan's
  stop (handed over outside the repo) and its checks against the build's lines as printed. On 8ad255b each part FAILED (see its header).
- `tests/e2e/r192b-hand-key.spec.ts`: /about/corrections lists the entry in the served HTML; a page given a hand key (put
  into Copiapoa cinerea's data on a visit) says so above its records and in Other GBIF keys. On 8ad255b both FAILED.

## Pages

One page is built again by a plan of one page, `corpus-plan-r192.txt` with its list `rebuild-r192.txt` (k2916959),
handed to the coordinator outside the repo (as a plan of the day is: run once, not committed) and run with `node
scripts\corpus-step.mjs --plan <its path>`, for the coordinator to run after round 192 is deployed and a day's daily run has stopped: the backup, the
build with `--grid climate --bulk bulk` (online for its one page; with `--bulk` it scans the download and Kew's files,
about an hour holding the lock, and runs Kew's names, the stage-2 sources and Kew's published for the page), a stop that
always stops to read the page (one key, `hand`, records over 0, a climate), the index, the photographs' copy (`img
--asked-once --served-only`), the upload and the live check. Until it runs the page reads as before: /changes and
/about/how say what the page reads once it has run.

## The gate (on main 8ad255b)

svelte-check 0 errors in 2,155 files; the unit tests 7,025 passed (from PowerShell); the whole Chromium suite (desktop,
phone, files) 1,284 passed, 7 flaky, 2 failed under the whole run's load, neither in a file this round touches (r60 15
and r61w's 200% pills, a timeout), each 3 of 3 alone with no retry; r192b in Chromium, WebKit and phone-WebKit three
times each with no retry, 12 of 12. The smoke gate waits for the coordinator's slot. r85q counts tests that read code
as text: the build's log line is `handKeysLine` in hand-list.ts and the build's reading of the key is tested through
`extraOccurrences`, so r192a reads no code.
