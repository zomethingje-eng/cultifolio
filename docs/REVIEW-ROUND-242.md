# Round 242: English names from Wikidata for the pages GBIF gives none (8 December 2026)

Round 240's measure (the second review's 87): of the 1,000 species the growers' list counts most, 30 had no English name
from any source, each with a GBIF key under which GBIF gives none. A page with a GBIF key was never asked Wikidata's
names: `--fill wikidata-names --keyed`, built in round eighty and left off then by the owner's decision, offered again in
round 86 ("the owner's to decide"). Since round 176 the rule refuses the generic nouns, shared names and debris round
eighty's worry was about. Decided here under the owner's standing word to decide design choices on the best
recommendation, with the evidence below; reversible (a fill without the keyed pages, or GBIF giving a page an English
name, takes Wikidata's away).

## The dry run (8 December 2026, round 239's code, nothing written)

`npm run dossier -- --fill wikidata-names --keyed --dry-run` over the corpus as the daily run of 8 December left it:
64,372 pages read, 3,205 without a GBIF key, 31,923 with one and no English name from GBIF; 927 would take English names
from Wikidata (829 of them would show one); 1,600 pages not checked (query.wikidata.org answered 502), to be asked again.

Of the 30 most-grown pages with no English name, 8 would take one: Ixora coccinea "Scarlet jungleflame", Murraya
paniculata "Orange jasmine", Clivia miniata "Bush lily", Chrysanthemum morifolium "Florist's daisy", Fremontodendron
californicum "California flannelbush", Eucalyptus camaldulensis "River redgum", Hippeastrum puniceum "Barbados lily",
and Philodendron bipinnatifidum "Thaumatophyllum", which is not an English name. Most of the other 22 were among the
1,600 not answered (Eriobotrya japonica, the loquat, among them).

Read by hand, the 927: most are Wikidata's English statements as written, many orchids' descriptive names from the
English Wikipedia's articles ("Spotted Cattleya", "Quite Small Phalaenopsis"). They are the item's own English names,
by the rule every page without a key has been read by since round eighty, and are kept (rule 3: matched by rule; the page
says they are Wikidata's). Three kinds are not names:

1. **"Thaumatophyllum"** for Philodendron bipinnatifidum: a genus, the genus of Kew's name Thaumatophyllum
   bipinnatifidum. The rule refused a genus named alone only where the reference holds a species under it.
2. **"Buglosse crÈpue"** for Anchusa crispa, stated as English: French, mis-encoded (an accented capital inside a word).
3. **"False Epidendrum Epidendrum"** for Epidendrum pseudepidendrum: a genus given twice.

## What changed

- `src/lib/dossier/wikidata-names.ts`: refused, each said in the record with why: a genus of one of Kew's names for the
  species (and its older names), named alone ("a genus named alone"); a name with an accented capital after a small
  letter inside a word ("mis-encoded (an accented capital inside a word)"); a name that gives a genus of the reference,
  or its own, twice ("a genus given twice"). Only a genus: an English name may give a word of its own twice ("Never
  never plant"); a plain capital inside a word stays ("McCutcheon's grevillea").
- Over every page that holds names from Wikidata now (321 pages, 409 names), the new rules refuse one: Myrica faya's
  "Faya", the genus of Kew's name Faya fragifera named alone; its next fill takes it away and says why.
- `scripts/corpus-plan-daily.txt`: `daily dossier --fill wikidata-names --keyed` after the registers fill (`--fill elsewhere`), so the day's
  new pages and those not answered are asked each day; one not answered carries on in the next run and does not hold
  the upload.
- /about/how: the refused names, and the keyed pages' names from Wikidata since 8 December 2026 (it said "Pages with a
  GBIF key take no names from Wikidata").
- /changes: round 242's entry.

## Round 240's dandelion, rebuilt

The one-off plan bulk/r240/corpus-plan-r240.txt rebuilt k2916959 on round 240's code on 8 December 2026 (03:03 to 03:07
UTC after the backup). GBIF's names under 5394163 were read ("Common Dandelion", "Dandelion", "Blowball", "Lion's Tooth"
and the others). Two things were wrong, and nothing was uploaded:

- Wikidata's query service timed out, so the page would lose its item (Q21379795) and its Wikidata names turned "not
  checked". The build's own guard stopped the plan (drops.txt). The page is built again once Wikidata answers.
- Its names record said only "names fetched 2026-12-08": the build's names mark (`vernacularMark`, scripts/names-step.ts,
  round sixty-two) wrote over the words `handNames` gives. Round 240's test read `handNames` and the Kew builder, not the
  build script's last step. The mark now keeps the hand key's words after it (`HAND_KEY_WORDS`); a GBIF page's record
  is as before.

## Tests

- r242a (new): the three refused with why, and "McCutcheon's grevillea", "Great Barrier Island kānuka", "Oʻahu
  soapberry", "Fire on the mountain", "Kiss-me-quick", "Mrs. Sander's Dendrobium" and "Never never plant" kept. FAILED
  on 4d9705d, 3 of 4 (each taken).
- r242a 4: the names mark keeps the hand key's words; a GBIF page's record is as before (FAILED on 4d9705d: no
  `HAND_KEY_WORDS`, and the mark wrote over the words).
- r110b: the daily plan's steps, the names fill one of the day's fills.
- r80n, r86s, r110b, r242a, the about tests and corpus-step's: 34 files, 367 passed, 2 skipped.

## The gate

The first run (8 December, beside the dandelion's build, which reads the 62 GB download): unit tests 825 files passed;
in the browser suite's first files, r64f 7 in WebKit failed and passed on its retry, so the strict run failed: the
service worker still "installing" after 65 s (`{"controller":false,"installing":"installing"}`), its install copying the
site's files while the build read the download from the same disk. A first sighting (docs/GATE-FAILURES.md, LOAD).

## Corpus

After the deploy: the dry run again on this round's code (the 1,600 asked again), then the fill, the index, the upload
and the live check; from the next day the daily plan carries it.

## The corpus step (8 December 2026, bulk/r240/corpus-plan-r240b.txt, not committed)

Round 242 deployed (main 0867287, live check 26 of 26; its gate b 3,080, every test first time in every engine). Then:

- k2916959 built again (15 min): Wikidata's item Q21379795 kept, `gbif.vernacular` "names fetched 2026-12-08; 180 read
  under GBIF's key 5394163 (Taraxacum officinale Weber ex F.H.Wigg.), which the hand list gives this page", 15 English
  names, 235 open records in range, a climate; 0 photographs, as before. No drops.
- The dry run on this round's code: 967 pages would take names (873 shown); the four refused as meant (thaumatophyllum,
  Faya, Buglosse crÈpue, False Epidendrum Epidendrum), and with them "Cactus" on five cacti (Kew's Linnaean names under
  Cactus) and "monadenium" for Euphorbia lugardiae; 1,000 not checked (timeouts). The 32 other pages that took names in
  the first run and not here were all among those not answered. 82 more read by hand; "Bromeliad" on six Vriesea and
  "Bamboo" are one-word names other species of their genus share, which the index does not let head a page.
- The fill: 999 pages given English names from Wikidata (904 now show one), 33,641 whose item holds none the rule takes,
  488 with no item taken, 34,699 dossiers written (the record of each page asked); the index (corpus 23fe7d121db04719),
  the photographs, the upload, the live check, the announce.
- Live after it: "dandelion" and "common dandelion" give Taraxacum sect. Taraxacum first, headed "Common dandelion";
  "river redgum" Eucalyptus camaldulensis; "bush lily" Clivia miniata; Camellia sasanqua headed "Sasanqua camellia".
  "loquat" gives Eriobotrya japonica first, still with no English name: its item was among the 1,000 not answered, and
  the daily plan's fill asks it again.

