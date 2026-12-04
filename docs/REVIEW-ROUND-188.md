# Round 188: the pasted link, and search engines

Built on track B on 4 December 2026, from the review hand-off's round 73 (findings 73.1 to 73.13): what a pasted link
previews, what a search result shows, and what a crawler and a dataset index read. Where a finding and REVIEW differ,
REVIEW is followed.

## What was done

1. **The preview's image is the lead's own file at quality 80** (73.1, 73.5; `src/routes/species/[slug]/+page.svelte`,
   `shareImg`). og:image and the structured data's image were the photograph as stored (0.5 to 1 MB, over one chat app's
   600 KB). Both are now `leadImgUrl(photoOf(hero, 'large'))`, the file the page itself draws above 640 px: the `q80/`
   copy round 164 made for every lead (48,086 of 48,087 on 2 December; 18.5 GB of copies to 5.9 GB). A page with no
   photograph keeps the site's card.
2. **One head for every public page that is not a species** (73.2, 73.10; `src/lib/ui/SiteHead.svelte`): title,
   description, robots where asked, canonical, og:title, og:description, og:type, og:site_name, og:url, the site's card
   with its size and words, and the large card. On /about, /about/how, /about/data, /about/formats, /about/corrections,
   /about/posting, /changes, /compare (noindex), /growers, /growers/reports, /guides, /guides/<name> and
   /growers/<id>, each description written true to its page. The browse, genus, family and region pages keep their heads
   and gain the site's card where they have no photograph.
3. **/plants, /today and the collection's other pages are served with a title** (73.2; `src/lib/server/shell-title.ts`,
   `hooks.server.ts`): the shell the server sends had none, so a tab or a bookmark opened before the scripts said
   nothing. The served title is the one the page's own head sets once it runs; a page whose HTML has a title is left alone.
4. **Titles run to about 60 characters** (73.6, 73.8; `head.ts`, `brandTitle`): " · Cultifolio" follows a title only
   where the whole fits in 60, on the species page and every SiteHead page. The cold pages' template is round 178's
   (`coldTitle`). /browse's description no longer lower-cases the view's title into a count ("58,372 every species in
   the reference in …"); /compare with nothing chosen is "Compare species", not "Compare  ·".
5. **The 3,124 pages with a climate and no cold figures** (73.7; `climateOnlyDescription`, `speciesTitle`): titled
   "native range, rainfall, habitat climate" (or the shorter that fits) where "habitat rain and light" was, and described
   by what they hold: the year's rain, the months under 5 mm, the wettest and driest month (CHELSA), Kew's climate word
   (WCVP) and the native range. Lithops lesliei's 58-character description is the case. Saying near the top why the cold
   figures are missing was done in round 178 ("USDA zone: not derived" and its reason).
6. **The 13,215 pages with no climate** (73.3; `noClimateDescription`, `speciesTitle`): titled by Kew's life form in its
   own words where it fits ("succulent subshrub, native range"), and described by quoted facts with their sources: Kew's
   life form and climate words and its range in its words, said once "(WCVP, in Kew's words)"; the range's regions
   "(WCVP)" where Kew gives no words; two older names; the open records in the range "(GBIF)", only where a native range
   was tested (rule 3). A climate not checked or not asked is said before the older names and records, so the 160
   characters never cut it first (rule 2). A page holding none of these is described as before.
7. **The cold pages' description leads with the zone** (73.6; `brief.ts`, `briefDescription`): "USDA zone 10b (NASA
   POWER); 1 night in 100 below 5.5 °C (41.9 °F; NASA POWER); 80 mm of rain a year (CHELSA)." The title promises a
   hardiness zone, so the zone comes first; the floor is in both units, since a crawler asks without a language and a
   reader in °F then sees the other; the lowest and the frost count where they fit in 160.
8. **The species page's structured data is a graph** (73.9): the Taxon, with the genus as parent and the family as the
   genus's parent (each with its page), its English and older names as alternateName, GBIF's key and Kew's IPNI number
   both, the registers the page links (GBIF, POWO, IPNI, WFO, Wikidata) as sameAs, the preview's image, and as
   description the meta description, whose figures carry their sources; and a BreadcrumbList that is the page's trail.
   Before: one Taxon with the family as parent, one identifier, and "Habitat in brief" without its sources.
9. **/about/data is a Dataset** (73.13; `src/routes/about/data/dataset.ts`): name, description, creator, the build's
   day, isBasedOn naming nine sources each with the licence the page's table gives it (NASA POWER "Public domain", as
   the table says, not a licence address), their DOIs and the citations the page asks for, and GBIF's derived dataset
   by its DOI. No one licence is claimed for the whole (rule 4). Its distribution: the index (/api/index), the whole
   table as CSV (/browse/csv) and its sources (?part=sources); robots.txt still keeps crawlers off the CSV, rightly.
10. **The sitemap by tier** (REVIEW 73; `sitemap.ts`, `sitemapParts`; `products.ts`): pages with a habitat climate;
    pages without; the barest (no photograph, no English name, no cultivated record), each tier in files of its own of
    at most 5,000, the fixed pages leading the first. No tier is noindex; whether the barest is indexed is decided from
    the search engines' report on that file. The growers' file leaves out /growers/reports and /guides until each has
    its first entry.
11. **Small faults** (73.12): /favicon.ico answers, a 32 × 32 PNG in an ICO drawn from favicon.svg
    (`scripts/dev/favicon-ico.mjs`, Playwright's Chromium, no image library); the icons and the manifest are cached a day
    in `_headers`, as the maps are; `_redirects` moves /about/, /about/how/, /about/formats/, /about/corrections/,
    /about/posting/ and /changes/ with a 308; /genus/Lithops, /family/Aizoaceae and /region/Angola move to their lower
    case with a 301; a genus of one species moves to its page with a 301, not a 307. /desk was already noindex with a
    title (round 169).
12. **/about/how** (rule 5): the titles' line names the new phrases and the brand's rule; #head-description says what a
    description gives and with which sources; #structured-data says what a search engine reads and points to /about/data;
    the sitemap's line names the three kinds. Folded, so the visible count is unchanged at 7,239 (r85a: under 7,250).
13. **/changes**: round 188's entry.

## Pushed back, or left with reasons

- **og:image width and height** (73.1, REVIEW "with its width and height"): not emitted. The dossier stores a
  photograph's width only for some Commons files and no height for any; a size tag that is not the file's own would
  mislead a preview (rule 3). The `img` step knows each copy's size when it writes it: recording width and height there
  (bulk/img, the lead's q80 file) and reading them at serve is a pipeline change for a round of its own.
- **"No species og:image over 600 KB"** (REVIEW's test): the tests cannot fetch img.cultifolio.com. The q80 backlog's
  totals (5.9 GB over 48,086 leads, two sizes each) put the mean large copy well under it, but a maximum is not a mean.
  A live check that reads the largest leads' Content-Length is proposed for the owner's live-check script, not built
  here (scripts/live-check.mjs runs against the live site, which this track does not touch).
- **The share card** (73.4): not done in this round. Drawing it in Source Sans 3 and Source Serif 4 needs the faces
  loaded into the canvas before it rasterises, the measure colours, the mark, and a dialog with Save and Copy: a round of
  its own with its own browser tests in every engine. Every source line it has now stays as it is.
- **temporalCoverage** (73.13's list): left out. The sources' spans differ (CHELSA 1981–2010, NASA POWER daily
  1981–2024, records of every year); one span would be untrue of most parts. The CSV's size is left out too: it changes
  with each day's growth.
- **73.11, the sitemap's dates**: no change to the method, as the finding says. For the owner: before a build step that
  adds or reshapes a field in every dossier, decide whether it is substance, and leave a derived or presentational field
  out of the fingerprint; read the spread again in a month.

## Tests

- `tests/unit/r188a-pasted-link.test.ts`: the sitemap's tiers and every species once; the brand only where it fits; the
  two new descriptions, their sources and 160; the Dataset read against /about/data's table; the shell titles; the ICO,
  the cache lines and the 308s. On ac7a199 each part FAILED (see its header).
- `tests/e2e/r188b-pasted-link.spec.ts`: the graph against the page (description, parents, trail, sameAs, image); every
  public page's canonical, description and preview image; the served shell titles; /favicon.ico and the 301s; the
  sitemap's files against /api/index; the Dataset. On ac7a199 1, 2, 3, 4 and 6 FAILED.
- Moved: r103a, r60x, r61w (speciesTitle's new phrases; r61w's rule, cold nights only with the extremes, holds of
  every case), r114b (the description's new order), r62w (compare's head through SiteHead), r63c (the route reads
  `sitemapParts`), r87c-browse-server (a genus of one species is a 301), smoke-1 (the graph), r109a (the preview's image is one more
  call of photoOf, for the lead's large file, which pageWanted already asks), r83w (the hook wraps the placed markup in
  the shell's title); in the whole Chromium run, r103d 6 and r114c 1 (the brand only within 60; the description led by the
  zone), smoke-3's units (the head gives both units; the body the reader's alone).
- Rebased onto 91563a7 (the coordinator's counts commit). Its r84k 3 change is the coordinator's, not this track's: the
  wait 1ed3c7c added (the form gone quiet) let the held name check's own wait run out, so the status read "did not
  answer"; it now waits for two frames alone (12 of 12 in the three engines).

## Also in this round

- **/about/how's "echeveria" example** (rule 5; the coordinator's --index check): the page said "echeveria" is Echeveria
  elegans first, but by the order rule (growers' observations marked cultivated on iNaturalist) Echeveria simulans leads:
  iNaturalist's own counts on 4 December are 2,106 cultivated observations for simulans and 2,070 for elegans. The rule
  is right and the example was wrong; it now says "echeveria" lists Echeveria elegans before Echeveria agavoides (2,036
  against 975 in the index), an order a day's growth does not turn, with no claim of which is first.
- **The owner's decisions of 4 December 2026**: flowering by hemisphere (69.10, left in round 178) waits for the next GBIF
  download; rounding stays for CITES I and II only; the genus sheet stays as built; the OpenAlex refill not now; the
  dandelion hand correction (67.8) is a round of its own.

## Pages

Read at serve: titles, descriptions, heads, structured data, the shell titles. The sitemap's tiers arrive with the next
`--index` (scripts/corpus-plan-r180.txt runs one); until then the files the last index wrote are served as built.
/favicon.ico, `_headers` and `_redirects` go with the deploy. No rebuild of the dossiers.
