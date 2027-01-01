/**
 * Offline corpus build. Runs on your PC against the real upstreams, writes one
 * JSON per species to ./static/s/v<N>/<key>.json, and (optionally) uploads to R2.
 *
 *   npx tsx scripts/build-dossiers.ts names.txt                 # one name per line (or "<backbone key> <name>" to build by key)
 *   npx tsx scripts/build-dossiers.ts static/s/v1/index.json --rederive --grid climate --bulk bulk
 *                                                                # a previous corpus's index as the list: every species in it, by key
 *   npx tsx scripts/build-dossiers.ts names.txt --grid climate  # with habitat climate from the packed grid
 *   npx tsx scripts/build-dossiers.ts names.txt --force         # rebuild species that already have a clean dossier (by default they are kept)
 *   npx tsx scripts/build-dossiers.ts names.txt --skip inat     # leave a source out of this run (marked skipped; a later run or fill asks it)
 *                                                                # Literature is off (round seventy-eight, the owner's decision 2): no build asks
 *                                                                # OpenAlex, and --fill openalex says so and stops; a later round fills the papers
 *                                                                # from OpenAlex's snapshot.
 *   npx tsx scripts/build-dossiers.ts --fill inat               # photographs only, the same way: iNaturalist asks for about 1 a second and 10,000
 *                                                                # a day, and throttled this fill at about 5,500; a long run leaves photos out (--skip
 *                                                                # inat) and fills them daily. Round eighty: ids not yet checked are checked first
 *                                                                # (thirty a request), and the observation searches ask several taxa a request
 *                                                                # (src/lib/dossier/inat-batch.ts), one request every 2 s; a run of 429s is waited out.
 *   npx tsx scripts/build-dossiers.ts --fill inat --cultivated  # the cultivated set alone (round seventy-eight). Every
 *                                                                # run of a UTC day together asks iNaturalist at most 4,000 times (--inat-budget <n>),
 *                                                                # counted in cache/day-budget/; at the allowance it stops, exit 3, and the same command
 *                                                                # the next day goes on from where it stopped (each dossier is written as it is filled).
 *   npx tsx scripts/build-dossiers.ts --fill inat --wild --inat-open bulk/inat-wild.jsonl
 *                                                                # the wild set alone, from iNaturalist's open data (round seventy-nine; written by
 *                                                                # scripts/inat-open-load.ts), for every dossier with an iNaturalist taxon, in one
 *                                                                # pass: no request to iNaturalist. With --inat-open (or --bulk <dir> holding
 *                                                                # inat-wild.jsonl), --fill inat and the build read the wild set from the file wherever
 *                                                                # it holds the taxon and ask iNaturalist only for the rest; --no-inat-open does not.
 *                                                                # Round eighty: --fill inat (not --wild, not --cultivated) also asks the API, once, for
 *                                                                # the 24 most-voted wild observations of each page whose wild set the open data gave
 *                                                                # and whose taxon it holds more than 24 of (the open data's 24 are the newest: it
 *                                                                # holds no votes), under the same day's budget; a set of 24 or fewer is the whole set.
 *   npx tsx scripts/build-dossiers.ts static/s/v2/index.json --offline --grid climate --bulk bulk
 *                                                                # a re-derivation that asks no upstream: the backbone's name block is carried from the
 *                                                                # previous build too, so the run is the files and the grid, an hour rather than a day. The
 *                                                                # one exception is the occurrence search for species the download left to the API path
 *                                                                # (bulk/api-path.txt): a dossier keeps only open records, so those are fetched again.
 *   npx tsx scripts/build-dossiers.ts --keys keys.txt --grid climate --bulk bulk
 *                                                                # the species of a list rebuilt online by backbone key (one key a line, a name after it
 *                                                                # optional), whatever is on disk; the rest kept. The run fails, and lists them in
 *                                                                # drops.txt, when a species lost what the build before had (photographs, an
 *                                                                # identifier, the summary or the range) or a source turned refused or nothing.
 *   npx tsx scripts/build-dossiers.ts names.txt --rederive     # rebuild range, records, centre and climate under the current rules (bulk files
 *                                                                # and the local grid; only the backbone is asked), carrying photos, summary,
 *                                                                # identifiers and literature from each species' previous build. About a second a species.
 *
 * Literature is off (round seventy-eight): OPENALEX_KEY is read by nothing.
 *
 * A species whose dossier is on disk and clean (no refusals, climate settled)
 * is kept, so a run that dies is restarted with the same command and picks
 * up where it was; one with refusals is rebuilt (--only-refused, the old
 * name for this, still works). The index is regenerated from every dossier
 * on disk at the end, so a run over five names never shrinks a corpus of
 * thousands to five.
 *   npx tsx scripts/build-dossiers.ts names.txt --bulk bulk     # distributions and occurrences from the files in bulk/ (see bulk-fetch.ts); the APIs only for the rest
 *   npx tsx scripts/build-dossiers.ts names.txt --upload        # also `wrangler r2 object put`
 *   npx tsx scripts/build-dossiers.ts --index                   # only rewrite the index from the dossiers on disk (after deleting or hand-editing files);
 *                                                                # lists dossiers under names the backbone holds as synonyms in not-accepted.txt
 *   npx tsx scripts/build-dossiers.ts not-accepted.txt --grid climate --bulk bulk --force --skip inat,openalex
 *                                                                # rebuilds those by key: each is followed to its accepted species (a new file)
 *   npx tsx scripts/build-dossiers.ts --prune-followed          # then deletes the old synonym-name files that an accepted page says it was followed from
 *   npx tsx scripts/build-dossiers.ts --prune-uncredited        # drops every published photograph under CC BY or CC BY-SA that names no author
 *                                                                # ("unknown", "Wikimedia Commons", "iNaturalist user", and Commons' "Own work",
 *                                                                # "See above", "Unknown author", a bare "(talk)" or an address); no API calls; then --index
 *   npx tsx scripts/build-dossiers.ts --fill gbif --bulk bulk    # photographs from the download's multimedia.txt into every dossier on disk; no API calls
 *   npx tsx scripts/build-dossiers.ts --fill gbif-open          # photographs for every dossier that has none, from GBIF's records under an open licence (one API call each)
 *   npx tsx scripts/build-dossiers.ts --fill commons            # photographs for every dossier that has fewer than six, from Wikimedia Commons' category for the species (one API call each)
 *   npx tsx scripts/build-dossiers.ts --fill gbif-licence       # every stored GBIF photograph not on iNaturalist's hosts read again from its occurrence record (one call a
 *                                                                # record); one whose media item states no open licence of its own is dropped; resumable; then the index
 *   npx tsx scripts/build-dossiers.ts --fill inat-restore backups/v3-<corpus>
 *                                                                # round eighty: the iNaturalist ids a build that skipped iNaturalist dropped, given
 *                                                                # back from the corpus before it, unchecked, for --fill inat to check; offline
 *   npx tsx scripts/build-dossiers.ts --fill inat-ids           # every stored iNaturalist id checked with iNaturalist (thirty a call); an inactive one followed to its
 *                                                                # current taxon only when that taxon's name is the species' or a same-type name (GBIF asked for
 *                                                                # those) held by no other species, and every follow of an earlier run read again so; a taxon
 *                                                                # refused loses its id, link and photographs and the name is searched without it; an id with no
 *                                                                # single successor dropped to be asked by name; photograph sets opened for the next --fill inat
 *   npx tsx scripts/build-dossiers.ts --fill wikidata           # every Wikidata item that does not carry its species' own GBIF key (read fifty a call), and every
 *                                                                # item refused by the label rule, proved again (IPNI first; GBIF for the rest): an item that stands
 *                                                                # says how; one refused, replaced or newly found is left as it is and listed in rebuild-wd.txt for --keys
 *   npx tsx scripts/build-dossiers.ts --fill wikidata-names     # English common names for every page without a GBIF key, from its own Wikidata item (P1843),
 *                                                                # two hundred items a query; --keyed also for keyed pages with no English name from GBIF; then the index
 *   npx tsx scripts/build-dossiers.ts --fill older-names --bulk bulk [--ask] [--dry-run]
 *                                                                # round 427: for a page with no English name, those GBIF holds under its Kew name or
 *                                                                # a homotypic one (bulk/older-names/, made and asked by scripts/older-names.ts, or here
 *                                                                # with --ask); each says the name it was given under; no index (--index after)
 *   npx tsx scripts/build-dossiers.ts --fill summaries          # every stored summary under another title proved again, or dropped; those set aside asked again
 *                                                                # (a record that names its proof, or a title set aside, is settled and not asked: add --again after a rule changes)
 *   npx tsx scripts/build-dossiers.ts --fill gbif-basis         # every stored GBIF photograph not on iNaturalist's hosts read again from its record; one not from a
 *                                                                # human observation (a herbarium scan, a drawing, a micrograph) is dropped; resumable; then the index
 *   npx tsx scripts/build-dossiers.ts --fill range-source --bulk bulk # a range Kew gives through a synonym row says whose entry it is; offline; then the index
 *   npx tsx scripts/build-dossiers.ts --fill kew-links          # every stored IPNI and POWO link set to Kew's number for the name and author; resumable; then the index
 *   npx tsx scripts/build-dossiers.ts --fill credits             # every stored iNaturalist and Commons photograph's credit read again and stamped with the
 *                                                                # day (round eighty-five); changed credits corrected, closed or missing files dropped
 *   npx tsx scripts/build-dossiers.ts --fill flowering-gbif --bulk bulk [--dry-run]
 *                                                                # round ninety-two: every page's flowering by month from GBIF's download of
 *                                                                # iNaturalist's research-grade observations (bulk/flowering.zip), under the page's
 *                                                                # GBIF keys; compared with the API's counts (bulk/flowering-compare.tsv); offline
 *                                                                # (--fill flowering, iNaturalist's API a page at a time, asks nothing since)
 *   npx tsx scripts/build-dossiers.ts --fill elsewhere           # round eighty-seven (stage 2): the other registers' identifiers each page's own
 *                                                                # Wikidata item holds (src/lib/dossier/elsewhere.ts), fifty items a request; resumable
 *   npx tsx scripts/build-dossiers.ts --fill kew-published --bulk bulk
 *                                                                # round eighty-seven (stage 2): where each page's name was published and a hybrid's
 *                                                                # parents, as Kew's file gives them for its entry; offline (the walk with --bulk runs it)
 *   npx tsx scripts/build-dossiers.ts --fill bhl                 # round eighty-seven (stage 2): BHL's page for each citation --fill kew-published
 *                                                                # wrote, by BHL's OpenURL resolver, taken only where it answers one page for exactly
 *                                                                # that volume, page and year; one a second, 4,000 a UTC day; resumable
 *   npx tsx scripts/build-dossiers.ts --fill ecoregions --offline --bulk bulk --grid climate [--keys <file>]
 *                                                                # round 283: round 277's ecoregion tally on the pages on disk, each page derived as the
 *                                                                # dry run derives it (nothing sent, no cache written) and only `climate.ecoregions`
 *                                                                # written, where the derived climate's cells, records and typical cell are the page's;
 *                                                                # every other page left as it is, counted by why. No index: --index after
 *   npx tsx scripts/build-dossiers.ts --fill notes-left-out --offline --bulk bulk --grid climate [--keys <file>]
 *                                                                # round 349 (D165): the records whose notes say the plant was planted or tended
 *                                                                # (<bulk>/notes-left-out-<download key>.tsv) taken off the pages on disk, each page
 *                                                                # derived as round 283's fill derives it; written only where the derivation without
 *                                                                # the file is the page's: records, marker, climate, figures and the clause, or the
 *                                                                # clause alone where no record is taken. No index: --index after
 *   npx tsx scripts/build-dossiers.ts --fill summary-leads [--dry-run]
 *                                                                # every stored Wikipedia summary read again as the article's opening paragraph, with
 *                                                                # its revision read in the same request, twenty titles a request (round eighty-six; its
 *                                                                # round-eighty-five name, --fill summary-revisions, runs it too); --dry-run prints each
 *                                                                # summary that would change and why (brackets, parentheticals, other) and writes nothing
 *   npx tsx scripts/build-dossiers.ts --fill sample --bulk bulk [--dry-run]
 *                                                                # round 344: occurrences.sample, the keys a page read from the download whose records
 *                                                                # there exceed 2,000, with the download's count; offline, no cache; no index (--index after)
 *   npx tsx scripts/build-dossiers.ts --fill cultigens --bulk bulk [--dry-run]
 *   npx tsx scripts/build-dossiers.ts --fill wild-extinct --bulk bulk [--dry-run]
 *                                                                # round eighty-six (review D's D1): every page Kew lists only as a cultigen says so and
 *                                                                # reads no habitat climate; offline, from wcvp_names.csv
 *   npx tsx scripts/build-dossiers.ts --fill seagrass [--dry-run]
 *                                                                # round 436: no habitat climate on a seagrass (src/lib/core/seagrass.ts), nor what is worked
 *                                                                # out from one; offline, opens those pages alone; no index (--index after)
 *   npx tsx scripts/build-dossiers.ts --fill gbif-media-day --bulk bulk [--dry-run]
 *                                                                # round eighty-six (review D's D5): the GBIF photographs' rows the offline walk wrote
 *                                                                # from the download's files say that download's day, so their credits do; offline
 *   npx tsx scripts/build-dossiers.ts --fill kew-names --bulk bulk # Kew's names for every page (name.kew), its citation as Kew's row for the number it
 *                                                                # links (name.cited), common names that are scientific names dropped; offline; then the index
 *   npx tsx scripts/build-dossiers.ts --fill names-rule [--dry-run]
 *                                                                # round 308: every page file holding a common name, in any language, that holds
 *                                                                # a word on the names rule's list (src/lib/core/names-rule.ts) loses that row, its
 *                                                                # source's record counting how many; only those files are written; offline; no
 *                                                                # index (--index after, as the corpus plan does); --dry-run counts and writes nothing
 *   npx tsx scripts/build-dossiers.ts --fill sources --bulk bulk  # round eighty-seven (stage 2): Kew's predicted extinction risk, CITES Appendix status,
 *                                                                # ChromoDB's chromosome counts and the WFO Plant List's reading of the name for every
 *                                                                # page, from the files in bulk/ (src/lib/dossier/sources-fill.ts); offline; one line a
 *                                                                # source says the file, its date, its rows and the matches. The walk reads them too.
 *   npx tsx scripts/build-dossiers.ts --fill commons-kind       # Commons' categories for every stored Commons photograph, fifty files a request, kept with it; then the index
 *   npx tsx scripts/build-dossiers.ts --list-rebuild            # rebuild-keys.txt: the species to rebuild with --keys (ranges under an older name; 50 synonyms stored)
 *   npx tsx scripts/build-dossiers.ts --list-rebuild --bulk bulk # and, from Kew's files, the species whose Kew entry was another author's name or is held under
 *                                                                # another spelling of the epithet (round seventy)
 *   npx tsx scripts/build-dossiers.ts --list-extra-keys         # rebuild-extra.txt: the pages whose stored records do not come from the other GBIF keys
 *                                                                # scripts/extra-keys.txt lists for them (round seventy-three), for --keys
 *   npx tsx scripts/build-dossiers.ts --list-extra-keys --bulk bulk --backbone backbone/simple.txt.gz
 *                                                                # first writes scripts/extra-keys.txt afresh from Kew's file and GBIF's backbone export
 *                                                                # (offline; extra-keys-refused.txt lists the keys the rule did not take, and why)
 *   npx tsx scripts/build-dossiers.ts --list-default-points      # scripts/default-points.txt (round eighty): a dataset's default coordinates, read from the
 *                                                                # dossiers on disk, and rebuild-default-points.txt, the pages holding one, for --keys; offline
 *   npx tsx scripts/build-dossiers.ts --list-range-shapes        # rebuild-shapes.txt (round eighty): every page with an open in-range record outside every
 *                                                                # native region's shape (scripts/tdwg3-shapes.json), for --keys … --offline; offline
 *   npx tsx scripts/build-dossiers.ts --list-no-reason           # rebuild-no-reason.txt (round eighty-two): every page with a row not ok and no reason
 *   npx tsx scripts/build-dossiers.ts --list-kew-inat            # rebuild-kew-inat.txt (round eighty-six, B6): every page without a GBIF key whose
 *                                                                # iNaturalist taxon was refused only by Kew's rank word, said page by page; offline
 *   npx tsx scripts/build-dossiers.ts --list-renamed             # rebuild-renamed.txt (round eighty-five): every page Kew's name heads where GBIF names
 *                                                                # its key otherwise, not yet built by Kew's name, for --keys online
 *   npx tsx scripts/build-dossiers.ts --list-renamed --again     # round eighty-six (review D's D11): every such page, those built by Kew's name already too,
 *                                                                # so the build takes Kew's name's own Wikidata item (--keys, online)
 *   npx tsx scripts/build-dossiers.ts --list-r83-repair <copy or none> <shapes before>
 *                                                                # rebuild-r83c.txt (round eighty-three): every page whose records the October 2026
 *                                                                # repair took out that the regions' shapes or the default points now keep; offline
 *   npx tsx scripts/build-dossiers.ts --walk --offline --grid climate --bulk bulk
 *                                                                # round 279: --offline sends nothing (offline fails closed): a species the
 *                                                                # download leaves to GBIF's API, with no answer kept, and a NASA POWER cell
 *                                                                # not cached are said as not read offline and counted; --offline-ask=power,gbif
 *                                                                # (either or both) lets a build that writes ask them; never a dry run
 *                                                                # the walk (round eighty-four): --list-walk, then those pages derived as --keys derives
 *                                                                # them; the same command resumes a walk that stopped
 *   npx tsx scripts/build-dossiers.ts --list-walk                # rebuild-walk.txt (round eighty-four): every page, for one offline re-derivation of the
 *                                                                # whole corpus (--keys rebuild-walk.txt --offline --grid climate --bulk bulk); written
 *                                                                # again after a stop, it lists only the pages not derived since the walk began
 *                                                                # (walk.json); --again begins a new walk
 *   npx tsx scripts/build-dossiers.ts --check-ranges             # check-ranges.txt (round eighty-four): after the walk, before the upload, every page whose
 *                                                                # typical cell lies outside its native regions or whose records were not tested by
 *                                                                # this round's shapes rule, and the review's five cases said one by one; exit 2 if any
 *   npx tsx scripts/build-dossiers.ts --fill inat-owner [--dry-run]  # round 399: an iNaturalist taxon two pages hold stays with the page whose name
 *                                                                # it is; the other loses the link and its photographs (offline; run --index after).
 *   npx tsx scripts/build-dossiers.ts --fill inat-empty --bulk <dir> [--monthly] [--dry-run]  # round 461: the pages that show no photograph, looked for
 *                                                                # again on iNaturalist; --monthly does nothing within 28 days of the last (run --index after).
 *   npx tsx scripts/build-dossiers.ts --fill summary-owners      # round eighty-seven: every summary that is another plant's article (the rule
 *                                                                # --check-summaries reads) taken off, its record saying whose; offline; then the index.
 *                                                                # Every build does it for the pages it wrote, and --fill summaries for every page
 *   npx tsx scripts/build-dossiers.ts --check-summaries          # check-summaries.txt (round eighty-seven): offline, every page whose Wikipedia summary is
 *                                                                # not under its name, an older name or its item's article, each said why; those
 *                                                                # quoting another plant's article → rebuild-summaries.txt, exit 2; "not checked" where
 *                                                                # reading a proof needs Wikidata and Wikipedia (--fill summaries asks them): those
 *                                                                # → check-summaries-unchecked.txt, and, with no fault, exit 4 (a review stop)
 *   npx tsx scripts/build-dossiers.ts --list-derived             # derived-dataset.csv (round eighty-seven): the in-range records that came through GBIF's
 *                                                                # search API, by datasetKey, for a GBIF derived dataset; offline
 *   npx tsx scripts/build-dossiers.ts --list-summaries-left      # rebuild-summaries-left.txt (round eighty-seven): the summaries --fill summary-leads left
 *                                                                # for --fill summaries (not read as the opening paragraph), for --keys online; offline
 *   npx tsx scripts/build-dossiers.ts --list-offline             # rebuild-offline.txt (round eighty-seven's review, S2): every page whose range source an
 *                                                                # offline build did not ask, its range carried from the build before or not, read from
 *                                                                # the dossiers on disk (a walk stopped and resumed included), for --keys online; offline
 *   npx tsx scripts/build-dossiers.ts --dry-run --offline --bulk bulk [--grid climate] [--keys <file>] [--shapes-before <file>]
 *                                                                # round eighty-six: every page (or the --keys list) derived again offline as the walk
 *                                                                # derives it, and NOTHING written (no dossier, index, cache or walk.json): for each page,
 *                                                                # what this code's range rule changes against the dossier on disk, records admitted and
 *                                                                # dropped by reason, native regions, and with --grid climates gained and lost and
 *                                                                # typical spots moved; the pages that change → dry-run-records.txt (no --grid) or
 *                                                                # dry-run-ranges.txt (--grid). --shapes-before names round eighty-five's shapes file,
 *                                                                # so the records' reasons before are read by it too (else by this one)
 *   npx tsx scripts/build-dossiers.ts --index-ready              # exit 0 when the index on disk is the one the dossiers and code on disk would write
 *                                                                # (round eighty-four): the upload asks it first
 * Every listing stops, writing nothing, at a dossier it cannot read, and names it (round eighty-four, B11).
 *   npx tsx scripts/build-dossiers.ts --list-wikidata-retry      # rebuild-wd-retry.txt (round eighty): every page Wikidata did not answer at its build, and
 *                                                                # every page with a Kew id whose item a label refused, for --keys; offline
 *   npx tsx scripts/build-dossiers.ts --fill genus               # "About the genus": one Wikipedia lead per genus in the index, to s/v<N>/g/<slug>.json;
 *                                                                # since round eighty-six the opening paragraph with its revision and the day read
 *                                                                # (review D's D7); --force reads every genus again
 *   npx tsx scripts/build-dossiers.ts --names                   # GBIF's vernacular names asked afresh for every dossier on disk (one paced call
 *                                                                # each, about 9,000), only each dossier's vernacular block rewritten, so the
 *                                                                # common-name rule has GBIF's preferred flags and source counts; resumable (a
 *                                                                # dossier done says "names fetched" and is skipped); then the index is rebuilt
 *   npx tsx scripts/build-dossiers.ts --fixtures                # synthetic dossiers for dev
 *
 * This script is the only builder: no Worker route builds a dossier (round sixty-nine; triage-68 M10), and it exists
 * so you see every dossier before anyone else does.
 */
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, readdirSync, unlinkSync, rmSync, renameSync, createReadStream } from 'node:fs';
import { createGunzip, gzipSync, gunzipSync } from 'node:zlib';
import { createInterface } from 'node:readline';
import { loadKewNames, kewFileDay } from './kew-names-load';
import { signEntries } from '../src/lib/core/hybrids';
import { rdOf, rdFaults } from '../src/lib/dossier/read-day';
import { fillWikidataNames } from '../src/lib/dossier/wikidata-names';
import { fillOlderNames, olderNamesLine, carryOlderNames } from '../src/lib/dossier/older-names';
import { olderSources } from './older-names';
import { fillKewNames, KewNamesIndex } from '../src/lib/dossier/kew-names';
import { fillNamesRule, namesRuleLine, leftOutOnPage } from '../src/lib/dossier/names-left-out';
import { slurName } from '../src/lib/core/names-rule';
import { execSync, spawn } from 'node:child_process';
import { sameNameAuthor, withoutInitials } from '../src/lib/dossier/authors';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { defaultPoints, formatDefaultPoints, parseDefaultPoints, pointKey, MIN_SPECIES, MIN_UNDATED } from '../src/lib/dossier/default-points';
import { repairList, changedRegions, type RepairPage } from '../src/lib/dossier/repair-r83';
import { regionTester, outsideShapes, SHAPES_FILE, SHAPE_BUFFER_DEG, RANGE_RULE, ADMISSIONS, type RegionTester, type ShapesFile } from '../src/lib/dossier/tdwg-shapes';
import { listingStore, readEach, unreadSentence, type ListingStore } from '../src/lib/dossier/listing-store';
import { walkList, checkPage, caseLine, reasonWords, NAMED_CASES, cellTester, type CheckPage } from '../src/lib/dossier/range-check';
import { POLICY_BEFORE, POLICIES } from '../src/lib/dossier/admission-policy';
import { pageChange, changeLine, tallyInto, DryRunTotals, type DryPage, type RangeTally, type PageChange } from '../src/lib/dossier/range-dry-run';
import { carriesCore } from '../src/lib/dossier/carry-core';
import { offlinePages, offlineWhy, type OfflinePage } from '../src/lib/dossier/offline-list';
import { buildDossier, rangeTest, regionsOf, sharedOf, NETWORK_EXTRAS, photosFromMedia, mergeGbifPhotos, gbifPhotosFromFile, withoutGivenMedia, commonsEnough, type SkippableSource } from '../src/lib/dossier/build';
import { commonsRecordOf } from '../src/lib/dossier/commons-record';
import { mendGbifThumb, mendCommonsThumb } from '../src/lib/dossier/md5';
import { heroOf, isSpecimenMedia } from '../src/lib/dossier/dedupe';
import { shownPhotos, heldNamesOf, kindNamesOf, sharedPhotos, markShared, judgePhotos, type HeldNames } from '../src/lib/dossier/photo-kind';
import { fillCommonsKindAll } from '../src/lib/dossier/commons-fill';
import { uncreditedPhoto } from '../src/lib/dossier/photo-credit';
import { HAND, handName, handHidden, handLead, handExtraKeys, handKeysLine } from '../src/lib/core/hand-list';
import { hemispheresDisagree } from '../src/lib/core/hemisphere';
import { recordsOf, wikiOf, keptNames, englishNames, indexNames, generaOf, olderNamesOf, kewOlderOf, homonymEntries, mergedNamesOf, oneWordNames, sharedHeadlines, pooledSpellings, searchedAsEnglish, recordLowOf, lowSpotOf, habitatYearOf, kindOf, firstSeen, firstsOf, type VernacularName, type HomonymRecord } from '../src/lib/dossier/index-entry';
import { isPartSea } from '../src/lib/core/extremes';
import { isHigh } from '../src/lib/core/rain-note';
import * as gbif from '../src/lib/dossier/sources/gbif';
import { LITERATURE_OFF, titleLiterature } from '../src/lib/dossier/sources/openalex';
import * as inat from '../src/lib/dossier/sources/inat';
import * as wm from '../src/lib/dossier/sources/wikimedia';
import { genusOf, slugify } from '../src/lib/core/names';
import { parseMostGrown, openingGenera } from '../src/lib/ui/ref/most-grown-rule';
import { InfraNames, backboneRow, type BackboneRow } from '../src/lib/dossier/infra-names';
import { gbifView, kewHeadingOf, renamedLines, formerHeadings } from '../src/lib/dossier/kew-heading';
import { stampRead, stampNew, applyCredits, readObservations, readFiles, observationOf, type CreditCounts, type CreditObs, type CreditFile } from '../src/lib/dossier/photo-read';
import { readLeadsAll, revisionWanted, summariesLeft, type RevisionCounts, type RevisionPage } from '../src/lib/dossier/revision-fill';
import { checkSummaryTitles, summaryCheckWords, faultLines, FAULTS_FILE as SUMMARY_FAULTS, UNCHECKED_FILE, UNCHECKED_EXIT, ReferenceNames, takeOffAnotherPlants, type SummaryPage } from '../src/lib/dossier/summary-check';
import { derivedTally, derivedCsv, derivedWords } from '../src/lib/dossier/derived-dataset';
import { LEAD_TITLES } from '../src/lib/dossier/sources/wikipedia';
import type { GrownRule } from '../src/lib/dossier/catalogue';
import { keptSpotOf } from '../src/lib/climate/kept-spot';
import { makeFetcher, restingFetcher, fixtureFetcher, isThrottle, gbifTaxonomyAsked, type JsonFetcher } from '../src/lib/dossier/fetch';
import { dayCached, type DayStore } from '../src/lib/dossier/day-cache';
import { dayBudget, INAT_DAY_BUDGET } from '../src/lib/dossier/day-budget';
import { writeAtomic, setWriteLedger, ledgerHeld } from './write-atomic';
import { figuresOf, compareFigures, heldParts, lostParts, lostWords, ledgerKeys, movesWords, movesText, FIGURES_FILE, MOVES_FILE, LEDGER_FILE, HELD_FILE, type Figures } from './index-moves';
import { writeProduct, checkProducts, productsSentence } from './product-files';
import { writeExamplesFixture } from './about-examples';
import { loadKewInfra } from './kew-infra-load';
import { inatKewFill, kewReading, type InatKewDossier } from '../src/lib/dossier/inat-kew-fill';
import { inatBatched, wildGroups, CULTIVATED_BATCH } from '../src/lib/dossier/inat-batch';
import { restoreInatIds } from '../src/lib/dossier/inat-restore';
import { mendInatPhotos } from '../src/lib/dossier/inat-urls';
import { openWildStore, heldWild, wildToAsk, mostVotedToAsk, OPEN_WILD_RULE, MOST_VOTED_RULE, WILD_PER_TAXON, type OpenWildStore } from '../src/lib/dossier/inat-open';
import type { KewInfra } from '../src/lib/dossier/kew-infra';
import { dossierPath, DOSSIER_V, parseDossier, setAsideExtremes, Dossier as DossierSchema } from '../src/lib/dossier/schema';
import * as vb from 'valibot';
import { sheetOf, type Sheet } from '../src/lib/dossier/sheet';
import { bucketOf } from '../src/lib/core/bucket';
import { buildProducts } from '../src/lib/dossier/products';
import { browseWords, BROWSE_FILE, BROWSE_COUNTS_FILE } from '../src/lib/browse/table';
import { productPath, isFileHash, isManifest, corpusHashes, type Manifest } from '../src/lib/dossier/manifest';
import { welwitschia, copiapoa, refused, kewRows, KEW_FILE_DAY } from '../fixtures/upstream';
import { makeClimateProvider, type PowerCache } from '../src/lib/climate/provider';
import { landShareOfFile } from './power-land-file';
import { fileGridSource } from './file-grid';
import type { PowerSeries } from '../src/lib/climate/power';
import type { ClimateProvider } from '../src/lib/dossier/build';
import type { Climate, Dossier } from '../src/lib/dossier/schema';
type ClimateOk = Extract<Climate, { status: 'ok' }>;
import { bulkFetcher, mostFetcher, bulkWords, NOT_ASKED_OFFLINE, type BulkStats } from '../src/lib/dossier/bulk';
import { batchSources, BATCH_CHUNK } from '../src/lib/dossier/batch';
import { kewRowsFetcher, type SameTypeName } from '../src/lib/dossier/kew-rows';
import { loadKewRows } from './kew-rows-load';
import { nearestByClimate } from '../src/lib/core/near';
import { forNearest, readAgainLine } from '../src/lib/dossier/read-in-part';
import { fewerCells, heldSaid, keptEnd, keptSaid, letThrough, throughSaid, type NotReadAgain } from '../src/lib/dossier/uneven';
import { loadMostRecorded, markUnplaced, mostRecorded, thinnedKeys } from './most-recorded';
import { sampleFillOf, withSample, type SamplePage, type SampleFillWhy } from '../src/lib/dossier/sample';
import { OCC_SAMPLE_CAP } from '../src/lib/dossier/bulk';
import { fillAreaNames } from '../src/lib/dossier/area-names-fill';
import { loadWcvp, loadOccurrences, wantedKeys, downloadShortOf, addCreated, mediaDownloadOf, loadFloweringDownload } from './bulk-load';
import { answerStore } from './api-answers-store';
import { keptAnswers, answerLine, type AnswerStats } from '../src/lib/dossier/api-answers';
import { mediaDay, type MediaDayCounts, type MediaDayPage } from '../src/lib/dossier/media-day';
import { giveUp, ownerOf, taxonNameOf, type OwnerPage } from '../src/lib/dossier/inat-owner';
import { fillInatEmpty, notDueTill } from '../src/lib/dossier/inat-empty-fill';
import { genusAnswer, GENERA_PER_ASK, genusLeads, genusPassedBy, type GenusKnown } from '../src/lib/dossier/genus-fill';
import { REDLIST_NOW, redListShardPath, type RedListNow, type RedListShard } from '../src/lib/dossier/redlist';
import { isSeagrass, withoutSeaClimate } from '../src/lib/core/seagrass';
import { applyWildExtinct, extinctInWild, type WildExtinctPage } from '../src/lib/dossier/wild-extinct-fill';
import { applyCultigen, entryOfPage, type CultigenCounts, type CultigenPage } from '../src/lib/dossier/cultigen-fill';
import { cultigenOf } from '../src/lib/core/cultigen';
import { wcvpRow } from '../src/lib/dossier/bulk';
import { downloadDay } from '../src/lib/dossier/bulk';
import { outsideLog } from '../src/lib/dossier/range-via';
import { isSpeciesList, parseSpeciesList, jobsFromList, downloadKeysOf, heldThroughRange, growList, secondRulePages, ADDED_FILE, SECOND_FILE, type ListEntry } from './select-species-lib';
import { buildKewDossier, kewInatTaxon, fillKewWhy, type KewSpecies } from '../src/lib/dossier/build-kew';
import { canonicalOfKew } from '../src/lib/dossier/kew-rows';
import { loadKewSpecies } from './kew-species-load';
import { refetchNames, vernacularMark } from './names-step';
import { stampOnBuild, restamp, dayNumber, type Changed } from '../src/lib/dossier/changed';
import { PositionsTally, FIGURES, type Positions } from '../src/lib/dossier/positions';
import { LikeTally } from '../src/lib/dossier/like-table';
import type { LikeTable } from '../src/lib/climate/like';
import { regionOfOrigin } from '../src/lib/browse/tdwg';
import { flowerTable, type FlowerTable } from '../src/lib/dossier/flowering-regions';
import { loadFloweringRegions } from './flowering-areas';
import { deriveFigures, FiguresTally } from '../src/lib/dossier/habitat-figures';
import { tileCreditOf } from '../src/lib/ui/ref/head';
import { markFewPlaces, withPlaceShown } from '../src/lib/core/cites-points';
import { PLACES_LIST, placesFillCounts, placesFillLine, placesFillOf, placesLine, withListedMark } from '../src/lib/dossier/places-fill';
import { pendingDropOf, dropsAsWritten, type PendingDrop } from '../src/lib/dossier/drops';
import { referenceOf } from '../src/lib/dossier/reference';
import { ownNames } from '../src/lib/dossier/own-names';
import { offlineFetcher, offlineWords, parseOfflineAsk, closedFetcher, type OfflineStats, carryRederivedRows, carriedRow, carriedDetail, literatureOff, keptInatId, carryInatRows, keptInatSetRow, keepsInatSet, carryWdNames } from '../src/lib/dossier/rederive';
import { fillField, fieldWords, type FieldCounts } from '../src/lib/dossier/field-photos';
import { applyPaperPhotos, paperRefused, readPaperPhotos } from '../src/lib/dossier/paper-photos';
import { startCorpusRun, prevIdsFor, heldElsewhereIn, fillOpenGbifAll, fillCommonsAll, type DossierStore } from '../src/lib/dossier/corpus-run';
import { fillGbifLicenceAll, fillGbifBasisAll, fillRangeSource, fillKewLinks, fillInatIds, fillWikidata, wikidataRetryList, inatTaxonRow, checkSummaries, recordedProof, rebuildList, kewRebuildList, keysMissing } from '../src/lib/dossier/corpus-fills';
import { proofByName } from '../src/lib/dossier/summary-proof';
import { EXTRA_KEYS_FILE, KEW_EXTRA_KEYS_FILE, INFRA_KEYS_FILE, MERGES_FILE } from './key-files';
import { parseExtraKeys, formatExtraKeys, byPage, byPageId, withKeysUnder, kewPlantWords, parseMerges, mergedToPrune, mergeKeys, withMergeExcept, extraRebuild, parseNoKeys, type ExtraKey, type Merge } from '../src/lib/dossier/extra-keys';
import { listExtraKeys } from './extra-keys-list';
import { parsePlaces, PlaceIndex, InstitutionEffect } from '../src/lib/dossier/clean';
import { aliasesOf, type Alias } from '../src/lib/dossier/products';
import { gbifAliasOf } from '../src/lib/dossier/gbif-alias';
import { gbifPage, isPageId, type PageId } from '../src/lib/core/page-id';
import { rekey, DOSSIER_FILE, V2_FILE, idsGbifLines, type RekeyStore, type RekeyReport } from '../src/lib/dossier/rekey';
import { sharedKewLines } from '../src/lib/dossier/page-ids';
import { noReasonLines, type NoReasonPage } from '../src/lib/dossier/no-reason';
import { kewInatList, type KewInatPage } from '../src/lib/dossier/kew-inat-list';
import { dryLine } from '../src/lib/dossier/dry-line';
import { upToDate, writeStamp, INDEX_STAMP } from '../src/lib/dossier/index-stamp';
import { addGrinNames, grinLine, parseGrinNames, GRIN_NAMES_FILE } from '../src/lib/dossier/grin-names';
import { loadSources, fillSources, sourcesLines, carrySources, sourcePage } from '../src/lib/dossier/sources-fill';
// Round eighty-seven, stage 2 (links agent): flowering by month, the other registers, the first publication and BHL, a hybrid's parents.
import { fillFloweringGbif, floweringGbifLine, sharplyApart, COMPARE_MIN, type FloweringGbifPage, type PageKeys } from '../src/lib/dossier/flowering-gbif';
import { fillElsewhere, elsewhereLine } from '../src/lib/dossier/elsewhere';
import { fillKewPublished, kewPublishedLine, entryOf as kewEntryOfPage, type KewPublishedPage } from '../src/lib/dossier/kew-published';
import { fillTypes, typesLine, type TypeRow } from '../src/lib/dossier/type-specimen';
import { fillBhl, bhlLine, BHL_DAY_BUDGET } from '../src/lib/dossier/bhl';
import { carryLinks, carryTitleLiterature } from '../src/lib/dossier/links-carry';
import { fileEcoregionSource } from '../src/lib/climate/ecoregion-file';
import { ecoregionFillOf, ecoFillCounts, ecoFillLine } from '../src/lib/dossier/ecoregion-fill';
import { parseNotesFile, notesLeftOut, NOTES_FILE_SHA256, NOTES_DOWNLOAD_KEY, NOTES_LIST, type NotesFile } from '../src/lib/dossier/notes-left-out';
import { notesFillOf, notesFillCounts, notesFillLine, notesNotCheckedOf } from '../src/lib/dossier/notes-fill';
import { groundReaders, groundRun, loadRounded, type GroundRun } from './ground/fill';
import { loadWithheldTable } from './ground/withheld';
import { loadCover, coverTest } from './ground/cover';
/** This checkout's folder: the builder's code, whose content the index's stamp holds (round eighty-one). */
const CODE_ROOT = fileURLToPath(new URL('..', import.meta.url));
// @ts-ignore a plain .mjs module, shared with scripts/corpus-step.mjs, with no declarations
import { takeLock } from './run-lock.mjs';
// Wikidata is read without maxlag since round seventy-two (its lag is its query service's, which no read waits on), so the
// lag spell below no longer meets a lag from Wikidata; Commons' maxlag (its databases' own) is still waited out by `mwGet`.
const lag = startCorpusRun();

/**
 * The day's upstream answers on disk (`day-cache.ts`; round seventy-two): cache/upstream/<UTC day>/, read only by a run of
 * that day, the days before deleted when a run starts; `--no-cache` asks every source again. Never under static/, so
 * never uploaded, and deleting it changes nothing but what the next run asks.
 */
const CACHE_ROOT = 'cache/upstream';
let dayStore: DayStore | null = null;
/**
 * iNaturalist's day (round seventy-eight; `day-budget.ts`): every run of a UTC day together asks it at most
 * `INAT_DAY_BUDGET` times (`--inat-budget <n>` names another), counted in cache/day-budget/, so a fill over 54,000 species
 * stops at the day's allowance and goes on the next day.
 */
// Round eighty (agent I): `CULTIFOLIO_INAT_BUDGET` names another day too, so the owner can lower it without touching a
// plan's step line (a changed step starts a plan again).
const inatBudget = (() => { const i = process.argv.indexOf('--inat-budget'); const env = Number(process.env.CULTIFOLIO_INAT_BUDGET); return i >= 0 ? Number(process.argv[i + 1]) : Number.isInteger(env) && env >= 0 && process.env.CULTIFOLIO_INAT_BUDGET !== '' ? env : INAT_DAY_BUDGET; })();
const BUDGET_ROOT = 'cache/day-budget';
const budgetStore = {
  read: (day: string) => { try { return Number(readFileSync(`${BUDGET_ROOT}/${day}-api.inaturalist.org.txt`, 'utf8')) || 0; } catch { return 0; } },
  write: (day: string, n: number) => { try { mkdirSync(BUDGET_ROOT, { recursive: true }); writeFileSync(`${BUDGET_ROOT}/${day}-api.inaturalist.org.txt`, String(n)); } catch { /* not kept: the count starts again */ } }
};
/**
 * iNaturalist's wild photographs from its open data (round seventy-nine, agent P; `src/lib/dossier/inat-open.ts`):
 * `<bulk>/inat-wild.jsonl`, written by `scripts/inat-open-load.ts`, or the file `--inat-open <file>` names. Where it holds
 * a taxon, the builder's wild request is answered from it, never asked of iNaturalist and never counted in its day;
 * `--no-inat-open` asks the API as before.
 */
let inatOpen: OpenWildStore | null | undefined;
const inatOpenHeld: { held: number; mostVoted?: number } = { held: 0 };
function openWild(): OpenWildStore | null {
  if (inatOpen !== undefined) return inatOpen;
  const named = (() => { const i = process.argv.indexOf('--inat-open'); return i >= 0 ? process.argv[i + 1] : undefined; })();
  const bulk = (() => { const i = process.argv.indexOf('--bulk'); return i >= 0 ? process.argv[i + 1] : undefined; })();
  const path = process.argv.includes('--no-inat-open') ? undefined : named ?? (bulk && existsSync(`${bulk}/inat-wild.jsonl`) ? `${bulk}/inat-wild.jsonl` : undefined);
  inatOpen = path ? openWildStore(path) : null;
  if (inatOpen) console.log(`  iNaturalist's wild photographs from its open data of ${inatOpen.header.day} (${path}), in place of the API`);
  return inatOpen;
}
/**
 * `mostVoted` (round eighty, agent V; on but for `--fill inat --cultivated`): the open data answers a taxon's wild set only
 * where it is the whole qualifying set (24 observations or fewer); for a taxon of which it holds more, the API is asked
 * for the 24 it puts first by votes, counted in the day like any request (`heldWild`).
 */
function upstream(mostVoted = true): ReturnType<typeof makeFetcher> {
  // Outermost, so an answer from the open data is neither counted in iNaturalist's day nor kept in the day's cache.
  const open = openWild();
  return open ? heldWild(upstreamApi(), open, inatOpenHeld, { mostVoted }) : upstreamApi();
}
function upstreamApi(): ReturnType<typeof makeFetcher> {
  const f = dayBudget(makeFetcher(), 'api.inaturalist.org', inatBudget, budgetStore);
  // A dry run keeps no answer (round eighty-six): it writes nothing, a cache's files included.
  if (process.argv.includes('--no-cache') || dryRun) return f;
  if (!dayStore) {
    const day = new Date().toISOString().slice(0, 10);
    try { for (const d of existsSync(CACHE_ROOT) ? readdirSync(CACHE_ROOT) : []) if (d !== day) rmSync(`${CACHE_ROOT}/${d}`, { recursive: true, force: true }); } catch { /* an old day left: deleted next time */ }
    const dir = `${CACHE_ROOT}/${day}`;
    mkdirSync(dir, { recursive: true });
    dayStore = {
      get: (k) => { try { return readFileSync(`${dir}/${k}.json`, 'utf8'); } catch { return null; } },
      // Written whole, then renamed: a run killed mid-write leaves no half an answer.
      set: (k, body) => { try { writeFileSync(`${dir}/${k}.tmp`, body); renameSync(`${dir}/${k}.tmp`, `${dir}/${k}.json`); } catch { /* not kept: asked again next time */ } }
    };
  }
  return dayCached(f, dayStore, sha1);
}

/** The substance fingerprint's hash: node's own, for nine thousand files (round sixty-three; src/lib/dossier/changed.ts). */
const sha1 = (s: string) => createHash('sha1').update(s).digest('hex');
/** Today, UTC, as the day a fill's or a prune's change is stamped with when the index is written. */
const today = () => new Date().toISOString().slice(0, 10);
/**
 * A fill that stopped before every dossier was answered exits 3 (round seventy-two; REVIEW-TRIAGE-71 D7): "run it
 * again" is then the exit code as well as the sentence, for `scripts/corpus-step.mjs` and for anyone reading the end of a
 * run. An index refused for a dossier it cannot read (1) and drops (1) say more, and are not overwritten.
 */
const unfinished = () => { if (!process.exitCode) process.exitCode = 3; };

const args = process.argv.slice(2);
/** The walk's list and its start (round eighty-four; `--list-walk`, `--walk`). */
const WALK_LIST = 'rebuild-walk.txt';
/**
 * The pages an offline build did not derive again, a range source not asked (round eighty-seven): for an online `--keys`.
 * Written by `--list-offline` from the dossiers on disk (the review's S2), never by the walk itself.
 */
const OFFLINE_LIST = 'rebuild-offline.txt';
const WALK_FILE = 'walk.json';
/**
 * Round eighty-eight (the speed round, 2): the walk reports what the dry run reports, as it writes, so a round needs one
 * derivation, not two. Each page's change under the rule is kept here, a JSON line a page, before its dossier is written,
 * so a walk that stopped and was resumed reports every page of the walk at its end (the last line of a page wins: one
 * derived again after a stop). A walk begun anew starts the file anew.
 */
const WALK_CHANGES = 'walk-changes.jsonl';
const WALK_RANGES = 'walk-ranges.txt';
/** The walk's start (walk.json's `since`), set by `listWalk`: the lines of this walk in WALK_CHANGES carry it. */
let walkSince: string | undefined;
/** The pages a resumed walk derived before it stopped (round eighty-eight, 3), by walkList's line. */
let walkDone: string[] = [];
const upload = args.includes('--upload');
const fixtures = args.includes('--fixtures');
/** --index --accept-moves: the change check's findings read, this index's figures are kept for the next (round 254). */
const acceptMoves = args.includes('--accept-moves');
const quick = args.includes('--quick');
const offline = args.includes('--offline');
/**
 * Round eighty-eight (the speed round, 4): how many pages an offline build derives at once: `--pages N` (1 to 32), else 8.
 * An online build derives one at a time, whatever is asked: Wikidata's and Commons' lag, read from one page's answer,
 * decides how the next page waits (`lag`).
 */
function pagesInFlight(): number {
  const i = args.indexOf('--pages');
  const asked = i >= 0 ? Number(args[i + 1]) : undefined;
  if (asked !== undefined && !(Number.isInteger(asked) && asked >= 1 && asked <= 32)) { console.error('--pages takes a whole number from 1 to 32'); process.exit(2); }
  if (!offline) { if (asked && asked > 1) console.log(`  --pages ${asked}: an online build derives one page at a time (Wikidata's lag is read page by page)`); return 1; }
  return asked ?? 8;
}
/**
 * `--dry-run` (round eighty-six): one flag, "write nothing", everywhere. A build (outside review B's 6, the plan's B2)
 * derives as `--keys … --offline` derives and says what the range rule changes, without `--keys` every page of the index
 * on disk; a fill whose rule changes data (cultigens, summary-leads, gbif-media-day, wikidata-names) reads and counts,
 * prints page by page what it would change and the totals, and writes no dossier and no index.
 */
const fill = (() => { const i = args.indexOf('--fill'); return i >= 0 ? args[i + 1] : undefined; })();
/**
 * `--fill ecoregions` (round 283; `src/lib/dossier/ecoregion-fill.ts`): round 277's tally on the pages on disk, from the
 * dry run's own derivation (so everything the dry run promises holds: offline, from the download, nothing sent, no cache
 * or answer written), writing only `climate.ecoregions`, and only where the derived climate is the page's.
 */
const ecoFill = fill === 'ecoregions';
/**
 * `--fill ground` (round 301; `scripts/ground/fill.ts`): the maps under each page's places, from the same derivation as
 * round 283's fill, written to one tally file (`--tally <file>`, default ground-tally.jsonl) and to no page.
 */
const groundFill = fill === 'ground';
/**
 * `--fill notes-left-out` (round 349, D165; `src/lib/dossier/notes-fill.ts`): the records whose own notes say the plant was
 * planted or tended taken off the pages on disk, from the same derivation as round 283's fill, writing only what rests on
 * the records, and only where the derivation without the notes file is the page's.
 */
const notesFill = fill === 'notes-left-out';
/**
 * `--fill few-places` (round 421; `src/lib/dossier/places-fill.ts`): the mark that a plant's records, open and restricted, fall in few
 * places, on the pages `--keys` names, from the same derivation as round 283's fill; with `--count` it writes a list and no page, and
 * `--from <list>` writes that list's marks.
 */
const placesFill = fill === 'few-places';
/** The fills that derive each page as the dry run does and write no dry-run list. */
const derivedFill = ecoFill || groundFill || notesFill || placesFill;
const dryRun = args.includes('--dry-run') || derivedFill;
const rederive = args.includes('--rederive') || offline;
/**
 * `--keys <file>`: the species of a list rebuilt online by backbone key, one key a line, a name after it optional ("9476326"
 * or "9476326 Aeonium tabulaeforme"); every listed one is rebuilt whatever is on disk, and the rest are kept (round
 * sixty-seven; triage-66 N4: the 164 species an offline re-derivation left without photographs or with a refusal).
 */
const keysFile = (() => { const i = args.indexOf('--keys'); return i >= 0 ? args[i + 1] : args.includes('--walk') ? WALK_LIST : dryRun ? `static/s/v${DOSSIER_V}/index.json` : undefined; })();
/** Round 374: the pages built choose their typical spot afresh, by the rule a new page's is chosen by, where a rebuild keeps it (`$climate/kept-spot`). Only with `--keys`, so a whole walk never moves every page. */
const spotAfresh = args.includes('--spot-afresh');
if (spotAfresh && !args.includes('--keys')) { console.error('--spot-afresh goes with --keys <file>: the pages that choose again are named'); process.exit(64); }
/** Round 382: the pages named were looked at, and are written though a rule would hold them (`uneven.ts`). */
const through = args.includes('--let-through') ? letThrough(args[args.indexOf('--let-through') + 1]) : new Set<string>();
const force = args.includes('--force') || rederive || !!keysFile;
const skip: SkippableSource[] = rederive ? [...NETWORK_EXTRAS] : (() => { const i = args.indexOf('--skip'); return i >= 0 ? (args[i + 1] ?? '').split(',').filter((x): x is SkippableSource => (NETWORK_EXTRAS as string[]).includes(x)) : []; })();
const gridDir = (() => { const i = args.indexOf('--grid'); return i >= 0 ? args[i + 1] : undefined; })();
const bulkDir = (() => { const i = args.indexOf('--bulk'); return i >= 0 ? args[i + 1] : undefined; })();
const outDir = fixtures ? 'fixtures/dossiers' : 'static'; // static/s/v<N>/<key>.json is served by the app and mirrors the R2 key
// Round 253, the change check (scripts/index-moves.ts): every dossier this run writes is named in the ledger, with the run's
// arguments, for the next --index to set beside the pages whose figures moved. A dry run writes no dossier; a fill that derives as
// the dry run does writes its own field, and is named too (round 422: the marks of 27 December were not, and were named by hand).
if (!fixtures && !args.includes('--dry-run')) setWriteLedger(LEDGER_FILE, args.join(' '));

/**
 * The dossiers on disk by GBIF key (round seventy-eight): a dossier is stored under its page's id (`s/v3/<id>.json`),
 * and the build asks GBIF, and finds a species' previous build, by its GBIF key. Read from the files once a run, the
 * first time it is needed, and kept as the run writes.
 */
let onDiskIds: Map<number, PageId> | null = null;
function diskIds(): Map<number, PageId> {
  if (onDiskIds) return onDiskIds;
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  onDiskIds = new Map();
  for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => DOSSIER_FILE.test(x)) : []) {
    try {
      const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { key?: unknown; ids?: { gbif?: number } };
      if (typeof d.ids?.gbif === 'number' && isPageId(d.key)) onDiskIds.set(d.ids.gbif, d.key);
    } catch { /* half-written: the scan says so */ }
  }
  return onDiskIds;
}
/** The id of the page on disk for a GBIF key, or undefined. */
const idOfGbif = (key: number): PageId | undefined => diskIds().get(key);
/** A page id or a GBIF key, as a `--keys` line or a list names a page: the GBIF key it is built by, or null when no page on disk has that id. */
function gbifOfLine(x: string): number | null {
  if (/^[1-9][0-9]*$/.test(x)) return Number(x);
  if (!isPageId(x)) return null;
  if (x.startsWith('g')) return Number(x.slice(1));
  for (const [g, id] of diskIds()) if (id === x) return g;
  return null;
}

/** POWER series cached on disk so the same 0.5° cell is never requested twice across runs. */
/**
 * The previous build of a GBIF key: the dossier on disk under its page's id, or, before this version's corpus is written,
 * the last version's file (`s/v2/<key>.json`), or null. Parsed each time; a rederive reads each once.
 */
/** A page as written now, by its id, else by its GBIF key's page on disk (an id the rule changed): for `dropsAsWritten`. */
function readWritten(id: PageId, gbifKey?: number): Dossier | null {
  const at = existsSync(`${outDir}/${dossierPath(id)}`) ? id : gbifKey != null ? idOfGbif(gbifKey) : undefined;
  if (!at) return null;
  try { return JSON.parse(readFileSync(`${outDir}/${dossierPath(at)}`, 'utf8')) as Dossier; } catch { return null; }
}
function readPrev(key: number): Dossier | null {
  const id = idOfGbif(key);
  for (const p of [...(id ? [`${outDir}/${dossierPath(id)}`] : []), `${outDir}/s/v${DOSSIER_V - 1}/${key}.json`]) {
    if (!existsSync(p)) continue;
    try {
      return JSON.parse(readFileSync(p, 'utf8')) as Dossier;
    } catch {
      return null;
    }
  }
  return null;
}

/** The keys bulk/api-path.txt lists ("<key>\t<records>" a line): the species the download left to the API path. */
/** The species keys the GBIF download was asked for (bulk/keys.json, written by bulk-fetch), or undefined with no such file. */
function downloadKeys(dir: string): Set<number> | undefined {
  const p = `${dir}/keys.json`;
  if (!existsSync(p)) return undefined;
  try {
    return new Set(Object.values(JSON.parse(readFileSync(p, 'utf8')) as Record<string, number | null>).filter((k): k is number => typeof k === 'number'));
  } catch {
    return undefined;
  }
}

function readApiPath(dir: string): Set<number> {
  const p = `${dir}/api-path.txt`;
  if (!existsSync(p)) return new Set();
  return new Set(readFileSync(p, 'utf8').split(/\r?\n/).map((l) => Number(l.split('\t')[0])).filter((k) => Number.isInteger(k) && k > 0));
}

function diskPowerCache(dir: string): PowerCache {
  // A dry run reads the cache and adds nothing to it (round eighty-six).
  if (!dryRun) mkdirSync(dir, { recursive: true });
  return {
    async get(id) {
      const p = `${dir}/${id}.json`;
      return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as PowerSeries) : null;
    },
    async set(id, s) {
      if (dryRun) return;
      // Written whole, then renamed (round eighty-eight): pages derived at once may ask for the same cell, and one must never
      // read another's half-written file.
      const tmp = `${dir}/${id}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
      writeFileSync(tmp, JSON.stringify(s));
      renameSync(tmp, `${dir}/${id}.json`);
    }
  };
}

type IndexEntry = { key: PageId; gbif?: number; slug: string; name: string; family?: string; common?: string; commons?: string[]; spellings?: string[]; origin: string[]; thumb?: string; credit?: string; photos: number; open: number; climate: string; near?: PageId[]; syn?: string[]; older?: string[]; kew?: string[]; hom?: string[]; homBy?: string[][]; changed?: number; grown?: number; low?: number; first?: number };
type Dossierish = { key: PageId; ids?: { gbif?: number }; slug: string; summary?: { title?: string; text?: string; url?: string } | null; name: { scientific: string; authorship?: string | null; family?: string; status?: string; vernacular: VernacularName[]; synonyms?: string[]; kew?: { synonyms?: string[]; elsewhere?: string[]; accepted?: { other?: string } }; gbif?: { scientific: string } | null; formerly?: string[] }; distribution: { native: Array<{ name: string }>; kew?: { lifeform?: string; climate?: string } | null }; photos: Array<{ src?: string; id: string; url: string; thumb: string; width?: number; captive?: boolean; attribution: string; licence?: string }>; occurrences: { nOpenInRange: number; nRestrictedInRange?: number; nOutsideRange?: number; part?: string; keys?: Array<{ key: number; slug?: string; name?: string }> }; climate: { status: string; months?: Array<{ tmax: number; tmin: number; precipMm: number }> }; changed?: Changed };
/**
 * Each species' English vernacular names, kept from its dossier while the index is made: the common name is chosen by
 * `englishNames`'s rule, which sets back a name naming another genus of the corpus, and the corpus's genera are known
 * only once every entry is (`nameEntries`; round sixty-one, decision 7).
 */
const vernOf = new Map<PageId, VernacularName[]>();
/** Each species' quoted Wikipedia article, its title and lead (`wikiOf`), and its address: what the heading rule reads (round 176). */
const wikiBy = new Map<PageId, { wiki: ReturnType<typeof wikiOf>; slug: string }>();
/** Each species' own older names, GBIF's and Kew's, kept with its vernacular names: one written as a common name is not one (round eighty, A). */
const olderOf = new Map<PageId, string[]>();
/** Each species' names GBIF files under its varieties (`name.infra`; round eighty-four, A8): what `nameEntries` keeps off another page's accepted name. */
const infraOf = new Map<PageId, ReadonlySet<string>>();
/** How many of each page's stored names Kew's file places only in another plant (`name.kew.elsewhere`; round eighty-five): left out, and counted. */
const awayOf = new Map<PageId, number>();
/** Each page's former headings that Kew's file places in another plant (round eighty-five): that plant's page takes them as older names. */
const awayFormers = new Map<PageId, string[]>();
/** Round 308: how many names each page's records say the names rule left out (`leftOutOnPage`), for the index step's line. */
const leftOutBy = new Map<PageId, number>();
/** Round 308: the pages on which the hand list's rule set the first English name back, at the last `nameEntries` (written beside the about pages' counts); by the rule's words since round 308b. */
let ruleFirstPages: Record<string, number> = {};
/** Each species' own author and GBIF's older names as its record writes them, with their authors: what `homonymEntries` reads (round eighty-two; review 1's 3). */
const recordOf = new Map<PageId, HomonymRecord>();
/**
 * The index as published (round eighty-two; review 1's 3): an older name spelt as another page's accepted name, by another
 * author, moved from `syn` and `older` to `hom` (`homonymEntries`), and said. The index given stays as it was, for the
 * photograph judgement, which reads the names it read before (`heldNamesOf` reads `hom` too).
 */
function homonymIndex<E extends IndexEntry>(index: E[]): E[] {
  const h = homonymEntries(index, (key) => recordOf.get(key));
  if (h.names) console.log(`  ${h.names} older name${h.names === 1 ? '' : 's'} on ${h.pages} page${h.pages === 1 ? '' : 's'} spelt as another page's accepted name, by another author: searched only as a name typed, and said as another author's name (hom)${h.byKew ? `, ${h.byKew} of them said by Kew's author (name.kew.by)` : ''}${h.kept ? `; ${h.kept} by that page's own author kept as older names` : ''}`);
  return h.index;
}
/** The common names of every entry of the finished index, by the rule with the index's own genera. */
function nameEntries(index: IndexEntry[]): void {
  const genera = generaOf(index.map((e) => e.name));
  // The one-word names a species does not head with, another of its genus being given them more often (round eighty-four,
  // review-d D9; `sharedHeadlines`), written into each dossier whose answer changed, so its page reads the same.
  // Across genera too, where a species of another genus is given the name more often and grown more (round eighty-five, D13).
  const grownBy = fixtures ? new Map<string, number>() : grownCounts();
  const shared = sharedHeadlines(index.map((e) => ({ key: e.key, genus: genusOf(e.name), names: oneWordNames(vernOf.get(e.key) ?? []), grown: grownBy.get(e.key) })));
  markSharedNames(index, shared);
  // A name GBIF files under a species' variety that is another page's accepted name is that page's (round eighty-four, A8):
  // not searched as this one's.
  const accepted = new Set(index.map((e) => e.name.replace(/×\s*/g, '').toLowerCase()));
  for (const e of index) {
    const infra = infraOf.get(e.key);
    if (!infra || !e.kew) continue;
    const kept = e.kew.filter((n) => !infra.has(n) || !accepted.has(n.replace(/×\s*/g, '').toLowerCase()));
    if (kept.length !== e.kew.length) { if (kept.length) e.kew = kept; else delete e.kew; }
  }
  // A former heading Kew's file holds for another plant (round eighty-five; outside review A15: /species/ceropegia-tanzaniensis
  // answered 404) is an older name of that plant's page: the one page whose Kew names hold it.
  if (awayFormers.size) {
    const holders = new Map<string, IndexEntry[]>();
    for (const e of index) for (const n of e.kew ?? []) { const k = n.replace(/×\s*/g, '').toLowerCase(); (holders.get(k) ?? holders.set(k, []).get(k)!).push(e); }
    let moved = 0;
    for (const [key, names] of awayFormers) for (const n of names) {
      const hs = (holders.get(n.replace(/×\s*/g, '').toLowerCase()) ?? []).filter((e) => e.key !== key);
      if (hs.length !== 1) continue;
      const e = hs[0];
      if (!(e.older ?? []).includes(n) && !(e.syn ?? []).includes(n)) { e.older = [...(e.older ?? []), n]; moved++; }
    }
    if (moved) console.log(`  ${moved} former heading${moved === 1 ? '' : 's'} Kew's file holds for another plant: an older name of that plant's page`);
  }
  const awayNames = [...awayOf.values()].reduce((a, b) => a + b, 0);
  if (awayNames) console.log(`  ${awayNames} of GBIF's names on ${awayOf.size} pages left out: Kew's file places each only in another plant (name.kew.elsewhere)`);
  // Round 308: what the names rule and the hand list's rule did, counted for the step's line (rule 6), never named.
  const rules = { guard: 0, guardPages: 0, setBack: 0, setBackPages: 0, firstPages: 0, firstBy: {} as Record<string, number> };
  index.forEach((e, i) => {
    const lost = shared.get(e.key);
    const held = (vernOf.get(e.key) ?? []).filter((v) => slurName(v.name)).length;
    if (held) { rules.guard += held; rules.guardPages++; }
    const report: { first?: string; setBack?: string[] } = {};
    const names = englishNames(vernOf.get(e.key) ?? [], { genus: e.name, genera, older: olderOf.get(e.key) ?? [], shared: lost, wiki: wikiBy.get(e.key)?.wiki, page: e.slug, report });
    const byRule = (report.setBack ?? []).filter((n) => handName(n, e.slug)?.rule);
    if (byRule.length) { rules.setBack += byRule.length; rules.setBackPages++; }
    const firstRule = report.first ? handName(report.first, e.slug)?.rule : undefined;
    if (firstRule) { rules.firstPages++; rules.firstBy[firstRule] = (rules.firstBy[firstRule] ?? 0) + 1; }
    // A name not shown for D9 is searched as a spelling: the spellings read again against the names shown, only where one was lost.
    const spellings = lost ? pooledSpellings(vernOf.get(e.key) ?? [], [names.common, ...(names.commons ?? [])].filter((x): x is string => !!x)) : e.spellings;
    // In the entry's own place, after `family`, so a rebuilt index differs from the last only where a name does.
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(e)) {
      if (k === 'common' || k === 'commons' || (lost && k === 'spellings')) continue;
      o[k] = v;
      if (k === 'family') Object.assign(o, names, spellings?.length ? { spellings } : {});
    }
    index[i] = o as unknown as IndexEntry;
  });
  // Round 308b: each rule's own count, which /about/corrections says on the rule's line.
  ruleFirstPages = Object.fromEntries((HAND.rules ?? []).map((r) => [r.word, rules.firstBy[r.word] ?? 0]));
  let recorded = 0, recordedPages = 0;
  for (const e of index) { const k = leftOutBy.get(e.key) ?? 0; if (k) { recorded += k; recordedPages++; } }
  // The page files' own records first (the fill's and the builder's counts), then what this step's second guard left out
  // (none once the fill has run), then the hand list's rule.
  console.log(`  names rule (src/lib/core/names-rule.ts): the page files record ${recorded} name${recorded === 1 ? '' : 's'} left out on ${recordedPages} page${recordedPages === 1 ? '' : 's'}; ${rules.guard} more English name${rules.guard === 1 ? '' : 's'} left out here, on ${rules.guardPages} page${rules.guardPages === 1 ? '' : 's'}; the hand list's rule${(HAND.rules ?? []).length === 1 ? '' : 's'} (${(HAND.rules ?? []).map((r) => `"${r.word}"`).join(', ') || 'none'}) set back ${rules.setBack} name${rules.setBack === 1 ? '' : 's'} on ${rules.setBackPages} page${rules.setBackPages === 1 ? '' : 's'}, the first English name on ${rules.firstPages}${(HAND.rules ?? []).length > 1 ? ` (${(HAND.rules ?? []).map((r) => `"${r.word}" ${ruleFirstPages[r.word]}`).join(', ')})` : ''}`);
  // Round 298: GRIN's English common names the index does not hold, after the names it holds, so the search finds a
  // page by them (`addGrinNames`; the file is made by scripts/grin-names.ts and read here, with no archive and no
  // service). Always said, with the counts or with why none was entered: names leaving the index must not be silent.
  // Not for the made-up corpus (--fixtures), whose pages are not the file's.
  const grin = !fixtures && existsSync(GRIN_NAMES_FILE) ? parseGrinNames(readFileSync(GRIN_NAMES_FILE, 'utf8')) : null;
  if (grin) {
    const g = addGrinNames(index, grin);
    g.index.forEach((e, i) => { index[i] = e; });
    console.log(`  ${grinLine(g.count, grin)}`);
  } else if (!fixtures) console.log(`  GRIN's common names: ${existsSync(GRIN_NAMES_FILE) ? `${GRIN_NAMES_FILE} is not a names file as scripts/grin-names.ts writes it` : `no ${GRIN_NAMES_FILE}`}, so none is entered`);
  // The hand list's names applied (round 176; rule 6): each page a listed name was kept from heading, said once.
  const barredLines: string[] = [];
  for (const e of index) for (const n of [e.common, ...(e.commons ?? [])]) { const h = n ? handName(n, e.slug) : null; if (h) barredLines.push(`${e.name} [${e.slug}]: "${n}" (${h.why}; ${h.day})`); }
  console.log(`  hand list (corrections/hand-list.json): ${HAND.names.length} name entr${HAND.names.length === 1 ? 'y' : 'ies'}, applied on ${barredLines.length} page${barredLines.length === 1 ? '' : 's'}; ${HAND.photos.length} photograph entr${HAND.photos.length === 1 ? 'y' : 'ies'}, ${handPhotosApplied.size} found on a page`);
  for (const l of barredLines) console.log(`    name kept from the heading: ${l}`);
  for (const l of handPhotosApplied.values()) console.log(`    photograph: ${l}`);
  // Growers' counts (round eighty-five; outside review A14): the search's tie-break before the photographs.
  if (!fixtures) {
    const counts = grownBy;
    let n = 0;
    for (const e of index) { const g = counts.get(e.key); if (g) { (e as IndexEntry & { grown?: number }).grown = g; n++; } else delete (e as IndexEntry & { grown?: number }).grown; }
    if (n) console.log(`  ${n} species with a count of observations marked cultivated (scripts/species-list.txt): the search's tie-break before the photographs`);
  }
}
/**
 * `name.shared` written into each dossier whose one-word names lost changed (round eighty-four, D9), with its stamp, so the
 * species page shows the names the index does; said once. A corpus of fixtures is not written.
 */
function markSharedNames(index: IndexEntry[], shared: ReadonlyMap<string, string[]>): void {
  if (fixtures) return;
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  let changed = 0, pages = 0;
  for (const e of index) {
    const want = shared.get(e.key) ?? [];
    if (want.length) pages++;
    const f = `${dir}/${e.key}.json`;
    if (!existsSync(f)) continue;
    const text = readFileSync(f, 'utf8');
    // Read only a file whose mark may differ: one that has a mark, or should.
    if (!want.length && !text.includes('"shared":[')) continue;
    const d = JSON.parse(text) as Dossierish & { name: { shared?: string[] } };
    if (JSON.stringify(d.name.shared ?? []) === JSON.stringify(want)) continue;
    if (want.length) d.name.shared = want; else delete d.name.shared;
    const st = restamp(d, today(), sha1);
    if (st) d.changed = st;
    writeAtomic(f, JSON.stringify(d));
    changed++;
  }
  if (pages) console.log(`  ${pages} page${pages === 1 ? '' : 's'} not headed by a one-word name another species of the genus is given more often, or as often (name.shared)${changed ? `; ${changed} dossier${changed === 1 ? '' : 's'} written` : ''}`);
}

/**
 * The photographs a page shows, by the Worker's rule: a Commons file that is not a photograph of the species, or whose
 * licence or author is not read, neither leads a tile nor is counted (round sixty-nine; triage-68 K1-K3, K5). Read with
 * the reference's names, as the Worker reads a dossier (`heldNamesOf` of the index), so the tile, its credit and the count
 * are the page's (round seventy, a need of C; REVIEW-TRIAGE-69 C1, C4).
 */
/** The hand list's photograph entries found on a page by this index, by entry, in words for the log (round 176). */
const handPhotosApplied = new Map<string, string>();
function photoFields(d: Pick<Dossierish, 'key' | 'name' | 'photos'> & { slug?: string }, held?: HeldNames | null) {
  for (const p of d.photos) { const h = handHidden({ src: p.src, id: p.id }) ?? handLead({ src: p.src, id: p.id }); if (h) handPhotosApplied.set(`${h.src}:${h.id}`, `${h.src} ${h.id} ${h.do} on ${d.name.scientific}${d.slug ? ` [${d.slug}]` : ''} (${h.why}; ${h.day})`); }
  const shown = shownPhotos(d.photos, kindNamesOf(d, held));
  const hero = heroOf(shown);
  // The thumbnail in the form GBIF's cache still answers, whatever form the dossier holds (the Worker mends a dossier's as it reads it; the index carries no key to mend by, so it is mended here: round thirty-two, 1).
  // Its credit, licence first, so a tile names the photographer and not only the host (round sixty-three; REVIEW-TRIAGE-61's deferred list).
  const credit = hero ? tileCreditOf(hero as Parameters<typeof tileCreditOf>[0]) : null;
  return { thumb: hero ? mendCommonsThumb(mendGbifThumb(hero.thumb, hero.id, hero.url), hero.width) : undefined, credit, photos: shown.length };
}
function indexEntry(d: Dossierish, held?: HeldNames | null): IndexEntry & { status?: string } {
  const { thumb, credit, photos } = photoFields(d, held);
  wikiBy.set(d.key, { wiki: wikiOf(d.summary), slug: d.slug });
  // A row a source marks preferred in another language is kept too: the heading rule reads it where the article's lead uses it (round 176).
  vernOf.set(d.key, d.name.vernacular.filter((v) => searchedAsEnglish(v) || v.preferred === true)); // NCBI's rows with no language too: searched, never shown (round eighty-six; review S's S2)
  // The names of the pages merged into this one by the owner's decision (`occurrences.keys`, a key with its old address;
  // scripts/merged-pages.txt), as GBIF writes them, are this page's older names in the index too (round eighty-two, the
  // merge, on F's need): a page built from Kew's file does not hold a name Kew files elsewhere or not at all (Echeveria
  // peacockii, which Kew files under Dudleya pulverulenta; Bisnaga hamatacantha, which Kew's file does not hold), and the
  // search found the old name's page, after the prune, nowhere or only elsewhere. The record's own names come first.
  // GBIF's names that Kew's file places only in another plant are not this page's (round eighty-five, the owner's decision
  // 6; `name.kew.elsewhere`, written by `--fill kew-names`): neither shown, searched nor an address. A merged page's name
  // is the owner's decision and stays (it is added back below).
  const { own, away } = keptNames(d.name);
  if (away.size) awayOf.set(d.key, away.size);
  // Round 308: the names the names rule left out of this page, as its records say (`leftOutOnPage`).
  const leftOut = leftOutOnPage((d as { upstream?: Record<string, { detail?: string }> }).upstream);
  if (leftOut) leftOutBy.set(d.key, leftOut); else leftOutBy.delete(d.key);
  const mergedHere = (d.occurrences.keys ?? []).flatMap((x) => (x.slug && x.name && !own.includes(x.name) ? [x.name] : []));
  const names = mergedHere.length ? [...own, ...mergedHere] : own;
  olderOf.set(d.key, [...names, ...(d.name.kew?.synonyms ?? [])]);
  // Kew's names for the plant with their authors too (round eighty-seven; review D's D13: `name.kew.by`).
  recordOf.set(d.key, { authorship: d.name.authorship, synonyms: names, ...(d.name.kew ? { kew: { synonyms: d.name.kew.synonyms, by: (d.name.kew as { by?: string[][] }).by } } : {}) });
  // Older names: six shown, the rest of species rank searched (`olderNamesOf`; round sixty-seven, N1).
  const genus = d.name.scientific.split(' ')[0];
  const { syn, older } = olderNamesOf(d.name.scientific, names);
  // Kew's older names the two do not hold, for the search alone (`kewOlderOf`; round eighty, review-d 5).
  // And the names GBIF files under the species' own varieties and subspecies (`name.infra`; round eighty-four, A8: San Pedro), read the same way.
  const { infra } = keptNames(d.name as Parameters<typeof keptNames>[0]);
  // The page's former headings (round eighty-five; review-d D5, outside review A15, S10): GBIF's name for its key where
  // Kew's now heads it, and a heading its Kew entry had before (`name.formerly`), each an address of the page and a name
  // the search finds, unless Kew's file places it in another plant (then that plant's page takes it, `nameEntries`).
  const formers = formerHeadings(d);
  for (const x of formers.here) if (!syn.includes(x) && !older.includes(x) && slugify(x) !== d.slug) older.push(x);
  if (formers.away.length) awayFormers.set(d.key, formers.away);
  const kew = kewOlderOf(d.name.scientific, [...syn, ...older], Array.isArray(d.name.kew?.synonyms) || infra.length ? [...(d.name.kew?.synonyms ?? []), ...infra] : undefined);
  if (infra.length) infraOf.set(d.key, new Set(infra));
  // The names of the pages merged here, marked (`mergedNamesOf`; round eighty-three): the search puts this page first for
  // one typed, and its row says why. A page whose merge is not yet built into it (no key with an old address) has none.
  const merged = mergedNamesOf(d.name.scientific, d.occurrences.keys);
  // GBIF's name for the page's key, where Kew's heads it, when the page answers to it (round eighty-six; review-w W1):
  // its rows say "GBIF's name for this plant", never "older name". The alias the sheets file it under says which.
  const gAlias = gbifAliasOf(d);
  const gname = gAlias ? [...syn, ...older].find((n) => slugify(n) === gAlias.slug) : undefined;
  // The day the dossier last changed in substance, for the sitemap (round sixty-three).
  const changed = dayNumber(d.changed?.on);
  // Round 311 (the owner's D52): the day or days its habitat figures were read, from its own source line (`rdOf`).
  const rd = rdOf(d as Parameters<typeof rdOf>[0]);
  if (rd !== undefined) c5.rd++;
  // The record low as the page shows it, and the day the page was first seen (round eighty-seven, C5; `index-entry.ts`).
  const low = recordLowOf(setAsideExtremes(d.climate as Climate));
  const spot = lowSpotOf(setAsideExtremes(withPlaceShown(d).climate as Climate)); // round 412: where it was read; round 436: no finer than the page says it
  if (spot) c5.spot++;
  // The rain a year and the season, as the page's cards read them (round 104; `habitatYearOf`): the search's rows.
  const hy = habitatYearOf(d.climate as Parameters<typeof habitatYearOf>[0], d.centroid);
  if (hy.rain !== undefined) c5.rain++;
  // Round 202 (the review hand-off's 77.2 and 77.3): the coldest month's mean night, the care group as the page states
  // it (`archFor`, the species page's own call) and Kew's life form as Kew's file words it, for browse's filters.
  const kind = kindOf(d as Parameters<typeof kindOf>[0]);
  if (kind.night !== undefined) c5.night++;
  if (kind.group) c5.group++;
  if (kind.life) c5.life++;
  if (hemispheresDisagree(d as never)) hemiDisagree.push(`${d.key} ${d.name.scientific}: marker ${(d as { centroid?: { lat: number } }).centroid?.lat}, typical cell ${(d.climate as { at?: { lat: number } }).at?.lat}`);
  const was = firstsBefore().get(d.key);
  const first = firstSeen(was, d as Parameters<typeof firstSeen>[1]);
  c5.entries++;
  if (low !== undefined) c5.low++;
  if (first) { if (was !== undefined && first === was) c5.carried++; else c5.fromDossier++; }
  // The names with the other spellings the search alone reads (`indexNames`; round sixty-nine; triage-68 N2, S-F2).
  return { status: d.name.status, key: d.key, ...(d.ids?.gbif != null ? { gbif: d.ids.gbif } : {}), slug: d.slug, name: d.name.scientific, family: d.name.family, ...indexNames(d.name.vernacular, { genus, older: olderOf.get(d.key) }), origin: d.distribution.native.map((n) => n.name), thumb, ...(credit ? { credit } : {}), photos, open: d.occurrences.nOpenInRange, climate: d.climate.status, ...(syn.length ? { syn } : {}), ...(older.length ? { older } : {}), ...(kew.length ? { kew } : {}), ...(merged.length ? { merged } : {}), ...(gname ? { gname } : {}), ...(changed ? { changed } : {}), ...(rd !== undefined ? { rd } : {}), ...(low !== undefined ? { low, ...(spot ? { spot } : {}), ...(isPartSea((d.climate as { landFraction?: number }).landFraction) ? { sea: 1 as const } : {}) } : {}), ...(d.occurrences.part ? { part: 1 as const } : {}), ...(recordsOf(d.climate) !== undefined ? { rec: recordsOf(d.climate) } : {}), ...hy, ...(isHigh(d.climate as { gauges?: string }) ? { wet: 1 as const } : {}), ...kind, ...(first ? { first } : {}) };
}

/**
 * Each page's `first` in the index on disk before this run writes it (round eighty-seven, C5), read once: the index carries
 * the day a page was first seen from one index to the next, since a dossier keeps none of its own. None where there is no
 * index yet, or it cannot be read; each page then has the earliest day its dossier records.
 */
let firstsHeld: Map<string, number> | null = null;
/** What the index's `low` and `first` were written from, for --index's line (round eighty-seven, C5). */
const c5 = { entries: 0, low: 0, spot: 0, rain: 0, night: 0, group: 0, life: 0, carried: 0, fromDossier: 0, rd: 0 };
/** Round 180 (the review hand-off's 68): the pages whose map marker and climate's typical cell lie either side of the equator. */
const hemiDisagree: string[] = [];
/** The build check of round 180: every such page, in hemispheres.txt beside the index, its season now read at the cell. */
function hemispheresLine(): string {
  if (hemiDisagree.length) writeFileSync('hemispheres.txt', [...hemiDisagree].sort().join('\n') + '\n');
  else if (existsSync('hemispheres.txt')) unlinkSync('hemispheres.txt');
  return `  hemispheres: ${hemiDisagree.length} page${hemiDisagree.length === 1 ? '' : 's'} whose map marker and typical climate cell lie either side of the equator, the season read at the cell${hemiDisagree.length ? ' (hemispheres.txt)' : ''}`;
}
const c5Line = () => `  ${c5.low} of the ${c5.entries} entries with a record low (low), ${c5.spot} with where it was read (spot), ${c5.rain} with the rain a year and the season (rain, yr), ${c5.night} with the coldest month's mean night (night), ${c5.group} with a care group (group), ${c5.life} with Kew's life form (life), ${c5.rd} with the day its habitat figures were read (rd); first seen (first): ${c5.carried} as the index before gave it, ${c5.fromDossier} the earliest day the dossier records${firstsHeld?.size ? '' : ' (no index before held one)'}`;
function firstsBefore(): Map<string, number> {
  if (firstsHeld) return firstsHeld;
  const at = fixtures ? `${outDir}/index.json` : `${outDir}/s/v${DOSSIER_V}/index.json`;
  try { firstsHeld = firstsOf(JSON.parse(readFileSync(at, 'utf8'))); } catch { firstsHeld = new Map(); }
  return firstsHeld;
}

/** Every dossier on disk, as index entries. The corpus is the files; the index is derived from them. */
/** Dossiers under a name the backbone does not accept: seen on the last scan, so --index can list them. */
let notAccepted: Array<{ key: PageId; name: string; status: string; records: number }> = [];
/** Dossier files on disk the last scan could not read (a write cut off by Ctrl-C or a crash): left out of the index, and said (round seventy-two). */
let unreadable: string[] = [];
/** The old addresses of pages merged into the pages on disk (`occurrences.keys[].slug`; round seventy-three), read by `scanDossiers`. */
let aliases: Alias[] = [];
/**
 * `stamp`: when the index is being written, each dossier's substance stamp is checked and, where a fill, a prune or a
 * hand edit changed the dossier since, written again with today's day (or, never stamped, its last reading); only those
 * files are rewritten (round sixty-three; src/lib/dossier/changed.ts).
 */
/** The pages whose change stamp the last scan moved (round 253's check). */
const stampedKeys = new Set<string>();

/**
 * Round 253, the change check (scripts/index-moves.ts): this index's figures against the last index's, for the pages no
 * step wrote since; said, listed in index-moves.txt, then kept for the next index, and the ledger emptied.
 */
let partsHeld: Record<string, number> = {};
function changeCheck(index: ReadonlyArray<IndexEntry>): void {
  const at = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const now = figuresOf(index, at, partsHeld);
  const before = (() => { try { return existsSync(FIGURES_FILE) ? (JSON.parse(gunzipSync(readFileSync(FIGURES_FILE)).toString('utf8')) as Figures) : null; } catch (e) { console.error(`  the change check: ${FIGURES_FILE} could not be read (${e instanceof Error ? e.message : String(e)}), so nothing is compared this time`); return null; } })();
  const written = existsSync(LEDGER_FILE) ? ledgerKeys(readFileSync(LEDGER_FILE, 'utf8')) : new Set<string>();
  if (!before) console.log(`  the change check: not run, no figures kept by an earlier index (${FIGURES_FILE}); this index's are kept for the next`);
  else {
    const m = compareFigures(before, now, written, stampedKeys);
    for (const line of movesWords(m, before.at)) console.log(line);
    writeFileSync(MOVES_FILE, movesText(m, before.at, at));
    console.log(lostWords(before, partsHeld)); // round 385: a part of the page a walk dropped
    const lost = lostParts(before.fields, partsHeld);
    // Round 254: a finding is held until it has been read. An index run inside a step (a fill's own) replaced the kept
    // figures, so the plan's own index, the one its review reads, compared only with it: the 12 December run's 19 moves
    // were found at 02:40 and gone from the review. While pages moved with no step writing them, the figures and the
    // ledger kept stay as they are, so every later index names the same pages, until --accept-moves takes this index's.
    if ((m.moved.length || m.unwrittenStamps.length || lost.length) && !acceptMoves) {
      console.log(`  the change check: the figures of ${before.at} and the ledger are kept until these are read; index-moves.txt lists them; --index --accept-moves takes this index's`);
      writeFileSync(HELD_FILE, `${before.at}\n`);
      return;
    }
  }
  writeFileSync(`${FIGURES_FILE}.tmp`, gzipSync(JSON.stringify(now)));
  renameSync(`${FIGURES_FILE}.tmp`, FIGURES_FILE);
  writeFileSync(LEDGER_FILE, '');
  if (existsSync(HELD_FILE)) rmSync(HELD_FILE);
}

function scanDossiers(stamp = false): Array<IndexEntry & { status?: string }> {
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  if (!existsSync(dir)) return [];
  const out: Array<IndexEntry & { status?: string }> = [];
  const withClimate: Array<{ key: PageId; gbif?: number; months: Array<{ tmax: number; tmin: number; precipMm: number }> }> = [];
  // Each entry's file, read again for its photographs once the reference's names are known (round seventy-nine: held
  // until then, every page's photographs were most of the build's memory at the full list's 48,368).
  const forPhotos: string[] = [];
  let stamped = 0;
  stampedKeys.clear();
  notAccepted = [];
  unreadable = [];
  aliases = [];
  c5.entries = c5.low = c5.rain = c5.night = c5.group = c5.life = c5.carried = c5.fromDossier = 0;
  partsHeld = {};
  for (const f of readdirSync(dir)) {
    if (!DOSSIER_FILE.test(f)) continue;
    try {
      const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Dossierish;
      const st = stamp ? restamp(d, today(), sha1) : null;
      if (st) { d.changed = st; ledgerHeld(() => writeAtomic(`${dir}/${f}`, JSON.stringify(d))); stamped++; stampedKeys.add(d.key); }
      out.push(indexEntry(d));
      for (const k of heldParts(d as unknown as Record<string, unknown>)) partsHeld[k] = (partsHeld[k] ?? 0) + 1;
      for (const x of d.occurrences.keys ?? []) if (x.slug) aliases.push({ slug: x.slug, key: d.key });
      // GBIF's name for the page's key, where Kew's heads the page: the sheets answer a plant of that key by it (round eighty-five; review-c C4).
      const viaGbif = gbifAliasOf(d);
      if (viaGbif) aliases.push(viaGbif);
      forPhotos.push(`${dir}/${f}`);
      if (forNearest(d) && d.climate.status === 'ok') withClimate.push({ key: d.key, gbif: d.ids?.gbif, months: d.climate.months });
      if (d.name.status && d.name.status !== 'accepted') notAccepted.push({ key: d.key, name: d.name.scientific, status: d.name.status, records: d.occurrences.nOpenInRange + (d.occurrences.nRestrictedInRange ?? 0) + (d.occurrences.nOutsideRange ?? 0) });
    } catch {
      // A half-written file from a killed run: rebuilt when its name comes round, but never left out of the index without a
      // word (round seventy-two: one truncated dossier made an index of one species fewer, and --index said nothing).
      unreadable.push(f);
    }
  }
  // The second phase: each entry's tile, credit and count read again with the reference's names, as the Worker reads a
  // page (round seventy, a need of C; REVIEW-TRIAGE-69 C1 with C4), so an uploader's slip the page shows is shown here too.
  const held = heldNamesOf(out);
  out.forEach((e, i) => {
    const d = JSON.parse(readFileSync(forPhotos[i], 'utf8')) as Dossierish; // read whole a moment ago, and written by nothing since
    const p = photoFields({ key: d.key, name: d.name, photos: d.photos }, held);
    // In the entry's own order, the credit after the thumbnail, whatever the first phase found: the first phase reads a
    // dossier's stored judgement (round seventy-six) and found a credit where before it found none, and a credit put back
    // at the end moved bytes of the index on a second run that changed nothing.
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(e)) {
      if (k === 'credit') continue;
      if (k === 'thumb') { o.thumb = p.thumb; if (p.credit) o.credit = p.credit; continue; }
      o[k] = k === 'photos' ? p.photos : v;
    }
    for (const k of Object.keys(e)) delete (e as unknown as Record<string, unknown>)[k];
    Object.assign(e, o);
  });
  if (stamped) console.log(`  ${stamped} dossier${stamped === 1 ? '' : 's'} changed since ${stamped === 1 ? 'its' : 'their'} last stamp (or never stamped): the day each last changed written into the file, for the sitemap`);
  // "Grows like": the six nearest habitat climates per species, by the distance in src/lib/core/near.ts, into the index.
  if (withClimate.length > 1) {
    const t0 = Date.now();
    // In one order whatever the file system lists (round seventy-eight): two species at one distance were ranked in the order
    // the files were read. The order is the one Windows lists files named by GBIF key in, the names before this round, so
    // the owner's corpus keeps every nearest list it had.
    const fileOrder = (x: { key: PageId; gbif?: number }) => `${x.gbif ?? x.key}.json`;
    withClimate.sort((a, b) => (fileOrder(a) < fileOrder(b) ? -1 : fileOrder(a) > fileOrder(b) ? 1 : 0));
    const near = nearestByClimate(withClimate, 6);
    for (const e of out) {
      const n = near.get(e.key);
      if (n?.length) e.near = n;
    }
    console.log(`  nearest habitat climates for ${withClimate.length} species (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
  return out;
}

/**
 * `--renew` (round eighty, X): a page built before the day GBIF made the download this build reads is built again, and a
 * page built since is kept as any clean page is, so a build that stops goes on where it stopped. The full build's plan
 * gives it: without it the list's build kept round seventy-eight's 8,945 pages as they were ("kept (clean)": their
 * climate settled, no source refused), with round seventy-two's records, without the institution rule, the other keys
 * or the merges, which only a build of the page reads. Set once the download is read (`renewBefore`).
 */
const renew = args.includes('--renew');
let renewBefore: string | undefined;
const builtBeforeRenewal = (d: { built?: string }) => !!renewBefore && !(String(d.built ?? '') >= renewBefore);

function needsRebuild(key: number): boolean {
  const id = idOfGbif(key);
  const p = id ? `${outDir}/${dossierPath(id)}` : null;
  if (!p || !existsSync(p)) return true;
  try {
    const d = JSON.parse(readFileSync(p, 'utf8')) as { built?: string; climate?: { status: string }; upstream?: Record<string, { status: string }> };
    if (builtBeforeRenewal(d)) return true;
    // 'none' is a settled answer (too few records, no verified range, a cultigen), not a failure: it is redone by
    // --rederive when the rules change, not on every run. 'pending' and 'refused' are unfinished and are retried.
    if (d.climate?.status === 'pending' || d.climate?.status === 'refused') return true;
    // A source this run is skipping anyway cannot be the reason to rebuild.
    return Object.entries(d.upstream ?? {}).some(([k, u]) => !skip.some((x) => k === x || k.startsWith(x + '.')) && (u.status === 'refused' || u.status === 'error'));
  } catch {
    return true;
  }
}

/**
 * Round seventy-nine (`build-kew.ts`): the species to build from Kew's file (plant_name_id → name), the species read from
 * it, and whether a page without a GBIF key is on disk under an id. Such a page is rebuilt when it is not there, or a
 * source it asked refused or failed; its climate is pending for good (GBIF's records are not asked), so that is no reason.
 */
const kewWanted = new Map<string, string>();
const kewSpecies = new Map<string, KewSpecies>();
function readKewPrev(id: PageId): Dossier | null {
  const p = `${outDir}/${dossierPath(id)}`;
  try { return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as Dossier) : null; } catch { return null; }
}
const kewOnDisk = (id: PageId) => id.startsWith('k') && (() => { const d = readKewPrev(id); return !!d && d.ids?.gbif == null; })();
function needsKewRebuild(kewId: string): boolean {
  const d = readKewPrev(`k${kewId}` as PageId);
  if (!d) return true;
  if (builtBeforeRenewal(d)) return true;
  // The keys Kew's synonymy gives it (round seventy-nine): a page built without them, or with others, is built again, and
  // so is one whose records under them were not read.
  const want = (kewExtra.get(`k${kewId}`) ?? []).map((x) => x.key).sort((a, b) => a - b).join(',');
  const had = (d.occurrences?.keys ?? []).map((x) => x.key).sort((a, b) => a - b).join(',');
  if (want !== had || (want && (d.climate?.status === 'pending' || d.climate?.status === 'refused'))) return true;
  return Object.entries(d.upstream ?? {}).some(([k, u]) => !skip.some((x) => k === x || k.startsWith(x + '.')) && (u.status === 'refused' || u.status === 'error'));
}

let bulkStats: BulkStats | null = null;
/** What GBIF's kept answers gave this build (round eighty-nine). */
let answerStats: AnswerStats | null = null;
/** What an offline run did not send (round 279: offline fails closed), said at its end. */
let offlineStats: OfflineStats | null = null;
/** Kew's names answered from Kew's file this run (round seventy-eight), when `--bulk` holds it. */
let kewRowsStats: { answered: number; through: number } | null = null;
/** The batched sources of this run (round seventy-eight), when it asks Wikidata or Wikipedia. */
let batch: ReturnType<typeof batchSources> | null = null;
/** The download carried photographs: GBIF media is then the first wild-photo source, not a fallback. */
let mediaFromFiles = false;
/** Whether that download was asked with iNaturalist's dataset in it (round 357, part 3): without, it says nothing of iNaturalist's photographs. */
let mediaHasInat = true;
/** Kew's names below species from `--bulk` (round seventy-two, C1), for the build's iNaturalist filter. */
let kewInfra: KewInfra | undefined;
/**
 * The other GBIF keys each page reads records and photographs from (round seventy-three): `scripts/extra-keys.txt`, or the
 * file `--extra-keys` names. Every build reads it, so no rebuild of a page drops them; fixtures read none.
 */
const EXTRA_KEYS = (() => { const i = args.indexOf('--extra-keys'); return i >= 0 ? args[i + 1] : EXTRA_KEYS_FILE; })();
// With every merge of scripts/merged-pages.txt the list does not give a line (round eighty, A; X's need): the page joined
// reads the leaving page's key whatever the rule makes of it (`mergeKeys`), so the merge can be pruned.
const extraKeys: Map<number, ExtraKey[]> = fixtures ? new Map() : byPage(withMergeKeys(existsSync(EXTRA_KEYS) ? parseExtraKeys(readFileSync(EXTRA_KEYS, 'utf8')) : []).filter((k) => !k.pageId));
/**
 * The GBIF keys Kew's synonymy gives the pages without a GBIF key (round seventy-nine; the owner's decision on K's offer):
 * `scripts/extra-keys-kew.txt` (scripts/kew-extra-keys.ts writes it), or the file `--kew-extra-keys` names. Their records
 * are read into those pages, which keep no GBIF key of their own.
 */
const KEW_EXTRA_KEYS = (() => { const i = args.indexOf('--kew-extra-keys'); return i >= 0 ? args[i + 1] : KEW_EXTRA_KEYS_FILE; })();
// With the lines of scripts/extra-keys.txt that name a page without a GBIF key (round eighty, A: a page merged into one, as
// `mergeKeys` writes them), one line a key, the line of a merge first, so its old address is read.
/**
 * `--infra-keys <file>` (round eighty-six; review D's D6): the keys of varieties and subspecies GBIF files under another
 * page's key that Kew's synonymy places, same type, in a page without a GBIF key (`scripts/kew-extra-keys.ts
 * --infra-from-holder` writes them). Each is that page's key, and the page GBIF files it under leaves its records out
 * (`givenAway`). The owner adopted the rule after its dry run (7 November 2026: 429 keys on 338 pages; 170 pages gain a
 * habitat climate, 2 lose theirs), so `scripts/extra-keys-infra.txt` is read by default, as the other key files are.
 */
const INFRA_KEYS = (() => { const i = args.indexOf('--infra-keys'); return i >= 0 ? args[i + 1] : INFRA_KEYS_FILE; })();
const infraKeys: ExtraKey[] = fixtures ? [] : existsSync(INFRA_KEYS) ? parseExtraKeys(readFileSync(INFRA_KEYS, 'utf8')).filter((k) => k.from !== undefined && k.pageId) : args.includes('--infra-keys') ? (() => { console.error(`--infra-keys ${INFRA_KEYS}: no such file`); process.exit(2); })() : [];
const kewExtra: Map<string, ExtraKey[]> = fixtures ? new Map() : byPageId(oneLineAKey([...(existsSync(KEW_EXTRA_KEYS) ? parseExtraKeys(readFileSync(KEW_EXTRA_KEYS, 'utf8')) : []), ...withMergeKeys(existsSync(EXTRA_KEYS) ? parseExtraKeys(readFileSync(EXTRA_KEYS, 'utf8')) : []).filter((k) => k.pageId), ...infraKeys, ...(handExtraKeys() as ExtraKey[])]));
// Round 192 (67.8): the hand list's keys, matched by hand, read beside the rule's (said in the log at every build, rule 6).
{ const line = fixtures ? null : handKeysLine(); if (line) console.log(line); }
/** By the holder's GBIF key, the keys its page leaves out and the words its record says them with (D6). */
const givenAwayOf = new Map<number, { keys: Set<number>; words: string }>();
for (const k of infraKeys) {
  const g = givenAwayOf.get(k.from!) ?? { keys: new Set<number>(), words: '' };
  for (const x of [k.key, ...(k.with ?? [])]) g.keys.add(x);
  g.words = [g.words, `of GBIF's key ${k.key}, ${k.label}${k.with?.length ? `, and of the ${k.with.length} key${k.with.length === 1 ? '' : 's'} GBIF files under it,` : ''} left out: Kew's file holds it as ${kewPlantWords(k.kewLabel)}, whose page (${k.pageId}) reads them`].filter(Boolean).join('; ');
  givenAwayOf.set(k.from!, g);
}
/**
 * Why each page without a GBIF key that reads no key reads none (round eighty, R): `scripts/extra-keys-kew-none.txt`
 * (scripts/kew-extra-keys.ts writes it), or the file `--kew-no-keys` names. The build and `--fill kew-why` write it into
 * the page, which says it; without the file a page says the general reason.
 */
const KEW_NO_KEYS = (() => { const i = args.indexOf('--kew-no-keys'); return i >= 0 ? args[i + 1] : 'scripts/extra-keys-kew-none.txt'; })();
const kewNoKey = fixtures || !existsSync(KEW_NO_KEYS) ? new Map<string, never>() : parseNoKeys(readFileSync(KEW_NO_KEYS, 'utf8'));
/**
 * The botanic gardens, herbaria and zoos a record at which is left out (round seventy-nine, Q; `clean.ts`):
 * `scripts/institutions.txt`, Wikidata's, or the file `--institutions` names. Every build reads it; without the file each
 * page's record of the occurrence source says its records were not tested.
 */
const INSTITUTIONS = (() => { const i = args.indexOf('--institutions'); return i >= 0 ? args[i + 1] : 'scripts/institutions.txt'; })();
const places: PlaceIndex | undefined = existsSync(INSTITUTIONS) ? new PlaceIndex(parsePlaces(readFileSync(INSTITUTIONS, 'utf8'))) : undefined;
/**
 * The regions' shapes for the range test (round eighty, A; `tdwg-shapes.ts`): scripts/tdwg3-shapes.json, made by
 * scripts/dev/r80a-tdwg-shapes.py from Natural Earth (public domain). Every build reads it; since round eighty-four a build
 * (but `--fixtures`) refuses to start without it (the boxes alone let Aloe vera's climate in from Fujairah), and every
 * page's record says which test each record had, and by which rule (`occurrences.rangeRule`).
 */
/**
 * The default points (round eighty, A; `default-points.ts`): scripts/default-points.txt, written by --list-default-points
 * from the dossiers on disk. Every build reads it; a record at one is left out, and counted.
 */
const DEFAULT_POINTS = 'scripts/default-points.txt';
const defaults: Set<string> | undefined = !fixtures && existsSync(DEFAULT_POINTS) ? parseDefaultPoints(readFileSync(DEFAULT_POINTS, 'utf8')) : undefined;
/**
 * Round 349 (D165; `notes-left-out.ts`): the fixed file of records whose own notes say the plant was planted or tended,
 * `<bulk>/notes-left-out-<download key>.tsv`, made once by scripts/dev/notes-left-out-file.ts from round 347's pass of word
 * list 1.6 (reply 64). Read from --bulk's folder, or from bulk\ where it holds a download; a build that derives pages from a download
 * the file was read over (`NOTES_DOWNLOAD_KEY`) with no such file, in a checkout of the site, refuses (`notesMissing`), so
 * no later build puts the records back. A build from any other download (a new download before its own pass and round)
 * reads none, warns in a checkout (D165: planted records are never wild), and its pages make no claim about notes either
 * way; the tests' builds, in folders of their own, read none and say so quietly. Fixtures read none.
 */
const NOTES_DIR = fixtures ? undefined : bulkDir ?? (existsSync('bulk/download.json') ? 'bulk' : undefined);
// A download in parts (round 292's SQL parts) has no key of its own: its parts' keys, joined, name its file.
const notesDl = NOTES_DIR && existsSync(`${NOTES_DIR}/download.json`) ? (JSON.parse(readFileSync(`${NOTES_DIR}/download.json`, 'utf8')) as { key?: string; parts?: Array<{ key?: string }> }) : undefined;
const notesPath = notesDl ? `${NOTES_DIR}/notes-left-out-${notesDl.key ?? (notesDl.parts ?? []).map((x) => x.key).join('+')}.tsv` : undefined;
const notesFile: NotesFile | undefined = notesPath && existsSync(notesPath) ? (() => { const t = readFileSync(notesPath, 'utf8'); return parseNotesFile(t, createHash('sha256').update(t).digest('hex')); })() : undefined;
const notesKey = notesPath ? notesPath.replace(/^.*notes-left-out-(.*)\.tsv$/, '$1') : undefined;
// A build of the site's own pages is one run in a checkout of it (svelte.config.js beside it); the tests' builds run in a
// folder of their own, some from a copy of the real download's key, and are neither refused nor warned.
const siteBuild = existsSync('svelte.config.js');
const notesMissing = !!bulkDir && !fixtures && siteBuild && !notesFile && notesKey === NOTES_DOWNLOAD_KEY ? notesPath : undefined;
/** The page's own Kew entry for a GBIF key, once the list or the disk says it (round eighty, A): `bulkFetcher`'s and `crossIds`' reading. */
let entryOfKey: ((key: number) => string | undefined) | undefined;
/** The names Kew's file holds with the same type as a page's Kew entry (round eighty-five, H), read with Kew's rows by `--bulk`. */
let kewSameTypeOf: ((entry: string) => SameTypeName[] | undefined) | undefined;
const regions: RegionTester | undefined = !fixtures && existsSync(SHAPES_FILE) ? regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile) : undefined;
/** The list's lines and a line for every merge the list does not give one (round eighty, A; `mergeKeys`). */
function withMergeKeys(keys: ExtraKey[]): ExtraKey[] {
  const ms = existsSync(MERGES_FILE) ? parseMerges(readFileSync(MERGES_FILE, 'utf8')) : [];
  return withMergeExcept(oneLineAKey([...keys, ...mergeKeys(ms, keys, slugify)]), ms);
}
/** Of a page's lines for one key, one: a merge's (which names the old address) before any other (round eighty, A). */
function oneLineAKey(keys: ExtraKey[]): ExtraKey[] {
  const by = new Map<string, ExtraKey>();
  for (const k of keys) { const id = `${k.pageId ?? k.page}:${k.key}`; const was = by.get(id); if (!was || (!was.merged && k.merged)) by.set(id, was && !k.except && was.except ? { ...k, except: was.except } : k); }
  return [...by.values()];
}
/** The pages merged into another by the owner's decision (round seventy-three): `scripts/merged-pages.txt`. */
const MERGES = MERGES_FILE;
const merges = (): Merge[] => (existsSync(MERGES) ? parseMerges(readFileSync(MERGES, 'utf8')) : []);

/**
 * "About the genus": one Wikipedia lead per genus in the index, quoted like a species' summary, written to s/v<N>/g/<slug>.json.
 * A genus with a record already is left alone unless --force; none (no article, or a disambiguation) is a settled answer and
 * is kept too, so a rerun costs one request per six new genera (round 399). Nothing on the page is drawn from it beyond the quotation.
 */
async function fillGenera(): Promise<void> {
  const idx = scanDossiers();
  const known = new Map<string, GenusKnown & { epithets: Set<string> }>();
  for (const e of idx) { const g = genusOf(e.name), k = known.get(g) ?? { family: e.family, epithets: new Set<string>() }; const ep = e.name.replace(/×\s*/g, '').split(' ')[1]; if (ep) k.epithets.add(ep); known.set(g, k); }
  const genera = [...known.keys()].sort();
  const dir = `${outDir}/s/v${DOSSIER_V}/g`;
  mkdirSync(dir, { recursive: true });
  const f = upstream();
  let ok = 0, none = 0, refused = 0, kept = 0, standing = 0;
  console.log(`${genera.length} genera in the index; asking Wikipedia for each${force ? '' : ' without a record, or whose quotation is not about it'}…`);
  // Round 399: six genera a request, each under its three titles; the passed-by first, so a rerun asks only what is left.
  const file = (g: string) => `${dir}/${slugify(g)}.json`;
  const before = (g: string) => (existsSync(file(g)) ? readFileSync(file(g), 'utf8') : undefined);
  const todo = genera.filter((g) => !genusPassedBy(before(g), force, known.get(g)));
  kept = genera.length - todo.length;
  for (let i = 0; i < todo.length; i += GENERA_PER_ASK) {
    const part = todo.slice(i, i + GENERA_PER_ASK), answers = await genusLeads(f, part.map((g) => ({ g, known: known.get(g)! })));
    for (const g of part) {
      // A request not answered leaves an earlier lead or "no article" as it was, and is counted (round eighty-six, final
      // review S3: `--force` wrote "refused" over a genus's lead on a 429; `genus-fill.ts`).
      const a = genusAnswer(g, slugify(g), before(g), answers.get(g)!, new Date());
      if (a.write) writeAtomic(file(g), JSON.stringify(a.write, null, 1)); // an uploaded file of the corpus: whole or not at all (round eighty-five; A19)
      if (a.outcome === 'ok') ok++;
      else if (a.outcome === 'none') none++;
      else refused++;
      if (a.keptOnFailure) standing++;
    }
    process.stdout.write(`\r  ${Math.min(i + GENERA_PER_ASK, todo.length)} of ${todo.length}…   `);
  }
  if (refused) unfinished();
  console.log(`\n  ${ok} genera with a lead, ${none} with no article, ${refused} refused or not answered${refused ? ` (${standing} of them keep the lead or "no article" read before, ${refused - standing} written "refused"; run --fill genus again: it asks those with neither)` : ''}, ${kept} kept from before → ${dir}/`);
}

/**
 * `--fill openalex` (round 133; SPECIES 23 with HANDOFF round 8; docs/PLAN-133.md): the papers whose title names the
 * page's accepted name, with a DOI, as OpenAlex counts them (`titleLiterature`): one request a page where it has 200
 * works or fewer, three where it has more. Literature was off from round seventy-eight because OpenAlex's searches cost
 * money past a key's free daily allowance; this fill keeps to a day's allowance of its own (`--openalex-budget`, 1,000 by
 * default, about the free allowance: nothing is spent), counted in cache/day-budget/ as iNaturalist's and BHL's are, and
 * at it stops (exit 3) and carries on the next day. The key is read from bulk/openalex-key.txt (or
 * `--openalex-key-file`), put in the query string as OpenAlex asks, never printed or written. A page asked under this
 * rule is passed by (`--again` asks every one). A page whose name is not a two-word species name is not asked. No index.
 */
async function fillLiterature(): Promise<void> {
  const keyFile = args[args.indexOf('--openalex-key-file') + 1] && args.includes('--openalex-key-file') ? args[args.indexOf('--openalex-key-file') + 1] : `${bulkDir ?? 'bulk'}/openalex-key.txt`;
  let key = '';
  try { key = readFileSync(keyFile, 'utf8').trim(); } catch { /* said below */ }
  if (!key) { console.error(`--fill openalex: no key in ${keyFile}; nothing asked. OpenAlex's searches need one (free, from openalex.org).`); process.exitCode = 2; return; }
  const budget = Number(args[args.indexOf('--openalex-budget') + 1]) > 0 && args.includes('--openalex-budget') ? Number(args[args.indexOf('--openalex-budget') + 1]) : 1000;
  const host = 'api.openalex.org';
  const counts = {
    read: (d: string) => { try { return Number(readFileSync(`${BUDGET_ROOT}/${d}-${host}.txt`, 'utf8')) || 0; } catch { return 0; } },
    write: (d: string, n: number) => { try { mkdirSync(BUDGET_ROOT, { recursive: true }); writeFileSync(`${BUDGET_ROOT}/${d}-${host}.txt`, String(n)); } catch { /* not kept: the count starts again */ } }
  };
  const f = dayBudget(upstreamApi(), host, budget, counts);
  const store = diskStore();
  const again = args.includes('--again');
  const at = new Date().toISOString();
  const c = { asked: 0, ok: 0, none: 0, unanswered: 0, passed: 0, notSpecies: 0, papers: 0, requests: 0 };
  let stopped = '';
  console.log(`Asking OpenAlex for the papers whose title names each page's species, with a DOI, at most ${budget} requests a UTC day (${f.used()} used today)…`);
  for (const file of store.files()) {
    let d: Dossier;
    try { d = store.read<Dossier>(file); } catch { continue; }
    if (!again && d.upstream.openalex && /title rule/.test(d.upstream.openalex.detail ?? '') && d.upstream.openalex.status !== 'refused') { c.passed++; continue; }
    const name = d.name.scientific;
    if (!/^[A-Z][a-z-]+ [a-z-]+$/.test(name)) { c.notSpecies++; continue; }
    const r = await titleLiterature(f, name, key);
    c.asked++;
    c.requests += 'asked' in r && r.asked ? r.asked : 1;
    if (r.status === 'refused' && /allowance of \d+ requests is spent/.test(r.detail)) { stopped = r.detail; c.asked--; break; }
    if (r.status === 'ok') {
      d.literature = r.data.papers.map(({ title, year, doi, url, authors, venue, kind, free, cited, list, field }) => ({ title, year, doi, url, authors, venue, kind, free, cited, list, ...(field ? { field } : {}) }));
      d.literatureCounts = { total: r.data.total, decades: r.data.decades, ...(r.data.other != null ? { other: r.data.other, read: r.data.read } : {}) };
      d.upstream.openalex = { status: 'ok', at, detail: `title rule: ${r.data.total} works name it in their title, with a DOI` };
      c.ok++; c.papers += r.data.papers.length;
    } else if (r.status === 'none') {
      d.literature = []; d.literatureCounts = { total: 0, decades: [] };
      d.upstream.openalex = { status: 'none', at, detail: 'title rule: no article, review, book chapter or preprint with a DOI names it in its title' };
      c.none++;
    } else {
      // Not answered: said so on the page (rule 2), and asked again by the next run.
      d.upstream.openalex = { status: 'refused', at, detail: `title rule: ${'detail' in r && r.detail ? r.detail : 'OpenAlex did not answer'}` };
      c.unanswered++;
    }
    store.write(file, d);
    if (c.asked % 100 === 0) process.stdout.write(`\r  ${c.asked} asked: ${c.ok} with papers, ${c.none} with none…   `);
  }
  console.log(`\r  OpenAlex on ${today()}: ${c.asked} pages asked (${c.requests} requests; ${f.used()} of the day's ${budget} used): ${c.ok} with papers (${c.papers} listed), ${c.none} with none under the title rule${c.unanswered ? `, ${c.unanswered} not answered (asked again by the next run)` : ''}; ${c.passed} asked before and passed by; ${c.notSpecies} not a two-word species name, not asked.${stopped ? ` Stopped at the day's allowance (${stopped}): run --fill openalex again tomorrow; it asks only what is left.` : ''}`);
  if (stopped || c.unanswered) unfinished();
}

/**
 * Photographs from iNaturalist for every dossier that has none of them yet: the taxon lookup (unless Wikidata already gave
 * the id), then the wild and cultivated sets. With iNaturalist's open data (`openWild`; round seventy-nine), the wild set
 * is read from it wherever it holds the taxon, at no request and whatever GBIF's download gave, and:
 *   - `--wild` reads the wild set alone, from the open data alone, for every dossier with an iNaturalist id, in one pass;
 *     it asks iNaturalist nothing (a dossier without an id waits for the next fill, which asks its taxon by name);
 *   - `--cultivated` asks iNaturalist for the cultivated set (and a taxon by name), and reads the wild set only from the
 *     open data;
 *   - neither asks iNaturalist only for what the open data cannot give: a taxon by name, the cultivated set, and the wild
 *     set of a taxon the open data does not hold (one newer than its export).
 *
 * Round eighty (agent I), gentler and smarter, after iNaturalist throttled the owner's first fill:
 *   - every id no build or fill has checked is checked first, thirty a request (`fillInatIds`, `unchecked`), an inactive
 *     one followed to its current taxon by the build's rule, so no set is asked of a taxon iNaturalist has retired;
 *   - the observation searches are asked several taxa a request, ahead of their pages (`inat-batch.ts`: up to 50 taxa a
 *     cultivated search, 6 of like size a most-voted wild search, 200 observations, only the fields read);
 *   - a wild set of the API's builds before the open data (round seventy-eight's, which the open data's pass passed by) is
 *     read again: from the open data where its set is the whole set, else the API's 24 most voted (agent V's rule), so
 *     every wild set is read as `/about/how` says, and names its observers;
 *   - a CC0 photograph whose credit names no one is read again (from the open data at no request, or its set asked);
 *   - with Kew's file (`--bulk`), the sets are read with Kew's filter of descendants, and the page marked, so the step
 *     after (`fillInatDescendants`) passes it by;
 *   - a run of 429s is iNaturalist's throttle: waited out at length (30, 60, then 120 minutes) and the fill goes on; said
 *     as a throttle, never as the day's allowance, which is its own stop.
 */
async function fillPhotos(): Promise<void> {
  const cultivatedOnly = args.includes('--cultivated');
  const wildOnly = args.includes('--wild');
  const open = openWild();
  if (wildOnly && !open) { console.error(`--fill inat --wild reads iNaturalist's open data: run scripts/inat-open-load.ts first, then --bulk <dir> with inat-wild.jsonl in it (or --inat-open <file>)`); process.exitCode = 2; return; }
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  type D = InatKewDossier & { key: PageId; name: { scientific: string; family?: string; synonyms?: string[] }; ids: { gbif?: number; inat?: number }; links: Record<string, string>; photos: Array<{ src: string; captive?: boolean; licence?: string; attribution?: string }>; upstream: Record<string, { status: string; at?: string; detail?: string }> };
  const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as D;
  // `--wild` asks iNaturalist nothing: anything but the open data's answer is refused, never sent.
  const bf = wildOnly ? null : inatBatched(upstreamApi());
  const f = wildOnly ? heldWild((async () => ({ status: 'refused', detail: 'not asked: --fill inat --wild asks iNaturalist nothing' })) as unknown as ReturnType<typeof makeFetcher>, open, inatOpenHeld) : open ? heldWild(bf!, open, inatOpenHeld, { mostVoted: !cultivatedOnly }) : bf!;
  let done = 0;
  let todoN = 0;
  let left = 0;
  const waits = throttleWaits();
  let files: string[] = [];
  // The pages to fill, by path (each read again when its turn comes), with what each needs asked again.
  let todo: Array<{ path: string; againWild: boolean; againCult: boolean }> = [];
  let n = { mostVoted: 0, apiEra: 0, cc0: 0, noTaxon: 0, unchecked: 0, kew: 0 };
  let votedUnanswered = 0;
  let againUnanswered = 0;
  // Round eighty-one (review B2): a page whose request iNaturalist did not answer is left to be asked again, never
  // written "error" and counted done; a run of them (the network gone) stops the day's run, which then exits unfinished.
  const runStart = new Date().toISOString();
  let unanswered = 0;
  let noAnswerRun = 0;
  let lastNoAnswer = '';
  const NO_ANSWER_RUN = Number(process.env.CULTIFOLIO_NO_ANSWER_RUN) || 5;
  let entries: Array<{ key: number; name: string; family?: string }> = [];
  // The reference's species by name: iNaturalist's taxon filed under another species of it is never taken (round sixty-nine; triage-68 M6).
  let byName = new Map<string, number>();
  const unnamedCc0 = (p: { src: string; licence?: string; attribution?: string }) => p.src === 'inat' && p.licence === 'cc0' && /^no rights reserved$/i.test((p.attribution ?? '').trim());
  // Kew's names below species (round seventy-two, C1), read once for this step and the descendants step after it.
  const kewLoaded = bulkDir && !wildOnly ? await loadKewInfra(bulkDir) : null;
  scan();
  const todoN0 = todo.length;
  function scan(): void {
  files = existsSync(dir) ? readdirSync(dir).filter((x) => DOSSIER_FILE.test(x)) : [];
  todo = [];
  n = { mostVoted: 0, apiEra: 0, cc0: 0, noTaxon: 0, unchecked: 0, kew: 0 };
  entries = [];
  byName = new Map<string, number>();
  // By GBIF key (round seventy-eight): what iNaturalist's and GBIF's answers are judged against.
  for (const file of files) {
    const d = read(`${dir}/${file}`);
    // A page without a GBIF key (round seventy-nine) holds its name as 0, which no GBIF key is, so no page takes its taxon.
    byName.set(d.name.scientific.toLowerCase(), d.ids.gbif ?? 0);
    if (d.ids.gbif != null) entries.push({ key: d.ids.gbif, name: d.name.scientific, family: d.name.family });
    const settled = (k: string) => ['ok', 'none'].includes(d.upstream?.[k]?.status ?? '');
    const wildRow = d.upstream?.['inat.photos.wild'];
    // A "not asked: already from the GBIF download" stands only while those photographs are here (round sixty-seven; triage-66 N4).
    // With the open data, the wild set costs nothing, so a "not asked" for the GBIF download's photographs is asked now (round seventy-nine).
    const wildDone = settled('inat.photos.wild') || (!open && (wildRow?.detail ?? '').startsWith('not asked') && d.photos.some((p) => p.src === 'gbif' && !p.captive && !p.shared?.length));
    // `--cultivated`: the cultivated set alone, the one the open data cannot give (round seventy-eight).
    // A cultivated record of the rule before (research grade and captive, which finds nothing) is asked again (round seventy-eight).
    const cultDone = inat.cultivatedSettled(d.upstream?.['inat.photos.cultivated']);
    // Round eighty (agent V): a wild set the open data gave as its 24 newest, of a taxon it holds more than 24 of, is asked
    // of the API for its 24 most voted, by a fill that asks the API (neither --wild nor --cultivated); once, since the
    // API's answer is recorded as the API's.
    const votedToAsk = !wildOnly && !cultivatedOnly && mostVotedToAsk(open, d.ids.inat, wildRow);
    // `--wild`: a dossier with an iNaturalist id whose wild set the open data holds (one without waits for the next fill).
    // A page without a GBIF key (round seventy-nine, agent K's) only once its id has passed Kew's names (`inat.taxon` ok):
    // an id its Wikidata item gave, not yet checked, waits for the fill that checks it.
    const idChecked = d.ids.gbif != null || d.upstream?.['inat.taxon']?.status === 'ok';
    const held = !!open && !!d.ids.inat && open.holds(d.ids.inat) && open.active(d.ids.inat) !== false;
    // Round eighty (agent I): a wild set the API gave before the open data (round seventy-eight's builds, carried since),
    // of a taxon the open data holds, is read again as the rule now reads it: from the open data where its set is the
    // whole set, else the API's 24 most voted (V's rule); never by `--cultivated`, and by `--wild` only from the file.
    const apiEra = !cultivatedOnly && held && settled('inat.photos.wild') && !(wildRow?.detail ?? '').startsWith(OPEN_WILD_RULE) && !(wildRow?.detail ?? '').includes(MOST_VOTED_RULE) && (!wildOnly || (open!.count(d.ids.inat!) ?? 0) <= WILD_PER_TAXON);
    // A CC0 photograph whose credit names no one (round eighty): its set read again, which names the observer.
    const cc0Wild = !cultivatedOnly && held && settled('inat.photos.wild') && d.photos.some((p) => unnamedCc0(p) && !p.captive) && (!wildOnly || (open!.count(d.ids.inat!) ?? 0) <= WILD_PER_TAXON);
    const cc0Cult = !wildOnly && !!d.ids.inat && cultDone && d.photos.some((p) => unnamedCc0(p) && !!p.captive);
    // A page whose names Kew places a taxon below under another species, not yet read against Kew's file (round eighty):
    // its sets read again with Kew's filter, the wild set from the open data at no request where it is the whole set,
    // the cultivated set (where it holds photographs) in a batch, so the page is marked and the descendants step does not
    // ask its taxon's children, a request a page (about one page in five; their marks did not survive the full build).
    const kr = kewLoaded && held ? kewReading(d, kewLoaded.kew, kewLoaded.day) : null;
    const kewAgain = !!kr && !kr.mark.split('; ').every((m) => (wildRow?.detail ?? '').includes(m)) && (!wildOnly && !cultivatedOnly);
    if (kewAgain) n.kew++;
    // Round 453: "two taxa answered", one of them a species and the other its own subspecies, is one answer now: asked again.
    const oneNow = !wildOnly && !cultivatedOnly && !d.ids.inat && inat.answeredNow(d.upstream?.['inat.taxon']);
    const againWild = apiEra || cc0Wild || kewAgain || oneNow, againCult = oneNow || cc0Cult || (kewAgain && cultDone && d.photos.some((p) => p.src === 'inat' && !!p.captive));
    const need = wildOnly ? (!wildDone || againWild) && !!d.ids.inat && idChecked && held : cultivatedOnly ? !cultDone || againCult : !wildDone || !cultDone || votedToAsk || againWild || againCult;
    if (need) {
      todo.push({ path: `${dir}/${file}`, againWild, againCult });
      if (votedToAsk) n.mostVoted++;
      if (apiEra) n.apiEra++;
      if (cc0Wild || cc0Cult) n.cc0++;
      if (!d.ids.inat) n.noTaxon++;
    }
    if (d.ids.gbif != null && d.ids.inat && d.upstream?.['inat.taxon']?.status !== 'ok') n.unchecked++;
  }
  todoN = todo.length;
  }
  const again = [n.apiEra ? `${n.apiEra} whose wild set the API gave before the open data, read again` : '', n.cc0 ? `${n.cc0} with a CC0 photograph whose credit names no one, read again` : '', n.noTaxon && !wildOnly ? `${n.noTaxon} without an iNaturalist taxon, asked by name` : '', n.kew ? `${n.kew} read again against Kew's file of ${kewLoaded!.day}, which places a taxon below one of their names under another species` : ''].filter(Boolean);
  console.log(wildOnly
    ? `${files.length} dossiers on disk; ${todo.length} with an iNaturalist taxon whose wild photographs the open data of ${open!.header.day} holds, read from it now${again.length ? ` (${again.join('; ')})` : ''}; iNaturalist is asked nothing…`
    : `${files.length} dossiers on disk; ${todo.length} without iNaturalist's ${cultivatedOnly ? 'cultivated photographs' : 'photographs'}${n.mostVoted ? ` (${n.mostVoted} of them for their 24 most-voted wild observations: the open data of ${open!.header.day} holds more than 24 of their taxon)` : ''}${again.length ? ` (${again.join('; ')})` : ''}; at most ${inatBudget} requests to iNaturalist today, ${budgetStore.read(today())} already made, one every 2 s, the observation searches several taxa a request${open ? `; the wild set from the open data of ${open.header.day} where it holds the taxon${cultivatedOnly ? '' : ' and 24 observations of it or fewer, else the API\'s most voted'}` : ''}…`);
  // Ids no build or fill has checked (round eighty): checked before any set is asked of them, thirty a request, and the
  // pages read again when the check changed one (an id followed, dropped or refused reopens the page's sets).
  if (!wildOnly && n.unchecked) {
    console.log(`  first, the ${n.unchecked} iNaturalist ids no build or fill has checked, checked with iNaturalist (thirty a request), an inactive one followed to its current taxon by the build's rule…`);
    for (;;) {
      const c = await fillInatIds(diskStore(), f, undefined, { unchecked: true });
      console.log(`  ${c.checked} ids checked: ${c.followed} inactive ids followed to their current taxon (or taxa given back), ${c.refused} whose taxon is not this species' (dropped, the name asked), ${c.dropped} inactive with no single current taxon (asked by name)${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : ''}`);
      if (c.followed || c.refused || c.dropped) scan();
      if (!c.failed) break;
      if (isThrottle(c.failed) || /allowance/.test(c.failed)) { if (await waitOut(c.failed)) continue; return stop(c.failed); }
      // Another failure (an error, GBIF not answering): the pages whose id is still unchecked wait for the next fill.
      unfinished();
      console.log(`  the check did not finish (${c.failed}): the pages whose id is not yet checked are left for the next fill.`);
      break;
    }
    if (todo.length !== todoN0) console.log(`  now ${todo.length} to fill.`);
  }
  const reference = referenceOf(entries);
  // The reference's names, so an observation iNaturalist files below this species that Kew holds as another is left out (round seventy-two).
  const heldOnDisk = indexHeld();
  const t0 = Date.now();
  /** The batches asked ahead: the pages of the next window whose sets go to the API (round eighty, `inat-batch.ts`). */
  const WINDOW = 300;
  let aheadTo = 0;
  async function ahead(from: number): Promise<string | undefined> {
    if (!bf || from < aheadTo) return undefined;
    aheadTo = from + WINDOW;
    const cult: number[] = [], wild: number[] = [];
    for (const { path, againWild, againCult } of todo.slice(from, aheadTo)) {
      const d = read(path);
      const id = d.ids.inat;
      if (!id || (d.ids.gbif == null && d.upstream['inat.taxon']?.status !== 'ok')) continue;
      if (!inat.cultivatedSettled(d.upstream['inat.photos.cultivated']) || againCult) cult.push(id);
      if (cultivatedOnly) continue;
      const row = d.upstream['inat.photos.wild'];
      const toApi = open?.holds(id) ? (open.count(id) ?? 0) > WILD_PER_TAXON && (mostVotedToAsk(open, id, row) || againWild) : !['ok', 'none'].includes(row?.status ?? '') && d.photos.filter((p) => p.src === 'gbif' && !p.captive && !p.shared?.length).length < 6;
      if (toApi) wild.push(id);
    }
    for (let i = 0; i < cult.length; i += CULTIVATED_BATCH) { const r = await bf.prefetch('cultivated', cult.slice(i, i + CULTIVATED_BATCH), 12); if (r) return r; }
    for (const g of wildGroups(wild, (t) => open?.count(t))) { const r = await bf.prefetch('wild', g, 24); if (r) return r; }
    return undefined;
  }
  for (let i = 0; i < todo.length; i++) {
    const r0 = await ahead(i);
    if (r0) { if (await waitOut(r0)) { aheadTo = i; i--; continue; } return stop(r0); }
    const { path, againWild, againCult } = todo[i];
    const d = read(path);
    // The page as it was read, so a page left unanswered is not written again unchanged (round eighty-one, the merge: its
    // file's time is what the index's stamp and the sitemap's day read).
    const was = JSON.stringify(d);
    const wasWild = d.upstream['inat.photos.wild'];
    // A page without a GBIF key (round seventy-nine): an id its Wikidata item gave, kept unchecked by a build that skipped
    // iNaturalist, is checked here by its own and Kew's names (`kewInatTaxon`), since `--fill inat-ids` passes it by.
    const unchecked = d.ids.gbif == null && !!d.ids.inat && d.upstream['inat.taxon']?.status !== 'ok';
    // An id the check above could not reach (round eighty): no set is asked of it until it is checked, by the next fill.
    if (!wildOnly && d.ids.gbif != null && d.ids.inat && d.upstream['inat.taxon']?.status !== 'ok') { left++; continue; }
    let id = unchecked ? undefined : d.ids.inat;
    if (!id) {
      // Asked as the build asks it (`taxonFor`; round seventy, second pass, triage-69 B5, B7), with the own names the
      // dossier holds: a taxon GBIF holds as another species of this reference is not taken.
      const own = d.name.scientific.toLowerCase();
      const heldElsewhere = d.ids.gbif != null ? heldElsewhereIn(byName, d.ids.gbif) : (x: string) => { const k = byName.get(x.toLowerCase()); return k != null && (k !== 0 || x.toLowerCase() !== own); };
      const owned = ownNames({ scientific: d.name.scientific, synonyms: d.name.synonyms ?? [], heldElsewhere });
      // A page without a GBIF key (round seventy-nine) by its own names alone (`kewInatTaxon`): nothing is judged at GBIF.
      const t = d.ids.gbif == null ? ((await kewInatTaxon(f, { scientific: d.name.scientific, own: owned, heldElsewhere, id: d.ids.inat })) as Awaited<ReturnType<typeof inat.taxonFor>>) : await inat.taxonFor(f, { scientific: d.name.scientific, key: d.ids.gbif, family: d.name.family, own: owned, sameType: [], heldElsewhere, reference });
      if (t.status === 'refused') { if (await waitOut(t.detail)) { i--; continue; } return stop(t.detail); }
      // What `--fill inat-ids` said of an id it dropped stays before the name search's answer (`inatTaxonRow`; round seventy, S-B7).
      d.upstream['inat.taxon'] = inatTaxonRow(d.upstream['inat.taxon'], t, new Date().toISOString());
      if (t.status === 'error') {
        // Not "no taxon of this name": the lookup broke. Left for the next fill (round eighty-one); an answer the host gave
        // as an error (a status, not a dropped connection) is recorded, so a second run that meets it again goes on.
        const how = notAnswered(t, d.upstream['inat.photos.wild']);
        if (how !== 'no answer') { d.upstream['inat.photos.wild'] = { status: 'error', at: new Date().toISOString(), detail: t.detail }; writeAtomic(path, JSON.stringify(d)); }
        if (how === 'again') done++; else unanswered++;
        if (noAnswerRun >= NO_ANSWER_RUN) return stop(noAnswerWhy());
        continue;
      }
      answeredNow();
      if (t.status === 'ok') id = d.ids.inat = t.data.id;
      else if (d.ids.gbif == null) { delete d.ids.inat; delete d.links.inat; }
    }
    if (!id) {
      d.upstream['inat.photos.wild'] = { status: 'none', at: new Date().toISOString(), detail: 'no iNaturalist taxon of exactly this name' };
      d.upstream['inat.photos.cultivated'] = { status: 'none', at: new Date().toISOString(), detail: `no iNaturalist taxon of exactly this name, so none of its ${inat.CULTIVATED_RULE}` };
      writeAtomic(path, JSON.stringify(d));
      done++;
      continue;
    }
    d.links.inat = `https://www.inaturalist.org/taxa/${id}`;
    // The GBIF download already carries iNaturalist's wild photographs (research-grade, open licences): when six or more
    // are there, the wild set is not asked for again; the cultivated set, which GBIF never has, always is.
    const settled = (k: string) => ['ok', 'none'].includes(d.upstream[k]?.status ?? '');
    // Round 453: those another page holds too are shown by neither, so they do not count: 15 pages were left with none.
    const wildFromGbif = d.photos.filter((p) => p.src === 'gbif' && !p.captive && !p.shared?.length).length;
    // The open data's answer costs no request, so it is read whatever GBIF gave; the API's only where it was asked before.
    // Round eighty: the 24 most-voted, where the open data gave its 24 newest of a taxon it holds more than 24 of.
    const voted = !wildOnly && !cultivatedOnly && mostVotedToAsk(open, id, d.upstream['inat.photos.wild']);
    const held = !!open && open.holds(id) && open.active(id) !== false;
    const askWild = wildToAsk({ held, settled: settled('inat.photos.wild') && !againWild, wildOnly, cultivatedOnly, wildFromGbif }) || voted;
    // Kew's filter of descendants (round seventy-two, C1; round eighty: read here, so the step after passes the page by).
    const kr = kewLoaded ? kewReading(d, kewLoaded.kew, kewLoaded.day) : null;
    const owner = { key: d.key, held: heldOnDisk, ...(kr ? { kew: kr.filter } : {}) };
    let wild = askWild ? await inat.photos(f, id, true, 24, owner) : null;
    if (wild?.status === 'refused') { if (await waitOut(wild.detail)) { i--; continue; } return stop(wild.detail); }
    // `--wild` (round eighty): a "none" for an id no build or fill has checked is not written: an inactive id holds no
    // observations, so "none" would be a false absence (Iris germanica's 57097). The fill checks the id first.
    if (wildOnly && wild?.status === 'none' && d.upstream['inat.taxon']?.status !== 'ok') {
      d.upstream['inat.photos.wild'] = { status: 'skipped', at: new Date().toISOString(), detail: `not asked: the open data holds no such observation of taxon ${id}, whose id is not yet checked with iNaturalist (an inactive id holds none); the next --fill inat checks it, then reads the set` };
      writeAtomic(path, JSON.stringify(d));
      done++;
      continue;
    }
    // A most-voted set the API did not answer (an error): the open data's set and its record stay, asked again by the next fill.
    if (voted && wild && wild.status !== 'ok' && wild.status !== 'none') { votedUnanswered++; wild = null; }
    // A set read again (round eighty: an API-era set, a credit naming no one) that did not answer keeps what it had, the same way.
    if (againWild && wild && wild.status !== 'ok' && wild.status !== 'none') { againUnanswered++; wild = null; }
    let cult = !wildOnly && (!inat.cultivatedSettled(d.upstream['inat.photos.cultivated']) || againCult) ? await inat.photos(f, id, false, 12, owner) : null;
    if (cult?.status === 'refused') { if (await waitOut(cult.detail)) { i--; continue; } return stop(cult.detail); }
    if (againCult && inat.cultivatedSettled(d.upstream['inat.photos.cultivated']) && cult && cult.status !== 'ok' && cult.status !== 'none') { againUnanswered++; cult = null; }
    // A set iNaturalist did not answer (round eighty-one, review B2): its row and photographs stay as they were, and the
    // page is left for the next fill; an error the host answered is recorded, and taken as the page's answer only when an
    // earlier run met it too (`notAnswered`), so one page iNaturalist cannot answer never holds the fill for ever.
    let pageLeft = false, wildNoAnswer = false;
    for (const [set, row] of [['wild', 'inat.photos.wild'], ['cult', 'inat.photos.cultivated']] as const) {
      const r = set === 'wild' ? wild : cult;
      if (r?.status !== 'error') { if (r) answeredNow(); continue; }
      const how = notAnswered(r, d.upstream[row]);
      if (how === 'again') continue;
      pageLeft = true;
      if (how === 'no answer') { if (set === 'wild') { wild = null; wildNoAnswer = true; } else cult = null; }
    }
    const fresh = [...(wild?.status === 'ok' ? wild.data : []), ...(cult?.status === 'ok' ? cult.data : [])];
    // iNat photos lead; whatever Commons or GBIF media gave earlier stays behind them. A set not asked for this time keeps what it had.
    d.photos = [...fresh, ...d.photos.filter((p) => p.src !== 'inat' || (wild == null && !p.captive) || (cult == null && p.captive))];
    const stamp = `filled ${new Date().toISOString().slice(0, 10)}`;
    // Read against Kew's file (round eighty): every iNaturalist set the page holds was read with the filter now.
    const kewDone = kr && wild && (cult || !d.photos.some((p) => p.src === 'inat' && p.captive)) ? `; ${kr.mark}` : '';
    // The open data's answer says so, and of which day (`openWildDetail`); the API's says the day it was filled.
    if (wild) d.upstream['inat.photos.wild'] = { status: wild.status, at: new Date().toISOString(), detail: `${'detail' in wild && wild.detail ? `${wild.detail}; ${stamp}` : stamp}${kewDone}` };
    else if (!cultivatedOnly && !wildOnly && !wildNoAnswer && !settled('inat.photos.wild')) d.upstream['inat.photos.wild'] = { status: 'skipped', at: new Date().toISOString(), detail: `not asked: ${wildFromGbif} wild photographs already from the GBIF download` };
    if (cult) d.upstream['inat.photos.cultivated'] = { status: cult.status, at: new Date().toISOString(), detail: cult.status === 'ok' || cult.status === 'none' ? `${inat.CULTIVATED_RULE}; ${stamp}` : `${(cult as { detail?: string }).detail ?? cult.status}; ${stamp}` };
    // A page left unanswered keeps its "not asked" wild row as it was, day included, and is not written when nothing else
    // changed (round eighty-one, the merge, found on the copy made like the PC: a day with no network rewrote such pages
    // with only that row's time changed, so the index was written again for nothing).
    const nowWild = d.upstream['inat.photos.wild'];
    if (pageLeft && wasWild && nowWild?.status === 'skipped' && wasWild.status === 'skipped' && nowWild.detail === wasWild.detail) d.upstream['inat.photos.wild'] = wasWild;
    const text = JSON.stringify(d);
    if (!pageLeft || text !== was) writeAtomic(path, text);
    if (pageLeft) { unanswered++; if (noAnswerRun >= NO_ANSWER_RUN) return stop(noAnswerWhy()); continue; }
    done++;
    if (done % 25 === 0) process.stdout.write(`\r  ${done} of ${todo.length} (${((Date.now() - t0) / done / 1000).toFixed(1)} s each)…   `);
  }
  console.log(`\n  ${done} filled${open ? `; ${inatOpenHeld.held} wild sets read from iNaturalist's open data${inatOpenHeld.mostVoted ? `, ${inatOpenHeld.mostVoted} asked of its API for the 24 most voted (the open data holds more than 24)` : ''}` : ''}${bf ? `; ${bf.stats.batches} batched searches answered ${bf.stats.served} sets, ${bf.stats.own} asked alone` : ''}. ${wildOnly ? `Every dossier with an iNaturalist taxon the open data holds has its wild photographs; now --fill inat --bulk ${bulkDir ?? '<dir>'} for the cultivated set and the rest.` : unanswered || left || votedUnanswered || againUnanswered ? 'Not every dossier has its answer yet (below): the next fill asks those again.' : 'Every dossier has been asked for its photographs.'}`);
  if (votedUnanswered) { unfinished(); console.log(`  most-voted wild sets: ${votedUnanswered} not answered (asked again by the next fill); those pages keep the open data's set until then.`); }
  if (againUnanswered) { unfinished(); console.log(`  sets read again: ${againUnanswered} not answered (asked again by the next fill); those pages keep the set they had until then.`); }
  if (left) { unfinished(); console.log(`  ${left} pages whose iNaturalist id is not yet checked were left for the next fill, which checks it first.`); }
  if (unanswered) { unfinished(); console.log(`  ${unanswered} not answered: iNaturalist did not answer for ${unanswered} page${unanswered === 1 ? '' : 's'} (the last: ${lastNoAnswer}); they are left as they were, to be asked again: run --fill inat again.`); }
  // Round seventy-two (C1): with Kew's file, the pages whose iNaturalist taxon takes in a taxon Kew places under another
  // species. It asks iNaturalist (a taxon's children), so not under --wild; the next fill reads them.
  if (bulkDir && !wildOnly) {
    for (;;) {
      const r = await fillInatDescendants(f, dir, kewLoaded);
      if (r === 'done') break;
      if (!(r.refused && (await waitOut(r.refused)))) { if (r.refused) say(r.refused); writeIndexFromDisk(); return; }
    }
  }
  writeIndexFromDisk();

  /** The day's allowance used, and what it is. */
  function used(): string { return `${budgetStore.read(today())} of the day's ${inatBudget} requests made (UTC ${today()})`; }
  /** A refusal of iNaturalist's, said as what it is: its throttle, the day's allowance, or another refusal. */
  function say(detail?: string): void {
    const left = `${done} filled; ${todo.length - done} still to do`;
    if (/^iNaturalist did not answer \d+ pages in a row/.test(detail ?? '')) console.log(`\n  ${detail}: the connection may be down (a PC that went to sleep, a cable or Wi-Fi dropped). Those pages are left as they were, to be asked again, and no request that reached no server is counted in the day (${used()}). ${left}; run --fill inat again once the connection is back, and it goes on from here.`);
    else if (/allowance/.test(detail ?? '')) console.log(`\n  The day's allowance is spent (${detail}): ${used()}; not a throttle. ${left}; run this again tomorrow (UTC), and it goes on from here.`);
    else if (isThrottle(detail)) console.log(`\n  iNaturalist is throttling this address (${detail}), and still was after waiting ${waits.waited()} minutes: this is iNaturalist's throttle, not the day's allowance (${used()}). ${left}; run this again tomorrow (UTC), and it goes on from here.`);
    else console.log(`\n  iNaturalist refused (${detail ?? ''}); ${used()}. ${left}; run this again tomorrow (UTC), and it goes on from here.`);
  }
  function stop(detail?: string) {
    unfinished();
    // Each dossier is written as it is filled, so the same command tomorrow goes on from here (round seventy-eight).
    say(detail);
    writeIndexFromDisk();
  }
  /**
   * A request of a page iNaturalist did not answer (round eighty-one, review B2): `no answer` for a connection that failed
   * or timed out (nothing is written; it counts towards a run of them), `left` for an error the host answered (written, and
   * the page asked again next time), `again` for such an error the page's row already held from an earlier run (taken as
   * the answer, as before round eighty-one, and counted at the review stop).
   */
  function notAnswered(r: { detail?: string; unreached?: true }, row: { status?: string; at?: string } | undefined): 'no answer' | 'left' | 'again' {
    lastNoAnswer = r.detail ?? 'no detail';
    if (r.unreached || /\bfetch failed\b|\btimeout\b/.test(r.detail ?? '')) { noAnswerRun++; return 'no answer'; }
    return row?.status === 'error' && (row.at ?? '') < runStart ? 'again' : 'left';
  }
  function answeredNow(): void { noAnswerRun = 0; }
  function noAnswerWhy(): string { return `iNaturalist did not answer ${noAnswerRun} pages in a row (${lastNoAnswer})`; }
  /** iNaturalist's throttle waited out (round eighty): true when the fill goes on, after the wait; false for the stop. */
  async function waitOut(detail?: string): Promise<boolean> {
    if (!isThrottle(detail)) return false;
    const m = waits.next();
    if (m == null) return false;
    console.log(`\n  iNaturalist is throttling this address (${detail}): waiting ${m} minutes, then going on. This is its throttle, not the day's allowance (${used()}).`);
    await new Promise((r) => setTimeout(r, m * 60_000));
    return true;
  }
}

/**
 * The fill's waits on iNaturalist's throttle, in minutes (round eighty): 30, 60 and 120, three and a half hours in all,
 * then the stop for the day; `CULTIFOLIO_INAT_WAITS` (minutes, comma-separated) names others, for a test.
 */
function throttleWaits(): { next: () => number | undefined; waited: () => number } {
  const list = (process.env.CULTIFOLIO_INAT_WAITS ?? '30,60,120').split(',').map(Number).filter((x) => Number.isFinite(x) && x >= 0);
  let i = 0, sum = 0;
  return { next: () => { const m = list[i++]; if (m != null) sum += m; return m; }, waited: () => sum };
}

/**
 * `--fill inat --bulk <dir>` (round seventy-two, C1): iNaturalist's `taxon_id` takes in every descendant, and it files
 * under a species taxa Kew accepts apart (Eriosyce crispa's "huascensis" is Kew's E. eriosyzoides). Kew's names file
 * says which pages can be touched (a name below one of the page's names that Kew places under another species); for each
 * such page iNaturalist is asked its taxon's children (one request), and where a child is one of those names, both
 * photograph sets are asked again (two requests) and an observation of such a child is left out. Each page read carries
 * the day of Kew's file on its wild-photographs row, so a rerun passes it by; a refusal stops the fill and a rerun resumes.
 * Round eighty: a page the fill read with Kew's filter carries the mark already, and is passed by.
 */
async function fillInatDescendants(f: ReturnType<typeof makeFetcher>, dir: string, given?: { kew: KewInfra; day: string } | null): Promise<'done' | { refused?: string }> {
  console.log("Reading Kew's names below species, for iNaturalist's descendant taxa…");
  const loaded = given ?? (await loadKewInfra(bulkDir!));
  if (!loaded) { console.log(`  no wcvp_names.csv in ${bulkDir}: not checked`); return 'done'; }
  const c = { pages: 0, asked: 0, before: 0, unanswered: 0 };
  const lines: string[] = [];
  const say = () => console.log(`  ${c.pages} pages hold a name below species that Kew places under another species and an iNaturalist taxon; ${c.asked} asked iNaturalist now${c.before ? `, ${c.before} read before` : ''}${c.unanswered ? `, ${c.unanswered} not answered (asked again by the next fill)` : ''}; ${lines.length} took in such a taxon and were asked again${lines.length ? ' (inat-descendants.txt):\n' + lines.map((l) => `    ${l}`).join('\n') : '.'}`);
  for (const file of readdirSync(dir).filter((x) => DOSSIER_FILE.test(x))) {
    const path = `${dir}/${file}`;
    const d = JSON.parse(readFileSync(path, 'utf8')) as InatKewDossier;
    const r = await inatKewFill(d, f, loaded.kew, loaded.day);
    if (r.done === 'not a candidate') continue;
    c.pages++;
    if (r.done === 'read before') { c.before++; continue; }
    if (r.done === 'unanswered') { c.unanswered++; continue; }
    if (r.done === 'refused') { unfinished(); say(); console.log(`  iNaturalist refused (${r.detail ?? ''}); run again to go on: a page read is passed by.`); return { refused: r.detail }; }
    if (r.done === 'asked again') { c.asked++; lines.push(`${d.key}\t${d.name.scientific}\t${r.placed.map(([n, to]) => `${n} (Kew: ${to})`).join('; ')}\t${r.was} iNaturalist photographs before, ${r.now} now`); }
    else if (r.done === 'marked' && r.asked) c.asked++;
    writeAtomic(path, JSON.stringify(d));
  }
  say();
  if (c.unanswered) unfinished();
  if (lines.length) writeFileSync('inat-descendants.txt', lines.join('\n') + '\n');
  else if (existsSync('inat-descendants.txt')) unlinkSync('inat-descendants.txt');
  return 'done';
}

/**
 * After a rebuild that followed synonyms to their accepted species, the old files under the synonym
 * names are still on disk. Delete exactly those: a non-accepted dossier whose name some accepted
 * dossier says it was "followed from". Anything else under a non-accepted name is left and listed.
 * And a page merged into another by the owner's decision (`scripts/merged-pages.txt`; round seventy-three): deleted only
 * once the page it joined records reading its key (`occurrences.keys`, with its old address), so its records, photographs,
 * names and address are already the kept page's; a merge the kept page does not yet record is listed and left.
 */
function pruneFollowed(): void {
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const followed = new Set<string>();
  const files = readdirSync(dir).filter((f) => DOSSIER_FILE.test(f));
  type D = { key: PageId; ids?: { gbif?: number }; name: { scientific: string; status?: string }; upstream: Record<string, { detail?: string }> };
  const all: Array<{ f: string; d: D }> = [];
  for (const f of files) {
    try {
      const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as D;
      all.push({ f, d });
      const m = /^followed from (.+?), which the backbone holds as a synonym/.exec(d.upstream?.['gbif.accepted']?.detail ?? '');
      if (m && d.name.status === 'accepted') followed.add(m[1].toLowerCase());
    } catch {
      /* half-written */
    }
  }
  let gone = 0;
  for (const { f, d } of all) {
    if (d.name.status && d.name.status !== 'accepted' && followed.has(d.name.scientific.toLowerCase())) {
      unlinkSync(`${dir}/${f}`);
      gone++;
    }
  }
  console.log(`  ${gone} dossiers under synonym names deleted; each has an accepted species' page that says it was followed from that name.`);
  // The merges are by GBIF key; each page's file is its id's (round seventy-eight). A page joined without a GBIF key is
  // found by its id (round eighty, A: Ceropegia cereiformis and C. nubica into Echidnopsis cereiformis, k505095).
  const fileOf = new Map(all.flatMap(({ f, d }) => (d.ids?.gbif != null ? [[d.ids.gbif, f] as const] : [])));
  const m = mergedToPrune(all.map(({ d }) => ({ ...(d as D & { occurrences?: { keys?: Array<{ key: number; slug?: string }> } }), key: d.ids?.gbif ?? null, id: String(d.key) })), merges());
  for (const k of m.prune) { const f = fileOf.get(k); if (f && existsSync(`${dir}/${f}`)) unlinkSync(`${dir}/${f}`); }
  if (m.prune.length || m.waiting.length) console.log(`  ${m.prune.length} dossier${m.prune.length === 1 ? '' : 's'} of pages merged into another deleted (${m.prune.join(', ') || 'none'}); each kept page reads its key and answers its old address${m.waiting.length ? `; not yet, the kept page not rebuilt with it (--keys rebuild-extra.txt): ${m.waiting.join('; ')}` : ''}.`);
  writeIndexFromDisk();
}

/**
 * `--list-extra-keys` (round seventy-three): with `--bulk <dir> --backbone <simple.txt.gz>`, every page's other GBIF keys
 * by the rule (`extra-keys.ts`), from Kew's file and GBIF's backbone export, offline, into scripts/extra-keys.txt, and the
 * keys the rule did not take into extra-keys-refused.txt; then, with or without them, the pages whose stored records do
 * not come from the keys the list gives into rebuild-extra.txt, for `--keys`.
 *
 * `--list-extra-keys <species list>` (round eighty, X): the pages the list's build will write, not only those on disk.
 * Each listed species with a GBIF key and no page on disk yet is a page by that key, its Kew entry the list's
 * plant_name_id; and the reference whose pages a key must not be filed under is every page on disk and every GBIF key of
 * the list, as scripts/kew-extra-keys.ts reads it for the species without one (a page merged away is not one). Before, the full
 * build's step read the 8,945 pages on disk alone: the list's 39,000 new pages had no other key (1,032 keys at the list,
 * not one read), and 21 keys it gave the old pages are filed by GBIF under another of the list's species, whose own
 * records already hold theirs, so those records were on two pages.
 */
async function listExtraKeysStep(): Promise<void> {
  const backbone = (() => { const i = args.indexOf('--backbone'); return i >= 0 ? args[i + 1] : undefined; })();
  const listFile = (() => { const a = args[args.indexOf('--list-extra-keys') + 1]; return a && !a.startsWith('--') ? a : undefined; })();
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  type P = Parameters<typeof listExtraKeys>[0]['pages'][number] & { key: number; occurrences?: { keys?: Array<{ key: number }> } };
  // Each dossier cut to what the rule reads: 8,947 whole dossiers held at once are well over a gigabyte.
  // A page by its GBIF key here: the list's pages and keys are GBIF's (round seventy-eight).
  const slim = (d: P & { ids?: { gbif?: number } }): P => ({ key: d.ids?.gbif ?? (d.key as unknown as number), name: { scientific: d.name.scientific, ...(d.name.kew ? { kew: { entry: d.name.kew.entry } } : {}) }, occurrences: { keys: d.occurrences?.keys?.map((k) => ({ key: k.key })) } });
  // A page without a GBIF key (round seventy-nine) is not one of the list's pages: its GBIF records are not asked at all.
  // A dossier that cannot be read stops the listing (round eighty-four, B11).
  const store = listingStore(dirStore(dir));
  const onDisk: P[] = [];
  for (const d of readEach<P & { ids?: { gbif?: number } }>(store)) if (d.ids?.gbif != null) onDisk.push(slim(d));
  refuseUnread(store, 'rebuild-extra.txt');
  // Round 391: a folder that is not there read as no pages, and an empty list was written over the real one.
  if (!onDisk.length) { console.error(`--list-extra-keys: no page with a GBIF key was read from ${dir}; nothing written`); process.exit(1); }
  // The species list's pages not on disk yet, and the whole list as the reference (round eighty, X).
  const pages: P[] = [...onDisk];
  let reference: Set<number> | undefined;
  if (listFile) {
    const text = existsSync(listFile) ? readFileSync(listFile, 'utf8') : '';
    if (!isSpeciesList(text)) { console.error(`--list-extra-keys ${listFile}: not a species list`); process.exit(2); }
    const listed = parseSpeciesList(text);
    const held = new Set(onDisk.map((p) => p.key));
    for (const e of listed) if (e.gbifKey != null && e.kewId && !held.has(e.gbifKey)) { pages.push({ key: e.gbifKey, name: { scientific: e.name, kew: { entry: e.kewId } } }); held.add(e.gbifKey); }
    // A page merged into another (scripts/merged-pages.txt) is not one: its key is the page it joins.
    const away = new Set(merges().map((m) => m.from));
    reference = new Set([...onDisk.map((p) => p.key), ...listed.flatMap((e) => (e.gbifKey != null ? [e.gbifKey] : []))].filter((k) => !away.has(k)));
    console.log(`  ${listFile}: ${listed.length} species; ${pages.length - onDisk.length} pages by their GBIF key not on disk yet, read with the ${onDisk.length} on disk; the reference: ${reference.size} keys`);
  }
  let list: ExtraKey[];
  if (backbone) {
    if (!bulkDir) { console.error('--list-extra-keys --backbone needs --bulk <dir> with wcvp_names.csv'); process.exit(2); }
    const r = await listExtraKeys({ bulk: bulkDir, backbone, pages, merges: merges(), ...(reference ? { reference } : {}) });
    if (!r) { console.error(`  no ${bulkDir}/wcvp_names.csv or no ${backbone}: nothing done`); process.exit(2); }
    list = r.keys;
    const day = kewFileDay(bulkDir);
    writeFileSync(EXTRA_KEYS, formatExtraKeys(list, [`The other GBIF keys each page reads records and photographs from (round seventy-three; src/lib/dossier/extra-keys.ts says the rule).`, `Made ${new Date().toISOString().slice(0, 10)} by --list-extra-keys from Kew's file of ${day} and GBIF's backbone export (${backbone.replace(/^.*[\\/]/, '')}): ${list.length} keys on ${new Set(list.map((k) => k.page)).size} of ${r.pages} pages.`, `page key, key, GBIF's name, GBIF's status, Kew's row (plant_name_id), Kew's reading, how, the old address of a page merged here (or -), the keys under it not read (or -)`]));
    writeFileSync('extra-keys-refused.txt', r.refused.map((x) => `${x.page}\t${x.key}\t${x.label}\t${x.why}`).join('\n') + '\n');
    console.log(`  ${list.length} keys on ${new Set(list.map((k) => k.page)).size} pages → ${EXTRA_KEYS}; ${r.refused.length} keys the rule did not take → extra-keys-refused.txt`);
  } else {
    if (!existsSync(EXTRA_KEYS)) { console.error(`no ${EXTRA_KEYS}: run with --bulk bulk --backbone <simple.txt.gz> to make it`); process.exit(2); }
    list = parseExtraKeys(readFileSync(EXTRA_KEYS, 'utf8'));
  }
  // The pages on disk whose records lack their keys; a page not built yet reads its keys when it is built.
  const lines = extraRebuild(onDisk, list, merges());
  if (lines.length) writeFileSync('rebuild-extra.txt', lines.join('\n') + '\n');
  else if (existsSync('rebuild-extra.txt')) unlinkSync('rebuild-extra.txt');
  console.log(`  ${lines.length} page${lines.length === 1 ? '' : 's'} to rebuild with their other keys${lines.length ? ' → rebuild-extra.txt; run --keys rebuild-extra.txt --rederive --grid climate --bulk bulk, then --prune-followed' : ''}`);
}

/**
 * Two dossiers with one slug (an accepted name and a doubtful homonym) would leave one unreachable. The plain slug goes to
 * the accepted name, whichever file sorted first, and the other gets its key appended; between two of one status the
 * lower key keeps it, so the outcome does not depend on file order (round sixteen, 8). `status` rides on the entry for
 * the choice and is stripped before the index is written.
 */
function uniqueSlugs(index: Array<IndexEntry & { status?: string }>): IndexEntry[] {
  const bySlug = new Map<string, Array<IndexEntry & { status?: string }>>();
  for (const e of index) bySlug.set(e.slug, [...(bySlug.get(e.slug) ?? []), e]);
  for (const [slug, es] of bySlug) {
    if (es.length < 2) continue;
    const rank = (e: { status?: string }) => (e.status === 'accepted' ? 0 : 1);
    // By GBIF key, as before the ids (round seventy-eight), so a homonym's address does not change with its page's id.
    const num = (e: IndexEntry) => e.gbif ?? Number(e.key.slice(1));
    // A page with a GBIF key before one without (round seventy-nine), which is newer, so an address that was keeps its page.
    const keyless = (e: IndexEntry) => (e.gbif == null ? 1 : 0);
    const keeper = [...es].sort((a, b) => rank(a) - rank(b) || keyless(a) - keyless(b) || num(a) - num(b))[0];
    for (const e of es) if (e !== keeper) e.slug = `${slug}-${e.gbif ?? e.key}`;
  }
  for (const e of index) delete e.status;
  return index;
}

/**
 * Photographs from the download's multimedia.txt, merged into every dossier on disk. One pass over the archive, no API
 * calls: the media index answers the same request the build makes, so the photographs come out identical to a build's.
 * A species the download does not carry (over the record cap, or not in the names file) is left as it is.
 */
/**
 * Photographs published without an author under a licence that requires one (round sixteen, 3: 1.7% of the corpus,
 * credited "unknown, CC BY, via GBIF" by the build's fallback). They are removed from every dossier on disk, with no
 * upstream call; the build no longer produces them.
 */
/**
 * A photograph published under a licence that requires an author and naming none, by the read's own rule
 * (`uncreditedPhoto`): the build's fallback words, and Commons' "Own work", "See above", "Unknown author", a bare "(talk)"
 * or an address, under CC BY or CC BY-SA (round sixty-nine; triage-68 K2).
 */
const uncredited = uncreditedPhoto;
function pruneUncredited(): void {
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)) : [];
  type Up = Record<string, { status: string; at?: string; detail?: string }>;
  let touched = 0, dropped = 0, reworded = 0, reopened = 0;
  for (const f of files) {
    const path = `${dir}/${f}`;
    let d: { photos: Array<{ src?: string; licence: string; attribution: string }>; upstream?: Up };
    try {
      d = JSON.parse(readFileSync(path, 'utf8')) as typeof d;
    } catch {
      continue;
    }
    const photos = d.photos ?? [];
    let changed = false;
    // A CC0 photograph needs no credit, but "unknown" reads as a missing one: it says what it is (round seventeen, 13).
    for (const p of photos) if (p.licence === 'cc0' && /^unknown, /.test(p.attribution)) { p.attribution = p.attribution.replace(/^unknown, /, 'author not stated, '); reworded++; changed = true; }
    const keep = photos.filter((p) => !uncredited(p));
    if (keep.length < photos.length) {
      dropped += photos.length - keep.length;
      d.photos = keep;
      changed = true;
    }
    // A dossier the prune emptied, this run or an earlier one, has its photo sources reopened so the next fill asks again
    // (round seventeen, 13: DEPLOY.md's promise that a fill gives an emptied species a credited photograph holds only if
    // the fill looks at it; a source marked ok with no photograph left is not settled).
    if (keep.length === 0) {
      // iNaturalist only: `--fill inat` is what asks again; nothing re-asks Commons, and a source marked skipped that nothing
      // will ask would read as "not asked" for good (round eighteen, 10). The detail names what happened; the page words it.
      for (const k of ['inat.photos.wild', 'inat.photos.cultivated']) {
        if (d.upstream?.[k]?.status === 'ok') { d.upstream[k] = { status: 'skipped', at: new Date().toISOString(), detail: 'no credited photograph is left of what it gave; ask again' }; reopened++; changed = true; }
      }
    }
    if (!changed) continue;
    writeAtomic(path, JSON.stringify(d));
    touched++;
  }
  console.log(`${dropped} uncredited photograph${dropped === 1 ? '' : 's'} removed, ${reworded} CC0 credit${reworded === 1 ? '' : 's'} reworded, ${reopened} photo source${reopened === 1 ? '' : 's'} reopened for the next fill, across ${touched} dossier${touched === 1 ? '' : 's'} of ${files.length}; now run --index and upload`);
}

/**
 * `--fill gbif-open`: photographs for every dossier on disk that has none, from GBIF's records under an open licence (one
 * API request a species; round sixty-eight). Then the index is written, as the other fills do. Round 453: a page without a
 * GBIF key of its own by the keys its records are read under; then, for every page still showing none, the Smithsonian's
 * field photographs (`field-photos.ts`), 120 pages a request. `--files <list>` asks for the pages a list names, a key a line. `--dry-run` asks and counts, and writes nothing.
 */
async function fillOpenGbifPhotos(): Promise<void> {
  const store: DossierStore = dryRun ? { ...diskStore(), write: () => {} } : diskStore();
  // `--files <list>`: these pages alone, a key a line, asked again whatever GBIF answered before.
  const list = args.includes('--files') ? args[args.indexOf('--files') + 1] : undefined;
  const only = list ? new Set(readFileSync(list, 'utf8').split(/\r?\n/).filter(Boolean)) : undefined;
  const none: Array<{ file: string; d: Parameters<typeof fillField>[0][number]['d'] }> = [], held = new Map<string, string>();
  const c = await fillOpenGbifAll(store, upstream(), (n) => { if (n.asked % 100 === 0) process.stdout.write(`\r  ${n.asked} asked, ${n.filled} given photographs…   `); }, (k) => givenAwayOf.get(k), (page) => kewExtra.get(page), (file, d) => {
    held.set(d.name.scientific.toLowerCase(), String(d.key));
    if (!d.photos?.some((p) => !p.shared?.length && !isSpecimenMedia(p))) none.push({ file, d });
  }, only);
  if (c.failed) unfinished();
  console.log(`\r  ${c.asked} dossiers had no photograph: ${c.filled} were given ${c.photos} from GBIF's openly licensed records, ${c.none} have none there, ${c.failed} not answered (asked again by a later fill)${c.before ? `; ${c.before} passed by, an earlier fill having found none` : ''}.`);
  const s: FieldCounts = await fillField(none, upstream(), store.write, { givenOf: (k) => givenAwayOf.get(k), heldElsewhere: (n, page) => (held.get(n.toLowerCase()) ?? page) !== page, dry: dryRun });
  if (s.failed) unfinished();
  console.log(`  ${s.pages} dossiers show no photograph after that: ${s.filled} ${dryRun ? 'would be' : 'were'} given ${fieldWords(s.photos)} (${s.records} records read in ${s.requests} requests${s.failed ? `, ${s.failed} not answered: asked again by a later fill` : ''}).`);
  for (const x of s.lines) console.log(`    ${x}`);
  if (dryRun) { console.log('  dry run: nothing written.'); return; }
  writeIndexFromDisk();
}

/**
 * `--fill commons`: photographs for every dossier on disk that has fewer than six, from Wikimedia Commons' category for the species
 * (round sixty-eight, fourth part; `commons-fill.ts`). Resumable as `--fill gbif-open` is. Then the index, as a build writes it.
 */
async function fillCommonsPhotos(): Promise<void> {
  const c = await fillCommonsAll(diskStore(), upstream(), (n) => { if (n.asked % 100 === 0) process.stdout.write(`\r  ${n.asked} asked, ${n.filled} given photographs…   `); }, indexHeld());
  if (c.failed) unfinished();
  console.log(`\r  ${c.asked} dossiers had fewer than six photographs: ${c.filled} were given ${c.photos} from Wikimedia Commons, ${c.none} have none there, ${c.failed} not answered (asked again by a later fill)${c.before ? `; ${c.before} passed by, an earlier fill having found none` : ''}.`);
  writeIndexFromDisk();
}

/** The reference's names from the index on disk (`heldNamesOf`), for the fills that read Commons' titles; null with no index. */
function indexHeld(): HeldNames | null {
  const idx = `${outDir}/s/v${DOSSIER_V}/index.json`;
  return existsSync(idx) ? heldNamesOf(JSON.parse(readFileSync(idx, 'utf8'))) : null;
}

/**
 * `--fill commons-kind` (round seventy; REVIEW-TRIAGE-69 C2): Commons' categories (and a struck-out name) for every stored
 * Commons photograph, fifty files a request, kept with it, so the kind rule reads them; resumable; then the index.
 */
async function fillCommonsKindStep(): Promise<void> {
  // `--files <list>` (round 453): the files a list names, one title a line, asked again whatever was read before.
  const list = args.includes('--files') ? args[args.indexOf('--files') + 1] : undefined;
  const only = list ? new Set(readFileSync(list, 'utf8').split(/\r?\n/).filter(Boolean)) : undefined;
  const c = await fillCommonsKindAll(diskStore(), upstream(), indexHeld(), (n) => process.stdout.write(`\r  ${n.requests} requests, ${n.read} files read…   `), only);
  console.log(`\r  ${c.files} Commons photographs: ${c.before} had their categories; ${c.asked} asked in ${c.requests} requests, ${c.read} answered${c.missing ? ` (${c.missing} no longer on Commons)` : ''}; ${c.dossiers} dossiers written; ${c.hidden} photographs now left out${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  // Round seventy-one (C's need): the slips asked of Kew and GBIF, the Commons copies of iNaturalist photographs, the credits read again.
  console.log(`  ${c.slipsAsked} slips asked of Kew and GBIF, ${c.slipsOwn} the species'${c.slipsUnchecked ? `, ${c.slipsUnchecked} not answered (run again)` : ''}; ${c.copies} Commons copies of iNaturalist photographs found by their source; ${c.credits} credits read again; ${c.shownAgain} photographs shown again.`);
  if (c.citedUnread) console.log(`  ${c.citedUnread} name a GBIF record GBIF did not answer for (run again)`);
  if (c.unchecked || c.slipsUnchecked || c.citedUnread) unfinished();
  if (c.unchecked) console.log(`  ${c.unchecked} not checked${c.refused ? ` (Commons refused: ${c.refused})` : ''}; run --fill commons-kind again: it picks up where it stopped.`);
  writeIndexFromDisk();
}

/**
 * Round eighty-four (G; the owner's decision 2): the whole-corpus walk's list, every page not derived since the walk began
 * (`walk.json` keeps when; `--again` begins a new walk), written to rebuild-walk.txt. Returns how many are left.
 */
function listWalk(): number {
  let since: string | undefined;
  // A walk begun under another round's rule (walk.json's `rule`) is done: this rule's walk begins anew (round eighty-five), so
  // the plan's one line both begins it and resumes it.
  try { const w = JSON.parse(readFileSync(WALK_FILE, 'utf8')) as { since?: string; rule?: string }; since = args.includes('--again') || w.rule !== RANGE_RULE ? undefined : w.since; } catch { since = undefined; }
  const began = !since;
  since ??= new Date().toISOString();
  const store = listingStore(diskStore());
  const { lines, done, doneLines } = walkList(readEach<CheckPage>(store), since);
  refuseUnread(store, WALK_LIST);
  if (began) { writeFileSync(WALK_FILE, JSON.stringify({ since, rule: RANGE_RULE }) + '\n'); writeFileSync(WALK_CHANGES, ''); }
  walkSince = since;
  walkDone = doneLines;
  writeFileSync(WALK_LIST, lines.join('\n') + (lines.length ? '\n' : ''));
  console.log(`  the walk ${began ? 'begins' : 'began'} ${since.replace('T', ' ').slice(0, 16)} UTC (${WALK_FILE}): ${done} page${done === 1 ? '' : 's'} derived since, ${lines.length} to derive → ${WALK_LIST}${lines.length ? (args.includes('--walk') ? '' : `; run --keys ${WALK_LIST} --offline --grid climate --bulk bulk (if it stops, run these two lines again: the list is then what is left)`) : '; the walk is done: run --index, then --check-ranges'}`);
  return lines.length;
}
/**
 * The pages of walkList's lines as the build reads a list's (round eighty-eight, 3): by GBIF key and name, or, for a page
 * with no GBIF key on disk, by Kew's id. Read only, for the keys the bulk files are read for; nothing is built from them.
 */
function walkLinesRead(lines: readonly string[]): { pages: Array<{ name: string; key: number }>; kew: string[] } {
  const pages: Array<{ name: string; key: number }> = [];
  const kew: string[] = [];
  for (const line of lines) {
    const m = /^([kg]?\d+)\s+([^\t]+)/.exec(line);
    if (!m) continue;
    const g = gbifOfLine(m[1]);
    if (g != null) pages.push({ name: m[2].trim(), key: g });
    else if (isPageId(m[1]) && kewOnDisk(m[1])) kew.push(m[1].slice(1));
  }
  return { pages, kew };
}
/**
 * The walk's report at its end (round eighty-eight, 2): the totals of every page of this walk (walk-changes.jsonl, this
 * walk's lines, the last of each page), and the pages that change, one a line, in WALK_RANGES, as the dry run writes
 * dry-run-ranges.txt.
 */
function walkReportLines(withClimate: boolean): void {
  const last = new Map<string, PageChange>();
  const figs = new Map<string, Parameters<FiguresTally['add']>[0]>();
  for (const l of (existsSync(WALK_CHANGES) ? readFileSync(WALK_CHANGES, 'utf8') : '').split('\n')) {
    if (!l.trim()) continue;
    try {
      const x = JSON.parse(l) as { since?: string; key: string; c: PageChange; f?: Parameters<FiguresTally['add']>[0] };
      if (x.since === walkSince) { last.set(x.key, x.c); figs.set(x.key, x.f ?? ({} as Parameters<FiguresTally['add']>[0])); }
    } catch { /* a line cut by a stop: its page is derived again, and its line written again */ }
  }
  const totals = new DryRunTotals();
  const lines: string[] = [];
  for (const c of last.values()) { totals.add(c); const line = changeLine(c); if (line) lines.push(line); }
  writeFileSync(WALK_RANGES, lines.sort().join('\n') + (lines.length ? '\n' : ''));
  console.log(`\nThe walk, rule ${RANGE_RULE} against the dossiers before it (every page this walk has written, since ${walkSince?.replace('T', ' ').slice(0, 16)} UTC):`);
  for (const l of totals.lines(withClimate, true)) console.log(`  ${l}`);
  if (withClimate) { const ft = new FiguresTally(); for (const f of figs.values()) ft.add(f); for (const l of ft.lines()) console.log(`  ${l}`); }
  console.log(`  the ${lines.length} pages that change, one a line → ${WALK_RANGES}`);
}
/** A folder's dossiers to read (a listing's: the corpus, or a backup's copy). */
function dirStore(dir: string): Pick<DossierStore, 'files' | 'read'> {
  return {
    files: () => (existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)) : []),
    read: <T,>(file: string) => JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')) as T
  };
}
/** A listing that met a dossier it could not read stops here, before it writes, and says which (round eighty-four, B11). */
function refuseUnread(store: ListingStore, what: string): void {
  const said = unreadSentence(store, what);
  if (!said) return;
  console.error(said);
  process.exit(2);
}
/** The dossiers on disk as the fills read and write them (`corpus-run.ts`), so a test drives the same loops with dossiers in memory. */
function diskStore(): DossierStore {
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  return {
    files: () => (existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)) : []),
    read: <T,>(file: string) => JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')) as T,
    write: (file: string, d: unknown) => writeAtomic(`${dir}/${file}`, JSON.stringify(withReadDays(`${dir}/${file}`, d)))
  };
}
/**
 * A dossier about to be written over the one on disk, its photographs the one on disk did not hold stamped with today's
 * day (`stampNew`; round eighty-five, the owner's decision 7): a fill that adds a photograph read it today. A file not on
 * disk yet (a page given a new id) is written as it is: its photographs' days are its own.
 */
function withReadDays(path: string, d: unknown): unknown {
  const x = d as { photos?: Array<{ src?: string; id: string; read?: string }> };
  if (!Array.isArray(x?.photos) || !x.photos.length || !existsSync(path)) return d;
  let before: Array<{ src?: string; id: string; read?: string }> = [];
  try { before = (JSON.parse(readFileSync(path, 'utf8')) as { photos?: typeof before }).photos ?? []; } catch { return d; }
  return { ...x, photos: stampNew(before, x.photos, today()) };
}

/**
 * `--fill gbif-licence` (round sixty-nine; triage-68 M1, S-B6): each GBIF photograph not on iNaturalist's hosts read again
 * from its own occurrence record; one whose media item states no open licence of its own is dropped. Resumable (a
 * dossier read says so on its GBIF media row); then the index. A dossier left with no photograph is asked again by
 * `--fill gbif-open`, which now reads each photograph's own licence only.
 */
async function fillGbifLicencePhotos(): Promise<void> {
  console.log('Reading each stored GBIF photograph\'s own licence from its occurrence record…');
  const c = await fillGbifLicenceAll(diskStore(), upstream(), (n) => { if (n.dossiers % 50 === 0) process.stdout.write(`\r  ${n.dossiers} dossiers read, ${n.dropped} photographs dropped…   `); });
  console.log(`\r  ${c.dossiers} dossiers read: ${c.kept} photographs carry an open licence of their own, ${c.dropped} did not and were dropped${c.emptied ? ` (${c.emptied} dossiers left with none: run --fill gbif-open)` : ''}${c.before ? `; ${c.before} read by an earlier run, passed by` : ''}.`);
  if (c.failed) unfinished();
  if (c.failed) console.log(`  GBIF did not answer (${c.failed}); run --fill gbif-licence again: it picks up where it stopped.`);
  writeIndexFromDisk();
}

/**
 * `--fill gbif-basis` (round seventy-one; self-review 70 C4): each stored GBIF photograph not on iNaturalist's hosts read
 * again from its occurrence record, and dropped unless the record is a human observation, as builds now ask. Resumable;
 * then the index.
 */
async function fillGbifBasisStep(): Promise<void> {
  console.log('Reading each stored GBIF photograph\'s record for its basis…');
  const c = await fillGbifBasisAll(diskStore(), upstream(), undefined, (n) => { if (n.dossiers % 50 === 0) process.stdout.write(`\r  ${n.dossiers} dossiers read, ${n.dropped} photographs dropped…   `); });
  console.log(`\r  ${c.dossiers} dossiers read: ${c.kept} photographs from human observations kept, ${c.dropped} from other records dropped${c.emptied ? ` (${c.emptied} dossiers left with none: run --fill gbif-open, then --fill commons)` : ''}${c.before ? `; ${c.before} read by an earlier run, passed by` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  if (c.failed) unfinished();
  if (c.failed) console.log(`  GBIF did not answer (${c.failed}); run --fill gbif-basis again: it picks up where it stopped.`);
  writeIndexFromDisk();
}

/**
 * `--fill range-source --bulk <dir>` (round seventy-one; self-review 70 S-B4): a range Kew gives through the species'
 * own row filed under another name's entry says so, where the stored range is Kew's; one that is not is listed to rebuild.
 * Offline. Then the index.
 */
async function fillRangeSourceStep(): Promise<void> {
  if (!bulkDir) { console.error('--fill range-source needs --bulk <dir> with wcvp_names.csv and wcvp_distribution.csv'); process.exit(2); }
  const store = diskStore();
  const ownNames: string[] = [];
  const names = store.files().flatMap((file) => { try { const d = store.read<Dossier>(file); ownNames.push(d.name.scientific); return [d.name.scientific, ...(d.name.synonyms ?? []).map((x) => x.split(' ').slice(0, 2).join(' '))]; } catch { return []; } });
  const wcvp = await loadWcvp(bulkDir, names, ownNames);
  if (!wcvp) { console.error(`  no WCVP files in ${bulkDir}: nothing done`); process.exit(2); }
  // The GBIF download the records were read from, by its DOI and the day GBIF made it (round seventy-two, B1).
  const meta = `${bulkDir}/download.json`;
  const dl = existsSync(meta) ? (JSON.parse(readFileSync(meta, 'utf8')) as { doi?: string; key?: string; fetched?: string }) : null;
  const dlDay = dl ? downloadDay(dl) : undefined;
  const c = fillRangeSource(store, wcvp, dl?.doi && dlDay ? { download: { doi: dl.doi, day: dlDay } } : {});
  console.log(`  Kew's files of ${wcvp.fileDay ?? 'a day not known'}: ${c.written} dossiers written. ${c.said} ranges now say where they come from${c.before ? ` (${c.before} said so already)` : ''}; ${c.doubtful} list regions Kew records as doubtfully present; ${c.named} regions named; ${c.asOf} record sets dated by their download${c.differs.length ? `; ${c.differs.length} whose stored range is not Kew's now, left for a rebuild (--list-rebuild --bulk lists them):\n${c.differs.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  writeIndexFromDisk();
}

/**
 * `--fill kew-names --bulk <dir>` (round seventy-two, A): every page's `name.kew` (Kew's entry, its other names, the
 * older names Kew accepts apart), its citation read against the number it links (`name.cited`), its common names that
 * are a binomial Kew or the reference holds, and the words of a "no POWO link". Offline, from wcvp_names.csv; a second
 * run changes nothing. With `keys`, only those dossiers (a `--keys` build given `--bulk` runs it after). Then the index.
 */
/**
 * The summaries that are another plant's article taken off (round eighty-seven; `takeOffAnotherPlants`), by the rule
 * `--check-summaries` reads: of the pages `keys` names, or of every page. The reference's names are read from every page
 * on disk, so a title is judged against the whole reference. Returns how many were taken off.
 */
function summaryOwnersStep(keys?: Set<string>): number {
  const store = diskStore();
  const files = store.files();
  // The names of every page, the check's way (only what `ReferenceNames` reads).
  const names = new ReferenceNames();
  for (const file of files) { try { const d = store.read<Dossier>(file); names.add({ key: d.key, name: { scientific: d.name.scientific, synonyms: d.name.synonyms ?? [] } }); } catch { /* an unreadable page: the index step says so */ } }
  let n = 0;
  const lines: string[] = [];
  for (const file of keys ? files.filter((f) => keys.has(f.replace(/\.json$/, ''))) : files) {
    let d: Dossier;
    try { d = store.read<Dossier>(file); } catch { continue; }
    if (!d.summary) continue;
    const page = d as unknown as SummaryPage & { summary?: unknown; ids?: Record<string, unknown>; links?: Record<string, unknown>; upstream?: Record<string, unknown> };
    const done = takeOffAnotherPlants([page], names, null, () => new Date().toISOString());
    if (!done.length) continue;
    store.write(file, d);
    n++;
    lines.push(done[0].line);
  }
  console.log(`  ${n} summar${n === 1 ? 'y' : 'ies'} another plant's article, taken off (the rule --check-summaries reads)${n ? `:\n${lines.map((l) => `    ${l}`).join('\n')}` : ''}`);
  return n;
}
/**
 * `--fill inat-empty --bulk <dir> [--monthly] [--dry-run]` (round 461): `inat-empty-fill.ts`. Asks iNaturalist's API, never the open data on
 * this PC. `--monthly` (the daily plan's) does nothing within 28 days of the last lookup that every page answered, kept in
 * `<bulk>/inat-empty.json`. Writes only the pages given a photograph, and no index.
 */
async function inatEmptyStep(): Promise<void> {
  if (!bulkDir) { console.error('--fill inat-empty reads Kew\'s names below species: add --bulk <dir>'); process.exitCode = 2; return; }
  const kept = `${bulkDir}/inat-empty.json`;
  const last = (() => { try { return (JSON.parse(readFileSync(kept, 'utf8')) as { day?: string }).day; } catch { return undefined; } })();
  const due = args.includes('--monthly') ? notDueTill(last, today()) : null;
  if (due) { console.log(`  pages without a photograph were looked for on iNaturalist on ${last}; next on ${due}. Nothing asked.`); return; }
  const store: DossierStore = dryRun ? { ...diskStore(), write: () => {} } : diskStore();
  const given: string[] = [];
  const noted: DossierStore = { ...store, write: (file, d) => { store.write(file, d); given.push(`${(d as Dossier).name.scientific} (${(d as Dossier).photos.filter((p) => p.src === 'inat' && !p.shared?.length).length})`); } };
  const kew = await loadKewInfra(bulkDir);
  const bf = inatBatched(upstreamApi());
  let said = Date.now();
  const c = await fillInatEmpty(noted, bf, {
    held: indexHeld(),
    progress: (c) => { if (c.requests && Date.now() - said > 30_000) { said = Date.now(); console.log(`  ${c.requests} requests, ${c.filled} pages given photographs so far`); } },
    kewOf: kew ? (d) => kewReading(d as unknown as InatKewDossier, kew.kew, kew.day) : undefined,
    ahead: async (ids) => { for (let i = 0; i < ids.length; i += CULTIVATED_BATCH) { const r = await bf.prefetch('cultivated', ids.slice(i, i + CULTIVATED_BATCH), 12); if (r) return r; } return undefined; }
  });
  console.log(`  ${c.empty} pages show no photograph: ${c.asked} looked for on iNaturalist in ${c.requests} requests, ${c.noTaxon} with no checked iNaturalist taxon not asked; ${c.held} may have one; ${c.filled} ${dryRun ? 'would be' : 'were'} given ${c.photos} photographs, ${c.elsewhere} only photographs another species' page holds, left there, ${c.none} none the rules take${c.failed ? `; ${c.failed} not answered (${c.lines.join('; ')}): asked again by the next run` : ''}.`);
  if (given.length) console.log(`  look at them: ${given.sort().join(', ')}`);
  if (c.failed) { unfinished(); return; }
  if (!dryRun) writeAtomic(kept, JSON.stringify({ day: today(), asked: c.asked, filled: c.filled }));
}
/** `--fill inat-owner [--dry-run]` (round 399): `inat-owner.ts`. Reads every page, and writes only those that hold another page's taxon. */
function inatOwnerStep(): void {
  const store = diskStore();
  const by = new Map<number, string[]>();
  let read = 0;
  for (const file of store.files()) { try { const id = store.read<Dossier>(file).ids.inat; read++; if (id) by.set(id, [...(by.get(id) ?? []), file]); } catch { /* an unreadable page: the index step says so */ } }
  let off = 0, photos = 0, open = 0;
  for (const [id, files] of [...by].filter(([, f]) => f.length > 1)) {
    const pages = files.map((file) => ({ file, d: store.read<Dossier>(file) as unknown as OwnerPage }));
    const names = pages.map((p) => p.d.name.scientific).join(' and '), taxon = taxonNameOf(id, pages.map((p) => p.d)), owner = taxon ? ownerOf(taxon, pages.map((p) => p.d)) : null;
    if (!taxon || !owner) { open++; console.log(`    taxon ${id}${taxon ? ` (${taxon})` : ''} is held by ${names}: not decided by their names; both left as they are`); continue; }
    for (const p of pages) if (p.d !== owner) { const n = giveUp(p.d, id, taxon, owner, new Date().toISOString()); off++; photos += n; console.log(`    ${p.d.name.scientific}: taxon ${id} (${taxon}) is ${owner.name.scientific}'s; ${n} photographs ${dryRun ? 'would be taken' : 'taken'} off`); if (!dryRun) store.write(p.file, p.d as unknown as Dossier); }
  }
  console.log(`  ${read} pages read: ${off} held another page's iNaturalist taxon${dryRun ? ' (dry run: nothing written)' : ', taken off'} with ${photos} photographs; ${open} not decided`);
}
/** `--fill wild-extinct --bulk <dir> [--dry-run]` (round 427; `src/lib/dossier/wild-extinct-fill.ts`): no habitat climate where the matched Red List says Extinct in the Wild. Offline; opens only those pages. */
function wildExtinctStep(): void {
  if (!bulkDir) { console.error('--fill wild-extinct needs --bulk <dir>'); process.exit(2); }
  const root = `${bulkDir}/redlist-out`, nowFile = `${root}/${REDLIST_NOW}`;
  if (!existsSync(nowFile)) { console.error(`  no ${nowFile}: run scripts/redlist-build.ts first; nothing done`); process.exit(2); }
  const now = JSON.parse(readFileSync(nowFile, 'utf8')) as RedListNow, keys: string[] = [];
  for (let i = 0; i < now.shards; i++) {
    const shard = JSON.parse(readFileSync(`${root}/${redListShardPath(now.version, i.toString(16).padStart(2, '0'))}`, 'utf8')) as RedListShard;
    for (const [k, e] of Object.entries(shard.pages)) if (extinctInWild(e)) keys.push(k);
  }
  const store = diskStore(), at = new Date().toISOString();
  let off = 0, gone = 0;
  for (const k of keys.sort()) {
    let d: Dossier;
    try { d = store.read<Dossier>(`${k}.json`); } catch { gone++; continue; }
    if (!applyWildExtinct(d as unknown as WildExtinctPage, at, dryRun)) continue;
    off++; if (!dryRun) store.write(`${k}.json`, d);
    console.log(`    ${d.name.scientific}: habitat climate ${dryRun ? 'would be ' : ''}taken off`);
  }
  console.log(`  ${keys.length} pages Extinct in the Wild on the Red List (version ${now.version}): ${off} ${dryRun ? 'would lose' : 'lost'} their habitat climate, ${keys.length - off - gone} had none, ${gone} not on disk`);
}
/** `--fill seagrass [--dry-run]` (round 436; `src/lib/core/seagrass.ts`): no habitat climate on a plant that grows under the sea. Offline; the index says which pages, and only those are opened. */
function seagrassStep(): void {
  const store = diskStore(), at = new Date().toISOString();
  const keys = store.read<Array<{ key: string; name: string; family?: string }>>('index.json').filter((e) => isSeagrass(e.family, e.name)).map((e) => e.key).sort();
  let off = 0;
  for (const k of keys) {
    const d = store.read<Dossier>(`${k}.json`), to = withoutSeaClimate(d, at);
    if (to === d) continue;
    off++; if (!dryRun) store.write(`${k}.json`, to);
    console.log(`    ${d.name.scientific}: habitat climate ${dryRun ? 'would be ' : ''}taken off`);
  }
  console.log(`  ${keys.length} pages of seagrasses: ${off} ${dryRun ? 'would lose' : 'lost'} their habitat climate, ${keys.length - off} had their reason already`);
}
async function fillKewNamesStep(keys?: Set<PageId>, index = true): Promise<void> {
  if (!bulkDir) { console.error('--fill kew-names needs --bulk <dir> with wcvp_names.csv'); process.exit(2); }
  const all = diskStore();
  const store: DossierStore = keys ? { ...all, files: () => all.files().filter((f) => keys.has(f.replace(/\.json$/, '') as PageId)) } : all;
  // Only what `loadKewNames` reads of each page, not the page (the merge, round eighty-four): the walk's fill reads all
  // 48,357, and whole dossiers held at once took 1.4 GB at 8,940 of round seventy-seven's smaller pages.
  const slim = (d: Dossier) => ({ key: d.key, name: { scientific: d.name.scientific, synonyms: d.name.synonyms, infra: d.name.infra, vernacular: d.name.vernacular?.map((v) => ({ name: v.name })), kew: d.name.kew?.entry ? { entry: d.name.kew.entry } : undefined, gbif: (d.name as { gbif?: { scientific: string } | null }).gbif?.scientific ? { scientific: (d.name as { gbif: { scientific: string } }).gbif.scientific } : undefined }, distribution: d.distribution?.via?.name ? { via: { name: d.distribution.via.name } } : undefined, ids: { powo: d.ids.powo, ipni: d.ids.ipni } });
  const pages = store.files().flatMap((file) => { try { return [slim(store.read<Dossier>(file))]; } catch { return []; } });
  console.log(`Reading Kew's names for ${pages.length} dossiers from ${bulkDir}/wcvp_names.csv…`);
  const idx = await loadKewNames(bulkDir, pages);
  if (!idx) { console.error(`  no ${bulkDir}/wcvp_names.csv: nothing done`); process.exit(2); }
  const reference = new Set(all.files().flatMap((file) => { try { return [store.read<Dossier>(file).name.scientific.toLowerCase()]; } catch { return []; } }));
  // One Kew entry, one page (round eighty-two, F; review 1's 4): an entry whose page is on disk (`k<entry>.json`) is not
  // given to another page, whichever pages this run reads.
  const ids = new Set(all.files().map((f) => f.replace(/\.json$/, '')));
  const heldBy = (entry: string, page: string) => (ids.has(`k${entry}`) && page !== `k${entry}` ? `k${entry}` : undefined);
  const c = fillKewNames(store, idx, kewFileDay(bulkDir), reference, { heldBy });
  console.log(`  ${c.read} dossiers read, ${c.changed} changed: ${c.cited} cite Kew's author, ${c.elsewhere} list older names Kew accepts as species of their own, ${c.placedElsewhere ?? 0} of GBIF's names Kew places only in another plant (not the page's), ${c.vernacularDropped} common names dropped as scientific names${c.held ? `, ${c.held} not given a Kew entry another page holds` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  // A page Kew's name headed and no longer heads (round eighty-five, outside review A23): said apart, at the end, where it is read.
  if (c.unheaded) console.log(`  ${c.unheaded} page${c.unheaded === 1 ? '' : 's'} no longer headed by Kew's name:\n${c.unheadedLines!.map((l) => `    ${l}`).join('\n')}`);
  if (index) writeIndexFromDisk();
}

/**
 * `--fill names-rule [--dry-run]` (round 308; `$dossier/names-left-out`): the names rule over the page files already
 * built. Every file is read; only one whose text holds a word on the rule's list is parsed, and only a page that loses a
 * row of `name.vernacular` is written, with its source's record saying how many were left out. Offline, nothing asked of
 * any source. No index: the corpus plan runs `--index` after. A second run finds nothing.
 */
function fillNamesRuleStep(): void {
  if (upload || args.includes('--walk')) { console.error('--fill names-rule takes no --upload or --walk (its plan uploads after --index)'); process.exitCode = 2; return; }
  const write = !args.includes('--dry-run');
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const store = diskStore();
  console.log(`${write ? '' : 'Dry run (nothing is written): '}the names rule (src/lib/core/names-rule.ts) over the page files in ${dir}…`);
  const c = fillNamesRule({ files: store.files, text: (f) => readFileSync(`${dir}/${f}`, 'utf8'), write: store.write }, new Date().toISOString(), write);
  console.log(namesRuleLine(c, write));
}

/**
 * `--fill sources --bulk <dir>` (round eighty-seven, stage 2; the sources agent): Kew's predicted extinction risk, CITES
 * Appendix status, ChromoDB's chromosome counts and the WFO Plant List's reading of each page's name, from the files in
 * `dir` and the CITES table in the repo (`sources-fill.ts`). Offline. A file not there leaves the pages "not asked", or
 * with what they held before. With `keys`, only those dossiers (the walk's after its build, as `fillKewNamesStep`).
 * One line a source says what was read (rule 6). Then the index, unless `index` is false.
 */
async function fillSourcesStep(keys?: Set<PageId>, index = true): Promise<void> {
  if (!bulkDir) { console.error('--fill sources needs --bulk <dir>, the folder with the files of docs/STAGE2-OWNER-87.md'); process.exit(2); }
  const store = diskStore();
  const keep = keys ? (f: string) => keys.has(f.replace(/\.json$/, '') as PageId) : undefined;
  // Only what the four read of each page, not the page (as `fillKewNamesStep`): the walk's fill reads every dossier.
  // Every page's accepted name besides, for CITES's homonym rule (round eighty-seven's review of stage 2, S1): a synonym
  // spelt as another page's name is that page's listing, whichever pages this run reads.
  const pages: ReturnType<typeof sourcePage>[] = [], headings: string[] = [];
  for (const f of store.files()) {
    let d: Dossier;
    try { d = store.read<Dossier>(f); } catch { continue; }
    headings.push(d.name.scientific);
    if (!keep || keep(f)) pages.push(sourcePage(d));
  }
  console.log(`Reading the stage-2 sources for ${pages.length} dossiers from ${bulkDir}/…`);
  const loaded = await loadSources(bulkDir, pages, { headings });
  const c = fillSources(store, loaded, today(), keep);
  for (const l of sourcesLines(loaded, c)) console.log(`  ${l}`);
  console.log(`  ${c.read} dossiers read, ${c.written} written`);
  if (index) writeIndexFromDisk();
}

/**
 * `--fill credits` (round eighty-five, the owner's decision 7; outside review B2): every stored iNaturalist and Commons
 * photograph's credit and licence read again from its source, two hundred observations or fifty files a request
 * (`photo-read.ts`): a credit that changed is corrected, a photograph whose licence is no longer open or whose file is
 * gone is dropped and said, and each is stamped with the day it was read (`read`), which the page shows. A page whose
 * every such photograph carries a day is passed by, so a run that stops resumes; `--again` reads every one. Under
 * iNaturalist's day's allowance (`--inat-budget`), as `--fill inat`; at the allowance it stops (exit 3), and the same
 * command the next day goes on. GBIF's photographs are read from their records by `--fill gbif-licence`. Then the index.
 */
async function fillCreditsStep(): Promise<void> {
  const store = diskStore();
  // The last refusal, so a run that meets iNaturalist's day's allowance stops and says so (the owner's run of 3 November
  // 2026: 4,000 requests made by 20:42 UTC, then 4,106 refused by the allowance and said "not answered", "in an hour").
  const api = upstreamApi();
  let lastFail = '';
  const f: JsonFetcher = async (url, opts) => { const r = await api(url, opts); if (r.status === 'refused' || r.status === 'error') lastFail = r.detail ?? ''; return r as never; };
  const SPENT = /today's allowance of \d+ requests is spent/;
  let spent = '';
  const again = args.includes('--again');
  const day = today();
  type P = { key?: unknown; name?: { scientific?: string }; photos: Array<{ src: string; id: string; page?: string; attribution: string; licence: string; read?: string }> };
  const wants = (d: P) => d.photos.some((p) => (p.src === 'inat' && observationOf(p.page) != null || p.src === 'commons') && (again || !p.read));
  const files = store.files().filter((file) => { try { return wants(store.read<P>(file)); } catch { return false; } });
  console.log(`Reading the credits of ${files.length} pages' iNaturalist and Commons photographs again${again ? ' (every one)' : ' (those with no day read)'}…`);
  const c: CreditCounts = { pages: 0, read: 0, changed: 0, dropped: 0, unread: 0, lines: [] };
  let failed = 0;
  for (let i = 0; i < files.length; ) {
    // As many pages as two hundred observations take, their Commons files read fifty a request.
    const batch: string[] = [];
    const ids = new Set<string>();
    while (i < files.length) {
      const d = store.read<P>(files[i]);
      const own = d.photos.flatMap((p) => (p.src === 'inat' && (again || !p.read) ? [observationOf(p.page)].filter((x): x is string => x != null) : []));
      if (batch.length && ids.size + own.length > 200) break;
      own.forEach((x) => ids.add(x));
      batch.push(files[i++]);
    }
    const obs = new Map<string, CreditObs>();
    // By number and by uuid apart: iNaturalist reads one kind a request.
    for (const idList of [[...ids].filter((x) => /^\d+$/.test(x)), [...ids].filter((x) => !/^\d+$/.test(x))]) {
      for (let k = 0; k < idList.length && !spent; k += 200) { const r = await readObservations(f, idList.slice(k, k + 200)); if (!r) { failed++; if (SPENT.test(lastFail)) spent = lastFail; continue; } for (const [x, o] of r) obs.set(x, o); }
    }
    const titles = [...new Set(batch.flatMap((file) => store.read<P>(file).photos.filter((p) => p.src === 'commons' && (again || !p.read)).map((p) => p.id)))];
    const got = new Map<string, CreditFile>();
    for (let k = 0; k < titles.length; k += 50) { const r = await readFiles(f, titles.slice(k, k + 50)); if (!r) { failed++; continue; } for (const [t, x] of r) got.set(t, x); }
    for (const file of batch) {
      const d = store.read<P>(file);
      c.pages++;
      if (applyCredits(d, obs, got, day, c, { again })) store.write(file, d);
    }
    process.stdout.write(`\r  ${c.pages} pages read: ${c.read} credits read, ${c.changed} corrected, ${c.dropped} photographs dropped…   `);
    // At the day's allowance the run stops: every request after it would be refused unsent (the pages left are asked tomorrow).
    if (spent) break;
  }
  if (spent) console.log(`\r  ${spent}: ${files.length - c.pages} pages not asked today, and the credits of the last read left as they were; run --fill credits again tomorrow, after midnight UTC; it reads only what is left.`);
  console.log(`\r  ${c.pages} pages read: ${c.read} credits read again and stamped ${day}, ${c.changed} corrected, ${c.dropped} photographs dropped${c.recaptive ? `, ${c.recaptive} whose captive mark iNaturalist changed` : ''}${c.unread ? `, ${c.unread} not answered (left as they were, with no day)` : ''}${c.lines.length ? `:\n${c.lines.slice(0, 200).map((l) => `    ${l}`).join('\n')}${c.lines.length > 200 ? `\n    … ${c.lines.length - 200} more` : ''}` : '.'}`);
  if (spent) unfinished();
  else if (failed || c.unread) { console.log(`  ${failed} requests not answered: run --fill credits again; it reads only what is left.`); unfinished(); }
  writeIndexFromDisk();
}

/**
 * `--fill flowering` (round eighty-seven, stage 2): iNaturalist's API, one request a page (`src/lib/dossier/flowering.ts`).
 * Since round ninety-two it asks nothing and says why; the counts come from GBIF's download (`--fill flowering-gbif`).
 */
async function fillFloweringStep(): Promise<void> {
  // Round ninety-two (docs/PLAN-92.md, decision 2): flowering is counted from one GBIF download for every page, so this
  // fill, which would put iNaturalist's API count back on the pages that download does not reach, asks nothing.
  console.error("--fill flowering asks nothing since round ninety-two: every page's flowering is counted from GBIF's download of iNaturalist's observations (--fill flowering-gbif --bulk bulk; npx tsx scripts/bulk-fetch.ts gbif-flowering --wait asks GBIF for it).");
  process.exit(2);
}

/** The keys a page's flowering is counted under: its own, less those given to other pages, and its other keys; with no GBIF key, those Kew's synonymy gives. */
const floweringKeys = (key: string, own?: number | null): PageKeys => (typeof own === 'number' ? { own, givenAway: givenAwayOf.get(own)?.keys, extra: extraKeys.get(own) ?? [] } : { extra: kewExtra.get(key) ?? [] });

/**
 * `--fill flowering-gbif [--dry-run]` (round ninety-two; `src/lib/dossier/flowering-gbif.ts`, docs/PLAN-92.md): every
 * page's flowering by month counted from GBIF's download of iNaturalist's research-grade observations
 * (`<bulk>/flowering.zip`, as `<bulk>/flowering-download.json` names it; `--bulk`, default bulk), under the keys the build
 * reads the page's records by: its own (less the keys given to other pages), the other keys `scripts/extra-keys.txt`
 * gives it, or, for a page with no GBIF key, those Kew's synonymy gives it. Offline, a few minutes. A download not read
 * whole writes nothing (exit 2). Every page the API read is compared with what the download gives it: the line says the
 * figures the review's `expect` lines read, and `<bulk>/flowering-compare.tsv` holds every page compared, the pages
 * sharply apart listed in the log. `--dry-run` writes no page. No index: the index holds none of it.
 */
async function fillFloweringGbifStep(): Promise<void> {
  const dir = bulkDir ?? 'bulk';
  const dry = args.includes('--dry-run');
  console.log(`Counting flowering by month from GBIF's download of iNaturalist's research-grade observations (${dir}/flowering.zip)${dry ? ', a dry run: no page written' : ''}…`);
  const got = await loadFloweringDownload(dir);
  if ('refused' in got) { console.error(`  not counted, nothing written: ${got.refused}`); process.exit(2); }
  const store = diskStore();
  const c = fillFloweringGbif(store, got.table, got.dl, today(), (d: FloweringGbifPage) => floweringKeys(d.key, d.ids.gbif), { dryRun: dry });
  console.log(floweringGbifLine(c, got.table, got.dl, dry));
  const tsv = `${dir}/flowering-compare.tsv`;
  const head = 'page\tname\tapi\tgbif\tratio\tpeak_api\tpeak_gbif\ttenths_same\tcosine\tsharply_apart';
  const cell = (x: number | undefined, d = 3) => (x === undefined ? '' : Number.isInteger(x) ? String(x) : x.toFixed(d));
  writeFileSync(tsv, [head, ...c.compared.map((x) => [x.page, x.name, x.api, x.gbif, cell(x.ratio), x.peakApi === undefined ? '' : x.peakApi + 1, x.peakGbif === undefined ? '' : x.peakGbif + 1, x.tenthSame === undefined ? '' : x.tenthSame ? 'yes' : 'no', cell(x.cosine), sharplyApart(x) ? 'yes' : ''].join('\t'))].join('\n') + '\n');
  const apart = c.compared.filter(sharplyApart).sort((a, b) => b.api - a.api);
  console.log(`  every page compared: ${tsv}${apart.length ? `; sharply apart (the API counted ${COMPARE_MIN} or more, and the download none or another shape), most counted first:\n${apart.slice(0, 200).map((x) => `    ${x.name} [${x.page}]: the API ${x.api}, the download ${x.gbif}${x.cosine !== undefined ? `, shape ${x.cosine.toFixed(2)}` : ''}`).join('\n')}${apart.length > 200 ? `\n    … ${apart.length - 200} more in ${tsv}` : ''}` : ''}`);
}

/**
 * `--fill elsewhere` (round eighty-seven, stage 2; links agent; `src/lib/dossier/elsewhere.ts`): the identifiers each
 * page's own Wikidata item holds for the other registers and floras, fifty items a request (CC0). A page read for its item
 * is passed by; `--again` reads every one. No index.
 */
/**
 * `--fill commons-record` (round ninety-eight; `src/lib/dossier/commons-record.ts`): the Commons row of every page whose
 * build did not ask Commons, since it shows twelve photographs or more of its own, and wrote no row. Offline; a second run
 * writes nothing. No index (the plan's `--index` follows).
 */
function fillCommonsRecordStep(): void {
  const store = diskStore();
  const held = indexHeld();
  let read = 0, written = 0;
  const unknown: string[] = [];
  for (const file of store.files()) {
    let d: Parameters<typeof commonsRecordOf>[0] & { key?: string; name?: { scientific: string } };
    try { d = store.read(file); } catch { continue; }
    read++;
    const r = commonsRecordOf(d, held);
    if (!r) continue;
    if ('unknown' in r) { unknown.push(`${d.name?.scientific ?? file} [${d.key ?? file}]: ${r.unknown} of its own`); continue; }
    d.upstream = { ...(d.upstream ?? {}), commons: r.row };
    store.write(file, d);
    written++;
  }
  console.log(`  ${read} dossiers read: ${written} given the Commons row their build did not write (not asked: twelve photographs or more of their own sources); ${unknown.length} with no Commons row and fewer than twelve, left as they are (their build's reason not known)${unknown.length ? `:\n${unknown.slice(0, 50).map((l) => `    ${l}`).join('\n')}` : ''}`);
}

async function fillElsewhereStep(): Promise<void> {
  const store = diskStore();
  const day = today();
  console.log('Reading the other registers\' identifiers from each page\'s Wikidata item, fifty items a request…');
  const c = await fillElsewhere(store, upstreamApi(), day, { again: args.includes('--again'), progress: (n) => process.stdout.write(`\r  ${n.read} items read, ${n.unanswered} not answered…   `) });
  console.log(`\r${elsewhereLine(c, day)}${c.lines.length ? `\n${c.lines.slice(0, 50).map((l) => `    ${l}`).join('\n')}` : ''}`);
  if (c.unanswered) unfinished();
}

/**
 * `--fill kew-published --bulk <dir>` (round eighty-seven, stage 2; links agent; `src/lib/dossier/kew-published.ts`):
 * where each page's name was published and a named hybrid's parents, as Kew's file gives them for the page's entry, each
 * parent linked to its page here by Kew's ids. Offline; a second run changes nothing. With `keys` (the walk's pages, after
 * `--fill kew-names`), only those pages are read; the parents are matched across every page on disk. No index.
 */
async function fillKewPublishedStep(keys?: Set<PageId>): Promise<void> {
  if (!bulkDir) { console.error('--fill kew-published needs --bulk <dir> with wcvp_names.csv'); process.exit(2); }
  const csv = `${bulkDir}/wcvp_names.csv`;
  // A build given a bulk folder without Kew's names file (a test's, a GBIF download alone) reads none, and says so.
  if (!existsSync(csv)) { if (keys) { console.log(`  no ${csv}: where the names were published and the hybrids' parents not read (the build before's kept)`); return; } console.error(`  no ${csv}: nothing done`); process.exit(2); }
  const store = diskStore();
  // Every Kew entry's page on disk: its own `k` page first, else the page that stores the entry.
  const pageOf = new Map<string, PageId>();
  for (const file of store.files()) {
    try {
      const d = store.read<KewPublishedPage>(file);
      const e = kewEntryOfPage(d);
      if (e && (!pageOf.has(e) || d.key === `k${e}`)) pageOf.set(e, d.key as PageId);
    } catch { /* unreadable: the index says so */ }
  }
  const files = keys ? store.files().filter((f) => keys.has(f.replace(/\.json$/, '') as PageId)) : store.files();
  const lines = () => createInterface({ input: createReadStream(csv, 'utf8'), crlfDelay: Infinity });
  const c = await fillKewPublished(store, lines, (e) => pageOf.get(e), kewFileDay(bulkDir) ?? undefined, files);
  console.log(kewPublishedLine(c, kewFileDay(bulkDir) ?? undefined));
}

/**
 * `--fill types --bulk <dir>` (round 278, UX-4's 113; `src/lib/dossier/type-specimen.ts`): every page's type specimen, or
 * `none`, from GBIF's type-only download (`<dir>/types.zip`, its DOI and day in `<dir>/types-download.json`) and Kew's names
 * (`<dir>/wcvp_names.csv`). Offline; a second run writes nothing. No index (the plan's `--index` follows).
 */
async function fillTypesStep(): Promise<void> {
  const dir = bulkDir ?? 'bulk';
  const zip = `${dir}/types.zip`, meta = `${dir}/types-download.json`, csv = `${dir}/wcvp_names.csv`;
  for (const f of [zip, meta, csv]) if (!existsSync(f)) { console.error(`--fill types: no ${f}: nothing done`); process.exit(2); }
  const dl = JSON.parse(readFileSync(meta, 'utf8')) as { doi: string; day: string };
  if (!dl.doi || !/^\d{4}-\d{2}-\d{2}$/.test(dl.day ?? '')) { console.error(`--fill types: ${meta} names no DOI or day: nothing done`); process.exit(2); }
  console.log(`Reading GBIF's type specimens (doi:${dl.doi}, ${dl.day}) against Kew's names…`);
  async function* rows(): AsyncIterable<TypeRow> {
    // bsdtar reads zips on Windows and macOS; unzip elsewhere (the occurrence reader's rule).
    const child = process.platform === 'win32' ? spawn('tar', ['-xOf', zip], { stdio: ['ignore', 'pipe', 'inherit'] }) : spawn('unzip', ['-p', zip], { stdio: ['ignore', 'pipe', 'inherit'] });
    let head: Record<string, number> | null = null;
    for await (const line of createInterface({ input: child.stdout!, crlfDelay: Infinity })) {
      const f = line.split('\t');
      if (!head) { head = Object.fromEntries(f.map((k, i) => [k, i])); for (const k of ['gbifid', 'typestatus', 'license', 'basisofrecord', 'typifiedname', 'scientificname', 'institutioncode', 'year']) if (!(k in head)) { console.error(`--fill types: ${zip} has no ${k} column: nothing written`); process.exit(2); } continue; }
      yield { gbifid: f[head.gbifid], typestatus: f[head.typestatus], license: f[head.license], basisofrecord: f[head.basisofrecord], typifiedname: f[head.typifiedname], scientificname: f[head.scientificname], institutioncode: f[head.institutioncode], year: f[head.year] };
    }
  }
  const kew = () => createInterface({ input: createReadStream(csv, 'utf8'), crlfDelay: Infinity });
  const c = await fillTypes(diskStore(), rows, kew, { same: sameNameAuthor, bare: withoutInitials }, dl);
  console.log(typesLine(c, dl));
}

/**
 * `--fill bhl` (round eighty-seven, stage 2; links agent; `src/lib/dossier/bhl.ts`): BHL's page for each citation Kew's
 * file gives, asked of BHL's OpenURL resolver one at a time, a second apart, under a day's allowance of its own
 * (`BHL_DAY_BUDGET`, counted in cache/day-budget/ as iNaturalist's day is); taken only where BHL answers one page whose
 * volume, page and year are the citation's. Resumable; at the allowance it stops (exit 3). No index.
 */
async function fillBhlStep(): Promise<void> {
  const store = diskStore();
  const day = today();
  const host = 'www.biodiversitylibrary.org';
  const bhlStore = {
    read: (d: string) => { try { return Number(readFileSync(`${BUDGET_ROOT}/${d}-${host}.txt`, 'utf8')) || 0; } catch { return 0; } },
    write: (d: string, n: number) => { try { mkdirSync(BUDGET_ROOT, { recursive: true }); writeFileSync(`${BUDGET_ROOT}/${d}-${host}.txt`, String(n)); } catch { /* not kept: the count starts again */ } }
  };
  console.log(`Asking BHL's OpenURL resolver for the page of each citation Kew's file gives, one a second, at most ${BHL_DAY_BUDGET} a UTC day (and again by the BHL title IPNI links the publication to, where Kew's title gives several)…`);
  const c = await fillBhl(store, dayBudget(upstreamApi(), host, BHL_DAY_BUDGET, bhlStore), day, { again: args.includes('--again'), progress: (n) => process.stdout.write(`\r  ${n.asked} asked: ${n.linked} linked…   `) });
  console.log(`\r${bhlLine(c, day)}`);
  // Round ninety: a second ask by IPNI's title that was not answered is asked again, as a first one is.
  if (c.held || c.unanswered || c.byIpni?.unanswered) unfinished();
}

/**
 * `--fill summary-leads [--dry-run]` (round eighty-six; outside review B's 5, the plan's B7), and its round-eighty-five
 * name `--fill summary-revisions`: every stored Wikipedia summary read again as the article's opening paragraph in plain
 * text, with its revision read in the same request, twenty titles a request (`revision-fill.ts`); a summary read so is
 * passed by, so a run that stops resumes (`--again` reads every one). `--dry-run` reads and writes nothing: it prints, page
 * by page, each summary that would change and why (brackets, parentheticals, other), then the totals. Then the index.
 */
async function fillRevisionsStep(): Promise<void> {
  const store = diskStore();
  const f = upstreamApi();
  const again = args.includes('--again');
  const dry = dryRun;
  const day = today();
  const files = store.files().filter((file) => { try { return revisionWanted(store.read<RevisionPage>(file), again); } catch { return false; } });
  console.log(`${dry ? 'Dry run (nothing is written): reading' : 'Reading'} the opening paragraph of ${files.length} pages' Wikipedia summaries, ${LEAD_TITLES} titles a request${again ? ' (every one)' : ' (those not yet read so)'}…`);
  const c: RevisionCounts = { read: 0, same: 0, refreshed: 0, left: 0, unanswered: 0, lines: [] };
  for (let i = 0; i < files.length; ) {
    // As many pages as twenty titles take; each read whole, since it is written back whole.
    const part: Array<{ file: string; d: RevisionPage }> = [];
    const titles = new Set<string>();
    while (i < files.length) {
      const d = store.read<RevisionPage>(files[i]);
      const t = d.summary?.title ?? '';
      if (titles.size >= LEAD_TITLES && !titles.has(t)) break;
      titles.add(t);
      part.push({ file: files[i++], d });
    }
    const byPage = new Map(part.map((x) => [x.d, x.file]));
    await readLeadsAll(f, part.map((x) => x.d), day, c, (d, changed) => { if (changed && !dry) store.write(byPage.get(d)!, d); }, { dry });
    process.stdout.write(`\r  ${i} of ${files.length}: ${c.same} unchanged, ${c.refreshed} ${dry ? 'would change' : 'read anew'}…   `);
  }
  const why = c.why ? ` (${c.why.brackets} by brackets alone, ${c.why.parentheticals} by other parentheticals, ${c.why.other} otherwise)` : '';
  const lines = dry ? c.lines : c.lines.slice(0, 300);
  console.log(`\r  ${c.read} summaries read: ${c.same} the same, ${dry ? 'their revision to be recorded' : 'their revision recorded'}; ${c.refreshed} ${dry ? 'would change' : 'changed, the opening paragraph quoted now'}${why}; ${c.left} left for --fill summaries${c.unanswered ? `; ${c.unanswered} not answered` : ''}${lines.length ? `:\n${lines.map((l) => `    ${l}`).join('\n')}${c.lines.length > lines.length ? `\n    … ${c.lines.length - lines.length} more` : ''}` : '.'}`);
  if (dry) { console.log(`  dry run: nothing written. Run --fill summary-leads (no --dry-run) to write it.`); return; }
  if (c.unanswered) { console.log('  run --fill summary-leads again: it reads only what is left.'); unfinished(); }
  writeIndexFromDisk();
}

/**
 * `--fill cultigens --bulk <dir> [--dry-run]` (round eighty-six; review D's D1): every page whose Kew entry Kew lists only as
 * a cultigen says so and reads no habitat climate (`cultigen-fill.ts`). Offline: Kew's names file, read once for the
 * entries whose area text begins "as a cultigen" or "Cultigen". `--dry-run` prints each page that would change, with the
 * climate it would no longer show, and the totals, and writes nothing. Then the index.
 */
async function fillCultigensStep(): Promise<void> {
  if (!bulkDir) { console.error('--fill cultigens needs --bulk <dir> with wcvp_names.csv'); process.exit(2); }
  const csv = `${bulkDir}/wcvp_names.csv`;
  if (!existsSync(csv)) { console.error(`  no ${csv}: nothing done`); process.exit(2); }
  const area = new Map<string, string>();
  let h: string[] = [];
  const rl = createInterface({ input: createReadStream(csv, 'utf8'), crlfDelay: Infinity });
  let i = 0;
  for await (const line of rl) {
    if (i++ === 0) { h = line.replace(/^\uFEFF/, '').split('|'); continue; }
    if (!/cultigen|artificial\s+hybrid/i.test(line)) continue;
    const r = wcvpRow(h, line);
    const t = cultigenOf(r.geographic_area);
    if (t && r.taxon_status === 'Accepted') area.set(r.plant_name_id, t);
  }
  const store = diskStore();
  const at = new Date().toISOString();
  const c: CultigenCounts = { read: 0, changed: 0, climates: 0, lines: [], noLonger: [] };
  console.log(`${dryRun ? 'Dry run (nothing is written): ' : ''}Kew's file of ${kewFileDay(bulkDir) ?? 'a day not known'} lists ${area.size} accepted entries only as a cultigen or as an artificial hybrid; reading the pages…`);
  for (const file of store.files()) {
    let d: CultigenPage;
    try { d = store.read<CultigenPage>(file); } catch { continue; }
    const e = entryOfPage(d);
    if (applyCultigen(d, e ? area.get(e) : undefined, at, c, dryRun) && !dryRun) store.write(file, d);
  }
  console.log(`  ${c.read} pages read: ${c.changed} ${dryRun ? 'would be' : 'now'} said as cultigens or artificial hybrids, ${c.climates} of them ${dryRun ? 'losing' : 'without'} the habitat climate they showed${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}${c.noLonger.length ? `\n  ${c.noLonger.length} no longer cultigens in Kew's file:\n${c.noLonger.map((l) => `    ${l}`).join('\n')}` : ''}`);
  if (dryRun) { console.log('  dry run: nothing written. Run --fill cultigens --bulk <dir> (no --dry-run) to write it.'); return; }
  writeIndexFromDisk();
}

/**
 * `--fill gbif-media-day --bulk <dir> [--dry-run]` (round eighty-six; review D's D5): the `gbif.media` rows the offline walk
 * (or `--fill gbif`) wrote from the download's files say that download and its day (`asOf`), so GBIF's credits say the day
 * the download was made, not the walk's (`media-day.ts`). Offline: the day is read from the download's own record in the
 * bulk folder. `--dry-run` prints each page that would change and the totals, and writes nothing. Then the index.
 */
async function fillMediaDayStep(): Promise<void> {
  if (!bulkDir) { console.error('--fill gbif-media-day needs --bulk <dir>, the folder whose download the walk read'); process.exit(2); }
  const from = mediaDownloadOf(bulkDir);
  if (!from?.day) { console.error(`  ${bulkDir}: no download record says the day GBIF made the photographs' download (media-download.json or download.json): nothing done`); process.exit(2); }
  const store = diskStore();
  const c: MediaDayCounts = { read: 0, changed: 0, photographs: 0, left: 0, lines: [] };
  console.log(`${dryRun ? 'Dry run (nothing is written): ' : ''}GBIF's photographs read from the download ${from.doi ?? '(no DOI)'} of ${from.day} (${from.file})…`);
  for (const file of store.files()) {
    let d: MediaDayPage;
    try { d = store.read<MediaDayPage>(file); } catch { continue; }
    if (mediaDay(d, { doi: from.doi, day: from.day }, c, dryRun) && !dryRun) store.write(file, d);
  }
  console.log(`  ${c.read} pages read: ${c.changed} ${dryRun ? 'would say' : 'now say'} their GBIF photographs as of ${from.day} (${c.photographs} photographs with no day of their own)${c.left ? `; ${c.left} left, read before that download` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  if (dryRun) { console.log('  dry run: nothing written. Run --fill gbif-media-day --bulk <dir> (no --dry-run) to write it.'); return; }
  writeIndexFromDisk();
}

/** GBIF's backbone export: `--backbone <file>`, else `<bulk>/backbone/simple.txt.gz` when it is there. */
const backboneFile = (): string | undefined => {
  const i = args.indexOf('--backbone');
  if (i >= 0) return args[i + 1];
  const f = bulkDir ? `${bulkDir}/backbone/simple.txt.gz` : undefined;
  return f && existsSync(f) ? f : undefined;
};
/**
 * `--fill gbif-infra [--backbone <simple.txt.gz>]` (round eighty-four; outside review A8: San Pedro): each page's
 * `name.infra`, the names of species rank GBIF files under the species' own varieties and subspecies (`InfraNames`), from
 * GBIF's backbone export, read twice and never held. Offline; a second run changes nothing. With `keys`, only those
 * dossiers (a `--keys` build given `--bulk` whose folder holds the export runs it after). Then the index, unless `index`
 * is false.
 */
async function fillGbifInfraStep(keys?: Set<PageId>, index = true): Promise<void> {
  const file = backboneFile();
  if (!file || !existsSync(file)) { console.error(`--fill gbif-infra needs GBIF's backbone export: --backbone <simple.txt.gz>, or --bulk <dir> with backbone/simple.txt.gz${file ? ` (no ${file})` : ''}`); if (index) process.exit(2); return; }
  const store = diskStore();
  const files = store.files().filter((f) => !keys || keys.has(f.replace(/\.json$/, '') as PageId));
  const byGbif = new Map<number, string>();
  for (const f of files) { try { const d = store.read<Dossier>(f); if (d.ids.gbif != null) byGbif.set(d.ids.gbif, f); } catch { /* an unreadable file is said by the index */ } }
  const infra = new InfraNames(new Set(byGbif.keys()));
  const pass = async (each: (r: BackboneRow) => void) => {
    const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
    for await (const line of rl) { const r = backboneRow(line); if (r) each(r); }
  };
  console.log(`Reading the names GBIF files under the varieties and subspecies of ${byGbif.size} pages' species from ${file} (two passes)…`);
  await pass((r) => infra.first(r));
  await pass((r) => infra.second(r));
  let changed = 0, pages = 0, names = 0;
  const written = new Set<PageId>();
  for (const [key, f] of byGbif) {
    const d = store.read<Dossier & { name: { infra?: string[] } }>(f);
    const own = gbifView(d.name);
    const want = infra.of(key, { scientific: own.scientific, synonyms: own.synonyms });
    if (want.length) { pages++; names += want.length; }
    if (JSON.stringify(d.name.infra ?? []) === JSON.stringify(want)) continue;
    if (want.length) d.name.infra = want; else delete d.name.infra;
    store.write(f, d);
    written.add(f.replace(/\.json$/, '') as PageId);
    changed++;
  }
  console.log(`  ${infra.usages} varieties and subspecies of the pages' species; ${names} names of species rank filed under them on ${pages} pages, searched as a name typed (name.infra); ${changed} dossiers written`);
  // Each name Kew's file places in another plant is not the page's (round eighty-five, decision 6): the pages written here
  // read Kew's names again, so a name this fill added is judged before the index reads it.
  if (index && written.size && bulkDir && existsSync(`${bulkDir}/wcvp_names.csv`)) await fillKewNamesStep(written, false);
  else if (index && written.size) console.log(`  ${written.size} page${written.size === 1 ? '' : 's'} with new names here: run --fill kew-names --bulk <dir> next, so Kew's file judges them (name.kew.elsewhere)`);
  if (index) writeIndexFromDisk();
}

/**
 * `--fill kew-why` (round eighty, R): each page without a GBIF key that reads no key says why, for itself
 * (`fillKewWhy`, from `scripts/extra-keys-kew-none.txt`); nothing is asked. Then the index.
 */
/**
 * `--fill area-names` (round 313; D54, D57): every page file's stored area names set to the table's by their codes
 * (`fillAreaNames`): fifteen areas were stored under the site's names before it took Kew's. Offline, nothing asked;
 * `--dry-run` writes nothing and says what it would. No index: the plan's one index step follows the fills.
 */
/**
 * `--fill notes-not-checked --keys <file>` (round 349; `notesNotCheckedOf`): the not-checked clause onto the listed pages
 * from their files alone, no derivation and no download read: the pages the derived fill left "not derived" because the
 * offline build carried their records. Writes only the occurrence row's detail, through the ledger; no index.
 */
function fillNotesNotCheckedStep(): void {
  if (!keysFile || !existsSync(keysFile)) { console.error('--fill notes-not-checked: --keys <file> names the pages (an index-shaped list, as bulk/r349b-keys.json)'); process.exit(2); }
  const entries = JSON.parse(readFileSync(keysFile, 'utf8')) as Array<{ key: string }>;
  const c = { read: 0, said: 0, unchanged: 0, 'not ok': 0, missing: 0 };
  for (const e of entries) {
    const path = `${outDir}/s/v${DOSSIER_V}/${e.key}.json`;
    if (!existsSync(path)) { c.missing++; continue; }
    c.read++;
    const f = notesNotCheckedOf(JSON.parse(readFileSync(path, 'utf8')) as Dossier);
    if (f.why === 'not checked' && f.page) { writeAtomic(path, JSON.stringify(f.page)); c.said++; }
    else if (f.why === 'unchanged') c.unchanged++;
    else c['not ok']++;
  }
  console.log(`--fill notes-not-checked: ${c.read} pages read, ${c.said} said not checked, ${c.unchanged} already saying notes; left as they are: ${c['not ok']} with no occurrence row "ok", ${c.missing} with no page file.`);
}

function fillAreaNamesStep(): void {
  const write = !args.includes('--dry-run');
  const c = fillAreaNames(diskStore(), write);
  const by = [...c.byName].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n.toLocaleString('en-GB')}`).join('; ');
  console.log(`  --fill area-names${write ? '' : ' (dry run: nothing written)'}: ${c.pages.toLocaleString('en-GB')} pages ${write ? 'had' : 'would have'} their area names set to the table's (${c.areas.toLocaleString('en-GB')} areas), of ${c.read.toLocaleString('en-GB')} pages read; ${c.noRange.toLocaleString('en-GB')} with no range`);
  console.log(`  by name: ${by || 'none'}`);
}

function fillKewWhyStep(): void {
  if (!existsSync(KEW_NO_KEYS)) { console.error(`--fill kew-why: no ${KEW_NO_KEYS} (npx tsx scripts/kew-extra-keys.ts writes it)`); process.exit(2); }
  const c = fillKewWhy(diskStore(), kewNoKey, idOfGbif);
  console.log(`  ${c.read} pages without a GBIF key read no key; ${c.changed} changed: ${[...c.kinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'} say why for themselves (${KEW_NO_KEYS})${c.general ? `, ${c.general} the general reason (not in the file)` : ''}`);
  writeIndexFromDisk();
}

/**
 * `--fill kew-links` (round seventy-one; self-review 70 S-B5): every stored IPNI and POWO link read against Kew's number
 * for the name and author (one GBIF request a dossier); each change printed. Resumable; then the index.
 */
async function fillKewLinksStep(): Promise<void> {
  console.log('Reading every stored IPNI and POWO link against Kew\'s number for the name and author…');
  const PROGRESS = 'fill-kew-links-progress.json';
  let read: string[] = [];
  try { if (existsSync(PROGRESS)) read = JSON.parse(readFileSync(PROGRESS, 'utf8')); } catch { read = []; }
  const c = await fillKewLinks(diskStore(), upstream(), undefined, { read, save: (r) => writeFileSync(PROGRESS, JSON.stringify(r)), clear: () => { if (existsSync(PROGRESS)) unlinkSync(PROGRESS); } });
  console.log(`  ${c.read} dossiers read: ${c.changed} linked by Kew's number${c.before ? `; ${c.before} read by an earlier run, passed by` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  if (c.failed) unfinished();
  if (c.failed) console.log(`  GBIF did not answer (${c.failed}); run --fill kew-links again: it picks up where it stopped.`);
  writeIndexFromDisk();
}

/**
 * `--fill inat-restore <backup>` (round eighty, agent I; `inat-restore.ts`): the iNaturalist ids the build that skipped
 * iNaturalist dropped, given back from the corpus before it (the plan's backup, `backups/v3-<corpus>`), unchecked, for the
 * next `--fill inat` to check and fill. Offline: nothing is asked. The list in inat-restored.txt.
 */
function fillInatRestoreStep(): void {
  const from = args[args.indexOf('inat-restore') + 1];
  if (!from || from.startsWith('--') || !existsSync(from)) { console.error('usage: --fill inat-restore <the corpus before the build, e.g. backups/v3-<corpus id> (corpus-step.json names it as backupDir)>'); process.exitCode = 2; return; }
  const backup: DossierStore = {
    files: () => readdirSync(from).filter((f) => DOSSIER_FILE.test(f)),
    read: <T,>(file: string) => JSON.parse(readFileSync(`${from}/${file}`, 'utf8')) as T,
    write: () => { throw new Error('the backup is read, never written'); }
  };
  const c = restoreInatIds(diskStore(), backup, from);
  writeFileSync('inat-restored.txt', c.lines.join('\n') + (c.lines.length ? '\n' : ''));
  console.log(`${c.found} pages without an iNaturalist id had one in ${from}: ${c.restored} given back (not yet checked: the next --fill inat checks each with iNaturalist, then asks its photographs), ${c.heldElsewhere} held by another page now, ${c.refused} refused by the fill's rule since → inat-restored.txt. Nothing was asked of anyone; run --fill inat next (the plan's own step does).`);
}

/**
 * `--fill inat-urls` (round eighty-three, M; `inat-urls.ts`): every iNaturalist photograph address written the broken way
 * for a file with no extension (`photos/1223631/square./large.jpg`, a 404) mended to the file's own name (`large.`).
 * Offline: nothing is asked. Then the index. A second run changes nothing.
 */
function fillInatUrlsStep(): void {
  const store = diskStore();
  let pages = 0, addresses = 0, read = 0;
  const lines: string[] = [];
  for (const f of store.files()) {
    const d = store.read<{ key?: string; name?: { scientific?: string }; photos?: Array<{ url?: string; thumb?: string }> }>(f);
    read++;
    const n = mendInatPhotos(d.photos);
    if (!n) continue;
    pages++; addresses += n;
    if (lines.length < 20) lines.push(`${d.name?.scientific ?? f} [${d.key ?? f}]: ${n} addresses`);
    store.write(f, d);
  }
  console.log(`  ${read} dossiers read: ${addresses} iNaturalist photograph addresses mended on ${pages} pages (a file with no extension, written as …/square./large.jpg)${lines.length ? `:\n${lines.map((l) => `    ${l}`).join('\n')}${pages > lines.length ? `\n    … and ${pages - lines.length} more` : ''}` : '.'}`);
  writeIndexFromDisk();
}

/**
 * `--fill inat-ids` (round sixty-nine; triage-68 M5, R46-13; round seventy, triage-69 B1): every stored iNaturalist id
 * checked, thirty a request, inactive ids followed only by the build's rule and earlier follows read again by it; each
 * change printed; then the index.
 */
async function fillInatIdsStep(): Promise<void> {
  console.log('Checking every stored iNaturalist taxon id with iNaturalist…');
  const c = await fillInatIds(diskStore(), upstream());
  // Round seventy-nine: a page without a GBIF key is passed by here; `--fill inat` asks its taxon by Kew's names.
  if (c.noGbif) console.log(`  ${c.noGbif} pages without a GBIF key passed by: their iNaturalist taxon is asked by their own and Kew's names alone (--fill inat)`);
  console.log(`  ${c.checked} ids checked: ${c.followed} taxa taken (inactive ids followed to their current taxon, and taxa an earlier rule refused given back), ${c.refused} whose taxon is not this species' (the id, its link and its photographs dropped, the name asked), ${c.kept} earlier follows read again and kept, ${c.dropped} inactive with no single current taxon dropped (asked by name next)${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}\n  Now run --fill inat.`);
  if (c.failed) unfinished();
  if (c.failed) console.log(`  iNaturalist or GBIF did not answer (${c.failed}); run --fill inat-ids again: what was changed stands, and it takes up the rest.`);
  writeIndexFromDisk();
}

/**
 * `--fill wikidata` (round seventy; triage-69 B2, section 6 step 4): the items taken without the species' own GBIF key
 * proved again; those the rule changes are listed in rebuild-wd.txt for `--keys`, and left as they are until then.
 */
async function fillWikidataStep(): Promise<void> {
  console.log('Reading every Wikidata item of the corpus for its GBIF key, and proving again those that do not carry their species\' own…');
  // A run Wikidata's lag stopped resumes from what it read (round seventy, the owner's run), kept beside the corpus.
  const PROGRESS = 'fill-wikidata-progress.json';
  let had: { read?: string[]; changed?: Record<string, { line: string; rebuild: string }> } = {};
  try { if (existsSync(PROGRESS)) had = JSON.parse(readFileSync(PROGRESS, 'utf8')); } catch { had = {}; }
  if (had.read?.length || Object.keys(had.changed ?? {}).length) console.log(`  resuming: ${had.read?.length ?? 0} items read by the run that stopped are passed by`);
  // With --bulk, the names Kew's file holds with each k page's entry's type (round eighty-five, H), for an item proved again.
  let sameTypeOf: ((entry: string) => SameTypeName[] | undefined) | undefined;
  if (bulkDir) {
    const entries = [...diskIds().values()].flatMap((id) => (String(id).startsWith('k') ? [String(id).slice(1)] : []));
    const kr = await loadKewRows(bulkDir, [], entries);
    if (kr) { sameTypeOf = (e) => kr.sameTypeOf(e); console.log(`  the names Kew's file of ${kr.fileDay ?? 'a day not known'} holds with the type of ${entries.length} pages' Kew entries read`); }
  }
  const c = await fillWikidata(diskStore(), upstream(), undefined, {
    ...had,
    save: (p) => writeFileSync(PROGRESS, JSON.stringify(p)),
    clear: () => { if (existsSync(PROGRESS)) unlinkSync(PROGRESS); }
  }, { sameTypeOf });
  // Round seventy-nine: a page without a GBIF key found its item by Kew's identifiers, which this proof by GBIF key cannot read.
  if (c.noGbif) console.log(`  ${c.noGbif} pages without a GBIF key passed by: their item is the one carrying Kew's IPNI or POWO identifier`);
  console.log(`  ${c.read} items read: ${c.byKey} carry their species' GBIF key;${c.sameType ? ` ${c.sameType} carry Kew's identifier for a name Kew holds with the page's type, as the build found them;` : ''} ${c.stands} proved again by the rule; ${c.changed} changed by it, left as they are and listed${c.before ? `; ${c.before} proved again by an earlier run, passed by` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  // An IPNI identifier that is not POWO's number: one of the two is another name's (triage-69 B6, R47-5), to be read by hand.
  if (c.disagree.length) {
    writeFileSync('ipni-powo.txt', c.disagree.join('\n') + '\n');
    console.log(`  ${c.disagree.length} dossiers whose IPNI identifier is not the number in their POWO one → ipni-powo.txt`);
  }
  if (c.rebuild.length && !c.failed) {
    writeFileSync('rebuild-wd.txt', c.rebuild.join('\n') + '\n');
    console.log(`  ${c.rebuild.length} species → rebuild-wd.txt; run --keys rebuild-wd.txt --grid climate --bulk bulk, and read drops.txt`);
  } else if (!c.failed && existsSync('rebuild-wd.txt')) {
    // An earlier run's list is not this run's: --keys would rebuild what was settled since (round seventy-two).
    unlinkSync('rebuild-wd.txt');
    console.log('  no species to rebuild: the rebuild-wd.txt of an earlier run is deleted');
  }
  if (c.failed) unfinished();
  if (c.failed) console.log(`  ${c.failed}: not answered; run --fill wikidata again later: what was read and proved stands, the next run takes up the rest, and rebuild-wd.txt is written in full by the run that ends.`);
  writeIndexFromDisk();
}

/**
 * `--fill wikidata-names` (round eighty, the owner's decision): the English common names of every page without a GBIF
 * key from its own Wikidata item (P1843, by the rule of `wikidata-names.ts`), two hundred items a query; `--keyed` also
 * asks for the pages with a GBIF key whose GBIF names give them no English name (off by default: the owner's decision,
 * offered in round eighty). A query that does not answer leaves its pages as they were: run it again. Then the index.
 */
async function fillWikidataNamesStep(): Promise<void> {
  const keyed = args.includes('--keyed');
  console.log(`Reading the English common names of every page without a GBIF key${keyed ? ', and of every page with one whose GBIF names give it no English name,' : ''} from its Wikidata item…`);
  const t0 = Date.now();
  // Through the day's cache, as every fill asks (a second run the same day reads the same answers; --no-cache asks afresh).
  const c = await fillWikidataNames(diskStore(), upstream(), { keyed, dry: dryRun });
  if (dryRun) {
    console.log(`  dry run (nothing written): ${c.read} pages read: ${c.keyless} without a GBIF key${keyed ? `, ${c.keyed} with one and no English name from GBIF` : ''}; ${c.taken} would take English names from Wikidata (${c.shown} of them would show one), ${c.written} would change${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
    if (c.unchecked) console.log(`  ${c.unchecked} pages not checked: Wikidata did not answer (${c.failed}).`);
    return;
  }
  console.log(`  ${c.read} pages read: ${c.keyless} without a GBIF key${keyed ? `, ${c.keyed} with one and no English name from GBIF` : ''}; ${c.items} Wikidata items asked in ${c.queries} queries (${Math.round((Date.now() - t0) / 1000)} s).`);
  console.log(`  ${c.taken} pages given English names from Wikidata (${c.shown} of them now show one; the others only a generic noun, which is searched and not shown); ${c.none} whose item holds none the rule takes; ${c.noItem} with no item taken, each saying why; ${c.written} dossiers written${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  if (c.unchecked) { unfinished(); console.log(`  ${c.unchecked} pages not checked: Wikidata did not answer (${c.failed}); they are left as they were; run --fill wikidata-names again.`); }
  writeIndexFromDisk();
}

/**
 * `--fill older-names --bulk <dir> [--ask] [--dry-run]` (round 427; the reviewer's reply 131, part 5): the English names GBIF
 * holds under a page's own Kew name or a homotypic one, for a page with no English name of its own (`older-names.ts`).
 * Offline from `<bulk>/older-names/`; `--ask` (the daily plan's) first makes the list of names again for the pages on disk
 * and asks GBIF those it has not answered, the day's new pages' among them. After `--fill wikidata-names`, whose names
 * come first. No index: the plan's own follows.
 */
async function fillOlderNamesStep(): Promise<void> {
  if (!bulkDir) { console.error('--fill older-names needs --bulk <dir>, the folder with older-names/'); process.exit(2); }
  const bulk = bulkDir;
  let failed = 0;
  const c = await fillOlderNames(diskStore(), async (pages) => { const s = await olderSources(bulk, pages, { ask: args.includes('--ask') && !offline, dry: dryRun }); failed = s.failed; return s; }, dryRun);
  if (c.lines.length) console.log(c.lines.map((l) => `    ${l}`).join('\n'));
  console.log(olderNamesLine(c, dryRun));
  if (failed) { unfinished(); console.log(`  ${failed} names not answered by GBIF; their pages are left as they were; run --fill older-names --ask again.`); }
}

/** `--fill summaries` (round sixty-nine; triage-68 M3, R46-12; round seventy, triage-69 A1): every stored summary under another title proved again by `summary-proof.ts`, or dropped; those set aside asked again; then the index. */
async function fillSummaries(): Promise<void> {
  // `--again` asks every summary under another title and every title set aside, as a change of the rule needs (round seventy-one, A4).
  const c = await checkSummaries(diskStore(), args.includes('--offline') ? null : upstream(), undefined, { again: args.includes('--again') });
  if (c.settled) console.log(`  ${c.settled} settled, not asked again${args.includes('--again') ? '' : ' (--again asks them)'}`);
  console.log(`  ${c.kept + c.confirmed} summaries are this species' article (${c.kept} by name, with no redirect; ${c.confirmed} proved under another title: ${Object.entries(c.proofs).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}); ${c.dropped} dropped${c.unchecked ? `; ${c.unchecked} not checked, Wikipedia, Wikidata or GBIF not answering (run again)` : ''}${c.lines.length ? `:\n${c.lines.map((l) => `    ${l}`).join('\n')}` : '.'}`);
  // Round seventy (A1): the lead proves nothing; each record names its proof, and each record changed is listed.
  if (c.changed) console.log(`  ${c.changed} records now name another proof:\n${c.changedLines.map((l) => `    ${l}`).join('\n')}`);
  if (c.restored) console.log(`  ${c.restored} set aside earlier taken back on a proof:\n${c.restoredLines.map((l) => `    ${l}`).join('\n')}`);
  // Round seventy-one (A4, A5): each species left not checked, with the source that did not answer, and the summaries taken off until read.
  if (c.unchecked) unfinished();
  if (c.uncheckedLines.length) console.log(`  not checked (run again):\n${c.uncheckedLines.map((l) => `    ${l}`).join('\n')}`);
  if (c.withdrawn) console.log(`  ${c.withdrawn} taken off until read`);
  // Round eighty-seven: a summary taken back or kept on one of the page's older names that is another plant's article.
  summaryOwnersStep();
  writeIndexFromDisk();
}

/**
 * `--list-rebuild` (round sixty-nine; triage-68 M2, M4): the species for `--keys`, into rebuild-keys.txt. With `--bulk`,
 * Kew's files are read too, and the species whose Kew entry the author and spelling rule reads differently are added
 * (round seventy; triage-69 B4).
 */
async function listRebuild(): Promise<void> {
  // A dossier that cannot be read stops the listing (round eighty-four, B11).
  const first = listingStore(diskStore());
  const lines = rebuildList(first);
  refuseUnread(first, 'rebuild-keys.txt');
  if (bulkDir) {
    const store = diskStore();
    const ownNames: string[] = [];
    const names = store.files().flatMap((file) => { try { const d = store.read<Dossier>(file); ownNames.push(d.name.scientific); return [d.name.scientific, ...(d.name.synonyms ?? []).map((x) => x.split(' ').slice(0, 2).join(' '))]; } catch { return []; } });
    const wcvp = await loadWcvp(bulkDir, names, ownNames);
    if (!wcvp) console.log(`  no WCVP files in ${bulkDir}: Kew's rows are not read, and the list holds only the reasons above`);
    else {
      const kew = kewRebuildList(store, wcvp);
      const listed = new Set(lines.map((l) => l.split(' ')[0]));
      for (const l of kew) if (!listed.has(l.split(' ')[0])) lines.push(l);
      console.log(`  ${kew.length} species whose page is not what Kew's files now give (or a homonym key no build has read)`);
    }
  }
  writeFileSync('rebuild-keys.txt', lines.join('\n') + (lines.length ? '\n' : ''));
  console.log(`  ${lines.length} species to rebuild → rebuild-keys.txt; run --keys rebuild-keys.txt --grid climate --bulk bulk`);
}

async function fillGbifPhotos(): Promise<void> {
  if (!bulkDir) {
    console.error('--fill gbif needs --bulk <dir> with occurrence.zip from a DWCA download');
    process.exit(2);
  }
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)) : [];
  // The download is read by GBIF key (round seventy-eight: a file is named by its page's id).
  const keys = new Set(diskIds().keys());
  console.log(`${files.length} dossiers on disk; loading photographs from ${bulkDir}/occurrence.zip (or, beside an SQL download, ${bulkDir}/media.zip) for them…`);
  const loaded = await loadOccurrences(bulkDir, 1, keys);
  if (!loaded?.media) {
    console.error(loaded?.format === 'sql' ? `  the SQL download carries no photographs: fetch the images' download into ${bulkDir}/media.zip first (npm run bulk -- gbif-media scripts/species-list.txt --wait)` : '  the archive has no multimedia.txt: request the download again as a DWCA (npm run bulk -- gbif names-big.txt --wait)');
    process.exit(2);
  }
  const doi = loaded.mediaDoi ?? loaded.occ.doi;
  const f = bulkFetcher(fixtureFetcher({}, { status: 'none' }), { media: loaded.media });
  // The parts of a dossier a fill touches, typed by the schema so mergeGbifPhotos() takes and gives real Photo rows.
  type D = Pick<Dossier, 'key' | 'ids' | 'photos' | 'upstream'> & { occurrences?: { keys?: unknown[] } };
  let filled = 0, none = 0, photos = 0, other = 0;
  for (const file of files) {
    const path = `${dir}/${file}`;
    const d = JSON.parse(readFileSync(path, 'utf8')) as D;
    // A page that reads other GBIF keys (round seventy-three) has their photographs in its GBIF set, which the download's
    // set for its own key would replace: it is left, and a build or a re-derivation reads every key.
    if (d.occurrences?.keys?.length) { other++; continue; }
    // A page without a GBIF key (round seventy-nine) has nothing in the download: its record says why.
    if (d.ids.gbif == null) continue;
    // The photographs of records another page reads by Kew's synonymy left out, as a build leaves them (round eighty-six,
    // final review S1; `withoutGivenMedia`).
    const given = withoutGivenMedia(await gbif.media(f, d.ids.gbif), givenAwayOf.get(d.ids.gbif));
    const m = given.m;
    const row = (status: 'ok' | 'none') => ({ status, at: new Date().toISOString(), detail: [`${gbif.mediaFileWords(doi, loaded.mediaDay)} (multimedia.txt${loaded.photos === 'media.zip' ? " of the images' download" : ''})`, given.words].filter(Boolean).join('; '), ...(loaded.mediaDay ? { asOf: loaded.mediaDay } : {}) });
    if (m.status !== 'ok' && given.n) {
      // Every photograph the download gave was another page's: the GBIF set goes, and the record says why.
      d.photos = d.photos.filter((p) => p.src !== 'gbif');
      d.upstream['gbif.media'] = row('none');
      writeAtomic(path, JSON.stringify(d));
      filled++;
      continue;
    }
    if (m.status !== 'ok') {
      none++;
      continue; // nothing in the download for this species: what the dossier has stands, whatever source gave it
    }
    const fresh = photosFromMedia(m.data);
    d.photos = mergeGbifPhotos(d.photos, fresh);
    // The download's day, not the fill's (round eighty-six; review D's D5): the credits were read from the download.
    d.upstream['gbif.media'] = row('ok');
    // Six or more wild photographs from the download: the iNaturalist wild set need not be asked for.
    if (fresh.length >= 6 && !['ok', 'none'].includes(d.upstream['inat.photos.wild']?.status ?? '')) d.upstream['inat.photos.wild'] = { status: 'skipped', at: new Date().toISOString(), detail: `not asked: ${fresh.length} wild photographs already from the GBIF download` };
    writeAtomic(path, JSON.stringify(d));
    filled++;
    photos += fresh.length;
    if (filled % 500 === 0) process.stdout.write(`\r  ${filled} filled…   `);
  }
  console.log(`\r  ${filled} dossiers given ${photos} photographs from the download; ${none} had none there and keep what they had${other ? `; ${other} that read other GBIF keys left as they are (a re-derivation reads every key)` : ''}.`);
  writeIndexFromDisk();
}

/**
 * `--fill sample` (round 344; `src/lib/dossier/sample.ts`): each page on disk read from the download in `--bulk` given
 * `occurrences.sample`, the keys it read from the download whose records there exceed what a build reads of one key
 * (`OCC_SAMPLE_CAP`), each with the download's count, as a build now writes it. The download is read as a build reads it
 * (the same wanted keys, the same keys filed under others), for its counts alone; no cache is read or written, nothing is
 * asked of any server. Only `occurrences.sample` is written, and only where it differs; with `--dry-run` nothing is. No
 * index: `--index` after, as the corpus plan does. Round 397: a download in several parts is read by key (a page is counted
 * in the part it cites); a page with a key in two parts, which has no count of distinct records, is left as it is and said.
 */
async function fillSample(): Promise<void> {
  if (!bulkDir || upload || args.includes('--walk')) { console.error('--fill sample needs --bulk <dir> holding the download the pages cite, and takes no --upload or --walk (its plan uploads after --index)'); process.exitCode = 2; return; }
  const write = !args.includes('--dry-run');
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)) : [];
  type D = SamplePage & { name?: { scientific?: string } };
  // The keys the pages read from the download: each page's own key and its other keys read from it.
  const wanted = new Set<number>();
  for (const file of files) {
    const d = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')) as D;
    if (d.ids?.gbif != null) wanted.add(d.ids.gbif);
    for (const k of d.occurrences?.keys ?? []) if (k.from === 'download') wanted.add(k.key);
  }
  console.log(`${files.length} dossiers on disk, ${wanted.size} GBIF keys; counting their records in ${bulkDir} (no cache read or written)…`);
  const loaded = await loadOccurrences(bulkDir, 1, wanted, withKeysUnder(infraKeys), { cache: 'off' });
  if (!loaded) { console.error(`  no download in ${bulkDir}`); process.exitCode = 2; return; }
  const dois = loaded.occ.dois;
  if (!dois.length) { console.error(`  the download in ${bulkDir} names no DOI; nothing written`); process.exitCode = 2; return; }
  if (!loaded.occ.countsDistinct) console.log(`  ${loaded.occ.keysInTwoParts} of the keys have records in more than one part of the download, which can hold a record twice: they have no count, and the pages that read them are left as they are`);
  const counts = new Map<SampleFillWhy, number>();
  const named: string[] = [];
  for (const file of files) {
    const path = `${dir}/${file}`;
    const d = JSON.parse(readFileSync(path, 'utf8')) as D;
    const r = sampleFillOf(d, loaded.occ, (k) => loaded.occ.heldOf(k) ?? 0, OCC_SAMPLE_CAP);
    counts.set(r.why, (counts.get(r.why) ?? 0) + 1);
    if (/^Aster alpinus$/.test(d.name?.scientific ?? '')) named.push(`  ${d.name?.scientific} (${file}): ${r.why}${r.sample ? `, ${r.sample.keys.map((k) => `${k.n} records under key ${k.key}`).join(', ')}` : ''}`);
    if (write && (r.why === 'gained' || r.why === 'changed' || r.why === 'removed')) writeAtomic(path, JSON.stringify(withSample(d, r.sample)));
  }
  const c = (w: SampleFillWhy) => counts.get(w) ?? 0;
  console.log(`  --fill sample${write ? '' : ' (dry run: nothing written)'}: ${c('gained')} pages ${write ? 'given' : 'would be given'} a sample, ${c('changed')} ${write ? 'changed' : 'would change'}, ${c('removed')} ${write ? 'had theirs taken away' : 'would lose theirs'}; ${c('same')} already right; ${c('none over')} read from the download with no key over ${OCC_SAMPLE_CAP.toLocaleString('en-GB')} records; ${c('no download')} that cite no download; ${c('two parts')} left as they are, a key of theirs having records in more than one part of the download; ${c('other download')} that cite another download than ${dois.join(', ')}, or read a key that is in another part than the one they cite`);
  for (const l of named) console.log(l);
}

/**
 * Round 451: the plants in flower by region (`$dossier/flowering-regions`), from the download counted by area, under the keys each page's own
 * flowering is counted by. No file, no table: the page then says it is not read yet.
 */
function flowersNow(index: readonly IndexEntry[]): FlowerTable | null {
  const got = fixtures ? null : loadFloweringRegions(bulkDir ?? 'bulk');
  if (!got) { console.log('  in flower by region: no download counted by area here, so no table'); return null; }
  const t = flowerTable(got.table, got.dl, index.map((e) => ({ family: e.family, regions: (e.origin ?? []).map((o) => regionOfOrigin(o)).filter((c): c is string => !!c && c.length === 3), keys: floweringKeys(e.key, e.gbif) })));
  console.log(`  in flower by region: ${Object.keys(t.regions).length} regions, ${Object.values(t.regions).reduce((n, g) => n + g.enough, 0)} plants with enough observations in one they are native to (${got.dl.doi})`);
  return t;
}
/**
 * The sheets of every species in the index (src/lib/dossier/sheet.ts), filed under the hash bucket of its slug for the
 * count given: one object read a bucket instead of a few hundred (`/api/sheets?b=`; round twelve, 8).
 */
function sheetBuckets(index: IndexEntry[], idxDir: string, count: number, aliases: readonly Alias[] = [], positions?: PositionsTally, like?: LikeTally): { buckets: Map<string, Sheet[]>; n: number } {
  const buckets = new Map<string, Sheet[]>();
  let n = 0;
  // The old addresses of pages merged into these (round seventy-three; `aliasesOf`): the kept page's sheet under each, so a plant under the old name finds it.
  // And GBIF's name for a page's key, where Kew's name heads the page (round eighty-five; `gbif-alias.ts`): marked, so a
  // device takes it only for a plant of the page's own key. Each copy carries its page's own address.
  const alias = new Map<PageId, Array<{ slug: string; via: 'gbif' | 'merged' }>>();
  for (const { slug, entry, via } of aliasesOf(index, aliases)) alias.set(entry.key, [...(alias.get(entry.key) ?? []), { slug, via: via ?? 'merged' }]);
  for (const [i, e] of index.entries()) {
    try {
      const d = parseDossier(JSON.parse(readFileSync(`${idxDir}/${e.key}.json`, 'utf8')));
      positions?.add(d);
      like?.add(i, d, e.grown);
      const b = bucketOf(e.slug, count);
      (buckets.get(b) ?? buckets.set(b, []).get(b)!).push({ ...sheetOf(d, e.thumb, e.credit), slug: e.slug }); // filed under the index slug, and carrying it: a suffixed homonym's sheet must not answer to the plain name (round sixteen, 8)
      for (const old of alias.get(e.key) ?? []) { const ob = bucketOf(old.slug, count); (buckets.get(ob) ?? buckets.set(ob, []).get(ob)!).push({ ...sheetOf(d, e.thumb, e.credit), slug: old.slug, via: old.via, page: e.slug }); }
      n++;
    } catch {
      /* a dossier that does not parse is not served as a sheet either; the Worker derives what it can */
    }
  }
  return { buckets, n };
}

/**
 * The build's products, each under the hash of its content, and the manifest that names them (round fifty-three, 2;
 * round fifty-six, 2; src/lib/dossier/products.ts builds them). A file already on disk under its hash is the same file
 * and is not written again, so the copy up (which goes by size and time) carries only what changed. The manifest is
 * written last, so an upload that lands in any order never names a corpus whose files are not all there. The manifest
 * before it is kept as manifest.prev.json, and the files neither names are deleted from `p/` here: the bucket keeps the
 * previous corpus's files until the next refresh (DEPLOY.md says how the bucket is pruned), and a device or an edge
 * that read the previous manifest a minute ago still finds them.
 */
/**
 * The front page strip's rule (round eighty-four, the owner's decision 4; `featuredPoolOf`): the popular genera, most grown
 * first, as the "Popular genera" chip reads `scripts/most-grown-genera.txt` (`openingGenera`), and each species' own count
 * of iNaturalist's observations marked captive or cultivated from `scripts/species-list.txt` ("inat N", by Kew's
 * plant_name_id, the page id without its k). Null without the genera's file: the strip is then chosen as before, and said.
 */
/**
 * Each species' count of iNaturalist's observations marked captive or cultivated, from `scripts/species-list.txt` ("inat
 * N", by Kew's plant_name_id, the page id without its k): the strip's rule and the index's `grown` (round eighty-five).
 */
function grownCounts(listFiles = ['scripts/species-list.txt', ADDED_FILE]): Map<string, number> {
  const species = new Map<string, number>();
  // Round 110: the list as made, and the days' growth beside it.
  for (const listFile of listFiles) if (existsSync(listFile)) for (const line of readFileSync(listFile, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const f = line.split('\t');
    const n = /\binat (\d+)/.exec(f[4] ?? '');
    if (/^[1-9]\d*$/.test(f[0] ?? '') && n) species.set(`k${f[0]}`, Number(n[1]));
  }
  return species;
}
function grownRule(index: IndexEntry[]): GrownRule | null {
  const generaFile = 'scripts/most-grown-genera.txt', listFile = 'scripts/species-list.txt';
  if (!existsSync(generaFile)) { console.log(`  the front page's strip: no ${generaFile}, so chosen by the rule before the popular genera`); return null; }
  const genera = openingGenera(parseMostGrown(readFileSync(generaFile, 'utf8')), index.map((e) => genusOf(e.name))).genera;
  const species = grownCounts([listFile, ADDED_FILE]);
  console.log(`  the front page's strip: from the ${genera.length} popular genera, each by its species most observed in cultivation (${species.size} species counted in ${listFile})`);
  return { genera, species };
}
function writeProducts(index: IndexEntry[], idxDir: string, indexText: string, sheetsOf: (count: number) => Map<string, Sheet[]>, aliases: readonly Alias[] = [], synonymsOf?: (key: PageId) => readonly string[] | undefined, positions?: () => Positions | null, more: { like?: () => LikeTable | null; flowers?: () => FlowerTable | null } = {}): Manifest {
  let prev: Manifest | null = null;
  try { prev = JSON.parse(readFileSync(`${idxDir}/manifest.json`, 'utf8')) as Manifest; } catch { /* the first build with a manifest */ }
  if (prev && (typeof prev.files !== 'object' || !Object.values(prev.files).every(isFileHash))) prev = null; // a manifest of round fifty-three's layout names directories, not files
  const dir = `${idxDir}/p`;
  mkdirSync(dir, { recursive: true });
  let written = 0, kept = 0, keyBytes = 0;
  const write = (hash: string, body: string) => {
    const path = `${idxDir}/${productPath(hash).slice(`s/v${DOSSIER_V}/`.length)}`;
    // Whole or not at all, and a file cut off by a stopped run written again (round eighty-five; A19, A24): kept only when
    // its size is its content's (`scripts/product-files.ts`).
    if (writeProduct(path, body)) written++;
    else kept++;
  };
  // The search's key files are written as they are made (round seventy-seven): at fifty thousand species they are
  // gigabytes, and holding them all before writing would not fit.
  const grown = grownRule(index);
  const { manifest, files, storedHashes } = buildProducts(index, indexText, sheetsOf, undefined, aliases, synonymsOf, (hash, body) => { keyBytes += body.length; write(hash, body); }, { ...(grown ? { grown } : {}), ...(positions ? { positions } : {}), ...more });
  for (const [name, body] of files) write(manifest.files[name], body);
  const changed = prev?.id !== manifest.id || prev.buckets !== manifest.buckets || prev.postings !== manifest.postings;
  if (changed) {
    if (prev) writeAtomic(`${idxDir}/manifest.prev.json`, JSON.stringify(prev, null, 1));
    writeAtomic(`${idxDir}/manifest.json`, JSON.stringify(manifest, null, 1));
  }
  // what neither the manifest nor the one before it names, nor the search's directories of either (round seventy-seven)
  let before: string[] = [];
  const onDisk = (h: string) => { try { return readFileSync(`${dir}/${h}.json`, 'utf8'); } catch { return null; } };
  try { before = [...corpusHashes(JSON.parse(readFileSync(`${idxDir}/manifest.prev.json`, 'utf8')) as Manifest, onDisk).hashes]; } catch { /* no corpus before this one */ }
  const keep = new Set([...Object.values(manifest.files), ...storedHashes, ...before].map((h) => `${h}.json`));
  let gone = 0;
  for (const f of readdirSync(dir)) if (/^[0-9a-f]{16,64}\.json$/.test(f) && !keep.has(f)) { unlinkSync(`${dir}/${f}`); gone++; }
  console.log(`  corpus ${manifest.id}: ${index.length} species in ${manifest.buckets} buckets, ${manifest.postings} posting files, ${storedHashes.size} search key files (${(keyBytes / 1048576).toFixed(1)} MB) → ${dir}/ (${written} files written, ${kept} already on disk under their hash, ${gone} of older corpora deleted)${changed ? '; manifest.json names it' : '; unchanged'}`);
  // The browse pages' two files (round eighty-seven), read back as the manifest names them: the stage-1 plan's review reads this line.
  console.log(`  ${browseWords(files.get(BROWSE_FILE), files.get(BROWSE_COUNTS_FILE))}`);
  return manifest;
}

/**
 * `--keep-list <live manifest>`: the product files the bucket must keep, as rclone filter lines, from the manifest the
 * bucket serves now (`rclone cat r2:cultifolio/s/v2/manifest.json > live-manifest.json`), never from this checkout's
 * build history: a prune from a second checkout, or after two refreshes in a day, deleted files the live manifest named
 * (round fifty-eight; the first review). DEPLOY.md section 5 pairs it with `rclone delete --min-age 24h`, so nothing
 * uploaded in the last day goes either, whatever manifest names it.
 */
function keepList(): void {
  const at = args.indexOf('--keep-list');
  const file = args[at + 1];
  if (!file || file.startsWith('--') || !existsSync(file)) {
    console.error('usage: npm run dossier -- --keep-list <the live manifest, from rclone cat>');
    process.exit(2);
  }
  let live: unknown;
  try { live = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { live = null; }
  if (!isManifest(live)) {
    console.error(`${file} is not a manifest the Worker would accept: nothing is listed, and nothing should be deleted`);
    process.exit(2);
  }
  // And whatever this checkout's own two manifests name: a corpus built here and uploaded, or about to be, whose files the
  // live manifest does not name yet (an upload between the copy of the live manifest and the delete), is kept too (round
  // fifty-nine; three reviews).
  // The search's key files are named by the manifest's search directories, not by the manifest (round seventy-seven):
  // read from this folder's corpus, or from the copies of the live ones the prune fetched (live-search/). A directory
  // found in neither stops the list: nothing it names could be kept, so nothing should be deleted.
  const local = `${outDir}/s/v${DOSSIER_V}/p`;
  const read = (h: string) => { for (const d of [local, 'live-search']) { try { return readFileSync(`${d}/${h}.json`, 'utf8'); } catch { /* the next */ } } return null; };
  const liveAll = corpusHashes(live, read);
  if (liveAll.missing.length) {
    console.error(`the live manifest's search directories ${liveAll.missing.slice(0, 3).join(', ')}${liveAll.missing.length > 3 ? ', …' : ''} are neither in ${local} nor in live-search/: nothing is listed, and nothing should be deleted`);
    process.exit(2);
  }
  const named = new Set(liveAll.hashes);
  const also: string[] = [];
  for (const localManifest of [`${outDir}/s/v${DOSSIER_V}/manifest.json`, `${outDir}/s/v${DOSSIER_V}/manifest.prev.json`]) {
    if (!existsSync(localManifest)) continue;
    let m: unknown;
    try { m = JSON.parse(readFileSync(localManifest, 'utf8').replace(/^\uFEFF/, '')); } catch { m = null; }
    if (!isManifest(m)) continue;
    for (const h of corpusHashes(m, read).hashes) named.add(h);
    also.push(m.id);
  }
  const keep = [...named].sort().map((h) => `/${h}.json`);
  writeFileSync('keep.txt', keep.join('\n') + '\n');
  console.log(`  keep.txt: the ${keep.length} files manifest ${live.id} (live, ${live.species} species)${also.length ? ` and this checkout's ${also.join(', ')}` : ''} name; pass it to rclone delete as --exclude-from`);
}

/**
 * GBIF's vernacular names afresh for every dossier on disk (round sixty-two, decision 3; scripts/names-step.ts), then the
 * index, whose common names are chosen from them. A refusal stops the run and says how many are left; the same command
 * picks up where it stopped.
 */
async function fillNames(): Promise<void> {
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  console.log(`Asking GBIF for the vernacular names of every dossier in ${dir}…`);
  const r = await refetchNames(dir, upstream(), { progress: (n, of) => { if (n % 100 === 0) process.stdout.write(`\r  ${n} of ${of}…   `); } });
  console.log(`\n  ${r.done} fetched${r.truncated ? ` (${r.truncated} recorded truncated)` : ''}, ${r.kept} done before${r.errors ? `, ${r.errors} errored (asked again next run)` : ''}${r.noGbif ? `, ${r.noGbif} without a GBIF key passed by` : ''}.`);
  if (r.refused || r.errors) unfinished();
  if (r.refused) console.log(`  GBIF refused (${r.refused}); ${r.left} still to do. Run --names again later: it picks up where it stopped.`);
  writeIndexFromDisk();
}

/** The dossiers the last scan could not read, said and failing the run, so no upload follows unread (round seventy-two). */
function sayUnreadable(): void {
  if (!unreadable.length) return;
  const one = unreadable.length === 1;
  console.error(`  ${unreadable.length} dossier${one ? '' : 's'} on disk could not be read: ${unreadable.join(', ')}. Do not upload: rebuild ${one ? 'it' : 'them'} with --keys, or copy ${one ? 'it' : 'them'} back from the backup, then run --index again.`);
  process.exitCode = 1;
}

/** The index is derived from the files; after a fill the thumbnails have changed, so it is written again. */
/**
 * Round seventy-two (C5): a photograph two species' pages would show is a photograph of neither alone (the same
 * iNaturalist photograph on two observations of different plants, a council's survey plot filed under three species).
 * Each such photograph is marked `shared` with the other pages' keys, and a mark no longer true is taken off; only the
 * files whose marks change are written. Read with the photographs each page shows by every other rule, so a file one
 * page leaves out (another species' Commons file) does not hide it on the page it belongs to.
 */
function markSharedPhotos(dir: string): void {
  if (!existsSync(dir)) return;
  type D = Omit<Dossierish, 'photos' | 'name'> & { photos: Array<Parameters<typeof markShared>[0][number] & Dossierish['photos'][number]>; name: Dossierish['name'] & NonNullable<Parameters<typeof kindNamesOf>[0]['name']> };
  // Round seventy-nine: what the rule reads of each page is held, not the page (48,368 dossiers held whole were most of
  // the build's memory): its names first, then, once every name is known, the identities of the photographs it shows,
  // and the files whose marks change are read a third time to be written. The marks are the same as from pages held whole.
  type Slim = { path: string; key: PageId; ids: { gbif?: number }; name: Pick<D['name'], 'scientific' | 'synonyms' | 'authorship' | 'kew'>; photos: Array<{ src?: string; id: string; url: string }>; marked: boolean };
  const all: Slim[] = [];
  const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as D;
  // A page that leaves by a merge (scripts/merged-pages.txt; round seventy-three) holds the photographs its kept page reads
  // now: counted, it would hide them on the kept page until the prune (Weingartia fidaiana showed 5 of 20).
  const away = new Set(merges().map((m) => m.from));
  for (const f of readdirSync(dir)) {
    if (!DOSSIER_FILE.test(f)) continue;
    try {
      const d = read(`${dir}/${f}`);
      if (d.ids?.gbif != null && away.has(d.ids.gbif)) continue; // the merges are by GBIF key (round seventy-eight)
      const { scientific, synonyms, authorship, kew } = d.name;
      all.push({ path: `${dir}/${f}`, key: d.key, ids: d.ids?.gbif != null ? { gbif: d.ids.gbif } : {}, name: { scientific, synonyms, authorship, kew }, photos: [], marked: false });
    } catch { /* half-written: rebuilt when its name comes round */ }
  }
  const held = heldNamesOf(all.map((d) => ({ key: d.key, name: d.name.scientific, ...olderNamesOf(d.name.scientific, d.name.synonyms ?? []) })));
  for (const s of all) {
    let d: D;
    try { d = read(s.path); } catch { continue; }
    s.photos = shownPhotos(d.photos ?? [], kindNamesOf(s, held), { shared: false }).map((p) => ({ src: p.src, id: p.id, url: p.url }));
    s.marked = (d.photos ?? []).some((p) => p.shared);
  }
  const marks = sharedPhotos(all);
  const lines: string[] = [];
  let written = 0;
  for (const s of all) {
    // A page with no mark to give and none to take off is left unread: `markShared` would change nothing.
    if (!s.marked && !marks.has(s.key)) continue;
    let d: D;
    try { d = read(s.path); } catch { continue; }
    if (!markShared(d.photos ?? [], marks.get(d.key))) continue;
    writeAtomic(s.path, JSON.stringify(d));
    written++;
  }
  for (const [key, m] of marks) lines.push(`${key}\t${all.find((x) => x.key === key)?.name.scientific ?? ''}\t${m.size} photograph${m.size === 1 ? '' : 's'} also on ${[...new Set([...m.values()].flat())].join(', ')}`);
  if (marks.size) {
    writeFileSync('shared-photos.txt', lines.sort().join('\n') + '\n');
    console.log(`  ${[...marks.values()].reduce((n, m) => n + m.size, 0)} photographs on ${marks.size} pages are held by another species' page too: shown on none (shared-photos.txt)${written ? `; ${written} dossiers marked anew` : ''}`);
  } else if (existsSync('shared-photos.txt')) unlinkSync('shared-photos.txt');
}

/**
 * Round seventy-six (docs/SCALE-STUDY.md section 2.4): what the photograph rules make of each Commons file with every
 * name the reference holds (`heldNamesOf` of the index just written, as the Worker read it before) is stored in the
 * dossier as `judged`, so the Worker reads a page without the whole index. Read with the dossier as the Worker parses
 * it; only the files whose judgement changes are written. Left out of the substance stamp (changed.ts), as derived.
 * Gives each species' dossier synonyms, which the name files read for the older names that are another's accepted name.
 */
function judgeDossiers(dir: string, index: IndexEntry[]): Map<PageId, string[]> {
  const held = heldNamesOf(index);
  const synonyms = new Map<PageId, string[]>();
  let written = 0, judged = 0, unread = 0;
  for (const e of index) {
    const path = `${dir}/${e.key}.json`;
    let raw: Dossierish & { photos: Array<Parameters<typeof judgePhotos>[0][number]> };
    try { raw = JSON.parse(readFileSync(path, 'utf8')); } catch { unread++; continue; }
    synonyms.set(e.key, raw.name?.synonyms ?? []);
    const parsed = vb.safeParse(DossierSchema, raw);
    if (!parsed.success) { unread++; continue; } // the Worker does not serve it either
    const names = kindNamesOf(parsed.output, held)!;
    // The parse keeps the photographs in their order: each stored file is judged as its parsed copy reads.
    const photos = parsed.output.photos as unknown as Parameters<typeof judgePhotos>[0];
    judgePhotos(photos, names);
    let changed = false;
    raw.photos.forEach((p, i) => {
      const j = photos[i]?.judged;
      if (p.src !== 'commons') { if (p.judged) { delete p.judged; changed = true; } return; }
      judged++;
      if (JSON.stringify(p.judged ?? null) !== JSON.stringify(j ?? null)) { if (j) p.judged = j; else delete p.judged; changed = true; }
    });
    if (changed) { writeAtomic(path, JSON.stringify(raw)); written++; }
  }
  console.log(`  photograph judgement: ${judged} Commons files on ${index.length - unread} pages read with the reference's names; ${written} dossier${written === 1 ? '' : 's'} written anew${unread ? `; ${unread} not read (they fail the schema, and no page shows them)` : ''}`);
  return synonyms;
}

/** The dossiers of a directory as the rekey reads and writes them. */
function rekeyStore(dir: string): RekeyStore {
  return {
    files: () => (existsSync(dir) ? readdirSync(dir) : []),
    read: (file) => JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')),
    write: (file, d) => { mkdirSync(dir, { recursive: true }); writeAtomic(`${dir}/${file}`, JSON.stringify(d)); },
    remove: (file) => unlinkSync(`${dir}/${file}`)
  };
}
/** What a rekey did, said, and `ids-gbif.txt` written: every page keyed by GBIF's key and why. False when it could not run. */
function sayRekey(r: RekeyReport): boolean {
  // Said as the scan says a file it cannot read, so the corpus step stops on it the same way (`classify`).
  if (r.unreadable.length) { unreadable = r.unreadable; sayUnreadable(); return false; }
  if (r.twice.length) {
    console.error(`  ${r.twice.length} dossier${r.twice.length === 1 ? '' : 's'} on disk could not be read as a page of ${r.twice.length === 1 ? 'its' : 'their'} own: ${r.twice.join('; ')}. No page's id was changed. Do not upload: of the two files of one GBIF key keep the newer (a stopped run left the other), then run --index again.`);
    process.exitCode = 1;
    return false;
  }
  writeFileSync('ids-gbif.txt', idsGbifLines(r).join('\n') + (r.gbif.length ? '\n' : ''));
  console.log(`  page ids: ${r.kew} by Kew's plant_name_id, ${r.gbif.length} by GBIF's key (ids-gbif.txt says why)${r.refused.length ? `, ${r.refused.length} with no id the rule can give, left as they are: ${r.refused.map((x) => x.name).join(', ')}` : ''}; ${r.renamed} dossier${r.renamed === 1 ? '' : 's'} written under a new id${r.followed ? `, ${r.followed} rewritten for a page they name` : ''}`);
  // One Kew entry, one page (round eighty-two, F; review 1's 4): the entries two pages hold, said and listed (kew-shared.txt),
  // for the review before an upload. Expected before (d)'s repair: Ceropegia cereiformis and C. nubica with k505095 and
  // Echeveria peacockii with k2778991 (merged, gone at --prune-followed), Crocus nudiflorus with C. mazziaricus (repaired).
  const shared = sharedKewLines(r.shared ?? []);
  if (shared.length) writeFileSync(KEW_SHARED, shared.join('\n') + '\n');
  else if (existsSync(KEW_SHARED)) unlinkSync(KEW_SHARED);
  if (shared.length) console.log(`  ${shared.length} Kew entr${shared.length === 1 ? 'y is' : 'ies are'} held by two pages or more → ${KEW_SHARED} (one Kew taxon, one page: a merge or a rebuild with Kew's file decides): ${shared.slice(0, 6).join(' | ')}${shared.length > 6 ? ' | …' : ''}`);
  onDiskIds = null; // read again from the files
  return true;
}
/** The Kew entries two pages hold, as the last index wrote them (round eighty-two): `corpus-step.mjs`'s review counts its lines. */
const KEW_SHARED = 'kew-shared.txt';
/**
 * `--fixtures` (round seventy-nine): the fixture pages read Kew's rows for their species (`kewRows` in fixtures/upstream.ts,
 * by the build's own Kew fill, as a build given Kew's file reads them), then are keyed by the rule, so the fixtures are
 * written under the ids they are committed under (k339841, k2735933, g999) from an empty folder too; before, a page
 * not already on disk kept the GBIF id it was built under. Only the pages this run built of Kew's two species read the rows, and the
 * index entries are read again under their ids. Nothing is written beside the fixtures (no ids-gbif.txt).
 */
function fixtureIds(thisRun: Map<PageId, IndexEntry>): void {
  const idx = new KewNamesIndex();
  for (const r of kewRows()) idx.add(r);
  const all = diskStore();
  // Only the pages of Kew's species: Refusia testii stands for a page whose Kew rows were not read, as it is committed.
  const kewNamed = new Set(kewRows().map((r) => r.name));
  const store: DossierStore = { ...all, files: () => all.files().filter((f) => thisRun.has(f.replace(/\.json$/, '') as PageId) && kewNamed.has(all.read<Dossierish>(f).name.scientific)) };
  fillKewNames(store, idx, KEW_FILE_DAY);
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const r = rekey({ to: rekeyStore(dir), merges: [], hash: sha1 });
  if (r.unreadable.length || r.twice.length) { console.error(`  the fixtures could not be keyed: ${[...r.unreadable, ...r.twice].join('; ')}`); process.exitCode = 1; return; }
  console.log(`  fixture page ids: ${r.kew} by Kew's plant_name_id, ${r.gbif.length} by GBIF's key; ${r.renamed} dossier${r.renamed === 1 ? '' : 's'} written under a new id`);
  onDiskIds = null;
  const gbifs = [...thisRun.values()].map((e) => e.gbif);
  thisRun.clear();
  for (const g of gbifs) {
    const id = g == null ? undefined : idOfGbif(g);
    if (id) thisRun.set(id, indexEntry(JSON.parse(readFileSync(`${dir}/${id}.json`, 'utf8'))));
  }
}
/** Every dossier on disk under the id the rule gives (round seventy-eight; src/lib/dossier/rekey.ts). */
function rekeyDisk(): boolean {
  return sayRekey(rekey({ to: rekeyStore(`${outDir}/s/v${DOSSIER_V}`), merges: merges(), hash: sha1 }));
}
/**
 * `--rekey` (round seventy-eight's corpus step): the version 2 corpus (`static/s/v2/<GBIF key>.json`) written as version 3
 * under each page's id (`static/s/v3/<id>.json`), with its genus records, then the index, the products and the manifest
 * of version 3. The version 2 folder is read, never changed. Refused when version 3 already holds dossiers: then
 * `--index` rekeys in place.
 */
function rekeyFromV2(): void {
  const from = `${outDir}/s/v${DOSSIER_V - 1}`, to = `${outDir}/s/v${DOSSIER_V}`;
  if (!existsSync(from) || !readdirSync(from).some((f) => V2_FILE.test(f))) { console.error(`--rekey: no version ${DOSSIER_V - 1} dossiers in ${from}`); process.exit(2); }
  if (existsSync(to) && readdirSync(to).some((f) => DOSSIER_FILE.test(f))) { console.log(`  ${to} already holds dossiers: nothing is copied from ${from}; --index keys them by the rule.`); return writeIndexFromDisk(); }
  console.log(`Writing the version ${DOSSIER_V - 1} corpus in ${from} as version ${DOSSIER_V} in ${to}, each dossier under its page's id…`);
  if (!sayRekey(rekey({ from: rekeyStore(from), to: rekeyStore(to), merges: merges(), hash: sha1 }))) return;
  // The genus records ("About the genus") are the same in both versions.
  let genera = 0;
  if (existsSync(`${from}/g`)) {
    mkdirSync(`${to}/g`, { recursive: true });
    for (const f of readdirSync(`${from}/g`).filter((x) => x.endsWith('.json'))) { writeAtomic(`${to}/g/${f}`, readFileSync(`${from}/g/${f}`, 'utf8')); genera++; }
  }
  console.log(`  ${genera} genus records copied to ${to}/g`);
  writeIndexFromDisk();
}

/**
 * Round 454: the pictures of papers put on their pages (`paper-photos.ts`), and any the list holds no more taken off, before
 * the index reads the pages. A page built again loses its own until here. The list's records that no page takes are said.
 */
function paperPhotosPass(dir: string): void {
  const records = readPaperPhotos(JSON.parse(readFileSync(`${CODE_ROOT}/corrections/paper-photos.json`, 'utf8')));
  let on = 0, changed = 0;
  const pages = new Set(records.map((r) => `${r.page}.json`)), out: string[] = [];
  for (const f of existsSync(dir) ? readdirSync(dir) : []) {
    if (!DOSSIER_FILE.test(f)) continue;
    const text = readFileSync(`${dir}/${f}`, 'utf8');
    if (!pages.has(f) && !text.includes('"src":"paper"')) continue;
    let d: Parameters<typeof applyPaperPhotos>[0];
    try { d = JSON.parse(text); } catch { continue; } // said as not read by the scan
    if (applyPaperPhotos(d, records)) { writeAtomic(`${dir}/${f}`, JSON.stringify(d)); changed++; }
    on += (d.photos ?? []).filter((p) => p.src === 'paper').length;
    for (const r of records) if (`${r.page}.json` === f) { const why = paperRefused(d, r); if (why) out.push(`${r.id}: ${why}`); }
  }
  console.log(`  pictures from papers: ${records.length} in the list, ${on} on their pages; ${changed} dossier${changed === 1 ? '' : 's'} written anew${out.length ? `; not shown: ${out.join('; ')}` : ''}`);
}

function writeIndexFromDisk(): void {
  // Round eighty-one (the owner's queued item): an index the same code would write from the same files is not written
  // again (`index-stamp.ts`), as after a fill's run that changed nothing, or the plan's --index after the fill's last run.
  const corpusDir = `${outDir}/s/v${DOSSIER_V}`;
  // A finding held (round 254), or one being taken, is checked again: the shortcut below would say 0 over it.
  const same = fixtures || existsSync(HELD_FILE) || acceptMoves ? null : upToDate('.', corpusDir, CODE_ROOT);
  if (same) {
    console.log(`  index: ${same.species} species`);
    // Round 253: the index is the one the last wrote, from the same dossiers and code, so no figure in it moved; the
    // ledger is kept for the index that is written.
    console.log(`  the change check: 0 pages' own figures moved with no step writing them: the index is as the last --index wrote it, from the same dossiers and the same code`);
    console.log(`  the change check: 0 pages whose change stamp moved with no step writing them: no dossier changed since that index`);
    console.log(`  the parts check: 0 parts of a page held by fewer pages than at the index of ${same.at.replace('T', ' ').slice(0, 16)} UTC: no dossier changed since it`);
    console.log(`  the index, its products and the manifest are as written ${same.at.replace('T', ' ').slice(0, 16)} UTC: no dossier and none of the builder's code has changed since, so they are not written again (delete ${INDEX_STAMP} to write them anyway)`);
    // The browse pages' two files as the manifest on disk names them (round eighty-seven).
    const m = (() => { try { return JSON.parse(readFileSync(`${corpusDir}/manifest.json`, 'utf8')) as Manifest; } catch { return null; } })();
    const product = (name: string) => { const h = m?.files?.[name]; try { return h ? readFileSync(`${corpusDir}/p/${h}.json`, 'utf8') : undefined; } catch { return undefined; } };
    console.log(`  ${browseWords(product(BROWSE_FILE), product(BROWSE_COUNTS_FILE), `as written ${same.at.replace('T', ' ').slice(0, 16)} UTC`)}`);
    return;
  }
  // Each page under the id the rule gives first (round seventy-eight): everything after reads the files by id.
  if (!fixtures && !rekeyDisk()) { console.error('  the index, its products and the manifest are left as they were.'); return; }
  if (!fixtures) paperPhotosPass(`${outDir}/s/v${DOSSIER_V}`);
  markSharedPhotos(`${outDir}/s/v${DOSSIER_V}`);
  const index = uniqueSlugs(scanDossiers(true).sort((a, b) => a.name.localeCompare(b.name)));
  // A write-then-rename a stopped run left half done: the dossier it was replacing is whole, and the temporary file goes (the scan reads only `<key>.json`).
  const leftDir = `${outDir}/s/v${DOSSIER_V}`;
  const left = existsSync(leftDir) ? readdirSync(leftDir).filter((f) => /\.tmp$/.test(f)) : [];
  for (const f of left) unlinkSync(`${leftDir}/${f}`);
  if (left.length) console.log(`  ${left.length} temporary file${left.length === 1 ? '' : 's'} a stopped run left deleted; the files ${left.length === 1 ? 'it was' : 'they were'} replacing are whole`);
  // A dossier that cannot be read is never published by its absence: the index, the products and the manifest stay as
  // they were until it is rebuilt or restored (round seventy-two).
  if (unreadable.length) { sayUnreadable(); console.error('  the index, its products and the manifest are left as they were.'); return; }
  // Round 311 (the coordinator's condition 1): an entry with a habitat climate and no `rd` is a fault, never an interim
  // state: no index, product or manifest is written over it (a list would say "not held" for every row beside it).
  const rdFault = rdFaults(index);
  if (rdFault.length) { console.error(`  ${rdFault.length} entr${rdFault.length === 1 ? 'y has' : 'ies have'} a habitat climate and no day read (rd): ${rdFault.slice(0, 10).join(', ')}${rdFault.length > 10 ? ', …' : ''}; the index, its products and the manifest are left as they were.`); process.exitCode = 1; return; }
  nameEntries(index);
  // Kew's hybrid sign on the hybrids' names (round eighty-one, H; `$core/hybrids`): in the index and its products, not in the photographs' judgement.
  const shownIndex = signEntries(homonymIndex(index));
  const idxDir = `${outDir}/s/v${DOSSIER_V}`;
  mkdirSync(idxDir, { recursive: true });
  const indexText = JSON.stringify(shownIndex, null, 1);
  writeAtomic(`${idxDir}/index.json`, indexText);
  console.log(`  index: ${index.length} species`);
  if (!fixtures) console.log(`  ${readAgainLine(index)}`);
  if (!fixtures) changeCheck(shownIndex);
  console.log(c5Line());
  console.log(hemispheresLine());
  // The about pages' search examples tested against this index, and its counts for their prerendered text (round
  // eighty-five, A; the reviews' S4, A21): the fixture the unit test reads is made again from the index that goes live.
  // In the tree the index is written in (the repository, as the owner runs it), never the script's own: a test that runs
  // the step in a scratch directory leaves the repository's fixture alone.
  if (!fixtures) writeExamplesFixture(shownIndex, process.cwd(), undefined, undefined, { ruleFirst: ruleFirstPages });
  // Old addresses of merged pages (round seventy-three): read from the kept pages' records, as `--prune-followed` reads them.
  const mergedAliases = aliases.filter((a) => a.via !== 'gbif');
  if (mergedAliases.length) console.log(`  ${mergedAliases.length} old address${mergedAliases.length === 1 ? '' : 'es'} of pages merged into another answered by the kept page: ${mergedAliases.map((a) => a.slug).join(', ')}`);
  // GBIF's names for the keys of pages Kew's name heads (round eighty-five; review-c C4): the sheets answer a plant of that key by it.
  const gbifAliases = aliasesOf(index, aliases).filter((a) => a.via === 'gbif');
  if (gbifAliases.length) console.log(`  ${gbifAliases.length} page${gbifAliases.length === 1 ? '' : 's'} headed by Kew's name whose figures a plant of its GBIF key finds under GBIF's name too (e.g. ${gbifAliases.slice(0, 3).map((a) => `${a.slug} → ${a.entry.slug}`).join(', ')})`);
  // And their names, marked on the kept pages (round eighty-three): the search lists the kept page first for one typed.
  const marked = shownIndex.flatMap((e) => (e.merged ?? []).map((n) => `${n} → ${e.name}`));
  if (marked.length) console.log(`  ${marked.length} name${marked.length === 1 ? '' : 's'} of pages merged into another marked on the kept page, which the search lists first for it: ${marked.join(', ')}`);
  // The photograph judgement with every name of the reference, stored in each dossier (round seventy-six), and each
  // record's older names for the name files: the Worker then reads a page without the index.
  const synonyms = judgeDossiers(idxDir, index);
  // Round 356: the six figures of every page, read as its sheet is, for the positions' table.
  let tally = new PositionsTally(), like = new LikeTally();
  writeProducts(shownIndex, idxDir, indexText, (count) => { tally = new PositionsTally(); like = new LikeTally(); return sheetBuckets(index, idxDir, count, aliases, tally, like).buckets; }, aliases, (key) => synonyms.get(key), () => {
    const t = tally.table();
    console.log(t ? `  the six figures' places: ${t.climates} species with a habitat climate from ${t.least} or more records (${FIGURES.map((f) => `${f} ${t.of[f].n}`).join(', ')})` : '  the six figures\' places: no species with a habitat climate, so no table');
    return t;
  }, {
    // Round 451: "A climate like yours" and the plants in flower by region, by the index's places.
    like: () => { const t = like.table; console.log(`  a climate like yours: ${t.at.length} species with their three figures and what each page says against them`); return t.at.length ? t : null; },
    flowers: () => flowersNow(index)
  });
  // A dossier under a synonym is a page the backbone would not put its records under: a rebuild follows it to
  // the accepted species. A doubtful name has nothing to follow to (the backbone holds it as doubtful, with no
  // accepted name in its place), so the page stays under it and says so; listed for information, not for rebuilding.
  const syn = notAccepted.filter((x) => x.status === 'synonym').sort((a, b) => a.name.localeCompare(b.name));
  const doubtful = notAccepted.filter((x) => x.status !== 'synonym').sort((a, b) => a.name.localeCompare(b.name));
  if (syn.length) {
    writeFileSync('not-accepted.txt', syn.map((x) => `${x.key}\t${x.name}\t${x.status}\t${x.records} records`).join('\n') + '\n');
    console.log(`  ${syn.length} dossiers are under a name the backbone holds as a synonym → not-accepted.txt (rebuild those names to follow them to the accepted species, then --prune-followed and --index)`);
  } else if (existsSync('not-accepted.txt')) unlinkSync('not-accepted.txt');
  if (doubtful.length) console.log(`  ${doubtful.length} dossiers are under a name the backbone holds as doubtful, with no accepted name in its place; their pages say so: ${doubtful.map((x) => x.name).join(', ')}`);
  // The stamp of what this index was written from, last, once every file it writes is written (`index-stamp.ts`).
  if (!fixtures) writeStamp('.', corpusDir, index.length, CODE_ROOT);
}

/** `--fill few-places --from <list>` (round 421): the marks a `--count` listed, on the pages that still count the records it did. */
function placesFromList(file: string | undefined): void {
  if (!file || !existsSync(file)) { console.error(`--from <list>: ${file ?? 'no file named'} is not there. Nothing was written.`); process.exitCode = 2; return; }
  let written = 0, held = 0, moved = 0, gone = 0;
  const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean);
  for (const line of lines) {
    const path = `${outDir}/${dossierPath(line.split('\t')[0] as Parameters<typeof dossierPath>[0])}`;
    if (!existsSync(path)) { gone++; continue; }
    const to = withListedMark(JSON.parse(readFileSync(path, 'utf8')) as Dossier, line);
    if (to === 'moved') moved++;
    else if (!to) held++;
    else { writeAtomic(path, JSON.stringify(to)); written++; }
  }
  console.log(`--fill few-places --from ${file}: ${lines.length} pages listed, ${written} written with a mark, ${held} as they are, ${moved} left (their records are no longer those counted), ${gone} no longer here.`);
}

/**
 * `--grow N` (round 110, docs/PLAN-110.md): the day's growth of the species list, asking nothing. The next species of
 * scripts/species-queue.txt (written by scripts/select-species.ts) not yet listed are appended to scripts/species-added.txt,
 * so many that with the species listed and not yet built they come to N; grow-keys.txt is the --keys file of all of them,
 * for the build after it (`dossier --keys grow-keys.txt --grid climate --bulk bulk --skip inat`). A species is built when a
 * page on disk has its page id, or its GBIF key. With nothing to build, grow-keys.txt is removed, so the plan's
 * `if-exists grow-keys.txt` build is passed by.
 *
 * `--second-queue` (round 352): when the first queue runs out, the day is made up from scripts/species-queue-second.txt,
 * until the list holds 100,000. Without the flag the second queue is never read, whether or not it is there.
 */
function growStep(): void {
  const n = Number(args[args.indexOf('--grow') + 1]);
  if (!Number.isInteger(n) || n < 0) { console.error('--grow takes the number of species to build: --grow 1000'); process.exitCode = 2; return; }
  const listFile = 'scripts/species-list.txt', queueFile = 'scripts/species-queue.txt', out = 'grow-keys.txt';
  if (!existsSync(queueFile)) { console.error(`--grow reads ${queueFile}, which scripts/select-species.ts writes beside the list: run it first`); process.exitCode = 2; return; }
  const useSecond = args.includes('--second-queue');
  if (useSecond && !existsSync(SECOND_FILE)) { console.error(`--second-queue reads ${SECOND_FILE}, which scripts/select-species.ts --second writes: run it first`); process.exitCode = 2; return; }
  const second = useSecond ? readFileSync(SECOND_FILE, 'utf8') : null;
  const dir = `${outDir}/s/v${DOSSIER_V}`;
  const ids = new Set(existsSync(dir) ? readdirSync(dir).filter((f) => DOSSIER_FILE.test(f)).map((f) => f.slice(0, -5)) : []);
  let idx: Array<{ gbif?: number }> = [];
  try { idx = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')); } catch { /* no index yet: the files alone */ }
  const gbifs = new Set(idx.flatMap((e) => (e.gbif != null ? [e.gbif] : [])));
  const built = (e: ListEntry) => ids.has(e.pageId) || (e.gbifKey != null && (gbifs.has(e.gbifKey) || ids.has(`g${e.gbifKey}`)));
  const g = growList(readFileSync(listFile, 'utf8'), existsSync(ADDED_FILE) ? readFileSync(ADDED_FILE, 'utf8') : null, readFileSync(queueFile, 'utf8'), built, n, today(), second);
  if (g.added.length) writeAtomic(ADDED_FILE, g.addedText);
  const total = g.toBuild;
  if (total) writeAtomic(out, g.growText);
  else if (existsSync(out)) unlinkSync(out);
  const ends = g.added.length ? ` (the queue's ranks ${g.added[0].rank} to ${g.added[g.added.length - 1].rank}, ${g.added[0].reason} to ${g.added[g.added.length - 1].reason})` : '';
  console.log(`grow: ${g.added.length} species added to ${ADDED_FILE} from ${queueFile}${ends}; ${g.carried} listed before with no page yet, ${g.added.length - (total - g.carried)} of the added with a page already; ${total} to build${total ? ` → ${out}` : ', nothing to build'}; ${g.left} left in the queue.${second ? ` From the second queue: ${g.second}.` : ''}`);
}

async function main() {
  // One run at a time in the project folder (round eighty-one, review B6; `scripts/run-lock.mjs`): a step typed by hand
  // while the corpus step or another builder step runs refuses, saying which; the corpus step's own steps are its
  // children, and run under its lock. `--fixtures` writes only fixtures/, and is not locked.
  if (!fixtures) {
    const lock = takeLock('.', `npm run dossier -- ${args.join(' ')}`, { parent: process.ppid }) as { ok: boolean; sentence?: string; took?: { pid?: number; what?: string } | null; release?: () => void };
    if (!lock.ok) { console.error(lock.sentence); process.exitCode = 2; return; }
    if (lock.took) console.log(`  corpus-step.lock was left by a run that has ended (process ${lock.took.pid ?? '?'}, "${lock.took.what ?? ''}"): taken for this run.`);
    if (lock.release) process.on('exit', lock.release);
  }
  mkdirSync(outDir, { recursive: true });
  if (args.includes('--prune-followed')) return pruneFollowed();
  if (args.includes('--prune-uncredited')) return pruneUncredited();
  if (args.includes('--index')) return writeIndexFromDisk();
  if (args.includes('--grow')) return growStep();
  if (args.includes('--rekey')) return rekeyFromV2();
  if (args.includes('--keep-list')) return keepList();
  if (fill === 'few-places' && args.includes('--from')) return placesFromList(args[args.indexOf('--from') + 1]);
  if (fill === 'openalex') return fillLiterature();
  if (fill === 'inat') return fillPhotos();
  if (fill === 'gbif') return fillGbifPhotos();
  if (fill === 'sample') return fillSample();
  if (fill === 'gbif-open') return fillOpenGbifPhotos();
  if (fill === 'commons') return fillCommonsPhotos();
  if (fill === 'gbif-licence') return fillGbifLicencePhotos();
  if (fill === 'inat-ids') return fillInatIdsStep();
  if (fill === 'inat-restore') return fillInatRestoreStep();
  if (fill === 'inat-urls') return fillInatUrlsStep();
  if (fill === 'wikidata') return fillWikidataStep();
  if (fill === 'wikidata-names') return fillWikidataNamesStep();
  if (fill === 'older-names') return fillOlderNamesStep();
  if (fill === 'summaries') return fillSummaries();
  if (fill === 'commons-kind') return fillCommonsKindStep();
  if (fill === 'genus') return fillGenera();
  if (fill === 'gbif-basis') return fillGbifBasisStep();
  if (fill === 'range-source') return fillRangeSourceStep();
  if (fill === 'kew-links') return fillKewLinksStep();
  if (fill === 'credits') return fillCreditsStep();
  if (fill === 'summary-revisions' || fill === 'summary-leads') return fillRevisionsStep();
  if (fill === 'kew-names') return fillKewNamesStep();
  if (fill === 'names-rule') return fillNamesRuleStep();
  // Round eighty-seven: every page's summary that is another plant's article taken off, offline, then the index.
  if (fill === 'summary-owners') { summaryOwnersStep(); writeIndexFromDisk(); return; }
  // Round 399: one iNaturalist taxon is one page's; the other's hold on it is taken off, offline. No index: the plan's own follows.
  if (fill === 'inat-owner') { inatOwnerStep(); return; }
  if (fill === 'inat-empty') return inatEmptyStep();
  if (fill === 'kew-why') return fillKewWhyStep();
  if (fill === 'area-names') return fillAreaNamesStep();
  if (fill === 'gbif-infra') return fillGbifInfraStep();
  if (fill === 'gbif-media-day') return fillMediaDayStep();
  if (fill === 'cultigens') return fillCultigensStep();
  if (fill === 'wild-extinct') { wildExtinctStep(); return; } // no index: the plan's own follows
  if (fill === 'seagrass') { seagrassStep(); return; } // round 436; no index, as above
  if (fill === 'sources') return fillSourcesStep();
  if (fill === 'flowering') return fillFloweringStep();
  if (fill === 'flowering-gbif') return fillFloweringGbifStep();
  if (fill === 'elsewhere') return fillElsewhereStep();
  if (fill === 'kew-published') return fillKewPublishedStep();
  if (fill === 'bhl') return fillBhlStep();
  if (fill === 'types') return fillTypesStep();
  if (fill === 'commons-record') return fillCommonsRecordStep();
  if (fill === 'notes-not-checked') return fillNotesNotCheckedStep();
  if (fill && !derivedFill) throw new Error(`--fill ${fill}: ecoregions, ground, notes-not-checked, area-names, commons-record, openalex, inat, inat-ids, inat-owner, inat-empty, inat-restore, inat-urls, wikidata, wikidata-names, older-names, gbif, gbif-open, gbif-licence, gbif-basis, commons, commons-kind, summaries, range-source, kew-links, kew-names, names-rule, kew-why, gbif-infra, gbif-media-day, cultigens, sources, credits, flowering-gbif, elsewhere, kew-published, bhl, types, summary-leads (summary-revisions) or genus`);
  if (args.includes('--list-rebuild')) return listRebuild();
  if (args.includes('--list-extra-keys')) return listExtraKeysStep();
  // Round eighty (A): the default points from the dossiers on disk, and the pages that hold one, for --keys.
  if (args.includes('--list-default-points')) {
    const store = listingStore(diskStore());
    const files = store.files();
    type P = { key: string; name: { scientific: string }; occurrences?: { open?: Array<[number, number, number | null]> } };
    const read = () => readEach<P>(store);
    const found = defaultPoints([...read()].map((d) => ({ open: d.occurrences?.open ?? [] })));
    // A dossier that cannot be read stops the listing before anything is written (round eighty-four, B11).
    refuseUnread(store, `${DEFAULT_POINTS} and rebuild-default-points.txt`);
    // A point once listed stays listed: pages rebuilt under the rule no longer hold its records, and would not find it again.
    const before = defaults ?? new Set<string>();
    const kept = [...before].filter((k) => !found.some((p) => p.key === k)).map((key) => ({ key, species: 0, records: 0, undated: 0 }));
    const all = [...found, ...kept];
    writeFileSync(DEFAULT_POINTS, formatDefaultPoints(all, [`Default points (round eighty, A; src/lib/dossier/default-points.ts says the rule): a coordinate where the open in-range records of ${MIN_SPECIES} species or more lie, ${Math.round(MIN_UNDATED * 100)}% of them or more with no year.`, `Written ${new Date().toISOString().slice(0, 10)} by --list-default-points from ${files.length} dossiers; a point listed before and not found again keeps its line, with 0s.`, 'lat,lon, species, records, records with no year']));
    const keys = new Set(all.map((p) => p.key));
    const pages = [...read()].filter((d) => (d.occurrences?.open ?? []).some((r) => keys.has(pointKey(r[0], r[1])))).map((d) => `${d.key} ${d.name.scientific}`);
    if (pages.length) writeFileSync('rebuild-default-points.txt', pages.join('\n') + '\n');
    else if (existsSync('rebuild-default-points.txt')) unlinkSync('rebuild-default-points.txt');
    console.log(`  ${found.length} default points found in ${files.length} dossiers (${kept.length} more kept from ${DEFAULT_POINTS}) → ${DEFAULT_POINTS}; ${pages.length} pages hold a record at one → rebuild-default-points.txt; run --keys rebuild-default-points.txt --offline --grid climate --bulk bulk`);
    return;
  }
  // Round eighty (A): the pages whose open in-range records include one outside every native region's shape, for --keys.
  if (args.includes('--list-range-shapes')) {
    if (!regions) { console.error(`no ${SHAPES_FILE}: nothing to test against`); process.exit(2); }
    const store = listingStore(diskStore());
    const lines: string[] = [];
    let read = 0, recs = 0;
    for (const d of readEach<Parameters<typeof outsideShapes>[0] & { key: string; name: { scientific: string } }>(store)) {
      read++;
      const n = outsideShapes(d, regions);
      // And a page holding a record at a default point (`--list-default-points`, run first): one re-derivation for both rules.
      const atDefault = defaults ? ((d as { occurrences?: { open?: Array<[number, number]> } }).occurrences?.open ?? []).filter((r) => defaults.has(pointKey(r[0], r[1]))).length : 0;
      if (n || atDefault) { lines.push(`${d.key} ${d.name.scientific}\t${[n ? `${n} open record${n === 1 ? '' : 's'} inside the native regions' boxes and outside their shapes` : '', atDefault ? `${atDefault} at a default point` : ''].filter(Boolean).join('; ')}`); recs += n; }
    }
    refuseUnread(store, 'rebuild-shapes.txt');
    if (lines.length) writeFileSync('rebuild-shapes.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-shapes.txt')) unlinkSync('rebuild-shapes.txt');
    console.log(`  ${read} dossiers read; ${lines.length} pages with an open record outside every native region's shape (${recs} records) or at a default point${lines.length ? ' → rebuild-shapes.txt; run --keys rebuild-shapes.txt --offline --grid climate --bulk bulk' : ''}`);
    return;
  }
  // Round eighty-three (C): the pages to derive again after the regions' shapes and the default points changed under the
  // repair of October 2026 (`repair-r83.ts`): `--list-r83-repair <the copy as the fill left it> <the shapes file before>`.
  if (args.includes('--list-r83-repair')) {
    const at = args.indexOf('--list-r83-repair');
    const copyDir = args[at + 1], beforeFile = args[at + 2];
    // `none` for the copy: it was deleted, so the shapes' pages are those with a changed region and a record outside the range.
    const noCopy = copyDir === 'none';
    if (!regions || !copyDir || !beforeFile || copyDir.startsWith('--') || (!noCopy && !existsSync(copyDir)) || !existsSync(beforeFile)) { console.error(`  --list-r83-repair <the copy, backups/v3-<id>-filled, or none> <the shapes file before, as git gives it>: ${!regions ? `no ${SHAPES_FILE}` : !copyDir || copyDir.startsWith('--') || (!noCopy && !existsSync(copyDir)) ? `no folder ${copyDir ?? ''}` : `no file ${beforeFile ?? ''}`}; nothing was listed`); process.exit(2); }
    const beforeFileJson = JSON.parse(readFileSync(beforeFile, 'utf8')) as ShapesFile;
    const before = regionTester(beforeFileJson);
    const changed = changedRegions(beforeFileJson, JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
    const dir = `${outDir}/s/v${DOSSIER_V}`;
    const cur = listingStore(dirStore(dir)), cop = listingStore(dirStore(copyDir));
    const { lines, regained, defaults } = repairList(readEach<RepairPage & { upstream?: Record<string, { detail?: string }> }>(cur), noCopy ? null : readEach<RepairPage>(cop), before, regions, changed);
    refuseUnread(cur, 'rebuild-r83c.txt');
    refuseUnread(cop, `rebuild-r83c.txt (in the copy ${copyDir})`);
    if (lines.length) writeFileSync('rebuild-r83c.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-r83c.txt')) unlinkSync('rebuild-r83c.txt');
    console.log(`  ${lines.length} pages to derive again: ${regained} ${noCopy ? `with a record outside the range and a native region among the ${changed.size} whose shape changed` : "with a record inside a native region's shape now and outside them before"}, ${defaults} with records left out at a default point${lines.length ? ' → rebuild-r83c.txt; run --keys rebuild-r83c.txt --offline --grid climate --bulk bulk' : ''}`);
    return;
  }
  // Round eighty (A): the pages to build again for Wikidata (not answered, or refused by a label), for --keys.
  if (args.includes('--list-wikidata-retry')) {
    const store = listingStore(diskStore());
    const lines = wikidataRetryList(store);
    refuseUnread(store, 'rebuild-wd-retry.txt');
    if (lines.length) writeFileSync('rebuild-wd-retry.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-wd-retry.txt')) unlinkSync('rebuild-wd-retry.txt');
    console.log(`  ${lines.length} page${lines.length === 1 ? '' : 's'} to build again for Wikidata → rebuild-wd-retry.txt${lines.length ? '; run --keys rebuild-wd-retry.txt --grid climate --bulk bulk --skip inat' : ''}`);
    return;
  }
  // Round eighty-five (the owner's decision 6; review-d D3): the pages Kew's name heads where GBIF names the key otherwise,
  // to be built online by Kew's name (iNaturalist, Wikipedia, Wikidata and Commons asked by it first), for --keys.
  if (args.includes('--list-renamed')) {
    const store = listingStore(diskStore());
    const { lines, done } = renamedLines(readEach<Parameters<typeof renamedLines>[0] extends Iterable<infer T> ? T : never>(store), args.includes('--again'));
    refuseUnread(store, 'rebuild-renamed.txt');
    if (lines.length) writeFileSync('rebuild-renamed.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-renamed.txt')) unlinkSync('rebuild-renamed.txt');
    console.log(`  ${lines.length} page${lines.length === 1 ? '' : 's'} headed by Kew's name to build online by it${done ? ` (${done} built so already${args.includes('--again') ? ', listed again (--again)' : ''})` : ''}${lines.length ? ' → rebuild-renamed.txt; run --keys rebuild-renamed.txt --grid climate --bulk bulk' : ''}`);
    return;
  }
  // Round eighty-six (the plan's B6): the pages without a GBIF key whose iNaturalist taxon Kew's names refused only by their
  // rank word, which the rule now reads as iNaturalist writes a name; offline, each named with why; for --keys, online.
  if (args.includes('--list-kew-inat')) {
    const store = listingStore(diskStore());
    const r = kewInatList(readEach<KewInatPage>(store));
    refuseUnread(store, 'rebuild-kew-inat.txt');
    if (r.lines.length) writeFileSync('rebuild-kew-inat.txt', r.lines.join('\n') + '\n');
    else if (existsSync('rebuild-kew-inat.txt')) unlinkSync('rebuild-kew-inat.txt');
    console.log(`  ${r.read} pages without a GBIF key read; ${r.refused} refused iNaturalist's taxon as none of Kew's names; ${r.lines.length} of them would take it now, Kew's name read without its rank word${r.said.length ? `:\n${r.said.map((l) => `    ${l}`).join('\n')}` : ''}${r.lines.length ? '\n  → rebuild-kew-inat.txt; run --keys rebuild-kew-inat.txt --grid climate --bulk bulk (online: iNaturalist, Wikidata, Wikipedia and Commons asked for these pages)' : ''}`);
    return;
  }
  // Round eighty-two (F; review 1's 7): the pages with a row not ok and no reason, the build's "none" written before it
  // gave one (`no-reason.ts`), for --keys.
  if (args.includes('--list-no-reason')) {
    const store = listingStore(diskStore());
    // A page that leaves by a merge (scripts/merged-pages.txt) is not rebuilt: --prune-followed takes it (round eighty-two,
    // M: Bisnaga hamatacantha, whose range row was the review's case, joins Ferocactus hamatacanthus).
    const away = new Set(merges().map((m) => m.from));
    const read = function* () { for (const d of readEach<NoReasonPage & { ids?: { gbif?: number } }>(store)) { if (d.ids?.gbif != null && away.has(d.ids.gbif)) continue; yield d; } };
    const { lines, by } = noReasonLines(read());
    refuseUnread(store, 'rebuild-no-reason.txt');
    if (lines.length) writeFileSync('rebuild-no-reason.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-no-reason.txt')) unlinkSync('rebuild-no-reason.txt');
    console.log(`  ${lines.length} page${lines.length === 1 ? '' : 's'} with a row not ok and no reason${lines.length ? ` (${[...by].map(([k, n]) => `${k} ${n}`).join(', ')}) → rebuild-no-reason.txt; run --keys rebuild-no-reason.txt --grid climate --bulk bulk --skip inat` : ''}`);
    return;
  }
  // Round eighty-four (G; the owner's decision 2): the whole-corpus walk, every page derived again offline by this round's
  // code. `--list-walk` writes rebuild-walk.txt, every page not derived since the walk began (`walk.json` keeps when it
  // began, so the same two lines resume a walk that stopped); `--list-walk --again` begins a new walk.
  if (args.includes('--list-walk')) { listWalk(); return; }
  // `--walk`: the list written again (the pages not derived since the walk began), then those pages derived, as
  // `--keys rebuild-walk.txt` would; the same command resumes a walk that stopped, and says when there is nothing left.
  if (args.includes('--walk') && !listWalk()) return;
  // Round eighty-seven: every page's Wikipedia summary read against the page's names, offline (`summary-check.ts`); the
  // pages listed in check-summaries.txt, those quoting another plant's article in rebuild-summaries.txt, exit 2 for those.
  if (args.includes('--check-summaries')) {
    const store = listingStore(diskStore());
    const pages: SummaryPage[] = [];
    for (const d of readEach<SummaryPage & { name: { synonyms?: string[] } }>(store)) pages.push({ key: d.key, name: { scientific: d.name.scientific, synonyms: d.name.synonyms ?? [] }, ...(d.ids?.wikidata ? { ids: { wikidata: d.ids.wikidata } } : {}), ...(d.summary ? { summary: { title: d.summary.title } } : {}), ...(d.upstream?.wikipedia ? { upstream: { wikipedia: d.upstream.wikipedia } } : {}) });
    refuseUnread(store, 'check-summaries.txt');
    const c = checkSummaryTitles(pages);
    if (c.lines.length) writeFileSync('check-summaries.txt', c.lines.join('\n') + '\n');
    else if (existsSync('check-summaries.txt')) unlinkSync('check-summaries.txt');
    const faults = faultLines(c);
    if (faults.length) writeFileSync(SUMMARY_FAULTS, faults.join('\n') + '\n');
    else if (existsSync(SUMMARY_FAULTS)) unlinkSync(SUMMARY_FAULTS);
    // The summaries not checked (round eighty-seven's review, S5): listed apart, and an exit of their own for the review stop.
    if (c.unchecked.length) writeFileSync(UNCHECKED_FILE, c.unchecked.join('\n') + '\n');
    else if (existsSync(UNCHECKED_FILE)) unlinkSync(UNCHECKED_FILE);
    for (const l of summaryCheckWords(c, 'check-summaries.txt')) console.log(l);
    if (faults.length) process.exit(2);
    if (c.unchecked.length) process.exit(UNCHECKED_EXIT);
    return;
  }
  // Round eighty-seven: the records the pages show that came through GBIF's search API, by dataset, for a GBIF derived
  // dataset (`derived-dataset.ts`) → derived-dataset.csv.
  if (args.includes('--list-derived')) {
    const store = listingStore(diskStore());
    const t = derivedTally(readEach<Parameters<typeof derivedTally>[0] extends Iterable<infer T> ? T : never>(store));
    refuseUnread(store, 'derived-dataset.csv');
    writeFileSync('derived-dataset.csv', derivedCsv(t));
    console.log(derivedWords(t, 'derived-dataset.csv'));
    return;
  }
  // Round eighty-seven: the summaries `--fill summary-leads` left for `--fill summaries` (moved, or no lead), as it leaves
  // them: a summary not yet read as its article's opening paragraph → rebuild-summaries-left.txt, for an online --keys.
  if (args.includes('--list-summaries-left')) {
    const store = listingStore(diskStore());
    const lines = summariesLeft(readEach<RevisionPage & { key: string }>(store));
    refuseUnread(store, 'rebuild-summaries-left.txt');
    if (lines.length) writeFileSync('rebuild-summaries-left.txt', lines.join('\n') + '\n');
    else if (existsSync('rebuild-summaries-left.txt')) unlinkSync('rebuild-summaries-left.txt');
    console.log(`  ${lines.length} summar${lines.length === 1 ? 'y' : 'ies'} not read as the article's opening paragraph: left by --fill summary-leads (moved, or no lead under the title), or not yet read${lines.length ? ` → rebuild-summaries-left.txt; build them online with --keys rebuild-summaries-left.txt --grid climate --bulk bulk:\n${lines.slice(0, 40).map((l) => `    ${l}`).join('\n')}` : ''}`);
    return;
  }
  // Round eighty-seven's review (S2, S3): the pages an offline build did not derive again, a range source not asked, as
  // their records say it (`offline-list.ts`) → rebuild-offline.txt, for an online --keys. From the dossiers on disk, so a
  // walk stopped and resumed loses none, and a page with no range to carry is listed too.
  if (args.includes('--list-offline')) {
    const store = listingStore(diskStore());
    const lines = offlinePages(readEach<OfflinePage>(store), RANGE_RULE);
    refuseUnread(store, OFFLINE_LIST);
    if (lines.length) writeFileSync(OFFLINE_LIST, lines.join('\n') + '\n');
    else if (existsSync(OFFLINE_LIST)) unlinkSync(OFFLINE_LIST);
    console.log(`  ${lines.length} page${lines.length === 1 ? '' : 's'} whose range an offline build did not derive again, a source of it not asked${lines.length ? ` → ${OFFLINE_LIST}; build them online with --keys ${OFFLINE_LIST} --grid climate --bulk bulk:\n${lines.slice(0, 40).map((l) => `    ${l}`).join('\n')}${lines.length > 40 ? '\n    …' : ''}` : ''}`);
    return;
  }
  // Round eighty-four (G): the check after the walk, before the upload. Every page whose typical cell lies outside its
  // native regions, whose records were not tested by this round's rule, or with an open record outside its native regions
  // is listed in check-ranges.txt (as --keys reads it), and the review's five cases are said one by one; exit 2 when
  // anything is listed or a dossier cannot be read, so the upload waits.
  if (args.includes('--check-ranges')) {
    if (!regions) { console.error(`no ${SHAPES_FILE}: nothing to test against`); process.exit(2); }
    const file = JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile;
    const cell = cellTester(file);
    const store = listingStore(diskStore());
    const lines: string[] = [];
    const named = new Map(NAMED_CASES.map((c) => [c.key, c]));
    const seen = new Map<string, { d: CheckPage; f: ReturnType<typeof checkPage> }>();
    let read = 0, cells = 0, old = 0, open = 0, edges = 0, uncounted = 0, differ = 0;
    // Typical cells whose middle lies on another region's land (D4): said and listed, not a fault (`cellOnOtherLand`).
    const otherLand: string[] = [];
    // Round eighty-five (A23): the corpus's records and climate cells by why each is in range, as the dossiers count them.
    const recTotal = { strict: 0, buffer: 0, coast: 0, island: 0 }, cellTotal = { strict: 0, buffer: 0, coast: 0, island: 0 };
    for (const d of readEach<CheckPage>(store)) {
      read++;
      const f = checkPage(d, cell, regions, RANGE_RULE);
      if (named.has(d.key)) seen.set(d.key, { d, f });
      for (const h of ADMISSIONS) { recTotal[h] += f.admitted?.[h] ?? 0; cellTotal[h] += f.cellsAdmitted?.[h] ?? 0; }
      const why = [f.cellOutside ? `typical cell ${d.climate?.at?.lat} N, ${d.climate?.at?.lon} E outside every native region` : '', f.oldRule ? `records not tested by shapes rule ${RANGE_RULE}${d.upstream?.['gbif.occurrences']?.detail?.startsWith('carried from build of') ? ' (carried from a build before)' : ''}` : '', f.openOutside ? `${f.openOutside} open record${f.openOutside === 1 ? '' : 's'} outside every native region` : '', f.edgeOutside ? `${f.edgeOutside} climate cell${f.edgeOutside === 1 ? '' : 's'} off the shapes beyond their reason's reach` : '', f.uncounted ? 'records or climate cells not counted by reason' : '', f.reasonDiffers ? `${f.reasonDiffers} open record${f.reasonDiffers === 1 ? '' : 's'} in range for another reason than the dossier gives` : ''].filter(Boolean);
      if (f.cellOutside) cells++;
      if (f.oldRule) old++;
      if (f.openOutside) open++;
      if (f.edgeOutside) edges++;
      if (f.uncounted) uncounted++;
      if (f.reasonDiffers) differ++;
      if (why.length) lines.push(`${d.key} ${d.name.scientific}\t${why.join('; ')}`);
      if (f.cellOnOtherLand) otherLand.push(`${d.key} ${d.name.scientific}\ttypical cell ${d.climate?.at?.lat} N, ${d.climate?.at?.lon} E, its middle on the land of ${f.cellOnOtherLand.land.join(', ')}; its best record in range: ${f.cellOnOtherLand.how}`);
    }
    refuseUnread(store, 'check-ranges.txt');
    const cases = NAMED_CASES.map((c) => caseLine(c, seen.get(c.key)?.d, seen.get(c.key)?.f, RANGE_RULE));
    if (lines.length) writeFileSync('check-ranges.txt', lines.sort().join('\n') + '\n');
    else if (existsSync('check-ranges.txt')) unlinkSync('check-ranges.txt');
    console.log(`  in-range records by reason: ${reasonWords(recTotal)}; climate cells: ${reasonWords(cellTotal)}`);
    if (otherLand.length) writeFileSync('check-ranges-cells.txt', otherLand.sort().join('\n') + '\n');
    else if (existsSync('check-ranges-cells.txt')) unlinkSync('check-ranges-cells.txt');
    console.log(`  ${otherLand.length} typical cell${otherLand.length === 1 ? '' : 's'} with its middle on another region's land, within half a cell of a native one${otherLand.length ? ' → check-ranges-cells.txt (not a fault: a cell is 5 km across; read them)' : ''}`);
    console.log(`  ${read} dossiers read (shapes rule ${regions.rule ?? 'none'}, ${file.meta.regions ?? '?'} regions with a shape): ${cells} with a typical cell outside every native region, ${old} whose records were not tested by rule ${RANGE_RULE}, ${open} with an open record outside every native region, ${edges} with a climate cell off the shapes beyond its reason's reach, ${uncounted} not counted by reason, ${differ} whose open records' reasons differ${lines.length ? ` → check-ranges.txt (${lines.length} pages); derive them again with --keys check-ranges.txt --grid climate --bulk bulk --skip inat (not offline: a page whose range was carried was one an offline build could not read again, its range coming through GBIF's older names), then --index and this check` : ''}`);
    for (const c of cases) console.log(`    ${c.line}`);
    if (lines.length || cases.some((c) => !c.ok)) { console.log('  Not ready to upload.'); process.exit(2); }
    console.log('  Every page is inside its native range by this rule: ready to upload.');
    return;
  }
  // Round eighty-four (G; review A21): whether the index on disk is the one the dossiers and the code on disk would write
  // (`index-stamp.ts`). The upload asks this first (`corpus-step.mjs --upload`, and the plan's upload step) and refuses
  // an index older than the dossiers it would publish.
  if (args.includes('--index-ready')) {
    const corpusDir = `${outDir}/s/v${DOSSIER_V}`;
    const same = upToDate('.', corpusDir, CODE_ROOT);
    // And every product file the manifest names read whole (round eighty-five; A19, A24): the stamp covers the dossiers,
    // the index, the manifest and the code, and a product cut off by a stopped --index passed it and went up.
    if (same) {
      const t0 = Date.now();
      const products = checkProducts(corpusDir);
      if (products.none || products.badCount) { console.error(`  ${productsSentence(products)}`); process.exit(2); }
      console.log(`  every product file the manifest names is whole: ${products.whole} read and checked by their MD5 in ${Math.round((Date.now() - t0) / 1000)} s`);
    }
    if (same) { console.log(`  the index on disk (${same.species} species, written ${same.at.replace('T', ' ').slice(0, 16)} UTC) is the one the dossiers and the code on disk would write: ready to upload`); return; }
    console.error(`  the index on disk is not the one the dossiers${existsSync(INDEX_STAMP) ? ' and the code' : ''} on disk would write (a dossier, or the builder's code, changed after it, or ${INDEX_STAMP} is missing): run npm run dossier -- --index first, then the upload again`);
    process.exit(2);
  }
  if (args.includes('--names')) return fillNames();
  let climate: ClimateProvider | undefined;
  // The ecoregion grid's label, where the climate tallies by it (round 283: the fill names it, and refuses without it).
  let climateEcoMap: string | null = null;
  if (gridDir) {
    if (!existsSync(`${gridDir}/climate.grid`) || !existsSync(`${gridDir}/climate.json`)) {
      console.error(`--grid ${gridDir}: climate.grid / climate.json not found (run scripts/pack-climate.py first)`);
      process.exit(2);
    }
    // Round 277 (UX-4's 112): RESOLVE Ecoregions 2017 on the grid's cells (`scripts/ecoregion-grid.ts`), from the bulk
    // folder's ecoregions/ where it is there; where it is not, the climate is read as before and holds no tally.
    // --ecoregions <dir> reads the grid from another folder (a trial's grid beside the one in use).
    const ecoDir = (() => { const i = args.indexOf('--ecoregions'); return i >= 0 ? args[i + 1] : bulkDir ? `${bulkDir}/ecoregions` : undefined; })();
    const ecoregions = ecoDir ? fileEcoregionSource(ecoDir) : null;
    climateEcoMap = ecoregions?.label ?? null;
    console.log(ecoregions ? `  ecoregions: ${ecoDir}/ecoregions-005.u16 (${ecoregions.label}): each climate's cells tallied by ecoregion` : `  ecoregions: no ${bulkDir ?? '<bulk>'}/ecoregions/ecoregions-005.u16; climates hold no ecoregion tally`);
    climate = makeClimateProvider({ grid: fileGridSource(`${gridDir}/climate.grid`, `${gridDir}/climate.json`), fetcher: makeFetcher(), powerCache: diskPowerCache(`${gridDir}/power-cache`), noExtremes: quick, landShare: landShareOfFile(), ...(ecoregions ? { ecoregions } : {}) });
  }
  const jobs: Array<{ name: string; key?: number; kew?: string; fetcher: ReturnType<typeof makeFetcher> }> = [];
  if (fixtures) {
    // A synthetic Atacama-coast climate for the Chilean fixture only, so the plant page's habitat comparison
    // and the cultivation sheet can be exercised offline. Marked as fixture in its source field.
    const tmax = [22, 22, 21, 20, 18, 17, 17, 17, 17, 18, 19, 20], tmin = [16, 16, 15, 14, 12, 10, 9, 10, 11, 11, 13, 14];
    const pr = [4, 3, 5, 5, 7, 13, 10, 5, 5, 5, 5, 5], dli = [63, 59, 51, 42, 33, 30, 32, 38, 48, 57, 63, 65];
    const year = tmax.map((t, i) => ({ tmax: t, tmin: tmin[i], tmean: Math.round(((t + tmin[i]) / 2) * 10) / 10, precipMm: pr[i], dli: dli[i], rh: 78 }));
    const spread = (d: number) => year.map((m) => ({ ...m, tmax: m.tmax + d, tmin: m.tmin + d, tmean: m.tmean + d }));
    const atacama = (lat: number, lon: number, cells: number, records: number): ClimateOk => ({ status: 'ok', cells, records, cell: 'fixture', at: { lat, lon }, months: year, p10: spread(-2), p90: spread(2), extremes: { years: 40, minAbs: 4, minP01: 6.5, maxP99: 29, frostDaysPerYear: 0, lapseAppliedM: 0 }, src: { normals: 'fixture: synthetic Atacama-coast normals for tests', envelope: `fixture: ${cells} cells, ±2 °C`, extremes: 'fixture' } });
    climate = {
      envelope: async (pts) => (pts.some(([lat, lon]) => lat < -20 && lon < -60) ? atacama(pts[0][0], pts[0][1], Math.min(pts.length, 40), pts.length) : { status: 'pending', detail: 'fixture: no climate outside the Chilean test box' }),
      at: async (lat, lon) => (lat < -20 && lon < -60 ? atacama(lat, lon, 1, 1) : { status: 'pending', detail: 'fixture: no climate outside the Chilean test box' })
    };
    jobs.push({ name: 'Welwitschia', fetcher: fixtureFetcher(welwitschia()) });
    jobs.push({ name: 'Copiapoa cinerea', fetcher: fixtureFetcher(copiapoa()) });
    jobs.push({ name: 'Refusia testii', fetcher: fixtureFetcher(refused()) });
  } else {
    // Round eighty-four (G; A1, B1): no page is derived without the regions' shapes, so no record, open or restricted,
    // is tested by a box alone where a shape is drawn.
    if (!regions) { console.error(`${SHAPES_FILE} is not there: every record is tested against the native regions' shapes, so nothing is built without it (git checkout -- ${SHAPES_FILE})`); process.exit(2); }
    // Round eighty-six: the shapes file and the policy are one rule; a file of another round's rule derives nothing.
    if (regions.rule !== RANGE_RULE) { console.error(`${SHAPES_FILE} is of shapes rule ${regions.rule ?? 'none'}, and this code's rule is ${RANGE_RULE}: nothing is derived by the two mixed (git checkout -- ${SHAPES_FILE})`); process.exit(2); }
    // Round 349 (D165): a derivation from the download reads the notes file, the one /about/how names by its sha256, or
    // does not start, so no later build puts back the records it leaves out.
    if (notesMissing) { console.error(`--bulk ${bulkDir}: no ${notesMissing}, the records whose notes say the plant was planted or tended (round 349; scripts/dev/notes-left-out-file.ts makes it): nothing derived`); process.exit(2); }
    if (notesFile && notesFile.sha256 !== NOTES_FILE_SHA256) { console.error(`${notesPath}: sha256 ${notesFile.sha256}, where this code reads ${NOTES_FILE_SHA256} (notes-left-out.ts, /about/how#notes-planted): the list is fixed; nothing derived`); process.exit(2); }
    if (!notesFile && notesKey && !fixtures) {
      const said = `notes: no ${notesPath}${notesKey === NOTES_DOWNLOAD_KEY ? '' : `: the download ${notesKey} is not the one word list ${NOTES_LIST} was read over (${NOTES_DOWNLOAD_KEY})`}; no record is left out by its notes, and no page says anything of notes`;
      // The coordinator, 20 December (D165): planted records are never wild, so a build of the site's own pages (run in a
      // checkout of it) from another download, which would put them back, says so as a warning; the tests' fixture
      // downloads, built in a folder of their own, stay quiet.
      if (siteBuild) console.warn(`WARNING: ${said}. D165: records whose own notes say the plant was planted or tended are never wild, and this build counts them; make the notes file for this download (round 347's pass, scripts/dev/notes-left-out-file.ts) before its first build.`);
      else console.log(`  ${said}`);
    }
    // The dry run (round eighty-six) derives offline from the download and Kew's files, and since round 279 sends nothing
    // at all: a POWER cell its cache lacks and a species the download leaves to GBIF's API are said as not read offline.
    // Round 283: the fill needs the grid and the ecoregion grid beside it; it is the dry run's derivation, so its rules too.
    if (notesFill && (!offline || !bulkDir || !gridDir || upload || args.includes('--walk') || args.some((x) => x.startsWith('--offline-ask')) || !climateEcoMap)) { console.error('--fill notes-left-out derives each page as the dry run does, sends nothing and writes only what rests on the records: run it as npm run dossier -- --fill notes-left-out --offline --bulk bulk --grid climate [--keys <file>] (no --walk, no --upload, no --offline-ask; the ecoregion grid present, so a written climate keeps its tally): nothing done'); process.exit(2); }
    if (ecoFill && (!offline || !bulkDir || !gridDir || upload || args.includes('--walk') || args.some((x) => x.startsWith('--offline-ask')) || !climateEcoMap)) { console.error(`--fill ecoregions derives each page as the dry run does, sends nothing and writes only its tally: run it as npm run dossier -- --fill ecoregions --offline --bulk bulk --grid climate [--keys <file>] (no --walk, no --upload, no --offline-ask)${gridDir && !climateEcoMap ? `; no ecoregion grid: ${bulkDir ?? '<bulk>'}/ecoregions/ecoregions-005.u16 (scripts/ecoregion-grid.ts), or --ecoregions <dir>` : ''}`); process.exit(2); }
    if (groundFill && (!offline || !bulkDir || !gridDir || upload || args.includes('--walk') || args.some((x) => x.startsWith('--offline-ask')))) { console.error('--fill ground derives each page as the dry run does, sends nothing and writes only its tally file: run it as npm run dossier -- --fill ground --offline --bulk bulk --grid climate [--rounded <round 300 file>[,<file>]] [--ultramafic-cover scripts/ground/ultramafic-cover.txt] [--withheld-table scripts/ground/withheld-table.tsv] [--tally <file>] [--keys <file>] (no --walk, no --upload, no --offline-ask)'); process.exit(2); }
    if (placesFill && !keysFile) { console.error('--fill few-places names its pages: npm run dossier -- --fill few-places --offline --bulk bulk --keys <file> [--count]'); process.exit(2); }
    if (dryRun && (!offline || !bulkDir || upload || args.includes('--walk'))) { console.error('--dry-run derives as the walk does and writes nothing: run it as npm run dossier -- --dry-run --offline --bulk bulk [--grid climate] [--keys <file>] [--shapes-before <file>] (no --walk, no --upload)'); process.exit(2); }
    let file = keysFile ?? args.find((a) => !a.startsWith('--'));
    // Several files of lines at once (round eighty-one, review B8): `--keys a.txt,b.txt` builds the pages of both in one
    // run, so the download is read once, not once a file (an hour each for a Darwin Core Archive). A file of the list
    // that is not there names no page (`--list-wikidata-retry` writes none for 0 pages): said, and the others built.
    let joined: string | null = null;
    if (file && !existsSync(file) && file.includes(',')) {
      const parts = file.split(',').filter(Boolean);
      const there = parts.filter((p) => existsSync(p));
      for (const p of parts.filter((x) => !existsSync(x))) console.log(`  ${p} is not there: it names no page, and the pages of ${there.join(', ') || 'no other file'} are built`);
      if (!there.length) { console.error(keysMissing(parts[0])); process.exit(2); }
      if (there.some((p) => p.endsWith('.json'))) { console.error('--keys a,b reads files of lines, not an index.json'); process.exit(2); }
      joined = there.map((p) => readFileSync(p, 'utf8')).join('\n');
      file = there[0]; // a file that is there; the lines are all of theirs (`joined`)
    }
    if (file && !existsSync(file)) {
      // Said as it is (round seventy, the owner's run: `--keys rebuild-wd.txt`, which a stopped `--fill wikidata` had not
      // written, printed the usage line).
      console.error(keysMissing(file));
      process.exit(2);
    }
    if (!file) {
      console.error('usage: tsx scripts/build-dossiers.ts <names.txt> [--upload] [--quick]');
      process.exit(2);
    }
    // A line is a name, or "<backbone key> <name>" (tab-separated notes after the name are ignored, so
    // not-accepted.txt works as it is): the key is what is built, so a name the match endpoint refuses as
    // ambiguous (homonyms) still resolves; the name is for the log and for choosing which WCVP genera to load.
    // An index.json (a previous corpus) is a names file too: every species in it, by key, so a rederive across a schema
    // bump rebuilds exactly the corpus that was there, whatever list it was first built from.
    // The species list (scripts/species-list.txt, written by scripts/select-species.ts; round seventy-eight) is read by its
    // own parser, never as "<key> <name>" lines: its first column is Kew's plant_name_id, which is not a GBIF key. The build
    // is by GBIF key and `--index` names each page by the id rule, so a species is built by the GBIF key the list gives it;
    // where the list gives none (the backbone has no one key for it), by the GBIF key of the page on disk under its id, if
    // there is one; else it is left out and said, never matched by its name (rule 3). A key the owner merged into another
    // page (`scripts/merged-pages.txt`) is built as the page it went into.
    const text = joined ?? (file.endsWith('.json') ? '' : readFileSync(file, 'utf8'));
    const listed = isSpeciesList(text) ? jobsFromList(parseSpeciesList(text)) : null;
    const mergedInto = new Map(merges().map((x) => [x.from, x.into]));
    // A key merged into a page without a GBIF key (round eighty, A) is not built: that page reads it, from Kew's file.
    const intoKew = new Set(merges().filter((x) => x.intoPage).map((x) => x.from));
    const fromList = listed?.flatMap((j) => { const g = j.gbifKey ?? gbifOfLine(j.pageId); return g == null || intoKew.has(g) ? [] : [{ name: j.name, key: mergedInto.get(g) ?? g }]; }) ?? null;
    // Round seventy-nine (the owner's decision 1; `build-kew.ts`): a species the list gives no GBIF key, with no page on disk
    // under its id that has one, is built from Kew's file by its plant_name_id, never by its name (its GBIF records only under
    // the keys Kew's synonymy gives it, round seventy-nine).
    for (const j of listed ?? []) if (j.gbifKey == null && gbifOfLine(j.pageId) == null && j.kewId) kewWanted.set(j.kewId, j.name);
    // Round eighty (X; agent R's finding): a species without a GBIF key that a page on disk holds through its range is that
    // page, not a second one (`heldThroughRange`, the rule the list is written by). Such a page has no Kew entry of its own,
    // so its id is its GBIF key's: only the g… dossiers are read.
    if (listed && kewWanted.size) {
      const dir = `${outDir}/s/v${DOSSIER_V}`;
      const gPages = existsSync(dir) ? readdirSync(dir).filter((f) => /^g[1-9][0-9]*\.json$/.test(f)).flatMap((f) => { try { const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { ids?: { gbif?: number }; name?: { kew?: { entry?: string } }; distribution?: { via?: { entry?: string; kind?: string } } }; return [{ key: d.ids?.gbif ?? null, kewEntry: d.name?.kew?.entry || null, via: d.distribution?.via ?? null }]; } catch { return []; } }) : [];
      const held = heldThroughRange(parseSpeciesList(text), gPages);
      for (const id of held.keys()) kewWanted.delete(id);
      if (held.size) console.log(`  ${held.size} species without a GBIF key not built: a page on disk holds each through its range, ${[...held].map(([id, h]) => `k${id} (${h.entry}) by g${h.key}`).join('; ')}`);
    }
    if (listed && fromList) console.log(`${file}: a species list of ${listed.length} species: ${fromList.length} built by their GBIF key, ${kewWanted.size} with no GBIF key in the list (its lines whose last column is "-") built from Kew's file by their plant_name_id, never matched to GBIF by their name`);
    // An index of version 3 names each page by its id and its GBIF key (round seventy-eight); one of version 2 by its GBIF key.
    const lines = fromList
      ? []
      : file.endsWith('.json')
        ? (JSON.parse(readFileSync(file, 'utf8')) as Array<{ key: number | string; gbif?: number; name: string }>).map((e) => `${e.gbif ?? e.key} ${e.name}`)
        : text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    // A page is named by its GBIF key or (round seventy-eight) by its id, `k<plant_name_id>` or `g<GBIF key>`: the build
    // is by GBIF key, so an id is read as the GBIF key of the page on disk under it, and one no page has is said.
    const unknownIds: string[] = [];
    const parsed = (fromList ?? lines.map((line) => {
      // "k<plant_name_id> -" (round eighty, A): the page has no GBIF key now (the list refused the key it had, as a key
      // GBIF files in another order than Kew's genus: Xanthoceras sorbifolium's 9479204), so it is built again from Kew's
      // file by its id, whatever key its dossier on disk has.
      const nokey = /^(k[1-9]\d*)\s+-\s*(?:\t.*)?$/.exec(line);
      if (nokey) { kewWanted.set(nokey[1].slice(1), readKewPrev(nokey[1] as PageId)?.name.scientific ?? nokey[1]); return null; }
      const m = /^([kg]?\d+)\s+([^\t]+)/.exec(line);
      const g = m ? gbifOfLine(m[1]) : null;
      if (m && g != null) return { name: m[2].trim(), key: g };
      // A key or an id alone (a --keys list): the name is the previous dossier's, for the log and the WCVP genera.
      const k = /^([kg]?\d+)\s*$/.exec(line);
      const gk = k ? gbifOfLine(k[1]) : null;
      if (k && gk != null) return { name: readPrev(gk)?.name.scientific ?? `key ${gk}`, key: gk };
      // A page without a GBIF key on disk (round seventy-nine) is built again from Kew's file by its id.
      const kid = (m ?? k)?.[1];
      if (kid && isPageId(kid) && kewOnDisk(kid)) { kewWanted.set(kid.slice(1), m?.[2]?.trim() ?? readKewPrev(kid)?.name.scientific ?? kid); return null; }
      if ((m && isPageId(m[1])) || (k && isPageId(k[1]))) { unknownIds.push((m ?? k)![1]); return null; }
      return { name: line.split('\t')[0].trim(), key: undefined };
    })).filter((x): x is { name: string; key: number | undefined } => !!x);
    if (unknownIds.length) console.log(`  ${unknownIds.length} page id${unknownIds.length === 1 ? '' : 's'} in ${file} that no dossier on disk has, passed by: ${unknownIds.slice(0, 8).join(', ')}${unknownIds.length > 8 ? ', …' : ''}`);
    const seenLine = new Set<string>();
    const unique = parsed.filter((p) => {
      const k = p.key ? `k${p.key}` : p.name.toLowerCase();
      if (seenLine.has(k)) return false;
      seenLine.add(k);
      return true;
    });
    if (unique.length < parsed.length) console.log(`  ${parsed.length - unique.length} repeated line${parsed.length - unique.length === 1 ? '' : 's'} in ${file} skipped`);
    const names = unique.map((p) => p.name);
    let f = upstream();
    // Wikidata and Wikipedia asked for a chunk of species a request, ahead of them (round seventy-eight; `batch.ts`): the
    // builder's own per-species requests are answered from the batches, and anything a batch did not cover goes through.
    // Not for a re-derivation, which asks neither; `--no-batch` asks species by species, as before.
    if (!rederive && !args.includes('--no-batch') && !(skip.includes('wikidata') && skip.includes('wikipedia'))) {
      batch = batchSources(f, { wikidata: !skip.includes('wikidata'), wikipedia: !skip.includes('wikipedia') });
      f = batch.fetcher;
    }
    if (offline) {
      // No upstream is asked. The one request the bulk fetcher makes on its own, /species/{key} for a name's authorship,
      // is answered from the previous dossier; NASA POWER is allowed through because the extremes cache is on disk and
      // a cell not yet cached is better fetched than refused. Everything else is not asked, and says so.
      // One more exception: an occurrence search that reaches this fetcher has fallen through the bulk fetcher, which
      // means the download holds nothing for the species. That is the case for every species the download request left
      // to the API path (more records than the cut, listed in bulk/api-path.txt), and a dossier holds only its open
      // records, so there is nothing on disk to re-derive the climate from: the API is asked for those, and only those.
      // Not asked, never "refused": nothing refused the site, and 44 pages said it had (round sixty-seven; triage-66 N4).
      // Those answers are kept with the download (round eighty-nine; `api-answers.ts`), and read in place of asking by every
      // offline pass after the one that asked; a dry run reads them and keeps none. --no-api-answers asks GBIF as before.
      // Round 279 (the reviewer's reply 4; the owner's order): offline fails closed. Nothing is sent unless --offline-ask
      // names it (power, gbif), and a dry run takes neither: two dry runs had sent about 533 anonymous requests each to
      // GBIF's search for the species the download leaves to the API path. Those species read the answers kept by an
      // earlier pass that asked; without one they are not read offline, counted and said at the end, and nothing is sent.
      // Only as --offline-ask=power,gbif: a word after a bare flag would be read as the list of pages.
      if (args.includes('--offline-ask')) { console.error('--offline-ask takes its words after an equals sign: --offline-ask=power, --offline-ask=gbif or --offline-ask=power,gbif'); process.exit(2); }
      const ask = parseOfflineAsk(args.find((a) => a.startsWith('--offline-ask='))?.slice('--offline-ask='.length));
      if ('error' in ask) { console.error(ask.error); process.exit(2); }
      if (dryRun && (ask.power || ask.gbif)) { console.error('--dry-run sends nothing: --offline-ask is for an offline build that writes'); process.exit(2); }
      // Round 372: GBIF's rest is sat out, not written on every page of it as a refusal.
      const net = ask.power || ask.gbif ? restingFetcher(upstream(), ['api.gbif.org'], (l) => console.log(`\n  ${l}`)) : closedFetcher;
      let kept: JsonFetcher | undefined;
      if (bulkDir && !args.includes('--no-api-answers')) {
        // The kept answers are written only by a pass that asks GBIF for them (--offline-ask gbif); any other offline pass reads them.
        const write = !dryRun && ask.gbif;
        const { store, note } = answerStore(bulkDir, write);
        console.log(`  ${note}`);
        const k = keptAnswers(ask.gbif ? net : closedFetcher, store, { write, today: () => new Date().toISOString().slice(0, 10) });
        answerStats = k.stats;
        kept = k;
      }
      const off = offlineFetcher(ask.gbif && kept ? kept : net, (key) => { const prev = readPrev(key); return prev ? { key: prev.ids.gbif ?? key, scientific: prev.name.scientific, authorship: prev.name.authorship } : null; }, { ...ask, kept });
      offlineStats = off.stats;
      console.log(`  offline: ${ask.power || ask.gbif ? `sends only what --offline-ask names (${[ask.power ? 'NASA POWER for a cell not cached' : '', ask.gbif ? "GBIF's search for the API path's species" : ''].filter(Boolean).join('; ')})` : 'sends nothing (--offline-ask =power,gbif, in a build that writes, names what it may send)'}`);
      f = off;
    }
    if (bulkDir) {
      console.log(`Loading bulk files from ${bulkDir}/…`);
      // A species list is built from the download asked for it (round seventy-nine, D): never from an older one, nor
      // beside an images' download asked for fewer species.
      // The keys Kew's synonymy gives the species without a GBIF key are in the download too (round seventy-nine).
      // The day GBIF made the download, where download.json does not hold it yet (round eighty, X): one request a download.
      if (!offline) { const said = await addCreated(bulkDir); if (said) console.log(said); }
      const short = isSpeciesList(text) ? downloadShortOf(bulkDir, [...new Set([...downloadKeysOf(parseSpeciesList(text)).keys, ...[...kewExtra.values()].flat().map((x) => x.key)])]) : null;
      if (short) { console.error(`  ${short}`); process.exit(2); }
      // The genera of each species' older names too, so a range Kew files under another name can be found (round
      // sixty-eight: Bisnaga glaucescens is Ferocactus glaucescens at Kew, Aeonium tabulaeforme is spelt tabuliforme).
      const olderGenera = unique.flatMap((p) => (p.key ? readPrev(p.key)?.name.synonyms ?? [] : []).map((x) => x.split(' ').slice(0, 2).join(' ')));
      // The species the download was asked for (bulk/keys.json): one built here under a name the download did not use is
      // still in the files by its key, and one outside them is asked of GBIF, never read as having no photograph (round
      // seventy, the owner's run: 85 of 118 species rebuilt lost their GBIF photographs).
      const covered = downloadKeys(bulkDir);
      // Round eighty-eight (the speed round, 3): a walk resumed keeps the keys of the whole walk, the pages it derived
      // before it stopped too, as the walk begun kept them. Which page a photograph of a subspecies goes to depends on
      // whether its species is kept (OccIndex.addMedia), so a page derived after a stop could have been given another
      // page's photographs; and the same keys are the same bulk cache, so a resume reads it rather than the files.
      const before = args.includes('--walk') ? walkLinesRead(walkDone) : { pages: [], kew: [] };
      if (before.pages.length + before.kew.length) console.log(`  the bulk files read for the whole walk: the ${unique.length + kewWanted.size} pages left and the ${before.pages.length + before.kew.length} derived before it stopped`);
      const whole = [...unique, ...before.pages];
      const byName = wantedKeys(bulkDir, whole.map((p) => p.name));
      const wanted = byName && covered ? new Set([...byName, ...whole.flatMap((p) => (p.key && covered.has(p.key) ? [p.key] : []))]) : byName;
      // The other keys these pages read (round seventy-three): kept where the download holds them; the rest are asked of GBIF.
      if (wanted) for (const p of whole) for (const x of extraKeys.get(p.key ?? -1) ?? []) wanted.add(x.key);
      // And those Kew's synonymy gives the pages without a GBIF key (round seventy-nine).
      if (wanted) for (const id of [...kewWanted.keys(), ...before.kew]) for (const x of kewExtra.get(`k${id}`) ?? []) wanted.add(x.key);
      // The keys that come with a key read from another page's species (D6's `with`), read under that key, as GBIF's search
      // by it answers with them (round eighty-six, final review M1: a DOUBTFUL one is its own taxon and accepted key, and
      // the download held its records under neither the variety's key nor any key the receiving page reads).
      const withUnder = withKeysUnder(infraKeys);
      // Round 382: the most recorded species, each read from a download of its own (`most-recorded.ts`), and the other keys
      // the sample's pages read from this one, taken at the sample's share.
      const listedMost = mostRecorded();
      markUnplaced(listedMost, [...extraKeys.values(), ...kewExtra.values()]);
      const thin = { oneIn: listedMost.sample.oneIn, keys: thinnedKeys(listedMost, [...[...extraKeys].map(([k, xs]) => [k, ...xs.map((x) => x.key)]), ...[...kewExtra.values()].map((xs) => xs.map((x) => x.key))]) };
      const pageKeys = new Set<number>([...(wanted ?? []), ...whole.flatMap((p) => (p.key ? [p.key, ...(extraKeys.get(p.key) ?? []).map((x) => x.key)] : [])), ...[...kewWanted.keys(), ...before.kew].flatMap((id) => (kewExtra.get(`k${id}`) ?? []).map((x) => x.key))]);
      // 2000: the cap --fill sample counts against, OCC_SAMPLE_CAP (round 344); r70b2 reads this line as written.
      const [wcvp, loaded] = await Promise.all([loadWcvp(bulkDir, [...names, ...olderGenera], fixtures ? undefined : scanDossiers().map((e) => e.name)), loadOccurrences(bulkDir, 2000, wanted, withUnder, { cache: args.includes('--no-bulk-cache') ? 'off' : dryRun ? 'read' : 'readwrite', thin })]);
      if (renew) {
        renewBefore = loaded?.occ.day;
        console.log(renewBefore ? `  --renew: every page built before ${renewBefore}, the day GBIF made the download, is built again; a page built since is kept` : '  --renew: no download read, or none whose day is known, so no page is built again for it');
      }
      // Kew's names from Kew's file in place of GBIF's copy of them (round seventy-eight; `kew-rows.ts`), for the same
      // genera: the IPNI and POWO links, the name cited, and every Kew reading of a proof. `--kew-api` asks GBIF's copy.
      // The page's own Kew entry for a key (round eighty, A): the list's plant_name_id, else the page on disk under k<id>.
      const listKew = new Map((listed ?? []).flatMap((j) => (j.gbifKey != null && j.kewId ? [[j.gbifKey, j.kewId] as const] : [])));
      const entryOf = (key: number) => listKew.get(key) ?? (() => { const id = idOfGbif(key); return id?.startsWith('k') ? id.slice(1) : undefined; })();
      if (!args.includes('--kew-api')) {
        // And the names Kew holds with the same type as each page's entry (round eighty-five, H), by which Wikidata, Wikipedia
        // and iNaturalist file the plant when they file it under an older combination.
        const entries = [...unique.flatMap((p) => { const e = p.key ? entryOf(p.key) : undefined; return e ? [e] : []; }), ...kewWanted.keys()];
        const kr = await loadKewRows(bulkDir, [...names, ...olderGenera].map((n) => n.split(' ')[0]), entries);
        if (kr) { kewRowsStats = { answered: 0, through: 0 }; f = kewRowsFetcher(f, kr, kewRowsStats); kewSameTypeOf = (e) => kr.sameTypeOf(e); console.log(`  Kew's names for the links and proofs: ${kr.size} rows of Kew's file of ${kr.fileDay ?? 'a day not known'}, in place of GBIF's copy; the same-type names of ${entries.length} pages' Kew entries`); }
      }
      if (!wcvp) console.log('  no WCVP files: distributions will come from the API');
      if (!loaded && !existsSync(`${bulkDir}/occurrence.zip`) && !existsSync(`${bulkDir}/occurrence.csv`)) console.log('  no occurrence.zip: occurrences will come from the API');
      // An SQL download carries no photographs (round seventy-nine). Without the images' download beside it (bulk/media.zip),
      // GBIF's photographs are not asked species by species, which would give each page GBIF's first images rather than the
      // download's sample: they are marked not asked, and `--fill gbif --bulk bulk` takes them once media.zip is there.
      if (loaded?.format === 'sql' && !loaded.media && !skip.includes('gbif.media')) { skip.push('gbif.media'); console.log(`  the SQL download carries no photographs and ${bulkDir}/media.zip is not there: GBIF's photographs are not asked (npm run bulk -- gbif-media fetches them; then --fill gbif --bulk ${bulkDir})`); }
      const apiPath = readApiPath(bulkDir);
      entryOfKey = entryOf;
      const bf = bulkFetcher(f, { wcvp: wcvp ?? undefined, occ: loaded?.occ, media: loaded?.media ?? undefined, apiPath, covered, entryOf, ...(loaded?.media ? { mediaFrom: { doi: loaded.mediaDoi ?? loaded.occ.doi, day: loaded.mediaDay } } : {}) });
      mediaFromFiles = !!loaded?.media;
      mediaHasInat = loaded?.mediaInat !== false;
      // Kew's names below species, so an iNaturalist observation of a taxon Kew places under another species is not taken (round seventy-two, C1).
      // Read for iNaturalist's observations only; a build that skips iNaturalist (the full build's --skip inat) does not hold
      // it (round eighty, X: 0.5 to 0.9 GB of heap at the list's size).
      // Read for Commons too since round ninety-eight: a sitelink with no P373 is read only where Kew's file holds its name for the page alone.
      if (!skip.includes('inat') || !skip.includes('commons')) kewInfra = (await loadKewInfra(bulkDir))?.kew;
      // The download's photographs are files, not a network extra: a re-derivation reads them and merges them in.
      if (mediaFromFiles) skip.splice(0, skip.length, ...skip.filter((x) => x !== 'gbif.media'));
      bulkStats = bf.stats;
      // Round 382: the native range of a key's page, as the page's build works it out (`regionsOf`, `rangeTest`), and the names under the key that other pages read.
      const insideOf = async (key: number) => {
        const d = await gbif.distributions(bf, key), t = d.status === 'ok' ? rangeTest(regionsOf(d.data.rows, !!d.data.wcvp).native, regions) : undefined, away = givenAwayOf.get(key)?.keys;
        return t && ((o: gbif.GbifOccurrence) => o.taxonKey != null && away?.has(o.taxonKey) ? undefined : o.decimalLatitude != null && o.decimalLongitude != null && t.test(o.decimalLatitude, o.decimalLongitude, o.countryCode, o.stateProvince));
      };
      const most = await loadMostRecorded(bulkDir, listedMost, pageKeys, withUnder, insideOf);
      f = most.size ? mostFetcher(bf, most, bf.stats) : bf;
    }
    for (const p of unique) jobs.push({ name: p.name, key: p.key, fetcher: f });
    // The species without a GBIF key (round seventy-nine): Kew's file is what they are built from, so `--bulk` is needed.
    if (kewWanted.size) {
      const ks = bulkDir ? await loadKewSpecies(bulkDir, kewWanted.keys()) : null;
      if (!ks) console.log(`  ${kewWanted.size} species without a GBIF key not built: they are built from Kew's files, which need --bulk <dir> with wcvp_names.csv and wcvp_distribution.csv`);
      else {
        for (const [id, sp] of ks.species) kewSpecies.set(id, sp);
        if (ks.missing.length) console.log(`  ${ks.missing.length} plant_name_id${ks.missing.length === 1 ? '' : 's'} of the list Kew's file of ${ks.file ?? 'a day not known'} does not hold as an accepted species, not built: ${ks.missing.slice(0, 8).join(', ')}${ks.missing.length > 8 ? ', …' : ''}`);
        for (const [id, name] of kewWanted) if (ks.species.has(id)) jobs.push({ name, kew: id, fetcher: f });
        console.log(`  ${ks.species.size} species without a GBIF key read from Kew's file, to be built from it`);
        // Round seventy-nine (the owner's decision on K's offer): how many of them read GBIF's records under Kew's synonymy.
        const withKeys = [...ks.species.keys()].filter((id) => kewExtra.has(`k${id}`));
        console.log(`  ${withKeys.length} of them read GBIF's records under ${withKeys.reduce((n, id) => n + kewExtra.get(`k${id}`)!.length, 0)} keys Kew's synonymy gives them (${KEW_EXTRA_KEYS}); the other ${ks.species.size - withKeys.length} say why GBIF's records were not asked`);
      }
    }
  }
  const report: string[] = [];
  // Pages counted, not lines: a dry run's second, indented line of a page (its figures before and after) is not a page,
  // and counted as one the owner's first dry run read "[49223/48375]" at the letter S (round eighty-six).
  let pagesSaid = 0;
  // Round 372: nor is a walk's "Δ" line, said before the page's own ("[1917/1938]" with 1,500 pages written).
  const say = (line: string, page = !line.startsWith('    ')) => {
    report.push(line);
    if (page) pagesSaid++;
    console.log(`[${pagesSaid}/${jobs.length}] ${line}`);
  };
  // The log is the record (round eighty-six, final review S1): with the download's photographs (`mediaFromFiles`), a
  // re-derivation reads GBIF's photographs again from its multimedia file, and carries only the others.
  const carriedPhotos = mediaFromFiles ? "photos other than GBIF's (GBIF's read again from the download's multimedia file)" : 'photos';
  console.log(`Building ${jobs.length} species${quick ? ' (quick)' : ''}${offline ? ` (offline: re-deriving range, records, marker and climate from the files and the grid; the name block, ${carriedPhotos} and summary carried from the previous build, and no papers (literature is off); no upstream asked except occurrences for species the download left to the API path)` : rederive ? ` (re-deriving range, records, centre and climate; ${carriedPhotos} and summary carried from the previous build, and no papers)` : skip.length ? ` (skipping ${skip.join(', ')})` : ''}…`);
  // Existing dossiers by name, so a clean one is kept rather than rebuilt (unless --force).
  const onDisk = fixtures ? [] : scanDossiers();
  // By GBIF key (round seventy-eight): the build asks, and judges GBIF's and iNaturalist's answers, by GBIF key.
  const existing = new Map<string, number>(onDisk.flatMap((e) => (e.gbif != null ? [[e.name.toLowerCase(), e.gbif] as [string, number]] : [])));
  const reference = referenceOf(onDisk.flatMap((e) => (e.gbif != null ? [{ key: e.gbif, name: e.name, family: e.family }] : [])));
  // The names of the pages without a GBIF key (round seventy-nine), on disk and to be built: held by the reference too, so
  // no other page takes an iNaturalist taxon of their name, nor they one of another's.
  const kewHeld = new Set([...onDisk.filter((e) => e.gbif == null).map((e) => e.name.toLowerCase()), ...[...kewWanted.values()].map((n) => canonicalOfKew(n).toLowerCase())]);
  const heldFor = (j: { key?: number; kew?: string; name: string }) => {
    const self = canonicalOfKew(j.name).toLowerCase();
    const gbifHeld = heldElsewhereIn(existing, j.key ?? existing.get(j.name.toLowerCase()));
    return (n: string) => gbifHeld(n) || (kewHeld.has(n.toLowerCase()) && (!j.kew || n.toLowerCase() !== self));
  };
  // The reference's names, so a slip in a Commons title is read as the Worker reads it (round seventy, a need of C; C1).
  const held = onDisk.length ? heldNamesOf(onDisk) : null;
  // The reference's genera, so a Wikidata name that is a genus alone is refused for a page without a GBIF key (round eighty).
  const kewGenera = generaOf([...onDisk.map((e) => e.name), ...[...kewWanted.values()].map((n) => canonicalOfKew(n))]);
  // The previous build of each species, read once a species, and the index's names: what its build is given (round sixty-nine; triage-68 M5, M6).
  const prevOf = (key?: number) => (key ? readPrev(key) : null);
  if (onDisk.length) console.log(`  ${onDisk.length} dossiers already on disk${force ? ' (rebuilding all)' : ' (clean ones kept)'}`);
  let built = 0, keptN = 0;
  // Round eighty (agent I): the pages this build left without an iNaturalist taxon, for the fill to ask by name; said at the end.
  let inatLeft = 0;
  const thisRun = new Map<PageId, IndexEntry>();
  const pendingDrops: PendingDrop[] = [];
  // The pages this offline run left with a range source not asked, carried or not (round eighty-seven; the review's S3):
  // counted for the end's line, which points to --list-offline (the list itself is read from the dossiers on disk).
  let offlineLeft = 0;
  // Round 382: the pages whose range, records and climate this build did not read again, and those it held (`uneven.ts`).
  const notReadAgain: NotReadAgain[] = [], heldPages: NotReadAgain[] = [], letPages: NotReadAgain[] = [], ownRead = { sample: 0, native: 0, all: 0 };
  // What the institution rule left out across this build, and the climate beside the build before (round seventy-nine, Q).
  const instEffect = new InstitutionEffect();
  // A species kept clean is not built, so the batches are not asked for it.
  const kept = (j: (typeof jobs)[number]) => { if (force) return false; if (j.kew) return !needsKewRebuild(j.kew); const k = j.key ?? existing.get(j.name.toLowerCase()); return !!k && !needsRebuild(k); };
  // The dry run (round eighty-six): round eighty-five's policy, on the shapes file it names (`--shapes-before`, round
  // eighty-five's file as git gives it) or on this one, tests every record beside this rule; each page's two reasons are
  // counted (`rangeAudit`), and its dossier compared with the one on disk. Nothing is written.
  const shapesBefore = (() => { const i = args.indexOf('--shapes-before'); return i >= 0 ? args[i + 1] : undefined; })();
  if (dryRun && shapesBefore && !existsSync(shapesBefore)) { console.error(`--shapes-before ${shapesBefore}: no such file`); process.exit(2); }
  // Round eighty-seven: the policy before is the one live (round eighty-six's, `POLICY_BEFORE`), on this shapes file, which
  // round eighty-seven did not change; `--shapes-before` still names another file.
  const policyBefore = (() => { const i = args.indexOf('--policy-before'); return i >= 0 ? POLICIES[args[i + 1]] : POLICY_BEFORE; })();
  if (dryRun && !policyBefore) { console.error(`--policy-before: one of ${Object.keys(POLICIES).join(', ')}`); process.exit(2); }
  // The walk reports its changes as the dry run does (round eighty-eight, 2): offline, with the shapes, by the rule before.
  const walkReport = !dryRun && offline && !!walkSince && args.includes('--walk');
  const beforeRegions = ((dryRun && !derivedFill) || walkReport) && regions ? regionTester(shapesBefore ? (JSON.parse(readFileSync(shapesBefore, 'utf8')) as ShapesFile) : (JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile), policyBefore) : undefined;
  // Round 277's trial file is removed when a dry run starts (the reviewer, 15 December: it was only ever appended to), and
  // written only where a page's ecoregions are derived, so a run with no grid leaves none (r86r: a dry run writes nothing
  // but its own lists). A dry run sends nothing: --offline-ask is refused with it, above.
  if (dryRun && !derivedFill) rmSync('dry-run-ecoregions.jsonl', { force: true });
  if (notesFile) console.log(`  notes: ${notesFile.out.size} records whose notes say the plant was planted or tended left out (word list ${notesFile.list}; ${notesPath}, sha256 ${notesFile.sha256})`);
  if (ecoFill) console.log(`  --fill ecoregions: each page derived as the dry run derives it (nothing sent, no cache written); its tally (${climateEcoMap}) written only where the derived climate's cells, records and typical cell are the page's`);
  const ecoCounts = ecoFillCounts();
  const notesCounts = notesFillCounts();
  const placesCounts = placesFillCounts();
  let placesWritten = 0;
  if (placesFill && args.includes('--count')) writeFileSync(PLACES_LIST, '');
  // Round 301: the maps' readers, from bulk\data1 (or --ground <dir>); the records with rounded coordinates, from round
  // 300's file. Without that file the rock maps are not read (their pages are "not asked" for them): the soil, read at the
  // cells, needs no record's own point.
  let ground: GroundRun | null = null;
  if (groundFill) {
    const data1 = (() => { const i = args.indexOf('--ground'); return i >= 0 ? args[i + 1] : `${bulkDir}/data1`; })();
    const roundedFile = (() => { const i = args.indexOf('--rounded'); return i >= 0 ? args[i + 1] : undefined; })();
    const tally = (() => { const i = args.indexOf('--tally'); return i >= 0 ? args[i + 1] : 'ground-tally.jsonl'; })();
    // Source 19 is read only within its cover, from the file --ultramafic-cover names (scripts/ground/ultramafic-cover.txt):
    // the regions its README says were compiled. Without it, source 19 is not read and says so.
    const coverFile = (() => { const i = args.indexOf('--ultramafic-cover'); return i >= 0 ? args[i + 1] : undefined; })();
    if (coverFile && !regions) { console.error(`--ultramafic-cover needs the regions' shapes (${SHAPES_FILE})`); process.exit(2); }
    const cover = coverFile ? loadCover(coverFile) : null;
    if (cover) console.log(`  --fill ground: source 19's cover, ${cover.size} regions (${coverFile})`);
    const found = groundReaders(data1, cover && regions ? { ultramaficCover: coverTest(cover, regions) } : {});
    const roundedFiles = roundedFile?.split(',').map((f) => f.trim()).filter(Boolean) ?? [];
    // Step 2: the table of withheld wordings (--withheld-table <file>, the reviewer's reply 13): a second tally a page by it.
    const tableFile = (() => { const i = args.indexOf('--withheld-table'); return i >= 0 ? args[i + 1] : undefined; })();
    const table = tableFile ? loadWithheldTable(tableFile) : null;
    if (table) console.log(`  --fill ground: the table of withheld wordings, ${table.rounded.length} patterns rounded, ${table.notPlace.length} not the place (${tableFile}): a second tally a page by it, the one drawn`);
    const t0 = Date.now();
    const rounded = roundedFiles.length ? loadRounded(roundedFiles, { table }) : null;
    if (rounded) console.log(`  --fill ground: round 300's files read in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const readers = rounded ? found.readers : found.readers.filter((r) => r.id === 'soil-temperature');
    if (!readers.length) { console.error(`--fill ground: no map read from ${data1} (${found.missing.join('; ')})`); process.exit(2); }
    for (const r of readers) console.log(`  --fill ground: ${r.id}, ${r.label}`);
    for (const m of found.missing) console.log(`  --fill ground: not read (no prepared file): ${m}`);
    if (!rounded) console.log('  --fill ground: no --rounded file, so the rock maps are not read: their pages are not asked');
    else console.log(`  --fill ground: ${rounded.size.toLocaleString('en-GB')} records with rounded or withheld coordinates (${roundedFile}), left out of the rock maps`);
    ground = groundRun({ readers, rounded, tally, day: new Date().toISOString().slice(0, 10), table });
    console.log(`  --fill ground: each page derived as the dry run derives it (nothing sent, no page written); its line written to ${tally} only where the derived climate's cells, records and typical cell are the page's`);
  }
  if (dryRun && !derivedFill) console.log(`  dry run: nothing is written; each record is tested by rule ${RANGE_RULE} and by rule ${policyBefore.rule}${policyBefore === POLICY_BEFORE ? ', the one live,' : ''} on ${shapesBefore ? `${shapesBefore} (shapes rule ${beforeRegions?.rule ?? 'none'})` : `this shapes file${policyBefore === POLICY_BEFORE ? " (the shapes are the same; only how a record's stated state is read differs: its ISO 3166-2 code and old provinces' names)" : ''}`}`);
  const dryTotals = new DryRunTotals();
  const dryLines: string[] = [];
  // The figures worked out from each page's climate, counted (round eighty-seven, derived agent: hardiness, Köppen).
  // The stated-wild typical cell is out (the review of stage 2, S4).
  const figuresTally = new FiguresTally();
  let pageTally: RangeTally = new Map();
  // Round eighty-eight (the speed round, 4): the pages of an offline build are derived ahead, up to `inFlight` at once, so a
  // page waiting on GBIF's occurrence search (a species the download left to the API path) or on NASA POWER no longer holds
  // up every page after it. Only the derivation runs ahead: what follows it (the page on disk read, the tallies, the file
  // written, the log's line) is done in the jobs' order, one page at a time, as before. An online build asks Wikidata and
  // Commons, whose lag one page's answer decides for the next (`lag`), so it derives one page at a time.
  const inFlight = pagesInFlight();
  if (inFlight > 1) console.log(`  ${inFlight} pages derived at once (offline; --pages sets another number, --pages 1 one at a time)`);
  // The second rule's species (round 353): the page's line, and the iNaturalist taxon the rule counted, which the page takes.
  const secondPages: ReturnType<typeof secondRulePages> = fixtures || !existsSync(ADDED_FILE) ? new Map() : secondRulePages(readFileSync(ADDED_FILE, 'utf8'));
  const secondOf = (id: string) => secondPages.get(id);
  const listedInat = (id: string) => { const s = secondOf(id); return s ? { inatListed: s.inat } : {}; };
  const derive = async (j: (typeof jobs)[number]) => {
    // Each page's range audit counts into its own tally (the dry run), so a page derived ahead counts only its own records.
    const tally: RangeTally = new Map();
    const t0 = Date.now();
    // CULTIFOLIO_TRACE_PAGES (round eighty-eight): each derivation's start and end on stderr, for the test that pages overlap.
    const trace = process.env.CULTIFOLIO_TRACE_PAGES ? (w: string) => process.stderr.write(`trace ${w} ${j.name}\n`) : null;
    trace?.('begin');
    const rangeAudit = beforeRegions ? { regions: beforeRegions, tally: tallyInto(tally) } : undefined;
    let r;
    // Round 349's fill: the same page derived without the notes file, where the file takes a record from it.
    let without: Awaited<ReturnType<typeof buildDossier>> | undefined;
    try {
        const prevTaxon = offline && j.key ? readPrev(j.key) : null;
        if (j.kew) {
          // Round seventy-nine: from Kew's file, by its plant_name_id (`build-kew.ts`); GBIF's records are not asked.
          // Round seventy-nine (the owner's decision on K's offer): the records under the keys Kew's synonymy gives it.
          const kew = j.kew;
          const viaKew = (notes?: NotesFile) => buildKewDossier(kewSpecies.get(kew)!, { ...(notes ? { notes } : {}), ...(ground ? { ground: ground.sink } : {}), keepSpot: spotAfresh ? undefined : keptSpotOf(readKewPrev(`k${j.kew}` as PageId)), fetcher: j.fetcher, builtBy: 'node', quick, skip, held, sharedBefore: sharedOf(readKewPrev(`k${j.kew}` as PageId)), heldElsewhere: heldFor(j), kewInfra, extraKeys: kewExtra.get(`k${j.kew}`), noKey: kewNoKey.has(`k${j.kew}`) ? { line: kewNoKey.get(`k${j.kew}`)!, pageOf: idOfGbif } : undefined, climate, places, regions, defaults, genera: kewGenera, kewSameType: kewSameTypeOf?.(kew), ...listedInat(`k${kew}`), ...(rangeAudit ? { rangeAudit } : {}) });
          r = await viaKew(notesFile);
          // Round 349's fill: a page the rule takes a record from is derived again without it, to be checked against the page on disk.
          if (notesFill && r.ok && notesLeftOut(r.dossier.upstream['gbif.occurrences']?.detail)) without = await viaKew();
        } else if (offline && !prevTaxon) {
          return { r: undefined, without: undefined, tally, ms: Date.now() - t0, note: `✗ ${j.name}: no previous dossier to carry the name from; build it online first` };
        } else {
          const viaGbif = (notes?: NotesFile) => buildDossier(j.key ?? j.name, {
          ...(notes ? { notes } : {}),
          ...(ground ? { ground: ground.sink } : {}),
          keepSpot: spotAfresh ? undefined : keptSpotOf(prevOf(j.key)),
          fetcher: j.fetcher,
          builtBy: 'node',
          quick,
          climate,
          skip,
          mediaFirst: mediaFromFiles,
          taxon: prevTaxon ? { key: prevTaxon.ids.gbif ?? j.key!, name: prevTaxon.name, accepted: prevTaxon.upstream?.['gbif.accepted'], species: prevTaxon.upstream?.['gbif.species'], synonyms: prevTaxon.upstream?.['gbif.synonyms'], builtOn: prevTaxon.built, ...(prevTaxon.upstream?.['wikidata.names'] ? { wdNames: prevTaxon.upstream['wikidata.names'] } : {}), ...(prevTaxon.upstream?.['gbif.vernacular'] ? { vernacular: prevTaxon.upstream['gbif.vernacular'] } : {}) } : undefined,
          // Kept when Wikidata does not answer, with the day they were read (round sixty-eight; round sixty-nine, triage-68 M5).
          ...prevIdsFor(prevOf(j.key)),
          heldElsewhere: heldFor(j),
          // The reference's species, so an iNaturalist taxon GBIF holds as another of them is not taken (round seventy; triage-69 B5).
          reference,
          held,
          // The photographs the last --index marked shared on the page (round eighty-seven): not counted towards Commons' twelve.
          sharedBefore: sharedOf(prevOf(j.key)),
          kewInfra,
          // The other GBIF keys of this page (round seventy-three); the builder reads only those listed for the key it builds.
          extraKeys: extraKeys.get(j.key ?? existing.get(j.name.toLowerCase()) ?? -1),
          // The records another page reads by Kew's synonymy (round eighty-six, D6; only with --infra-keys).
          givenAway: givenAwayOf.get(j.key ?? existing.get(j.name.toLowerCase()) ?? -1),
          // Kew's name, where it heads the page on disk (round eighty-five, decision 6; D3): the name-filing sources are asked by it first.
          kewHeading: kewHeadingOf(prevOf(j.key)),
          // The page's id (round seventy-eight): the page on disk under the GBIF key the build ends on keeps its id; a new
          // page is `g<key>` until `--index` gives it the id by the rule.
          pageIdOf: idOfGbif,
          // The botanic gardens, herbaria and zoos (round seventy-nine, Q).
          places,
          regions,
          ...(rangeAudit ? { rangeAudit } : {}),
          defaults,
          // A page of the list with a Kew id is matched on Wikidata by its identifiers alone (round eighty, A).
          kewEntryOf: entryOfKey,
          // And, failing those, by Kew's identifiers for the names Kew holds with its entry's type (round eighty-five, H).
          kewSameType: kewSameTypeOf,
          ...(j.key != null ? listedInat(`g${j.key}`) : {})
        });
          r = await viaGbif(notesFile);
          if (notesFill && r.ok && notesLeftOut(r.dossier.upstream['gbif.occurrences']?.detail)) without = await viaGbif();
        }
    } catch (e) {
      const issues = (e as { issues?: Array<{ path?: Array<{ key: unknown }>; message: string }> }).issues;
      const where = issues?.map((i) => (i.path ?? []).map((p) => String(p.key)).join('.') + ': ' + i.message).join('; ');
      return { r: undefined, without: undefined, tally, ms: Date.now() - t0, note: `✗ ${j.name}: build crashed — ${where ?? (e instanceof Error ? e.message : String(e))}` };
    }
    trace?.('end');
    // The page's own time, from its derivation's start to its end (with pages derived at once, not the wait for its turn).
    return { r, without, tally, ms: Date.now() - t0, note: undefined as string | undefined };
  };
  const ahead = new Map<number, ReturnType<typeof derive> | null>();
  let started = 0;
  const startTo = async (upto: number) => {
    while (started < jobs.length && started <= upto) {
      const jj = started++;
      // The next chunk's batches, asked when the chunk is reached (`batch.ts`; round seventy-eight), for the species to be built.
      if (batch && jj % BATCH_CHUNK === 0) await batch.prefetch(jobs.slice(jj, jj + BATCH_CHUNK).filter((x) => !kept(x)).map((x) => ({ key: x.key, name: x.name, ...(x.kew ? { kew: { ipni: kewSpecies.get(x.kew)?.ipni, powo: kewSpecies.get(x.kew)?.powo } } : {}) })));
      ahead.set(jj, kept(jobs[jj]) ? null : derive(jobs[jj]));
    }
  };
  for (const [ji, j] of jobs.entries()) {
    await startTo(ji + inFlight - 1);
    const pending = ahead.get(ji);
    ahead.delete(ji);
    if (!pending) {
      pageTally = new Map();
      say(`· ${j.name}: kept (clean)`);
      keptN++;
      continue;
    }
    const got = await pending;
    pageTally = got.tally;
    if (got.note) {
      say(got.note);
      continue;
    }
    const r = got.r!;
    if (!r.ok) {
      say(`✗ ${j.name}: ${r.reason}${r.detail ? ' (' + r.detail + ')' : ''}`);
      continue;
    }
    const d = r.dossier;
    // Every photograph this build was answered with was read today (round eighty-five, the owner's decision 7); an offline
    // build read none but the download's, which `stampNew` stamps below as any photograph the page did not hold.
    if (!offline) d.photos = stampRead(d.photos, today());
    lag.after(d.upstream.wikidata);
    if (lag.run === 10) console.log('  Wikidata lagged for ten species in a row: not waiting for it again until it answers; the previous identifiers are kept meanwhile');
    // The names step's mark, kept by every build: a build that asked GBIF for the names writes it, as the step does, and
    // an offline re-derivation that carried the name block carries the mark it had. A rederive dropped it, and the
    // formats page's "truncated" was no longer true, and the next `--names` asked again for every species (round
    // sixty-two; the verification review's search 17).
    const vu = d.upstream['gbif.vernacular'];
    if (vu) d.upstream['gbif.vernacular'] = { ...vu, detail: vernacularMark(vu, offline ? { detail: j.key ? readPrev(j.key)?.upstream?.['gbif.vernacular']?.detail : undefined } : null) };
    const path = `${outDir}/${dossierPath(d.key)}`;
    // A source that refused this time does not erase what it gave us last time: carry the previous
    // build's section forward and say so in the upstream record.
    // The previous build of this species: this version's file, or the last version's when the corpus is being carried
    // across a schema bump (photographs, summary, identifiers and literature keep their shape; the derivation does not).
    const legacyPath = d.ids.gbif != null ? `${outDir}/s/v${DOSSIER_V - 1}/${d.ids.gbif}.json` : null;
    const prevPath = existsSync(path) ? path : legacyPath && existsSync(legacyPath) ? legacyPath : null;
    // Round 382: a reading that weighs some regions far more than others is not written (a fill writes no climate, and goes on).
    const heldFor = (why: string | undefined): boolean => {
      if (!why || derivedFill) return false;
      const p = { name: d.name.scientific, key: String(d.key), why };
      if (through.has(p.key)) { const had = letPages.find((x) => x.key === p.key); if (had) had.why += `; ${why}`; else letPages.push(p); say(throughSaid(p)); return false; }
      heldPages.push(p);
      say(heldSaid(p));
      return true;
    };
    if (heldFor(r.uneven)) continue;
    let notAgain = '';
    let prevFile: typeof d | null = null;
    if (prevPath) {
      const prev = JSON.parse(readFileSync(prevPath, 'utf8')) as typeof d;
      prevFile = prev;
      // copy() returns whether anything was carried; the upstream record says "carried" only then.
      const carry = (src: string, copy: () => boolean) => {
        const now = d.upstream[src]?.status, before = prev.upstream?.[src]?.status;
        // Skipped this build (a --skip source) counts the same as refused: what the last build had is kept.
        if ((now === 'refused' || now === 'error' || now === 'skipped') && (before === 'ok' || before === 'none') && copy()) {
          // A set of iNaturalist's photographs keeps its record whole, the build that kept it said after it (round
          // eighty-one, review B3: it stays settled, with the day it was filled and the mark of Kew's file).
          if (keepsInatSet(src, prev.upstream[src])) { d.upstream[src] = keptInatSetRow(prev.upstream[src], d.upstream[src].detail ?? now, today()); return; }
          // A row already carried keeps the build that asked (round thirty-five, R1-10), and, since round eighty-seven, what
          // that build said: a re-derivation's row reads as every other row it carries ("…(rederive); that build: …", as the
          // Wikidata row does), and a build that was refused says both builds' words (`carriedDetail`). A summary's proof,
          // a range's source and the download a set was read from were lost here before.
          d.upstream[src] = { ...prev.upstream[src], detail: rederive ? carriedRow(prev.upstream[src], prev.built) : carriedDetail(prev.upstream[src], prev.built, d.upstream[src].detail ?? now ?? 'not asked') };
        }
      };
      // Literature is not carried into a page built now: it says not checked, and why (`LITERATURE_OFF`; round seventy-eight).
      // A carried summary under a title other than the name or an older name is carried only when its record names the
      // proof read for it; one whose proof was not read is not checked, and is not carried (round seventy-one, A5;
      // REVIEW-TRIAGE-70: "the carried one goes with it"). This build's own record of the refusal stands.
      carry('wikipedia', () => {
        const t = prev.summary?.title;
        if (t && !proofByName(t, { name: prev.name.scientific, synonyms: prev.name.synonyms ?? [] }) && !recordedProof(prev.upstream?.wikipedia)) return false;
        d.summary = prev.summary;
        return true;
      });
      // Round eighty (agent I): a build that skips iNaturalist keeps the id the page had, never drops it: 475 pages lost their
      // id to round eighty's build, which left iNaturalist to the fill (`--skip inat`) and took only the id each Wikidata
      // item gave. The previous id stands where this build has none, or the same, or where the previous was checked (its
      // `inat.taxon` row "ok") and the item's is not; its taxon row and both photograph rows (and their photographs, below)
      // are carried with it, so the fill reads the page where it was.
      const inatKept = keptInatId(prev, d, skip.includes('inat') && !rederive);
      // Photographs are carried per source: a refused iNat does not discard this build's Commons photographs, nor the reverse.
      const photoSrc: Record<string, (p: { src: string; captive?: boolean }) => boolean> = {
        'inat.photos.wild': (p) => p.src === 'inat' && !p.captive,
        'inat.photos.cultivated': (p) => p.src === 'inat' && !!p.captive,
        commons: (p) => p.src === 'commons',
        'gbif.media': (p) => p.src === 'gbif'
      };
      for (const [src, is] of Object.entries(photoSrc))
        // Commons not asked because the page shows enough of its own (round ninety-eight) is no failure: nothing carried.
        if (!(src === 'commons' && commonsEnough(d.upstream.commons))) carry(src, () => {
          const theirs = (prev.photos ?? []).filter(is);
          if (!theirs.length || d.photos.some(is)) return false;
          // Never another taxon's: a build that took a different iNaturalist taxon from the last (a follow the rule now
          // refuses: Pinguicula chilensis' 816267) does not carry that taxon's photographs (round seventy; triage-69 B1).
          if (src.startsWith('inat') && d.ids.inat && prev.ids?.inat && d.ids.inat !== prev.ids.inat) return false;
          d.photos = [...d.photos, ...theirs];
          if (src.startsWith('inat') && prev.ids?.inat) {
            d.ids.inat = prev.ids.inat;
            d.links.inat = prev.links.inat;
          }
          return true;
        });
      // The rows the photographs above do not carry (a taxon row, a set answered with none) go with the id kept.
      if (inatKept) carryInatRows(prev, d);
      // The range, the records, the marker and the climate are one derivation and are carried as one snapshot: when the
      // occurrence or distribution source refused this build, the previous build's answer (same dossier version) stands,
      // with every one of those upstream records saying so. Never piecemeal: a range from one build and records from another
      // would be a page no build made.
      // A source this build did not ask (an offline re-derivation) is carried the same way, in a re-derivation too: its
      // range and climate were lost on 44 species, whose pages then said the source had refused (round sixty-seven;
      // triage-66 N4).
      const coreRefused = ['gbif.occurrences', 'wcvp.distribution'].filter((k) => ['refused', 'error'].includes(d.upstream[k]?.status ?? '') || d.upstream[k]?.status === 'skipped');
      // Never the records of another key, nor records for a page with no key to read them under (round eighty-four, D4:
      // Xanthoceras sorbifolium carried the records of GBIF's 9479204, a grass, after it lost that key): `carry-core.ts`.
      const carried = carriesCore(prev, d, rederive);
      const unasked = coreRefused.map((k) => `${k} ${d.upstream[k]?.status}${d.upstream[k]?.detail ? `: ${d.upstream[k]!.detail}` : ''}`).join('; ');
      // A page with no key to read records under was read as far as it can be (`noKeyToAsk`, offline-list.ts).
      if (coreRefused.length && !(d.ids.gbif == null && d.occurrences.unread)) { notReadAgain.push({ name: d.name.scientific, key: String(d.key), why: unasked }); notAgain = keptSaid(unasked, carried); }
      if (carried) {
        d.distribution = prev.distribution;
        d.occurrences = prev.occurrences;
        d.centroid = prev.centroid;
        d.climate = prev.climate;
        // Each row keeps what the build that derived it said (round eighty-seven: the records' download and DOI, the range's
        // source), and says why this build did not derive it (a source not asked offline says so in its own words: rule 2).
        const why = coreRefused.map((c) => `${c} ${d.upstream[c]?.status}${d.upstream[c]?.status === 'skipped' && d.upstream[c]?.detail?.startsWith(NOT_ASKED_OFFLINE) ? ` (${d.upstream[c]!.detail})` : ''}`).join(', ');
        for (const k of ['gbif.occurrences', 'wcvp.distribution', 'climate']) d.upstream[k] = { ...prev.upstream[k], detail: carriedDetail(prev.upstream[k] ?? {}, prev.built, why, `carried from build of ${prev.built?.slice(0, 10) ?? '?'} as one snapshot`) };
      }

      // A re-derivation asked no network extra at all: every one of those sections is the previous build's, and says so.
      if (rederive) {
        // A carried refusal keeps its reason: "carried from build of …; that build: <why it refused>", not a bare "carried".
        // A row carried through several rederives names the build that asked, not the chain of builds that carried it:
        // "carried from build of 2026-09-29 (rederive); that build: carried from build of …" nested nine deep (round thirty-five, R1-10).
        // A chain already in the file is cut to the build that asked and its reason (round thirty-seven, R1-6): `carriedRow`.
        const carried = (u: { detail?: string; at?: string }) => carriedRow(u, prev.built);
        // Photographs carry over; a GBIF set read from the download this build replaces the previous GBIF set, and a
        // download that covers the species and has no observation photographs for it replaces the set with nothing
        // (an older build's herbarium sheets would otherwise stay for good: round thirty-two, 3).
        const fromFiles = mediaFromFiles && ['ok', 'none'].includes(d.upstream['gbif.media']?.status ?? '');
        d.photos = fromFiles ? gbifPhotosFromFile(prev.photos, d.photos, mediaHasInat) : d.upstream['gbif.media']?.status === 'ok' ? mergeGbifPhotos(prev.photos, d.photos.filter((p) => p.src === 'gbif')) : prev.photos;
        // The record says so beside the file's own answer, "none" too: the page then shows photographs the file does not hold.
        const keptInat = fromFiles && !mediaHasInat ? gbifPhotosFromFile(prev.photos, [], false).filter((p) => p.src === 'gbif').length : 0;
        if (keptInat) { const row = d.upstream['gbif.media']; row.detail = `${row.detail ? `${row.detail}; ` : ''}${keptInat} of iNaturalist's photographs, read through GBIF before, kept: this download was asked without iNaturalist's dataset`; }
        // Never the papers (round eighty-seven): literature is off on every path, offline included (`literatureOff`).
        literatureOff(d);
        d.summary = prev.summary;
        d.ids = { ...prev.ids, gbif: d.ids.gbif };
        d.links = { ...prev.links, gbif: d.links.gbif };
        // Never a row of the one derivation, and never "already from the GBIF download" without those photographs
        // (`carryRederivedRows`; round sixty-seven, triage-66 N4: 120 species carried it with none).
        carryRederivedRows(prev, d, carried);
        // Wikidata's names go with their record (round eighty-one, review B1): a page without a GBIF key, built offline,
        // asks no item, so its names would be lost under a record that says they were taken.
        carryWdNames(prev, d);
      }
    }
    // The fills' fields (round eighty-seven, stage 2; `links-carry.ts`): flowering while the taxon is the same, the
    // other registers while the item is, Kew's citation and a hybrid's parents as they were (read again below with --bulk).
    carryLinks(prevFile, d);
    // Round 427: the English names read under an older name, while the page gains none of its own.
    carryOlderNames(prevFile, d);
    // Round 137: the papers the OpenAlex fill wrote, while the name is the one it searched for (a walk would leave none).
    carryTitleLiterature(prevFile, d);
    // Round 283: the fill takes the derived tally alone, onto the page as it is on disk (read again here: what the build
    // carried above may share its parts with `d`), and writes nothing else; a page read from the last version's folder is
    // not this version's page, and is left.
    // Round 301: as round 283's fill, against the page on disk; one line of the tally file, no page written.
    if (ground) {
      const line = ground.take(d.key, prevFile && prevPath === path ? (JSON.parse(readFileSync(path, 'utf8')) as typeof d) : null, d.climate);
      say(`${line.why ? '·' : '✓'} ${d.name.scientific} [${d.key}]: ${line.why ?? 'tallied'}`);
      built++;
      continue;
    }
    // Round 349: as round 283's fill, against the page on disk; the derivation without the notes file came with the job.
    if (notesFill) {
      notesCounts.read++;
      const f = prevFile && prevPath === path ? notesFillOf(JSON.parse(readFileSync(path, 'utf8')) as typeof d, d, got.without?.ok ? got.without.dossier : undefined) : { why: 'not derived' as const };
      notesCounts[f.why]++;
      if ('page' in f && f.page) writeAtomic(path, JSON.stringify(f.page));
      say(`${f.why === 'written' || f.why === 'said' || f.why === 'not checked' || f.why === 'recounted' ? '✓' : '·'} ${d.name.scientific} [${d.key}]: ${f.why}`);
      built++;
      continue;
    }
    if (placesFill) {
      const own = prevFile && prevPath === path ? (JSON.parse(readFileSync(path, 'utf8')) as typeof d) : null;
      const f = own ? placesFillOf(own, d, r.inRange) : { why: 'not derived' as const };
      placesCounts[f.why]++;
      if ('page' in f && f.page) placesWritten++;
      if (args.includes('--count')) { if (own && r.inRange && f.why !== 'records differ') appendFileSync(PLACES_LIST, placesLine(String(d.key), ('page' in f && f.page) || own) + '\n'); }
      else if ('page' in f && f.page) writeAtomic(path, JSON.stringify(f.page));
      say(`· ${d.name.scientific} [${d.key}]: ${f.why}`);
      built++;
      continue;
    }
    if (ecoFill) {
      ecoCounts.read++;
      const f = prevFile && prevPath === path ? ecoregionFillOf(JSON.parse(readFileSync(path, 'utf8')) as typeof d, d.climate) : { why: 'no climate' as const };
      ecoCounts[f.why]++;
      if ('page' in f && f.page) writeAtomic(path, JSON.stringify(f.page));
      say(`${f.why === 'written' ? '✓' : '·'} ${d.name.scientific} [${d.key}]: ${f.why}`);
      built++;
      continue;
    }
    // Round 382 (the reviewer's reply 99): nor one in under three quarters of the grid cells it had, once what was not read is carried.
    if (!fixtures && heldFor(fewerCells(prevFile?.climate, d.climate))) continue;
    // The dry run (round eighty-six): what the rule changes on this page, beside the dossier on disk, and nothing written.
    if (dryRun) {
      deriveFigures(d);
      figuresTally.add(d);
      const c = pageChange(prevFile as unknown as DryPage | null, d as unknown as DryPage, pageTally, !!gridDir);
      dryTotals.add(c);
      const line = changeLine(c);
      if (line) dryLines.push(line);
      say(line ? `Δ ${line.replace('\t', ': ')}` : `· ${d.name.scientific} [${d.key}]: no change`);
      // With the grid, the records and the climate's figures before and after too (round eighty-six; review D's D6: the
      // owner decides San Pedro's records rule on how many records and which figures it changes).
      if (gridDir && line) say(`    ${dryLine(prevFile as never, d as never)}`);
      // Round 277's trial: each page's climate cells by ecoregion, beside the dry run's own files.
      if (d.climate.status === 'ok' && d.climate.ecoregions) appendFileSync('dry-run-ecoregions.jsonl', JSON.stringify({ key: d.key, name: d.name.scientific, cells: d.climate.cells, records: d.climate.records, hemispheres: d.climate.hemispheres ?? null, ...d.climate.ecoregions }) + '\n');
      built++;
      continue;
    }
    // The walk's report (round eighty-eight, 2): the same change, measured at the same point as the dry run measures it,
    // kept before the page is written (a page written and not yet kept would be missing from the report after a stop).
    if (walkReport) {
      deriveFigures(d);
      const c = pageChange(prevFile as unknown as DryPage | null, d as unknown as DryPage, pageTally, !!gridDir);
      // And the habitat's figures (Köppen, hardiness), so the walk's figures are counted over every page of the walk too.
      const f = { ...(d.koppen ? { koppen: { cls: d.koppen.cls } } : {}), ...(d.hardiness ? { hardiness: { usda: d.hardiness.usda, usdaWhy: d.hardiness.usdaWhy } } : {}) };
      appendFileSync(WALK_CHANGES, JSON.stringify({ since: walkSince, key: d.key, c, f }) + '\n');
      const line = changeLine(c);
      if (line) { say(`Δ ${line.replace('\t', ': ')}`, false); if (gridDir) say(`    ${dryLine(prevFile as never, d as never)}`); }
    }
    // The day the page last changed in substance: the previous file's when this build changed nothing it shows, else this
    // build's (round sixty-three; src/lib/dossier/changed.ts), so a refresh that changes nothing does not move the sitemap.
    // What this build lost that the last had: the run fails at its end, so the corpus is read before it is uploaded (round sixty-seven; triage-66 N4).
    // A photograph the page did not hold before was read today; one carried keeps its day (round eighty-five, decision 7).
    d.photos = stampNew(prevFile?.photos, d.photos, today());
    // A former heading (`name.formerly`, which --fill kew-names writes when Kew's entry for the page changes) stays the
    // page's address through every build: the merge, round eighty-five, found the renamed pages' --keys build writing
    // Stapelia hirsuta without "Stapelia hirsuta var. hirsuta", whose old address would then have answered 404.
    const formerly = [...new Set([...(prevFile?.name.formerly ?? []), ...(d.name.formerly ?? [])])].filter((x) => x !== d.name.scientific);
    if (formerly.length) d.name.formerly = formerly;
    // The four sourced facts of round eighty-seven's stage 2 (risk, CITES, chromosomes, WFO's reading of the name) are not
    // the build's: the page keeps what its dossier before held, and the fill after the build (`fillSourcesStep`, with
    // --bulk) reads them again from the files, or keeps them where a file is not there.
    carrySources(prevFile, d);
    // What this build lost, read again on the page as written once Kew's names have been read for it (round eighty-seven;
    // the --keys stop: Delphinium × barlowii's IPNI identifier was said lost before Kew's heading gave it back): only the
    // pages with a loss now are held, with the build before (`dropsAsWritten`, below).
    if (prevFile) { const lost = pendingDropOf(prevFile, d, held, r.uncounted); if (lost) pendingDrops.push(lost); }
    instEffect.add(d, prevFile);
    // Which rule brought the species, where it was the list's second (round 353): the page says so in its record of sources.
    const second = secondOf(d.key);
    if (second) d.listed = second.listed; else delete d.listed;
    // The habitat's hardiness and Köppen class, from the climate this page is written with (round eighty-seven; `habitat-figures.ts`).
    deriveFigures(d);
    figuresTally.add(d);
    // Whether its records fall in few places, by every one of them, and that it stays rounded until it holds enough (rounds 419 and 421).
    markFewPlaces(prevFile, d, notAgain ? undefined : r.inRange);
    d.changed = stampOnBuild(d, prevFile, sha1);
    if (offline && offlineWhy(d, RANGE_RULE)) offlineLeft++;
    if (d.occurrences.part && !notAgain) ownRead[d.occurrences.part]++;
    mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true });
    writeAtomic(path, JSON.stringify(d));
    if (!fixtures && d.ids.gbif != null) diskIds().set(d.ids.gbif, d.key);
    const refusedSrcs = Object.entries(d.upstream)
      .filter(([, u]) => u.status === 'refused' || u.status === 'error')
      .map(([k, u]) => `${k}:${u.status}${u.detail ? ' (' + u.detail + ')' : ''}`);
    // Many records and none inside the stated range: either a cultivated plant, or the range itself is miscoded upstream. Worth a look either way.
    const inRange = d.occurrences.nOpenInRange + d.occurrences.nRestrictedInRange;
    // Every record outside it, one or more, as the page says it (round seventy-two, B10: 49 of 64 such pages never reached the log).
    const disagree = !inRange && d.occurrences.rangeTested && d.occurrences.nOutsideRange ? outsideLog(d.occurrences.nOutsideRange) : '';
    say(`✓ ${d.name.scientific} [${d.key}] ${d.photos.length} photos, ${d.occurrences.nOpenInRange} open/${d.occurrences.nRestrictedInRange} restricted in range, climate ${d.climate.status}${disagree}${refusedSrcs.length ? ' — refused: ' + refusedSrcs.join(', ') : ''}${notAgain} (${got.ms} ms)`);
    thisRun.set(d.key, indexEntry(d, held));
    built++;
    if (skip.includes('inat') && !d.ids.inat) inatLeft++;
    if (upload) execSync(`npx wrangler r2 object put cultifolio/${dossierPath(d.key)} --file="${path}" --content-type=application/json`, { stdio: 'inherit' });
  }
  // Round 283: the fill's line, and what the offline derivation could not read; no index (run --index after, as for any fill).
  if (ground) {
    console.log(`\n${ground.end()}`);
    // The coordinator, 17 December: the fill's memory at its peak (round 300's 20 million records are held as numbers).
    console.log(`  --fill ground: peak memory ${(process.resourceUsage().maxRSS / 1024).toFixed(0)} MB (resident)`);
    if (answerStats) console.log(answerLine(answerStats));
    if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
    sayUnreadable();
    return;
  }
  // Round 349: the fill's line, and no dry-run list (the trial of 20 December wrote an empty dry-run-ranges.txt before this return).
  if (notesFill) {
    console.log(`\n${notesFillLine(notesCounts, notesFile?.sha256 ?? '')}`);
    if (answerStats) console.log(answerLine(answerStats));
    if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
    sayUnreadable();
    return;
  }
  if (placesFill) {
    console.log(`\n${placesFillLine(placesCounts, placesWritten, args.includes('--count'))}`);
    if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
    sayUnreadable();
    return;
  }
  if (ecoFill) {
    console.log(`\n${ecoFillLine(ecoCounts, climateEcoMap ?? '')}`);
    if (answerStats) console.log(answerLine(answerStats));
    if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
    sayUnreadable();
    return;
  }
  // The dry run's end (round eighty-six): the totals, and the pages that change, for the owner to read before the walk.
  if (dryRun) {
    const out = gridDir ? 'dry-run-ranges.txt' : 'dry-run-records.txt';
    writeFileSync(out, dryLines.sort().join('\n') + (dryLines.length ? '\n' : ''));
    console.log(`\nDry run, rule ${RANGE_RULE} against the dossiers on disk (nothing written but ${out}):`);
    for (const l of dryTotals.lines(!!gridDir)) console.log(`  ${l}`);
    if (gridDir) for (const l of figuresTally.lines(true)) console.log(`  ${l}`);
    console.log(`  the ${dryLines.length} pages that change, one a line → ${out}${gridDir ? '' : `; for their climates and typical spots: npm run dossier -- --dry-run --offline --grid climate --bulk bulk --keys ${out}`}`);
    if (answerStats) console.log(answerLine(answerStats));
    if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
    sayUnreadable();
    return;
  }
  // The walk's report (round eighty-eight, 2): every page of this walk, its earlier parts too, as the dry run says it.
  if (walkReport) walkReportLines(!!gridDir);
  // The pages this build wrote, for the summaries' owners below (round eighty-seven), before Kew's names clear the list.
  const builtNow = !fixtures && thisRun.size ? new Set<string>(thisRun.keys()) : null;
  // A build given Kew's files reads Kew's names for what it built, as `--fill kew-names` does (round seventy-two, A); the
  // index then reads those dossiers from disk.
  if (bulkDir && !fixtures && thisRun.size) {
    const built = new Set(thisRun.keys());
    // The names GBIF files under the species' varieties and subspecies first, where the folder holds GBIF's backbone export
    // (round eighty-four, A8), so Kew's names, read next, judge them too (`name.kew.elsewhere`; round eighty-five).
    if (backboneFile()) await fillGbifInfraStep(built, false);
    await fillKewNamesStep(built, false);
    // Then the four sourced facts (round eighty-seven, stage 2), on the names Kew's file has just given the pages.
    await fillSourcesStep(built, false);
    // Where each name was published and a hybrid's parents, from Kew's file (round eighty-seven, stage 2), after Kew's names.
    await fillKewPublishedStep(built);
    thisRun.clear();
  }
  // Round eighty-seven: a summary that is another plant's article, by the rule --check-summaries reads, taken off the pages
  // this build wrote, on their names as Kew's file has just given them (the stage-2 check's six, two of them taken again by
  // an online build that afternoon).
  if (builtNow) summaryOwnersStep(builtNow);
  // Each page under the id the rule gives (round seventy-eight): a new page, or one whose Kew entry this build changed.
  if (!fixtures && built && rekeyDisk()) thisRun.clear();
  // The losses, on each page as it is now written: after Kew's names and the page's id (round eighty-seven).
  if (pendingDrops.length && !fixtures) onDiskIds = null;
  // A page held is read by the owner before any upload, as a loss is.
  const drops = dropsAsWritten(pendingDrops, (p) => readWritten(p.key, p.gbif), held);
  drops.push(...heldPages.map((p) => `${p.name} [${p.key}]: held, not written: ${p.why}`));
  if (fixtures && built) fixtureIds(thisRun);
  // The index is every dossier on disk, this run's entries fresh, then sorted.
  const index: IndexEntry[] = fixtures ? [...thisRun.values()] : scanDossiers(true).map((e) => thisRun.get(e.key) ?? e);
  index.sort((a, b) => a.name.localeCompare(b.name));
  uniqueSlugs(index);
  nameEntries(index);
  const idxDir = fixtures ? outDir : `${outDir}/s/v${DOSSIER_V}`;
  mkdirSync(idxDir, { recursive: true });
  writeAtomic(`${idxDir}/index.json`, JSON.stringify(signEntries(homonymIndex(index)), null, 1)); // with Kew's hybrid signs, as --index writes it (round eighty-one, H), and the names by another author apart (round eighty-two)
  writeFileSync(`${idxDir}/report.txt`, report.join('\n'));
  sayUnreadable();
  console.log(`\n${built} built, ${keptN} kept of ${jobs.length}; index now ${index.length} species → ${idxDir}/ (index.json and report.txt alongside; run --index for the sheets, the products and the manifest before the copy up)`);
  if (inatLeft) console.log(`  ${inatLeft} of the pages built have no iNaturalist taxon: this build left iNaturalist to the daily fill (--skip inat), which asks each by name (their rows say so)`);
  if (kewRowsStats) console.log(`Kew's names: ${kewRowsStats.answered} questions answered from Kew's file, ${kewRowsStats.through} of genera not loaded asked of GBIF's copy`);
  if (batch) console.log(`batched: ${batch.stats.sparql} Wikidata queries, ${batch.stats.entities} item reads and ${batch.stats.extracts} Wikipedia reads held ${batch.stats.held} answers, of which the build read ${batch.stats.served}`);
  if (places && instEffect.records) console.log(instEffect.words(places.size, places.radiusM));
  else if (!places && built) console.log(`  Institution rule not applied: ${INSTITUTIONS} not found, so each page built says its records were not tested`);
  if (bulkStats) console.log(bulkWords(bulkStats));
  if (answerStats) console.log(answerLine(answerStats));
  if (offlineStats) for (const l of offlineWords(offlineStats)) console.log(`  ${l}`);
  if (figuresTally.pages && gridDir) for (const l of figuresTally.lines()) console.log(`  ${l}`);
  // Which taxonomy the build's GBIF occurrence searches named (round eighty-seven; docs/COLXR-87.md 4): the backbone's
  // checklistKey on each, or how many named none or another. Silent when the build sent none (an offline build).
  const taxonomy = gbif.taxonomyLine(gbifTaxonomyAsked());
  if (taxonomy) console.log(taxonomy);
  // The pages this offline run could not derive again (round eighty-seven): a range source not asked, their snapshot carried
  // or none to carry. The list is --list-offline's, from the dossiers on disk (the review's S2: a walk that stopped and was
  // resumed lost its first part's pages when the run wrote it at its end).
  if (offlineLeft) console.log(`  ${offlineLeft} page${offlineLeft === 1 ? '' : 's'} built in this run had a source of the range not asked offline (the rows say which; the range, records and climate of the build before kept where it had them): list every such page on disk with --list-offline (→ ${OFFLINE_LIST}), then build them online with --keys ${OFFLINE_LIST} --grid climate --bulk bulk`);
  if (ownRead.sample || ownRead.native || ownRead.all) console.log(`  the most recorded species: ${ownRead.sample} pages read from one in forty of GBIF's records, ${ownRead.native} from all of them in their native countries${ownRead.all ? `, ${ownRead.all} from all of them` : ''}`);
  for (const l of keptEnd(notReadAgain, heldPages, letPages, through)) console.log(`  ${l}`);
  if (drops.length) {
    writeFileSync('drops.txt', drops.join('\n') + '\n');
    const species = new Set(drops.map((x) => x.replace(/\]:.*$/, ''))).size;
    console.error(`\n${species} species lost what the build before had (photographs, an identifier, the summary or the range lost, a source turned refused, failed or nothing, identifiers kept twice, the count of GBIF's records it read a sample of, or a reading held) → drops.txt. Read it before any upload:\n${drops.slice(0, 20).map((x) => `  ${x}`).join('\n')}${drops.length > 20 ? '\n  …' : ''}`);
    process.exitCode = 1;
  } else if (existsSync('drops.txt')) unlinkSync('drops.txt');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
