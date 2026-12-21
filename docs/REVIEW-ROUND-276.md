# Round 276: the IUCN Red List on the species page (UX-4's round 111)

15 December 2026. UX-4's round 111, by IUCN's written permission of 14 December 2026 to the owner: a species' global
Red List category, the year of the assessment and a link to it, on the page alone. The trial (docs/TRIALS-UX4.md,
round 276) was read by the owner and the reviewer on 15 December; their decisions, rows 10 and 11, are built here.

## What a reader sees

- **Beside the CITES mark,** under the name: "Red List Endangered", drawn as the CITES mark is, for every category
  (Least Concern and Data Deficient too), linked to the record's line; "Red List" opens a glossary tip (a new entry,
  "IUCN Red List").
- **Under "Habitat in brief":** "IUCN Red List: Endangered, assessed 2013. More in The record, with Kew's prediction and
  CITES.", naming only what the record holds.
- **The record** (src/lib/ui/ref/RiskLine.svelte): "IUCN Red List: Endangered, assessed 2013. Read the assessment.
  IUCN 2026. The IUCN Red List of Threatened Species. Version 2026-2; read 2026-12-15. Shown with IUCN's permission."
  Where IUCN assessed the plant under another of its names: "assessed 2013 as *Echinocactus grusonii*". Kew's
  prediction is folded under it, its words as before.
- **No assessment:** "IUCN Red List: no assessment on the IUCN Red List (version 2026-2; asked 2026-12-15)", and Kew's
  prediction open, as before. Never "not threatened".
- **An answer not taken** (two candidates, an id of a subspecies, a stale id no name matches, an id assessed as a
  heterotypic name): the line as it was, unchanged ("Assessed by the IUCN Red List: read the assessment there").
- **A page that joined the reference after the read:** "IUCN Red List: not asked: the page joined the index after
  version 2026-2 was read (15 December 2026)."
- **Elsewhere** drops IUCN's link where the record's line links the assessment (`elsewhereView`): the page links a
  register once.
- /about/how (#red-list) says how a page finds its assessment, which year it shows and what is never shown; /about/data's
  licence table and the NOTICE name the Red List as shown by permission and left out of every download; /changes and
  "Changed lately" have the round's lines.

## The species page's first download

Main's species page sent 296,335 bytes of script with its first download (brotli at quality 4, scripts/check-bundle.mjs),
625 under its ceiling of 296,960, which is never raised to let a change through. A first form of this round put it 1,000
bytes over. So the Red List's words are put together by the page's server (`redListView` in src/lib/dossier/redlist.ts:
the mark, the record's line, the citation, the brief's line) and reach the page as data; RiskLine draws them in one
branch, and the brief's line is two elements in the page, not a component. The round adds 514 bytes: 296,849, 111 under
the ceiling. Round 277's ecoregion line will need its own room.

Rebased on round 268 (main cc5af178, 15 December), which grew the page, the same round sent 297,020 bytes, 60 over. So
the record's Red List line is now drawn by the page's server as markup (`redListHtml` in src/lib/dossier/redlist.ts),
placed by RiskLine with one `{@html}`, and "IUCN Red List" in it is drawn as Term draws a word before the page starts (a
link to its glossary entry, class `tw`), so its tip is not carried in terms.ts, which every page's script holds; the mark
beside CITES's keeps its link to the record's line and has no tip. 296,839 bytes, 121 under the ceiling.

How the server's markup is escaped: every word and figure in it (the category, the year, a name it was assessed as, the
link, the citation) passes through `esc` in src/lib/ui/ref/server-markup.ts, which writes &, <, >, " and ' as entities;
the only markup in the string is the line's own (`<p>`, `<b>`, `<i>`, the two links, `<span class="cr">`). r276a 7 gives
it a name holding `<b>`, & and a quotation mark and a link holding & and <, and reads them back escaped.

## Which assessment is the page's

src/lib/dossier/redlist.ts, `matchRedList`:

1. A page that holds an IUCN id from its own Wikidata item (P627, as "Elsewhere" reads it) is matched by it.
2. **Row 10, stale ids:** where that id names no latest global assessment (Wikidata holds IUCN's older taxon id, often
   the European regional one), the page is matched by name under rule 3. One that no name matches is recorded as not
   taken, never as having no assessment.
3. A page with no id is matched by its accepted name, then Kew's name for its entry, then each homotypic synonym or
   orthographic variant Kew files under it (round 264's rule). Never by shortening, a heterotypic synonym or likeness.
4. An answer is taken only when it is one assessment, of a species, global and latest (IUCN's list of latest global
   assessments of Plantae is what is read, so scope and latest hold by the list).
5. **Row 10, heterotypic "assessed as":** an id whose assessment is of a name Kew files under the page as a heterotypic
   synonym is not taken (*Tulipa tarda*'s id is assessed as *T. urumiensis*). Spellings and homotypic names keep their
   "assessed as".
6. **Row 11, one year, the assessment's:** the year of `assessment_date`, as IUCN's own page leads with "Last assessed".
   An answer with no assessment date is not taken rather than shown with the year published (none has none today).

## The counts (version 2026-2, read 15 December 2026)

| | Whole index | 1,000 most grown |
|---|---|---|
| Taken by IUCN id | 15,694 | 409 |
| Taken by the accepted name | 3,011 | 60 |
| Taken by name after a stale id (row 10) | 101 | 7 |
| Taken by a homotypic synonym | 728 | 8 |
| **Taken** | **19,534** | **484** |
| Not taken: stale id, no name matches | 19 | 0 |
| Not taken: assessed as a heterotypic synonym (row 10) | 4 | 0 |
| Not taken: two candidates | 20 | 0 |
| No global assessment | 50,795 | 516 |

Against the trial: 101 pages gained (the stale ids: *Lavandula angustifolia*, *Brassica oleracea*, *Zamia furfuracea*
among them), 4 lost (*Tulipa tarda*, *Drosera finlaysonii*, *Echinocereus albatus*, *Photinia griffithii*). Of the
id matches still "assessed as" another name, 49 are Kew's name or a homotypic synonym and 86 are names Kew's file does
not hold: 85 spellings or a hybrid sign (*Pinus armandi* as *P. armandii*, *Malus Ã— dasyphylla* as *M. dasyphylla*) and
one orthographic variant Kew files under the page's autonym (*Genista etnensis* as *G. aetnensis*). Every assessment
taken has an assessment date. Counted by scripts/dev/ux4-decision-redlist.ts.

## Where it is stored: IUCN's permission, condition by condition

1. **Three things only.** The build stores, for each page, the category's code and IUCN's words for it, the year and
   the link, and "assessed as" where IUCN's name is not the page's (`entryOf`). No criteria, text, trend or tag.
2. **On the page only.** Not in the dossier (served whole at /api/dossier/<key>), so not in the species files, the
   CSV, the Atom feed, the Zenodo deposit or the GBIF derived dataset; not in the page's JSON-LD. The build
   (`scripts/redlist-build.ts`) writes 256 shards by page key and a pointer, s/redlist/<version>/<00..ff>.json and
   s/redlist/now.json, for the R2 bucket. static/s is kept out of the Worker's assets, so no route serves them; the
   species page's server (`$lib/server/redlist`) reads the page's shard and puts the entry in the page it sends.
3. **Cited each time:** IUCN's citation with the version's own year, the version and the day read, on the record's line.
4. **Read once a version, by the build, with the owner's token** (`scripts/redlist-read.ts`, round 276's read of
   15 December: 79,946 assessments, 841 requests two seconds apart). No request goes to IUCN when a page is served. The
   token is read by name and never written; the answers stay in bulk\redlist\ (not in git).
5. **No revenue:** nothing to build.

A later read that fails leaves now.json naming the last good one, so a page keeps its category and day. The fixture
corpus reads made-up entries (fixtures/redlist.json, said so in the file): no Red List data is in the repo.

## For the coordinator: putting it live

After this commit is merged and deployed (the page with no read says what it said before):

```powershell
node --import tsx scripts/redlist-build.ts "C:\Users\jefar\Desktop\AI Work\Cultifolio v3\bulk" 2026-2 "C:\Users\jefar\Desktop\AI Work\Cultifolio v3\static\s\v3" "C:\Users\jefar\Desktop\AI Work\Cultifolio v3\bulk\redlist-out"
```

then upload bulk\redlist-out\s\redlist\ to the bucket's s/redlist/, the shards before now.json. Held species pages
carry the line once their held copy turns over.

## Tests

- tests/unit/r276a-redlist-match.test.ts: the rules, 1 to 6 (6: stale ids by name, a stale id no name matches is not
  taken, a heterotypic "assessed as" is not taken, spellings and homotypic names kept), and 7, the record's line as the
  server draws it: its exact markup, a name holding < and & escaped, none for "not asked".
- tests/unit/r276b-redlist-store.test.ts: the stored entry (three things, one year), the page's names from Kew's rows,
  the shards and the citation, the page's words as the server puts them together, the server's read from the bucket with no request to IUCN, and nothing outside the page
  (the schema, the CSV, the feed, the JSON-LD) naming it.
- tests/e2e/r276c-red-list.spec.ts: the mark and the record's line, "assessed as" and the brief's line, no assessment,
  not taken and not asked, and no category in /api/dossier, the CSV, the feed or the JSON-LD, no request to IUCN, no
  sideways scroll at 390 px.
- tests/unit/r198a-finding.test.ts and tests/e2e/r198b-finding.spec.ts: the glossary's 55 entries, the Red List's in its
  place. GitHub's gate on 7c7ad194 failed r198b 2 in every engine (it counted 54), the one test the round had not moved.

## Not in this round

The CSV, the feed and the deposit are unchanged by design. A Red List browse view is not in UX-4.

## Deploy (15 December 2026)

GitHub's checks and gate: strict pass on 8a8a55fb (18 jobs, no retry). The PC's smoke tier on the same commit: 5 and 68
passed, every one first time in every engine. main fast-forwarded to 8a8a55fb and pushed through the hook; `gh-wait
--fresh` gave main's own run a strict pass. Deployed as version ee6a7db8 at about 23:17 UTC; live check 27 of 27.

The data: `scripts/redlist-build.ts` read 71,372 pages and gave 19,713 a category (the record's 19,534 was counted on a
smaller corpus); rclone copied the 256 shards to s/redlist/2026-2/ and its check found 0 differences; now.json uploaded
last. Live, /species/adenia-racemosa says "Red List: Endangered, assessed 2013" with IUCN's citation for version 2026-2.
