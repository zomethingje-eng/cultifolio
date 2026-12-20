# Round 308: the names rule, and names holding "Hottentot" set back

20 December 2026. The owner's decision of 17 December (D43) with the reviewer's replies 12, 17, 20, 22 and 25: a
common name that holds a word on one short list of slurs is neither shown nor searched, from any source and in any
language; and, by the owner's ruling on reply 25, a name holding "Hottentot" never leads a page, on every page, now
and later, and stays among the page's names, in its data and in the search.

**What goes live is the corpus run's to finish.** The round is code, the hand list and the About pages' words. The
page files lose their rows at `--fill names-rule`, and the search and the lists at the index step after it (index,
img, upload). The second guard keeps every English name the rule holds out of the index and off the species page from
the deploy on, but a page's names in other languages and Wikidata's names leave the page files only with the fill.
The deploy and the corpus run's upload belong together, as round 298's did.

## What a reader sees

- On 28 pages an English name holding a listed word leaves the names shown and the search (the table below). No page
  leads with one today: round 312 set back the two that did ("Kaffir Fig" on *Carpobrotus edulis*, "Kaffir boxthorn"
  on *Lycium afrum*), and the rule keeps them out for good.
- 4 pages lead with another English name: the four of 17 December whose first name holds "Hottentot".
  *Helichrysum crispum* leads with "Woolly Everlasting", *Moraea fugax* with "Sweet Moraea", *Helichrysum nudifolium*
  with "Icholocholo" and *Protea lacticolor* with "Baby Sugarbush". The "Hottentot" names stay in the page's data
  and in the search; under the heading one is shown fourth, behind "more", where the page has three other names or
  more, and not at all where it has fewer (round 314's rule; see round 308b below).
- On 56 pages, names in other languages (Afrikaans, Dutch, French, German and seven more) leave the page's own file
  and its record of names. The record of the source that gave them says how many were left out, never which.
- /about/data, /about/how, /about/formats and /about/corrections say the two rules (the words are in the reviewer's
  file of this round, and r308c holds them as drawn). The reviewer's reply 58 added one sentence to /about/data's
  paragraph, so that it and /about/corrections agree: "One more word, on the corrections page, only keeps a name from
  leading a page."

| *Page* | English rows | other rows | index: `commons` | index: `spellings` |
|---|---|---|---|---|
| Acokanthera oppositifolia | 1 | 0 | 1 | 0 |
| Athrixia phylicoides | 1 | 1 | 1 | 0 |
| Baccharis sergiloides | 2 | 1 | 2 | 0 |
| Boophone disticha | 1 | 0 | 1 | 0 |
| Carpobrotus edulis | 1 | 0 | 1 | 0 |
| Caulophyllum thalictroides | 2 | 0 | 1 | 1 |
| Ceanothus prostratus | 1 | 1 | 1 | 0 |
| Cenchrus americanus | 1 | 1 | 1 | 0 |
| Citrus hystrix | 2 | 8 | 1 | 0 |
| Coleus esculentus | 2 | 1 | 1 | 0 |
| Conopholis americana | 2 | 1 | 1 | 1 |
| Erythrina afra | 2 | 0 | 2 | 0 |
| Erythrina humeana | 2 | 1 | 2 | 0 |
| Hesperantha coccinea | 1 | 3 | 1 | 0 |
| Lycium afrum | 1 | 0 | 1 | 0 |
| Lycium tetrandrum | 1 | 0 | 1 | 0 |
| Lycium torreyi | 1 | 0 | 1 | 0 |
| Millettia grandis | 1 | 1 | 1 | 0 |
| Mitchella repens | 2 | 0 | 1 | 0 |
| Packera aurea | 4 | 0 | 2 | 0 |
| Pelargonium peltatum | 1 | 0 | 1 | 0 |
| Perideridia gairdneri | 1 | 0 | 0 | 1 |
| Rhoicissus rhomboidea | 1 | 0 | 1 | 0 |
| Rhus aromatica | 2 | 0 | 1 | 0 |
| Ribes cereum | 1 | 0 | 1 | 0 |
| Scadoxus puniceus | 1 | 1 | 1 | 0 |
| Strychnos cocculoides | 1 | 0 | 1 | 0 |
| Strychnos spinosa | 1 | 0 | 1 | 0 |

The other 28 pages hold such a row only in another language or none, and the index holds none of them: *Aloe
rupestris*, *Brabejum stellatifolium*, *Burkea africana*, *Calodendrum capense*, *Castilleja integra*, *Cenchrus
geniculatus*, *Citrullus amarus*, *Clivia nobilis*, *Conopholis alpina*, *Cyrtanthus helictus*, *Cyrtanthus
macowanii*, *Dietes grandiflora*, *Encephalartos altensteinii*, *E. lehmannii*, *E. paucidentatus*, *Enterolobium cyclocarpum*, *Eragrostis curvula*, *Erythrina
latissima*, *Grewia flava*, *Hydrophyllum occidentale*, *Mitriostigma axillare*, *Neorautanenia mitis*, *Pachypodium
bispinosum*, *Perideridia oregana*, *Phygelius capensis*, *Pollichia campestris*, *Sorghum bicolor*, *Thesium utile*.

## The two rules

**The names rule** (`src/lib/core/names-rule.ts`, one list and one function, `slurName`). The "kaffir" spellings
anywhere in a name (kafir, kaffir, kaffer, kaffre and their doubled forms, since Afrikaans compounds hold them
inside); "cafre", "caffre" and "caffer", each as a whole word or its plural; "squaw" at the start of a word; both forms
of the word beginning with "n", anywhere. Any case; accents are not folded, so German "Käfer" is not the word. It reads
common names only: "Erythrina caffra" and "Dovyalis caffra" are scientific names and no reader asks it of them.

"caffre" and "caffer" are whole words here, not anywhere as the plan's first draft had them: the re-scan of 20
December found them inside surnames among the corpus's authors and photographers (Caffrey, McCafferty), and as
epithets ("Citrullus caffer"). No common name in the corpus holds either, so the counts are the same.

Where it is asked:

1. The builder, as it gathers a page's names. `leaveOutNames` (`src/lib/dossier/names-left-out.ts`) takes every row
   holding a listed word out of `name.vernacular`, in every language or none, after GBIF's names and Wikidata's are
   in; `wikidataNames` leaves such a name out before any other reason, so it is never listed among the names refused.
   The count goes to the record of the source: `gbif.vernacular` for GBIF's rows, `wikidata.names` for Wikidata's,
   as "N names left out by the site's rule on slur words". The names step (`vernacularMark`, `refetchNames`) and a
   build that carries the names keep the count.
2. `--fill names-rule`, once, over the page files already built (below).
3. The second guard, wherever English names are picked: `englishNames` (the index's `common` and `commons`, and the
   species page's names), `pooledSpellings` (the index's `spellings`), the Wikipedia heading and the preferred name
   in the article's lead. A comma list loses only the part that holds the word.
4. GRIN's names (round 298): `grinAdds` counts the rule's names apart ("left out: N by the names rule, ..."), and
   `grinExcluded` answers for them. The five names the owner excluded on 17 December are all held by the rule, so
   `GRIN_EXCLUDED` is empty and stays for names excluded for another reason.

A row such as "Sorgho commun, Maïs cafre, Mapimbe" goes whole from the page file, as the plan counts rows; in the
index, the second guard drops only the part that holds the word.

**The hand list's rule.** `corrections/hand-list.json` has a new list, `rules`, with one entry: the word "Hottentot",
the owner's reason and the day (17 December 2026). `handName` answers for a rule as for an entry, so every reader that
asks it (`englishNames`, `shownNames`: the index, the search row, the species page's title, the line under its heading
and the structured data's lead) follows it with no change of its own. A name holding the word at the start of a word
part, in any case, is set back: never the lead, not among the first three shown, kept among the others and searched.

**The hand list's entries.** Round 312's two entries are out, with r312a now holding that the names rule covers them.
So are round 176's three that held a listed word ("Kaffir lime", "Kaffir lily", "Squawroot"): the rule leaves those
names out before the list is read, and /about/corrections, which prints every entry, would otherwise print the words
/about/data says are never shown. The list holds six names. The two "Hottentot" entries of round 176 stay, as the plan
says ("Hottentot-fig" on *Carpobrotus edulis*: no change).

## The fill

    npx tsx scripts/build-dossiers.ts --fill names-rule --dry-run
    npx tsx scripts/build-dossiers.ts --fill names-rule

No network; it writes only the files that hold such a row and no index (the plan's order: this fill, round 313's,
one index). The day each page last changed is stamped by the index step after it, as for any fill. Its line:

    --fill names-rule: 73,372 page files read; 99 common names holding a word on the names rule's list left out on 56 pages (99 of GBIF's, 0 of Wikidata's); 56 files written

A second run finds none. The dry run says "would be left out" and "would be written", and writes nothing.

## The index step's line

One new line, after the GRIN line's place:

    names rule (src/lib/core/names-rule.ts): the page files record <n> names left out on <n> pages; <n> more English names left out here, on <n> pages; the hand list's rule ("Hottentot") set back <n> names on <n> pages, the first English name on <n>

After the fill, on the corpus of 17 December, it should read: the page files record 99 names left out on 56 pages; 0
more English names left out here, on 0 pages; the hand list's rule ("Hottentot") set back 20 names on 14 pages, the
first English name on 4. The last figure is written beside the about
pages' counts (`ruleFirst` in `src/lib/ui/about-counts-on.json`), which /about/corrections states with the day.

## Counts (the corpus of 17 December, read only, 20 December)

- Rows holding a listed word: 99 on 56 pages (70 "kaffir" spellings, 25 "squaw", 4 "cafre"); 40 English rows on 28
  pages, 59 in other languages on 39 pages; 28 pages with no English one. By source: Catalogue of Life 67, GRIN 11,
  ITIS 9, TAXREF 4, Martha's Vineyard checklist 4, Flora e Funga do Brasil 2, Vermont 1, NCBI 1.
- The index: 34 names on 28 pages (31 in `commons`, 3 in `spellings`); no `common` (round 312's two set back already).
- The fill's own function (`fillNamesRule`), run with writing off over every page file under the lease: 73,372 read, 99
  rows on 56 pages, all GBIF's (no page file holds such a name from Wikidata).
- "Hottentot": 25 names in the index on 17 pages; the rule sets back 20 names on 14 pages and the first English
  name on 4 (the four above; the two round-176 entries set back the rest, as before). With both rules, those 4 pages
  and no other lead otherwise than the index of 17 December, by `englishNames` run on every page's own rows (read
  only). The plan's 6 counted round 312's two, which are live already.
- The plan's 55 files: 56 today. The 56th is *Enterolobium cyclocarpum*, whose one row ("Oreille cafre", French) is
  the "cafre" word the plan added after its first scan.

## Tests

- `r308a` (19): the rule on every spelling found and on the words it must not catch ("squash", "Honiggras",
  "snakefern", "cickafark", "Käfer", Caffrey, McCafferty); scientific "caffra" and "cafra"; the record's count;
  `leaveOutNames`, `wikidataNames`, the names step's mark and a carried count; the second guard; GRIN's five; the
  real builder's `--fill names-rule` (dry run, written, again) and `--index` (its line, an index with no listed word,
  with the fill and without it); no fixture entry or page holds a listed word.
- `r308b` (11): the hand list's rule as data, and the list holding no listed word; the index entry and search row of
  a page whose only English name holds "Hottentot" and of one with one other; the four pages of 17 December by name
  from their rows as the corpus held them (`tests/unit/fixtures/r308b-names.json`, a new file); *Carpobrotus edulis*
  and *Lycium afrum*; the kept words ("bushman", "bastard", "gypsywort", "paddy") still lead.
- `r308c` (4): the four About pages drawn, each new sentence as a reader gets it, none over 60 words and none holding
  a listed word.
- Changed: `r314a` (the species page mounted) sets back "Hottentot" names where it set back round 312's; `r312a` holds
  that the names rule covers round 312's two; `r298a` (the rule's count in GRIN's line, the data page's sentence);
  `r176a` ("Kaffir lime" is left out, not kept); `tests/e2e/r176b-marks.spec.ts` (/about/corrections lists six names
  and the rule).
- Run on the PC, under the lease, 20 December: the house-rule tests (`r85*`, 35 files, 274 tests); the round's own and
  changed files (7 files, 91 tests); the About pages' tests (25 files, 337 tests); `svelte-check --threshold error`;
  the whole unit suite (925 files passed, 1 skipped; 10,398 tests passed, 12 skipped).
- Specs of the pages the round touches, built and served on the PC under the lease at the gate's workers: Chromium and
  phone, 30 files (r176b, the about, search and names specs, the smokes and the budget specs), 327 passed, no retry;
  WebKit and its phone, r176b and the budget specs, 53 passed.
- First downloads on the round's build (main 8171b33d's figures from round 313's record): the species page 269,462 B
  (+99 B, ceiling 296,960), /about/how 218,238 B (+98 B, ceiling 225,280), the front page 197,206 B (+80 B), /about/data
  162,036 B (+217 B). With round 313 the species page is about 270,107 B and /about/how about 218,826 B.
- Rounds 313 and 308 merged in a scratch worktree (one conflict, the `--fill` error list's line, where each adds its
  fill's name): the whole unit suite, 927 files and 10,426 tests passed, and svelte-check 0 errors.
- After reply 58's sentence, under the lease, 20 December: the house rules on About words (`r85*`, `r74*`, `r69p*`,
  `r87p*`) and r308c, 48 files and 388 tests passed; svelte-check 0 errors; Chromium and phone, r87p-pages, r85a-about
  and the four r69p specs, 74 passed; /about/data's first download 162,058 B (+22 B; no ceiling of its own, under the
  200 kB every reader page is held to).

## Round 308b: the corrections page's sentence (the reviewer's reply 61)

The reviewer read the live pages and found "Hottentot Nut" nowhere on *Moraea fugax*, while /about/corrections said
"The name stays among the page's other names, in its data and in the search." The sentence now says where it stays:

> The name stays in the page's data and in the search; under the page's heading it is shown fourth, behind "more",
> where the page has three other names or more, and not at all where it has fewer.

Round 314's rule (`shownNames`) is kept as it is; r308b and r314a are unchanged. It was checked on the live site on
20 December, on the 24 pages whose index entry holds a set-back name (17 under the hand list's rule, "Hottentot", and 7
under its name entries):

- 15 pages show it fourth, in the names hidden behind "1 more": *Acokanthera oblongifolia* and *A. oppositifolia*,
  *Annona purpurea*, *Brabejum stellatifolium*, *Carpobrotus acinaciformis* and *C. edulis*, *Commelina
  benghalensis*, *Dioscorea elephantipes*, *Lophophora williamsii*, *Maurocenia frangula*, *Protea lacticolor*,
  *Schotia brachypetala*, *Tradescantia fluminensis*, *T. mundula* and *T. zebrina*. On a page with more than three
  other names it comes before the rest, which are not shown by the heading at all.
- 9 pages have fewer than three other names and do not show it by the heading: *Agathosma gonaquensis*, *Diosma
  hirsuta*, *Fockea edulis*, *Helichrysum crispum* and *H. nudifolium*, *Moraea fugax*, *Othonna graveolens*,
  *Schotia afra*, *Tradescantia pallida*.
- Elsewhere on a page a set-back name appears only in quoted words: the species' quotation under "What it is" (as on
  *Protea lacticolor*, *Dioscorea elephantipes*, *Carpobrotus edulis*, *Commelina benghalensis*, *Tradescantia
  pallida*) or the genus's summary under "About the genus" (*Carpobrotus*, *Tradescantia*); and in the page's
  structured data (`alternateName`), which lists the names the heading shows.

## Round 308b: "Wandering Jew", a rule (the reviewer's reply 62, D164)

The reviewer asked for "Wandering Jew" to move from the hand list's names to "Words that set a name back", beside
"Hottentot", rather than for the names to match differently. Its entry ("Wandering-Jew", finding 67.3, 3 December)
held one spelling, so "Small-leaf Wandering Jew" and "Purple wandering Jew" could still lead.

- `corrections/hand-list.json`: the entry is taken out and the rule is added: "Wandering Jew", "an antisemitic name: a
  name holding it never leads a page, on every page, now and later", 2026-12-20. Five names entries are left.
- A rule may now be words, up to four, read as a run of whole words; the last is read at the start of a word, as the
  one word of "Hottentot" is. It holds "Wandering-Jew", "Wandering Jews" and "Small-leaf Wandering Jew", and not
  "Wandering-sailor" or "Jew's mallow". The names entries still match one name each.
- Each rule's count is its own: the index step counts the pages whose first English name each rule set back, and
  writes them to `src/lib/ui/about-counts-on.json` as `ruleFirst`, by word, with the day. /about/corrections says each
  on the rule's own line, and the index step's line names both: `the hand list's rules ("Hottentot", "Wandering Jew")
  set back 32 names on 20 pages, the first English name on 5 ("Hottentot" 4, "Wandering Jew" 1)`.
- The line /about/corrections now prints: 2026-12-20 · Every English name holding "Wandering Jew"; on 20 December
  2026 it set the first name back on 1 page · an antisemitic name: a name holding it never leads a page, on every page,
  now and later.

**No page file changes.** A rule acts where the page's names are read: in the index step (`englishNames`) and when
the page is served (`shownNames`). The name stays in the page's data and in the search, as /about/corrections says. So
the corpus plan needs no fill for it, only its index step, which is already in the plan. That step writes the index's
names and the counts above.

**Counted, read only**, on 20 December, over all 73,372 page files with the round's own code
(`englishNames`, as the index step runs it). The same script gives "Hottentot" 20 names set back on 14 pages, the first
on 4, which is the last index step's own line.
- "Wandering Jew" sets back 12 names on 6 pages. It sets the first name back on 1, *Tradescantia fluminensis*, whose
  rows lead with "Wandering-Jew"; the entry already set it back, so the page leads, as now, with "Small-leaf
  spiderwort".
- No page's first name changes, among the three Tradescantias or anywhere else. What changes is the names shown after
  the first, where a name holding the words was among the first three:
  - *Tradescantia fluminensis*: Small-leaf spiderwort · Spiderwort · Wandering-sailor, then "Wandering-Jew" fourth
    (sets back "Wandering-Jew" and "Small-leaf Wandering Jew").
  - *T. mundula*: Adorned Spiderwort · Small-leaf Spiderwort · Water spiderwort, then "Small-leaf Wandering Jew"
    (sets back it and "Wandering Jew").
  - *T. zebrina*: Inch-plant · Cockroach grass · Silver inch plant, then "Wandering Jew" (sets back it, "Purple
    wandering Jew" and "Striped wandering Jew").
  - *T. pallida*: Purple Heart · Purple queen; it has fewer than three other names, so neither "Wandering Jew" is
    shown by the heading.
  - *Commelina benghalensis*: Day flower · Benghal dayflower · Jio, then "Wandering Jew" (sets back it and "Hairy
    wandering-Jew").
  - *Commelina africana*: African Yellow Dayflower · Yellow Commelina · Yellow Dayflower, then "Yellow Wandering Jew".
- The script's `common` differs from the index on 349 other pages, none of these six. It does not pass the index
  step's names shared between pages (D9), which the index step does, so those 349 are not the rule's.

No new pictures: no page's first name changes (the reviewer's reply 62).

Tests: r308b 6 (4 tests): the rule as the reviewer gave it and no names entry left; the run of words, in any case,
with a hyphen and as part of a longer name, and not names holding one of the words; a page leads with another name and
shows the name fourth; an entry still matches its one name. r308b 1 and 2 read two rules, and a rule of words with a
hyphen or two spaces is not one. r308c draws both lines, each with its own count. r308a reads the index step's new
line.

## Not done

- A page's Wikipedia quotation is a source's own words under its credit and is not edited (the plan): *Citrus
  hystrix*'s article is titled with a listed word; the rule keeps it from heading the page.
- Scientific names, photographers' places and names, and papers' titles and authors are not common names and are not
  read by the rule (the re-scan found listed words in 81 such places on 43 pages: "La Plaine des Cafres" and "Squaw
  Valley" among photographs' places, "Kaffir lime" in two papers' titles).
- `/api/dossier/<id>` serves the page file as it is: true of the rule once the fill's files are uploaded.
