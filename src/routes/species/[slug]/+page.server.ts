import { ownSynonyms } from '$core/shown-names';
import { gaugeWords } from '$core/rain-gauge-words';
import { coverOf, openingOf } from '$lib/growers/guide';
import { firstSentences } from '$core/text';
/** Round 265 (UX-3's round 109, item 6): a guide's opening lines, its first two sentences whole, as the grower wrote them. */
const openingLines = (body: string) => { const o = openingOf(body); return o ? firstSentences(o, 2).text : null; };
import { speciesCards, tallies, genusLive } from '$lib/server/growers-read';
import { postingOpen } from '$lib/server/growers';
import { guideForSpecies } from '$lib/server/guides';
import { genusPointer, publishedFor } from '$lib/server/published';
import { glanceLines } from '$lib/growers/latest-rows';
import { error, redirect, isHttpError } from '@sveltejs/kit';
import { getDossier, resolveSlug, corpusNow, getGenus, product, searchAnswer, kewHolders } from '$lib/server/dossiers';
import { placesOf, POSITIONS_FILE, type Positions } from '$dossier/positions';
import { saidPlaces } from '$lib/ui/ref/position-words';
import { tooFewForZone } from '$core/few-records';
import { saysBrowse } from '$lib/browse/load.server';
import { synonymAsk, nameFromSlug, authorsOf, sharedNameMessage, placedElsewhere, type SynonymAnswer } from '$lib/server/synonyms';
import { lookupOf, addressOf, mergedHolder, type Lookup } from '$lib/server/lookup';
import { plainName, synonymKey, type Card } from '$dossier/lookups';
/** The genera the species list takes whole (the file the derivation reads), for the 404 to say so. */
import { WHOLE_GENERA } from '$lib/ui/ref/whole-genera';
import { limited, clientIp } from '$lib/server/sync';
import { holdsTheName } from '$core/search';
import { genusOf, slugify, canonicalSynonym, ranksClash } from '$core/names';
import { isPageId, type PageId } from '$core/page-id';
import { hybridOf, signedName, withKewLinks } from '$core/hybrids';
import { readHemi } from '$lib/ui/cookie';
import { unitsFor } from '$lib/server/units';
import { englishNames, shownNames, generaOf, mergedNamesOf, wikiOf } from '$dossier/index-entry';
import { addressGenus } from '$lib/ui/ref/notes';
import { authorKey, plainlyAnother } from '$dossier/authors';
import { regionSvg, worldSvg, mapPoints, mapFiles } from '$lib/map/still';
import { cultigenOf } from '$core/cultigen';
import { LABEL_AT } from '$lib/map/region-labels';
import { unitName } from '$core/region-names';
import { rangeSaid } from '$lib/ui/ref/identity-words';
import { drawOnce } from '$lib/server/drawn';
import { getRedList } from '$lib/server/redlist';
import { getLists } from '$lib/server/lists';
import { listSpots } from '$dossier/lists';
import { isSporePlant } from '$core/spore-plant';
import { isConePlant } from '$core/cone-plant';
import { isSeagrass } from '$core/seagrass';
import { grownNote } from '$dossier/grown-note';
import { dayWords } from '$lib/ui/ref/source-words';
import { waterGround, isWaterPlant, WATER_WITHHELD } from '$dossier/water-ground';
import { rangeNamedByCode } from '$dossier/tdwg';
// Round 299: the server's renderer for the page's late parts (the year section), set when this module loads.
import '$lib/server/late-ssr';
import { groundPhotoHtml, groundPhotoOf } from '$lib/ui/ref/ground-photo';
import { coldSectionDrawn } from '$lib/ui/ref/cold-words';
import { redListView, redListHtml } from '$dossier/redlist';
import { extinctInWild, wildExtinctWhy } from '$dossier/wild-extinct-fill';
import { foodNote, grinUnder } from '$dossier/food-note';
import { rangeNote } from '$dossier/range-words';
import { GROWN_DAY } from '$lib/browse/sources';
import { koppenOf } from '$dossier/koppen';
import { yearRain } from '$climate/year-rain';
import { typeWords, typeHtml } from '$dossier/type-specimen';
import { ecoregionView, type EcoregionTable } from '$dossier/ecoregion-view';
import ecoregionTable from '$dossier/ecoregions.json';
import { ecoregionRow, ecoregionRowHtml, ecoregionWords, ecoregionHtml, mapAndClimate } from '$lib/ui/ref/ecoregion-words';
import { describedBy } from '$lib/ui/ref/words';
import { fewFlowering } from '$lib/ui/ref/flower-few';
import { parentKeys, parentPage, elsewhereView } from '$lib/ui/ref/links-words';
import { publishedHtml } from '$lib/ui/ref/published-html';
import { olderNameHtml } from '$lib/ui/ref/older-name-line';
import { regionOf, regionOfOrigin } from '$lib/browse/tdwg';
import type { PageServerLoad } from './$types';

/** The genera's words for `englishNames`, once for each genera read (round seventy-seven: every page folded all 1,300). */
const generaWords = new WeakMap<ReadonlyMap<string, number>, Set<string>>();
const generaHeld = (g: ReadonlyMap<string, number>) => { let w = generaWords.get(g); if (!w) generaWords.set(g, (w = generaOf(g.keys()))); return w; };

/** The 503's sentence when the index lists a species whose page cannot be read (round sixty). */
const SPECIES_UNREADABLE = 'This species page could not be read just now';

/**
 * The page's load, with a not-found answer that says whether the browse pages its links name are there (round
 * eighty-seven, the review of stage 1, B2): on a corpus with no browse table each of them is a 503.
 */
export const load = (async (event) => {
  try {
    return await loadPage(event);
  } catch (e) {
    await saysBrowse(e, event.locals, event.platform, event.fetch);
    throw e;
  }
}) satisfies PageServerLoad;

const loadPage = async ({ params, platform, fetch, setHeaders, cookies, request, url, getClientAddress, locals, isDataRequest }: Parameters<PageServerLoad>[0]) => {
  // One corpus for the page, the hook's when it held the page: its key, its slug and every index read (round fifty-nine).
  // A corpus that cannot be read is a 503 that says so (`UNREADABLE`), never the fixture's species (round sixty).
  const c = locals?.corpus ?? (await corpusNow(platform, fetch));
  // Every name the page asks of the reference, by key: from the build's name files, or the maps over the index of a
  // corpus built before them (round seventy-six; $lib/server/lookup).
  const look: Lookup = lookupOf(c, platform, fetch);
  // What the address names, in the order since round seventy (`addressOf`):
  // - An address in capitals, or with a space, an underscore or any other character a slug does not have, is the same
  //   species: moved for good to the slug, written as a slug, so no decoded character (a space, a `?`, a line break) is
  //   ever put in the Location header or changes which page answers (round sixty; the corpus review, 9: `Copiapoa%20cinerea`
  //   moved to an address with a raw space, `%3F` to another page, and `%0D%0A` was a 500). `/species/Copiapoa-cinerea`
  //   said Kew did not accept the name (round fifty-eight).
  // - A genus alone is its row in the catalogue, opened (round fifty-eight): `/species/copiapoa` was a dead end.
  // - An older name of two species or more of the reference answers none of them (rule 3), and GBIF is not asked: the
  //   404 says so and names them (round sixty-nine; triage-68 N1, S-F1, R46-3: "Cotyledon mammillaris" went to
  //   Adromischus filicaulis, the first holder in the index's order, and the page said GBIF accepted it as that species).
  //   Whichever of them shows it (round seventy; triage-69 F1): looked up by the address's slug, so a hyphenated name is
  //   found as written (N3), and each holder named with the author under which its record holds the name, read from its
  //   dossier's stored synonyms, or with none where the record has none or could not be read.
  // - An old name the reference's own older names hold, held by one species: moved there (round thirty-one, 3).
  const found0 = await addressOf(look, params.slug, (slug) => resolveSlug(platform, fetch, slug, c));
  // Kew's older names next, before GBIF is asked (round eighty-six; review-c C1, review-d D3): a name the index's `kew`
  // list of one page holds is that page's address, as an older name of `syn` or `older` is; one two pages hold leads to
  // neither, and the 404 names both (rule 3). GBIF's match sent `/species/anacampseros-schmidtii` to the page it lumps
  // the name into, Anacampseros albissima, where Kew's file holds it under A. dinteri, a page here.
  const at: typeof found0 = await (async () => {
    if (found0.kind !== 'ask') return found0;
    const n = nameFromSlug(params.slug);
    if (!n || !/^[A-Z][a-z]+ [a-z]/.test(n)) return found0;
    const kh = await kewHolders(platform, fetch, n, c);
    if (kh.length === 1) return { kind: 'older' as const, slug: kh[0].slug, matched: n, name: kh[0].name, key: kh[0].key };
    if (kh.length > 1) return { kind: 'shared' as const, name: n, holders: kh.map((e) => [e.key, e.slug, e.name] as [PageId, string, string]), inGenus: (await look.genera()).get(n.split(' ')[0]) ?? 0 };
    return found0;
  })();
  if (at.kind === 'move') {
    if (!at.slug) error(404, { message: 'No species page at this address' });
    redirect(301, `/species/${encodeURIComponent(at.slug)}${url.search}`);
  }
  if (at.kind === 'genus') redirect(302, `/genus/${slugify(at.genus)}`); // round 184: the browse page, not the old catalogue's row
  const key = at.kind === 'page' ? at.key : null;
  if (!key) {
    if (at.kind === 'shared') {
      const asName = at.name;
      const records = await Promise.all(at.holders.map(([k]) => getDossier(platform, fetch, k, c).catch(() => null)));
      // The old address of a page merged into one of them by the owner's decision goes to that page, as every merged
      // page's old address does (round eighty-three, A; `mergedHolder`): `/species/echeveria-peacockii` answered this 404,
      // because Kew's file also files the name under Dudleya pulverulenta. The kept page says so under its name.
      const kept = mergedHolder(params.slug, at.holders, records);
      if (kept) {
        setHeaders({ 'cache-control': records.every(Boolean) ? 'public, max-age=86400' : 'no-store' });
        redirect(302, `/species/${kept[1]}?was=${encodeURIComponent(asName)}`);
      }
      // A record not read is the next visit's to read again: kept by no one (rule 2), where a full answer is kept five minutes.
      setHeaders({ 'cache-control': records.every(Boolean) ? 'public, max-age=300' : 'no-store' });
      const g = asName.split(' ')[0];
      const message = sharedNameMessage(asName, at.holders.map(([, , name], i) => ({ name, authors: authorsOf(asName, records[i]?.name.synonyms ?? []) })));
      error(404, { message, species: { name: asName, genus: g, inGenus: at.inGenus, wholeGenus: WHOLE_GENERA.has(g), suggest: at.holders.map(([, slug, name]) => ({ slug, name })) } });
    }
    // An old name: the reference's own older names first (no request), then the backbone is asked whether it is a synonym,
    // and the page moves to the accepted species when the reference holds it, saying so; otherwise the 404 says what the
    // name is now (round thirty, R2-8; round thirty-two, 2). The move is temporary (a 302, cached for the day the
    // answer is), since the backbone changes its mind and a browser keeps a 301 for good; and a lookup upstream is
    // rate-limited per address, since a script can mint binomial-shaped addresses without end (round thirty-three, 12).
    let syn: SynonymAnswer | null = at.kind === 'older' ? { matched: at.matched, acceptedKey: at.key, acceptedName: at.name, slug: at.slug } : null; // the page's corpus (round sixty; A27)
    let unchecked = false;
    let heldBack = false; // the site held its call to GBIF back: not asked, never "did not answer" (round sixty-one)
    let gbifRefused = false; // GBIF refused this site's request: said as a refusal (round sixty-seven; S8)
    let recordUnread = false; // GBIF answered; the record its answer leads to could not be read (round eighty-six; review-c C5)
    // The reference's own nearest names (below), asked beside GBIF's name service rather than after it: the two do not
    // depend on each other, and a missing address waited 4.4 s for one and then the other (round eighty; review-w 14).
    const asked = nameFromSlug(params.slug);
    let foundP: ReturnType<typeof searchAnswer> | null = null;
    const nearest = () => (foundP ??= asked ? searchAnswer(platform, fetch, asked, 3, async () => new Response(null, { status: 429 }), c).catch(() => ({ hits: [], corpus: '' })) : Promise.resolve({ hits: [], corpus: '' }));
    if (!syn) {
      const stop = await limited(platform, getClientAddress, 'match');
      if (stop) error(429, { message: 'Too many unknown species addresses from this address; wait a few minutes and try again.' });
      void nearest();
      // `synonymAsk` tells GBIF's own refusal of this site's request apart (round sixty-seven; triage-66 S8, R45-11).
      const asked = await synonymAsk(platform, fetch, params.slug, c, clientIp(getClientAddress)); // the reader's part of GBIF's share as well as the site's (round sixty-two; the server review's 3, outside review A29)
      unchecked = asked === 'unchecked' || asked === 'held' || asked === 'refused' || asked === 'unread';
      heldBack = asked === 'held';
      gbifRefused = asked === 'refused';
      recordUnread = asked === 'unread';
      syn = asked === 'unchecked' || asked === 'held' || asked === 'refused' || asked === 'unread' ? null : asked;
    }
    if (syn?.slug) {
      setHeaders({ 'cache-control': 'public, max-age=86400' });
      redirect(302, `/species/${syn.slug}?was=${encodeURIComponent(syn.matched)}`);
    }
    // A 404 is cached for a few minutes only: the reference grows, and the backbone's answer is cached a day upstream already (round thirty-five, R1-13).
    // Not when the backbone could not be asked: that page says so, and the next visit should ask again.
    setHeaders({ 'cache-control': unchecked ? 'no-store' : 'public, max-age=300' });
    // What the 404 can say that helps: the name as asked, how many of its genus the reference holds, and whether the
    // genus is taken whole or only by the cultivated count (round forty-one, R15). An aloe grower's most common first
    // visit was a dead end that said nothing.
    // A genus only when the address is shaped as a name: "not-a-plant-zzz" is no genus "Not" (round seventy-two; triage F12).
    const genus = addressGenus(asked) ?? '';
    // And the reference's own nearest names, by the catalogue's search (the slips it forgives, and since round sixty the
    // way growers write names: a variety the reference files under its species is offered that species, as the search's
    // retry on the first two words finds it), so a misspelt address offers the page it meant (round fifty-eight). Only
    // from the postings: a miss of them is no suggestion, never a whole-index pass.
    const found = asked ? await nearest() : null;
    const suggest = found && 'hits' in found ? found.hits.filter((e) => e.slug !== params.slug).map((e) => ({ slug: e.slug, name: e.name })) : [];
    // An everyday name in the address ("/species/tomato"): the species whose English name it is whole, as the search box
    // finds them (round 396; the outside review's C 10: the page said the reference has no Tomato).
    const said = asked && !syn ? asked.toLowerCase() : '';
    const byName = said && found && 'hits' in found ? found.hits.filter((e) => holdsTheName(said, e)) : [];
    const species = byName.length ? { name: asked, genus, inGenus: 0, wholeGenus: false, everyday: said, suggest: byName.map((e) => ({ slug: e.slug, name: e.name })) } : genus ? { name: asked, genus, inGenus: (await look.genera()).get(genus) ?? 0, wholeGenus: WHOLE_GENERA.has(genus), ...(syn ? { accepted: syn.acceptedName } : {}), suggest } : undefined;
    // GBIF files the name under a page whose record says Kew's file places it in another plant: what Kew holds, and why
    // the address does not lead to the page GBIF lumps it into (round eighty-six; review-c C1, review-d D3).
    if (syn?.elsewhere) {
      const gbifSaid = plainName(syn.acceptedName) === plainName(syn.elsewhere.page) ? syn.elsewhere.page : `${syn.acceptedName} (the reference's ${syn.elsewhere.page})`;
      const kewSaid = syn.elsewhere.accepted ? `Kew's World Checklist accepts ${syn.matched} as a species of its own` : `Kew's World Checklist holds ${syn.matched} for another plant than ${syn.elsewhere.page}`;
      error(404, { message: `${kewSaid}, and no page of the reference holds the name. GBIF's backbone files it under ${gbifSaid}, so this address does not lead there`, species: species ? { ...species, accepted: undefined } : undefined });
    }
    if (syn) error(404, { message: `${syn.matched} is ${syn.acceptedName} in the GBIF backbone, and that species is not in the reference`, species });
    // A held call is "not asked", a silence "not checked" (round sixty-two; visitor-words 12, rule 2). "The calls this site
    // allows" covers the site's share and this address's part of it alike.
    // Each said in the order it happened, the held call with GBIF as its subject (round sixty-two; the words review's 15).
    error(404, { message: unchecked ? `No species page for “${params.slug}”. ${heldBack ? "GBIF was not asked whether it is an older name for a species that is here: this site held its call to GBIF back for this minute" : gbifRefused ? "Whether it is an older name for a species that is here was not checked: GBIF refused this site's request" : recordUnread ? "Whether it is an older name for a species that is here was not checked: the record of the page GBIF's answer leads to could not be read just now" : "Whether it is an older name for a species that is here was not checked: GBIF's name service did not answer"}` : `No species page for “${params.slug}”`, species });
  }
  // The dossier and the genus record are two objects in the bucket, read together, since the genus is known from the
  // index before the dossier arrives; read one after the other they were two round trips on every page (round forty-three, 2).
  // The species, the genera and its genus's row, read together with the dossier: by key from the name files under a
  // manifest that names them, from the maps over the index otherwise (round seventy-six).
  const [me, genera] = await Promise.all([look.species(key), look.genera()]);
  const rowOf = (g: string) => look.row('genus', slugify(g)).then((r) => (r?.items ?? []).filter((e) => genusOf(e.name) === g));
  // The species is in the index: a dossier that cannot be read (absent from the bucket, damaged, or R2 not answering) is
  // a page that could not be read, a 503 not kept by anyone, never "No species page" (round sixty; the first outside
  // review, A6; rule 2: a refusal is not an absence).
  // The error carries `unreadable: true` and the species as the index lists it, so the error page can say "could not be
  // read" and name it, and never "not on the list" (a variable, not a literal: App.Error gains the field at merge).
  const unreadable = () => {
    setHeaders({ 'cache-control': 'no-store' });
    const g = me ? genusOf(me.name) : '';
    const body = { message: SPECIES_UNREADABLE, unreadable: true as const, ...(me ? { species: { name: me.name, genus: g, inGenus: genera.get(g) ?? 0, wholeGenus: WHOLE_GENERA.has(g) } } : {}) };
    return error(503, body);
  };
  const myRow = me ? rowOf(genusOf(me.name)) : null;
  myRow?.catch(() => {}); // awaited below, or not at all when the page cannot be read
  const [loaded, genusRecordEarly] = await Promise.all([getDossier(platform, fetch, key, c).catch(() => null), me ? getGenus(platform, fetch, slugify(genusOf(me.name)), c).catch(() => null) : Promise.resolve(undefined)]);
  if (!loaded) return unreadable();
  // The page's own slug is the index's: a homonym whose plain slug the index gave to the other species carries that
  // plain slug in its file, and every link, Compare, Follow and note keyed on it would point at the other (round seventeen, 6).
  const slugged = params.slug !== loaded.slug ? { ...loaded, slug: params.slug } : loaded;
  // Round 313: each area named by its code, as the table names it now, whatever name a file built before the round holds.
  const named = rangeNamedByCode(slugged.distribution);
  const d = named === slugged.distribution ? slugged : { ...slugged, distribution: named };
  // A hybrid's parents' own pages (round eighty-seven, stage 2; the links agent's Parents section): each parent Kew's ids
  // lead to a page here is read once, for its habitat figures, which the section shows side by side and never combines.
  // A parent whose page could not be read just now is null, and the section says it was not checked, never that it has no page.
  const parentPages = Object.fromEntries(await Promise.all(parentKeys(d.parents).map(async (k) => [k, await getDossier(platform, fetch, k, c).then((p) => (p ? parentPage(p) : null)).catch(() => null)] as const)));
  // The open records are shown only as the regional map's points, which the page draws from their places, and the datasets
  // they came from only as a count (round seventy-seven): each record's year, country, kind and licence, and each
  // dataset's key, title, licence and count, are read by nothing the page shows, and were a fifth of what it carried to
  // the browser (the type below lets no part of the page read them).
  // Round eighty-five (G): a record off the drawn coast is marked, so the close-up draws it as a ring (`mapPoints`).
  const points = mapPoints(d.occurrences);
  const { open: _open, datasets: _datasets, ...occurrences } = d.occurrences;
  // A hybrid of the list is shown with Kew's sign, and linked by Kew's own numbers where its record links neither (round
  // eighty-one, H; review-w 3, review-d 3; `$core/hybrids`): its address, and every name this load compares (they read `d`), are without it.
  const hybrid = hybridOf(key);
  const signed = signedName(key, d.name.scientific);
  const kewNo = withKewLinks(key, d.ids, d.links as Record<string, string>);
  const shown: Omit<typeof d, 'occurrences'> & { occurrences: typeof occurrences } = { ...d, name: signed === d.name.scientific ? d.name : { ...d.name, scientific: signed }, ids: kewNo.ids, links: kewNo.links as typeof d.links, occurrences };
  // Related: the rest of the genus, and the species whose habitat climate is nearest (from the index; nothing computed here).
  const card = (e: Pick<Card, 'key' | 'slug' | 'name' | 'family' | 'common' | 'thumb' | 'credit' | 'open' | 'climate'> & Partial<Pick<Card, 'night' | 'low' | 'rec' | 'sea' | 'rain' | 'wet' | 'yr' | 'rd'>>) => ({ key: e.key, slug: e.slug, name: signedName(e.key, e.name), family: e.family, common: e.common, thumb: e.thumb, credit: e.credit, open: e.open, climate: e.climate, night: e.night, low: e.low, rec: e.rec, sea: e.sea, rain: e.rain, wet: e.wet, yr: e.yr, rd: e.rd });
  const genus = genusOf(d.name.scientific);
  // The English names by the index's own rule, with the corpus's genera, so the page, its title and its JSON-LD show the name its tile shows (round sixty-one; decision 7).
  const names = englishNames(d.name.vernacular, { genus: d.name.scientific, genera: generaHeld(genera), older: [...(d.name.synonyms ?? []), ...(d.name.kew?.synonyms ?? [])], shared: d.name.shared, wiki: wikiOf(d.summary), page: d.slug }); // the names another species of the genus is given more often, as the index (round eighty-four, D9)
  // The page shows twelve and a count: the rest of a large genus (six hundred cards, taken whole) is not sent (round forty, own).
  const genusRow = await (me && genusOf(me.name) === genus ? myRow! : rowOf(genus));
  const allSiblings = genusRow.filter((e) => e.key !== key);
  // Where the species stands in its genus's row of the catalogue, for the page's trail "Cactaceae › Copiapoa › 3 of 31"
  // (round eighty-seven; the owner's look): its place in the row's own order, and the row's length. Null when the row does
  // not hold it (a page the index files under another genus).
  const atInGenus = genusRow.findIndex((e) => e.key === key);
  const genusAt = atInGenus >= 0 ? { n: atInGenus + 1, of: genusRow.length } : null;
  // Round 160 (the look hand-off's 54): on a page with no habitat climate, the relatives that hold one come first, and
  // their count is the band's way to them; nothing of theirs is shown on this page (rule 3).
  const withClimate = allSiblings.filter((e) => e.climate === 'ok');
  const ordered = d.climate.status === 'ok' ? allSiblings : [...withClimate, ...allSiblings.filter((e) => e.climate !== 'ok')];
  const siblings = ordered.slice(0, 12).map(card);
  const genusClimate = withClimate.length;
  const siblingCount = allSiblings.length;
  // Only a species with a derived climate can be near anything; the build writes it so, and a stale index is not trusted to.
  const near = (await Promise.all((me?.near ?? []).map((k) => look.species(k)))).filter((e): e is Card => !!e && e.climate === 'ok').map(card);
  // About the genus: its Wikipedia lead, written by `--fill genus`; null when that pass has not run for this genus.
  const genusRecord = genusRecordEarly !== undefined ? genusRecordEarly : await getGenus(platform, fetch, slugify(genus), c).catch(() => null);
  // Shown only when the name is one this species' own record lists (the index's binomials, or the dossier's synonyms):
  // `?was=` is a statement anyone can write into a link, and the page printed it as fact (round thirty-three, 12).
  const was = url.searchParams.get('was');
  // Compared without rank markers, since the backbone's canonical form of a variety drops "var." (round thirty-four).
  const plain = plainName;
  // Kew's names for the plant too (`name.kew.synonyms`), now that an address under one of them leads here (round
  // eighty-six; review-c C1: Anacampseros schmidtii is A. dinteri's by Kew's file).
  // A name of another rank than the one asked is not the name asked (round eighty-six, final review U2): `?was=Aloe bus
  // var. cus` is not held by a page whose names hold Aloe bus subsp. cus, though the two are alike without their ranks.
  const listed = [...(me?.syn ?? []), ...(d.name.synonyms ?? []).map((x) => canonicalSynonym(x)).filter((x): x is string => !!x), ...(d.name.kew?.synonyms ?? [])].filter((x) => !was || !ranksClash(x, was)).map(plain);
  const ownNames = new Set(listed);
  // The binomial of a listed variety counts too: the backbone files "Trichocereus pachanoi" under a variety of
  // T. macrogonus, and the address `trichocereus-pachanoi` reached the page with no line saying why (round thirty-five, R1-12).
  const binomialOf = (x: string) => x.split(' ').slice(0, 2).join(' ');
  const wasPlain = was ? plain(was) : '';
  const asVariety = !!wasPlain && !ownNames.has(wasPlain) && listed.some((x) => x.split(' ').length > 2 && binomialOf(x) === wasPlain);
  // And a variety of a listed older name: `haworthia-attenuata-var-radula` reached Haworthiopsis attenuata with no line,
  // because the record lists Haworthia attenuata and not that variety of it (round thirty-seven, R1-8). What the line
  // may say is what the record holds: the binomial is an older name of this species, and the address named a variety of it.
  const ofOlder = !!wasPlain && !ownNames.has(wasPlain) && !asVariety && wasPlain.split(' ').length > 2 && ownNames.has(binomialOf(wasPlain));
  // "The GBIF backbone accepts this species as" is said only of a name this species alone holds (round seventy; triage-69
  // F1, S-F1): of a name other species of the reference hold too, GBIF accepts no one species as it, and the line names
  // the others instead. No redirect sends a shared name here; a link written by hand, or a redirect a browser kept from
  // before, can. The name itself is looked up: a variety GBIF places under this species is GBIF's answer for that variety.
  const wellFormed = !!was && /^[\p{L}\p{M} .'\-×]{3,80}$/u.test(was);
  // A name the record does not list among its own, which GBIF's backbone files under a subspecies or variety of this
  // species (round seventy-one; S-F8: `/species/echinopsis-pachanoi` landed on Trichocereus macrogonus with no word why):
  // read from the record's own names under its varieties (`name.infra`, GBIF's export), never from the Worker's cache of
  // GBIF's answer, which a data centre that had not answered the redirect did not hold, and the page then said nothing of
  // why the grower was there (round eighty-six; review-c C3).
  const listedHere = ownNames.has(wasPlain) || asVariety || ofOlder;
  // Read only for an old name the address carries: with none, `was` is null, and the rank test read it (round eighty-seven,
  // the deploy: every species page whose record lists names under its varieties answered 500 to a plain visit).
  const infraNames = new Set(was ? (d.name.infra ?? []).map((x) => canonicalSynonym(x)).filter((x): x is string => !!x && !ranksClash(x, was)).map(plain) : []);
  const wasBelow = wellFormed && !listedHere && infraNames.has(wasPlain);
  const shownWas = wellFormed && (listedHere || wasBelow) ? was : null;
  // A name the record says Kew's file places in another plant (`name.kew.elsewhere`): the line says so, and names that
  // plant's page where exactly one page here holds the name among Kew's older names (round eighty-six; review-c C1:
  // "… does not list this name among its synonyms" was said of Anacampseros schmidtii, which Kew files under A. dinteri).
  const away = shownWas ? placedElsewhere(d.name, [shownWas]) : null;
  // The genus's `@` search file not read (a 503 from the key reader): the page is still shown, its line saying the holder
  // was not checked, and kept by no one, so the next visit reads it again (round eighty-six, the final review's U5: the
  // whole page answered 503).
  const kewHeld = away ? await kewHolders(platform, fetch, shownWas!, c).then((xs) => xs.filter((e) => e.key !== key), (e: unknown) => { if (isHttpError(e, 503)) return null; throw e; }) : [];
  const wasKew = away ? { accepted: away.accepted, holder: kewHeld?.length === 1 ? { slug: kewHeld[0].slug, name: kewHeld[0].name } : null, ...(kewHeld ? {} : { unchecked: true as const }) } : null;
  // Short for HTML: a deploy changes the hashed asset names the page references, so a page cached for an hour
  // would point at assets that no longer exist. The assets themselves are immutable and cached for a year.
  // Short and never stale: HTML names the build's hashed chunks, and a stale page after a deploy would import chunks that are gone.
  // Set here, once what the page says is known (round eighty-six, U5: it was set at the dossier's read).
  setHeaders({ 'cache-control': kewHeld ? 'private, max-age=60' : 'no-store', vary: 'accept-language, cookie' }); // private: the page is rendered in the reader's units, so no shared cache may hand one reader's page to another
  // A name another species here is accepted under names no one species here, as a shared older name does (round
  // seventy-one; S-F3: `?was=Annona%20muricata` on Annona montana, which holds Vellozo's homonym, said the backbone
  // accepted this species as Annona muricata, the soursop's name).
  const acceptedElsewhere = shownWas ? [await look.accepted(wasPlain)].filter((e): e is NonNullable<typeof e> => !!e && e[0] !== key).map(([, slug, name]) => ({ slug, name })) : [];
  const wasHeld = shownWas ? await look.older(synonymKey(shownWas)) : null;
  const sharedRefs = wasHeld && 'many' in wasHeld ? wasHeld.many.filter(([k, slug]) => k !== key && !acceptedElsewhere.some((a) => a.slug === slug)) : [];
  // The old name of a page merged into this one by the owner's decision (round eighty-three, A): the record's keys with an
  // old address (`mergedNamesOf`). Its old address leads here even where other pages hold the name (`mergedHolder`), so
  // the line says the name is merged here, and also an older name of each other page, with the author under which that
  // page's record holds it, read from its dossier (Echeveria peacockii Croucher ex T.Moore & Mast., of Dudleya pulverulenta).
  const wasMerged = !!shownWas && mergedNamesOf(d.name.scientific, d.occurrences.keys).some((n) => plain(n) === wasPlain);
  const sharedWith = wasMerged
    ? await Promise.all(sharedRefs.map(async ([k, slug, name]) => ({ slug, name, authors: authorsOf(shownWas!, (await getDossier(platform, fetch, k, c).catch(() => null))?.name.synonyms ?? []) })))
    : sharedRefs.map(([, slug, name]) => ({ slug, name }));
  // The record's older names that are another species' accepted name here: shown with the record's author, and said not
  // to be that species (round seventy-one; S-F3: 169 pages, "Also known as … Annona muricata" on Annona montana).
  const olderOwn = [...new Set(ownSynonyms(d.name).map((x) => canonicalSynonym(x)).filter((x): x is string => !!x && x !== d.name.scientific))];
  const elsewhere = await look.elsewhere(key, olderOwn.map(plain));
  // A name the record cites by that page's own author is that page's very name, which GBIF files under both, not another
  // author's (round eighty-two, the merge, on S's need: 10 of 283 such names on round seventy-seven's corpus): it is an
  // older name as any other, as the index now keeps it (`homonymEntries`). The other page's record gives its author; one
  // not read leaves the name under "another author", as before.
  const namedElsewhere = (await Promise.all(olderOwn.map(async (n) => {
    const e = elsewhere.get(plain(n));
    if (!e || e[0] === key) return [];
    const authors = authorsOf(n, d.name.synonyms ?? []);
    const other = authors.some((a) => !!authorKey(a)) ? ((await getDossier(platform, fetch, e[0], c).catch(() => null))?.name.authorship ?? undefined) : undefined;
    if (authors.some((a) => !!authorKey(a) && !!authorKey(other) && !plainlyAnother(other, a))) return [];
    return [{ name: n, slug: e[1], authors }];
  }))).flat();
  // The other page whose Kew entry gives this page its range, when the dossier names one (round seventy-two; triage B3, F13),
  // by its id (round seventy-eight).
  const viaKey = (d.distribution as { via?: { page?: string } }).via?.page;
  const viaEntry = isPageId(viaKey) && viaKey !== key ? await look.species(viaKey) : undefined;
  // The pages GBIF files the names of a page that reads no key under (round eighty, `occurrences.unread`), by their ids.
  const underIds = [...new Set((d.occurrences.unread?.under ?? []).map((u) => u.page).filter((x): x is PageId => isPageId(x) && x !== key))];
  const heldUnder = (await Promise.all(underIds.map((id) => look.species(id)))).filter((e): e is NonNullable<typeof e> => !!e).map((e) => ({ slug: e.slug, name: e.name }));
  // The page's own HTML (round eighty-three; the species page's weight, $lib/server/drawn): the regional map is drawn here,
  // once, into the HTML, and its records' places are not carried in the data the page hydrates from, where nothing read
  // them once the page had loaded. Nor are the common names in other languages: the page reads only Wikidata's, for the
  // line that names its source ($lib/ui/ref/upstream `namesSource`); the rest were a twelfth of Sempervivum tectorum's
  // data. A move inside the app asks for the data alone (`isDataRequest`), and gets it all, as before: the page draws the
  // map from it, and the offline page and a tab of the build before read what they always did. Anything else that is not
  // plainly the page's HTML (a caller that does not say) gets the whole data too.
  // Round 269 (UX-5; the species page's first download): every map is drawn here, for the HTML and for a move inside the
  // app alike, so the page's script carries no map drawing (`$lib/map/still`, its regions' table and the names' table,
  // about 7.7 kB at the wire's compression). The page's own HTML gets each as a mark the hook fills (as above); a move
  // inside the app's data gets each drawn whole under the same name, which the page puts in place with the same
  // `{@html}`, and which a tab of the build before shows as it showed a mark's markup. The data still names the map
  // files, for the service worker (round eighty-six).
  const cultigenArea = cultigenOf((d.distribution as { kew?: { area?: string } }).kew?.area);
  const labelled = shown.distribution.native.filter((r) => r.box).map((r) => ({ name: unitName(r.name), box: r.box! }));
  const asHtml = isDataRequest === false;
  const mapOf = (name: string, html: string): string | null => (asHtml ? drawOnce(locals, name, html) : html);
  const regionMark = mapOf('region-map', describedBy(regionSvg(shown.distribution.boxes, points, shown.centroid, `Openly licensed records of ${shown.name.scientific}`, labelled, true, LABEL_AT), 'records-caption')); // tied to its caption (round eighty-four; B8); drawn near the viewport, its names on their own land (round eighty-six; outside review B's 4, review P's P1)
  const worldMark = mapOf('world-map', describedBy(worldSvg(shown.distribution.boxes, shown.centroid, cultigenArea ? `Region of origin of ${shown.name.scientific}, a cultigen` : `Native range of ${shown.name.scientific}`, true), 'range-caption'));
  // Round 160 (the look hand-off's 54): a page with no photograph leads with its native range, the close-up with its open
  // records, in the photograph's place on the first screen; drawn now, not when it nears the view, and drawn once, as the
  // close-up below is. A page with a photograph draws none.
  const leadMark = !shown.photos.length && shown.distribution.boxes.length ? mapOf('lead-map', describedBy(regionSvg(shown.distribution.boxes, points, shown.centroid, `Native range of ${shown.name.scientific}, with its openly licensed records`, labelled, false, LABEL_AT), 'leadmap-caption')) : null;
  const map: { regionMark: string | null; worldMark: string | null; leadMark?: string; mapFiles?: string[] } = { regionMark, worldMark, ...(leadMark ? { leadMark } : {}), ...(asHtml ? {} : { mapFiles: mapFiles(shown.distribution.boxes, points, shown.centroid) }) };
  const sent = asHtml ? { ...shown, name: { ...shown.name, vernacular: shown.name.vernacular.filter((v) => v.source === 'Wikidata' || v.under) } } : shown;
  // Round 141 (GROWERS 36): the growers' live reports, one object read, in the HTML the server sends; null when it did
  // not answer, which the section says. The guide that covers the species most exactly, from the repo's guides.
  // Round 197 (the review hand-off's 79.3): the species' object and its genus's live reports by species asked together, each
  // with a short time limit; the genus's are read from its own keys in the registry, never its whole table.
  const siblingKeys = new Set(allSiblings.map((e) => e.key));
  // Round 276 (UX-4's 111): the page's Red List entry, read from what the build stored, beside the growers' read.
  // Round 277 (UX-4's 112): the ecoregions the wild records fall in, named and worded here from the map's table, so the
  // page carries neither the table nor the words' code.
  const eco = d.climate.status === 'ok' ? ecoregionView(d.climate.ecoregions, ecoregionTable as unknown as EcoregionTable) : null;
  // Round 291 (DATA-1's step 1): the page's list sources, read from the shards a build stored, beside the Red List's.
  // Round 361: the cut points of the six figures, one small file of the corpus; without it (an index made before round 356,
  // or a read that failed) the page draws no bars and says nothing of them.
  const [speciesRead, genusRead, redList, lists, positions] = await Promise.all([speciesCards(platform, key), siblingKeys.size ? genusLive(platform, genus, [...siblingKeys] as string[]) : Promise.resolve({}), getRedList(platform, fetch, key, c), getLists(platform, fetch, key, c), d.climate.status === 'ok' ? product<Positions>(c, platform, fetch, POSITIONS_FILE).catch(() => null) : null]);
  // Round 439: records outside Kew's words for the range; it says more than the food caution and stands in its place.
  const outside = rangeNote(d), food = outside?.text ?? foodNote(d.climate.status === 'ok', lists) ?? grownNote(d.climate.status === 'ok', me?.grown, d.occurrences, dayWords(GROWN_DAY), d.climate.status === 'ok' ? d.climate.records : null); // round 444: the last, a plant far more often seen planted than wild
  const under = d.listed?.grin ? grinUnder(lists) : null; // round 446: the record's line names what GRIN records
  const places = saidPlaces(placesOf(positions, d), d.climate.status === 'ok' ? tooFewForZone(d.climate.records) : null, !!food);
  const ownGuides = publishedFor(d.slug, genus), published = ownGuides?.n ? ownGuides : genusPointer(genus, genusRow.length, d.slug) ?? ownGuides;
  const growerCards = speciesRead?.cards ?? null;
  const g = guideForSpecies({ name: d.name.scientific, family: d.name.family ?? null });
  // Shown once posting is open (the editor's secret set), or where reports or a guide exist: before then the section would
  // invite a report no one can post.
  const growerTallies = growerCards?.length ? await tallies(platform, [...new Set(growerCards.map((c) => c.grower.id))]) : {};
  // Round 161 (the look hand-off's 55 c): with no report on this species, the live reports on other species of its genus,
  // counted from the registry's list and the genus's row of the index, and pointed to; none of them is shown or counted on
  // this page (rule 7).
  const relN = growerCards && !growerCards.length && genusRead ? Object.values(genusRead).reduce((a, n) => a + n, 0) : 0;
  const relatives = relN ? { genus, n: relN, href: `/guides?genus=${encodeURIComponent(genus)}` } : null;
  const growers = !postingOpen(platform) && !growerCards?.length && !g ? null : { relatives, tallies: growerTallies, lines: glanceLines(growerCards ?? []), cards: growerCards, guide: g ? { name: g.name, title: g.head.title, by: g.head.by, written: g.head.written, updated: g.head.updated, years: g.head.years, setting: g.head.setting, covers: coverOf(g, { name: d.name.scientific, family: d.name.family ?? null }), opening: openingLines(g.body) } : null };
  // Round 184 (the review hand-off's 68.18): each native region's browse page, by the name the record gives it, where
  // TDWG's table names it; a name it does not stands unlinked. Worked out here, so the page does not carry the table.
  const regionSlugs: Record<string, string> = {};
  for (const r of d.distribution?.native ?? []) { const code = regionOfOrigin(r.name); const x = code ? regionOf(code) : undefined; if (x) regionSlugs[r.name] = x.slug; }
  // Round 305 (the reviewer's reply 11; round 297's interface, a92ef4f3): every spot a list source can be drawn in, as
  // lists.ts draws it (`listSpots`); the page knows no source. A spot lists.ts leaves empty adds no key here, so a page
  // that takes no source is served the same data as before and draws nothing where the spot would be. lists.ts decides
  // whether "What it grows on" is drawn (null: no section and no index row), from its kinds and, by its switch
  // (GROUND_PHOTO_ALONE), whether a photograph alone opens it; the page draws only the photograph at its head.
  const photo = groundPhotoOf(d);
  // Round 315: the page says which sections it draws by the rule its `{#if}` reads, so a fact whose section is not drawn
  // is drawn nowhere and the closed list says why (lists.ts, `noHomeWords`).
  // Round 432: a plant that bears spores is given no flowering time, and no line that says why none is shown.
  // Round 436: nor is one that bears cones; and a seagrass no rock and no soil's temperature, read from maps of the land beside it.
  const spore = isSporePlant(d.name.family), noFlowers = spore || isConePlant(d.name.family);
  const hidden = [...(noFlowers ? ['flower'] : []), ...(isSeagrass(d.name.family, d.name.scientific) ? ['ground', 'cold'] : [])];
  const shownLists = hidden.length ? lists.map((s) => s && { ...s, cards: s.cards.filter((c) => !hidden.includes(c.section)) }) : lists;
  // Round 444 (reply 144): a plant of water is given no soil temperature, and its light sheet names the water over it.
  const water = isWaterPlant(d.distribution.kew?.lifeform, d.name.family);
  const spot = listSpots(shownLists, { lifeform: d.distribution.kew?.lifeform?.trim() || null, wildPhoto: !!photo, homes: { cold: coldSectionDrawn(d.climate), flower: fewFlowering(d) }, ...(water ? { withheld: WATER_WITHHELD } : {}) });
  const listRows = { what: spot.what, wild: spot.wild };
  // Round 427: the English names GBIF holds under an older name of the plant, with that name, among the names' sources.
  const commonNames = shownNames(names, d.slug);
  const namesRow = olderNameHtml(d, commonNames) + spot.names;
  // The land's rock is no answer to "What it grows on" for a plant of water, so the closed section and the page's index name none.
  const rocks = spot.ground?.html ? waterGround(spot.ground.html, d.distribution.kew?.lifeform, d.name.family) : '', said = rocks === (spot.ground?.html ?? '');
  const spots = {
    ...(spot.life ? { lifeRow: spot.life } : {}),
    ...(spot.traits ? { traitRows: spot.traits } : {}),
    ...(spot.cold ? { coldLine: spot.cold } : {}),
    ...(spot.flower ? { flowerRows: spot.flower } : {}),
    ...(spot.brief ? { briefRows: spot.brief } : {}),
    ...(namesRow ? { namesRow } : {}),
    ...(spot.asked ? { askedHtml: spot.asked } : {}),
    ...(under ? { grinUnder: under } : {}),
    ...(spot.ground ? { ground: { html: (photo ? groundPhotoHtml(d) : '') + (rocks ? `<div class="glines">${rocks}</div>` : '') + spot.ground.foot, photo: !!photo, closed: said ? spot.ground.closed : '', index: said ? spot.ground.index : '' } } : {})
  };
  const rlv = redListView(redList, { prediction: d.risk?.status === 'ok', cites: !!d.cites && ['ok', 'none', 'undecided'].includes(d.cites.status) });
  const wildWhy = wildExtinctWhy(d.climate, redList);
  const hemi = readHemi(cookies.get('cultifolio.hemi'));
  return {
    /** Round 388: the top bar's trail, the page's family and genus, each its browse page (round 184), and its name. Named here, so
     *  the server draws the bar as it stays; set by the page as it started, it pushed the search field aside. */
    trail: [...(d.name.family ? [{ label: d.name.family, href: `/family/${slugify(d.name.family)}` }] : []), { label: genus, href: `/genus/${slugify(genus)}` }, { label: d.name.scientific }],
    places,
    /** Round 414: what the weather stations of northern Chile say of this page's rain: the card's line, the sheet's sentences and their sources. */
    gauge: d.climate.status === 'ok' ? gaugeWords(d.climate) : null,
    ...spots,
    regionSlugs,
    growers,
    /** Round 462: the published guides of this plant, where there are any; round 464: or the way to its genus's. */
    ...(published ? { published } : {}),
    /** Round 276: the page's IUCN Red List entry (the category, the year, the link; never in the dossier or JSON-LD). */
    redList: rlv,
    redListHtml: redListHtml(rlv),
    /** Round 427 (the reviewer's reply 131): why a plant extinct in the wild has no climate; and, over a climate, that the plant is a food by GRIN. */
    ...(wildWhy ? { wildWhy } : {}),
    // Round 436: so its records are where it is recorded, not where it grows wild.
    ...(extinctInWild(redList?.entry) ? { wildGone: true as const } : {}),
    ...(food ? { food } : {}),
    ...(outside ? { outside: outside.place ? ('spot' as const) : ('records' as const) } : {}),
    ...(water ? { water: true as const } : {}),
    ...(spore ? { spore: true as const } : {}),
    ...(noFlowers ? { noFlowers: true as const } : {}),
    /** Round 395: how many the source counts in cultivation, a fact of The record; null where the index holds no
     *  count (the species list does not count every species, and none is never said of it). */
    grown: me?.grown ? [`${me.grown.toLocaleString('en-GB')} observation${me.grown === 1 ? '' : 's'}`, `marked captive or cultivated on iNaturalist, counted ${GROWN_DAY}`] : null,
    /** Round 278: Elsewhere's head, where the name was published and the type specimen, as markup drawn here (every word
     *  escaped there), so the page's script carries neither their words nor their markup. */
    elsewhereHead: publishedHtml(elsewhereView(d).published) + (typeHtml(typeWords(d.type, d.name.scientific)) ?? ''),
    /** Round 277: the fact list's row and the line, as markup (every word escaped there); null without a tally. */
    /** Round 291: the list sources' rows ride in the same two places, after the ecoregion's: a row of "What it is" and a
     *  line of "Where it grows wild", each drawn here (`listSpots`), so a source adds nothing to the page's script. */
    ecoRow: (eco ? ecoregionRowHtml(ecoregionRow(eco)) : '') + listRows.what || null,
    ecoHtml: eco ? ecoregionHtml(ecoregionWords(eco), d.climate.status === 'ok' ? mapAndClimate(eco, { rainMm: yearRain(d.climate.months, d.climate.annualRain).mm, koppen: koppenOf(d.climate.months)?.cls }) : null) : null,
    /** Round 305: the list sources' lines of "Where it grows wild", after "Introduced in" (the reviewer's reply 11, part
     *  1); with the ecoregion's line until then. No key where there are none. */
    ...(listRows.wild ? { wildRows: listRows.wild } : {}),
    viaPage: viaEntry ? { slug: viaEntry.slug, name: viaEntry.name } : null,
    /** The pages GBIF files this page's names under, when it reads no key for that reason (round eighty). */
    heldUnder,
    /** A hybrid of the list: its parents as Kew's file states them, and whether its links are Kew's own numbers (round eighty-one, H). */
    hybrid: hybrid ? { parents: hybrid.parents ?? null, kewLinked: kewNo.kew } : null,
    /** English common names, the index's choice first (round sixty-one; decision 7); a name the hand list sets back never the lead nor among the three shown first (round 314: `shownNames`). */
    commonNames,
    /** The old name this page was reached by, when the address was a synonym the backbone resolved (round thirty, R2-8). */
    was: shownWas,
    /** The other species of the reference that hold the old name too: the line then says so, and never that GBIF accepts this species as it (round seventy; triage-69 F1). */
    wasShared: sharedWith as Array<{ slug: string; name: string; authors?: string[] }>,
    /** The old name is that of a page merged into this one by the owner's decision (round eighty-three, A). */
    wasMerged,
    /** Species of the reference accepted under the old name: the line names them, and never says the backbone accepts this species as it. */
    wasAcceptedBy: acceptedElsewhere,
    /** The old name is one GBIF's backbone files under a subspecies or variety of this species, by the record's `name.infra` (round eighty-six; review-c C3). */
    wasBelow,
    /** The old name is one the record says Kew's file places in another plant, with that plant's page when one page here holds it (round eighty-six; review-c C1). */
    wasKew,
    /** The record's older names that are another species' accepted name here, with the record's authors. */
    namedElsewhere,
    /** The old name is the binomial of a variety the backbone places under this species, not of the species itself. */
    wasVariety: asVariety,
    /** The old name is a variety of a binomial the record lists as an older name of this species. */
    wasOfOlder: ofOlder,
    /** Round 405: the native range in words, and the line under the names, made here so the page's script carries neither. */
    range: rangeSaid(d.distribution.native.map((r) => unitName(r.name)), d.distribution.kew),
    units: unitsFor(cookies, request),
    // The grower's hemisphere, when their site has been saved on this device: seeds the months before the site store loads.
    hemiLat: hemi.lat,
    /** Round 409: the reader last chose each habitat's own months. */
    ownMonths: hemi.own,
    d: sent,
    genusRecord,
    siblings,
    genusClimate,
    siblingCount,
    genusAt,
    near,
    /** A hybrid's parents' habitat figures, by page id, each read from its own page; null for one not read (round eighty-seven, stage 2). */
    parentPages,
    /**
     * The three maps, drawn here (round 269): in the page's own HTML a mark each, filled by the hook (round eighty-three);
     * in a move inside the app's data each drawn whole, with the files they draw from for the service worker.
     */
    ...map,
    /** How many datasets the open records came from (the provenance line). */
    datasets: d.occurrences.datasets.length
  };
};
