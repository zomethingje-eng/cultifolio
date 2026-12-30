import { json } from '@sveltejs/kit';
import { forBuild } from '$lib/server/build';
import { workerKey } from '$lib/server/worker-cache';
import type { RequestHandler } from './$types';
import { searchAnswer, corpusNow, searchRegions, warmSearch, product } from '$lib/server/dossiers';
import { broadRegion } from '$core/regions';
import { regionsTyped, regionWords } from '$core/region-names';
import { slugify } from '$core/names';
import { limited } from '$lib/server/sync';
import { droppedLabel, nearAnswer, genusReading, genusOfReading, leftOut, shorterReadings, nearestGenus, nearlyNames, rankedWords, MISSPELT_GENUS } from '$core/search';
import { lookupOf } from '$lib/server/lookup';
import { placeSpelt as placeSpeltAs, sentenceOf } from '$lib/browse/suggest';
import { listAlone } from '$lib/browse/houseplants';
import { genusOf } from '$core/names';

/**
 * GET /api/search?q=<text>&n=<limit>&c=<corpus> — the catalogue search, answered from the index the Worker holds in
 * memory with the same ranking the front page used to run over the whole index in the browser. The browser fetched the
 * 4 MB index for the first keystroke; at a few tens of thousands of species that would be unusable, and the index is
 * the one thing the site's size would grow (round thirty-nine, the index). What is sent is the text typed into a
 * public catalogue's search box, never a plant's record; /about/how lists it.
 *
 * Under a manifest that names the search's key files (round seventy-seven; $core/search-files) the query is answered
 * from a few of them and the index is never read; under one built before, the build's postings name the few entries a
 * query can match, prepared for the request; without one
 * the prepared index is built once per index load (a `WeakMap` on the loaded array, so a corpus refresh prepares the
 * new one and lets the old go). The browser may keep an answer for a day under the corpus id, and `no-store` when asked
 * under another id (round thirteen, 4; round sixteen, 12).
 *
 * A query reached here and counted against the address unless the adapter's own cache held its exact URL (the adapter
 * keeps a public answer under its full URL; round sixty-seven, triage-66 S7, puts the client's build in that URL). So each answer is put in the Worker's cache (the Cache API) for a day, under
 * the corpus it came from and the query as cleaned, and a second reader typing the same thing is answered from there,
 * uncounted (round sixty; the server review, 15; the corpus review, 17).
 *
 * The answer is a list of hits. When nothing matched the query as written and its first two words found something
 * (`relaxedQuery`), those are the hits, and the answer says so, so the page can say "Showing results for …" (round
 * sixty): asked with `&shape=2`, the answer is always `{ hits, relaxed?: { query } }`; asked without (a page from an
 * older build, the picker, compare), it stays a plain list, and the retry is named in the `x-search-relaxed` header
 * (the query, URI-encoded), so no page that reads a list is handed an object.
 */
/**
 * The query as the search reads it: normalised (NFC) first, then anything that is not a letter, a mark, a digit or one
 * of the few marks a pasted name carries (a bracket, a full stop, "&", a quote, "×") becomes a space, since the tokeniser
 * splits on it anyway; then cut to 80 characters, counted as characters, not UTF-16 units (round sixty; A28: two
 * spellings of one long query could be cut at different places, and a cut could split a character in two). The route
 * refused "Lithops ’Ruby’" (iOS writes every apostrophe as ’), "copiapoa, cinerea" and "Aloe/Gasteria" with a 400 the
 * page showed as "Nothing matches" (round forty, R1-1). The quotes and the citation marks stay so the search can drop a
 * cultivar and an author (round sixty). A query with no letter or digit is an empty search. NFKC, not NFC, and the
 * format characters (`\p{Cf}`: a zero-width space, a soft hyphen) taken out first: they split a word, and full-width
 * letters matched nothing (round sixty-two; A7).
 */
export const _clean = (q: string) => [...q.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/[^\p{L}\p{M}\p{N}().&'"‘’“”×-]+/gu, ' ').trim()].slice(0, 80).join('').trim();
export const _MAX_HITS = 100;
/** The furthest a page of hits may start (`at`, round eighty): past it a query is asked to narrow, never paged. */
export const _MAX_AT = 2000;
const DEFAULT_HITS = 60;
const CACHE_S = 86_400;

export const GET: RequestHandler = async ({ url, platform, fetch, getClientAddress }) => {
  const q = _clean([...(url.searchParams.get('q') ?? '')].slice(0, 200).join(''));
  if (!/[\p{L}\p{N}]/u.test(q)) return json(url.searchParams.get('shape') === '2' ? { hits: [] } : [], { headers: { 'cache-control': forBuild(url, `public, max-age=${CACHE_S}`) } });
  const n = Math.min(_MAX_HITS, Math.max(1, Number(url.searchParams.get('n')) || DEFAULT_HITS));
  // Where the hits start among all that answer (round eighty; review-w 2, review-p 3): the page's "Show more".
  const at = Math.min(_MAX_AT, Math.max(0, Math.floor(Number(url.searchParams.get('at'))) || 0));
  const asked = (url.searchParams.get('c') ?? '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 40);
  const c = await corpusNow(platform, fetch);
  // Kept only under the corpus and the build it was asked under (round sixty-seven; triage-66 S7: `forBuild`).
  const headers = (corpus: string) => ({ 'cache-control': asked === corpus ? forBuild(url, `public, max-age=${CACHE_S}`) : 'no-store' });
  const edge = platform?.caches?.default;
  // The case kept: an author citation is read by its capitals. Keyed by the build too (round sixty-nine; triage-68 W3,
  // S-F6), so a change to the reading or the order is never answered from the last build's copies; the hand-bumped
  // `search6` prefix it replaces was not bumped for round sixty-eight's family rule.
  const key = workerKey('search', { c: c.corpus, n, q, ...(at ? { at } : {}) });
  const shaped = url.searchParams.get('shape') === '2';
  // `near`: the hits came by a similar spelling, so the picker can say "similar spelling" (round sixty-two; A7, B2).
  // `relaxed.left`: the reading matched and left these typed words out (an author, a cultivar, "sp."), where a relaxed
  // answer without it is a retry, after nothing matched as written (round sixty-two; the verification review's search 3).
  // `narrow`: every word the answer must hold is too common to list from the key files, and the query is more than one
  // word (round seventy-seven; $core/search-files): no hits, and the page asks for another letter or word.
  type Relaxed = { query: string; left?: string };
  // `total`: how many species answer, `kept`: how many of them can be listed, past which the page asks for another
  // letter (round eighty; review-w 2, review-p 3: "60 matches" was the cap). `regions`: the regions of origin the query
  // names, each with the Origin grouping's row it falls under (review-w 6).
  type Region = { name: string; row: { id: string; label: string } };
  // `held`: a query of two words or more that nothing answers, whose first word is a genus of the reference (round 104;
  // the third hand-off's 15a: "monstera albo" ended at "Nothing in the reference matches" beside 14 Monstera). The genus,
  // its count and its family, never its species as hits: the page names the genus and says what the reference lists.
  type Held = { genus: string; n: number; slug: string; family?: string };
  type Counted = { total?: number; kept?: number; regions?: Region[]; held?: Held };
  const answer = (corpus: string, hits: unknown[], relaxed: Relaxed | undefined, near: boolean, narrow = false, k: Counted = {}) =>
    new Response(JSON.stringify(shaped ? { hits, ...(relaxed ? { relaxed } : {}), ...(near ? { near } : {}), ...(narrow ? { narrow } : {}), ...(k.total !== undefined ? { total: k.total } : {}), ...(k.kept !== undefined ? { kept: k.kept } : {}), ...(at ? { at } : {}), ...(k.regions?.length ? { regions: k.regions } : {}), ...(k.held ? { held: k.held } : {}) } : hits), { headers: { 'content-type': 'application/json', ...headers(corpus), ...(relaxed ? { 'x-search-relaxed': encodeURIComponent(relaxed.query) } : {}), ...(relaxed?.left ? { 'x-search-left': encodeURIComponent(relaxed.left) } : {}), ...(near ? { 'x-search-near': '1' } : {}), ...(narrow ? { 'x-search-narrow': '1' } : {}), ...(k.total !== undefined ? { 'x-search-total': String(k.total) } : {}), ...(k.kept !== undefined ? { 'x-search-kept': String(k.kept) } : {}), ...(k.regions?.length ? { 'x-search-regions': encodeURIComponent(JSON.stringify(k.regions)) } : {}), ...(k.held ? { 'x-search-held': encodeURIComponent(JSON.stringify(k.held)) } : {}) } });
  const heldOf = (h: unknown): Held | undefined => {
    const x = h as Held | null;
    return x && typeof x.genus === 'string' && Number.isInteger(x.n) && typeof x.slug === 'string' ? { genus: x.genus, n: x.n, slug: x.slug, ...(typeof x.family === 'string' ? { family: x.family } : {}) } : undefined;
  };
  const counted = (x: { total?: unknown; kept?: unknown; regions?: unknown; held?: unknown }): Counted => ({
    ...(heldOf(x.held) ? { held: heldOf(x.held) } : {}),
    ...(Number.isInteger(x.total) ? { total: x.total as number } : {}),
    ...(Number.isInteger(x.kept) ? { kept: x.kept as number } : {}),
    ...(Array.isArray(x.regions) ? { regions: (x.regions as Region[]).filter((r) => r && typeof r.name === 'string' && r.row && typeof r.row.id === 'string' && typeof r.row.label === 'string') } : {})
  });
  // A sentence that names a place (round 366, `placeSentence`) is no species' name: its places are /api/suggest's, and no
  // species answers it. "plants native to mexico" was retried as "plants native" and answered Neptunia gracilis.
  if (sentenceOf(q)) return answer(c.corpus, [], undefined, false, false, { total: 0 });
  // A cache that fails to answer is a search, not a 500.
  const hit = edge ? await edge.match(key).catch(() => undefined) : undefined;
  if (hit) {
    // Kept as `{ hits, relaxed? }` whichever shape was asked, and answered in the shape this request asks for.
    const kept = (await hit.json().catch(() => null)) as { hits?: unknown; relaxed?: { query?: unknown; left?: unknown }; near?: unknown; narrow?: unknown; total?: unknown; kept?: unknown; regions?: unknown; held?: unknown } | null;
    if (kept && Array.isArray(kept.hits)) return answer(c.corpus, kept.hits, typeof kept.relaxed?.query === 'string' ? { query: kept.relaxed.query, ...(typeof kept.relaxed.left === 'string' ? { left: kept.relaxed.left } : {}) } : undefined, kept.near === true, kept.narrow === true, counted(kept));
  }
  // The reads every search makes first (the directories of its words, the tables and blocks), started before the address's
  // allowance is asked, so the two overlap (round eighty: a cold search waited on each in turn); nothing is ranked or
  // answered before the allowance says yes.
  warmSearch(c, platform, fetch, q);
  // The limit answers with a Retry-After the page turns into "try again in N minutes", not "could not be reached" (round forty, R1-3).
  const stop = await limited(platform, getClientAddress, 'search');
  if (stop) return stop;
  // The build's postings name the entries the query can match, and only those are ranked (round fifty-six, 1); without
  // a manifest, the whole index prepared with the index. A posting file the bucket lacks leaves the whole index prepared
  // for the request, under a rate bucket of its own: that is a second's work at fifty thousand species (round fifty-five, 4).
  const miss = () => limited(platform, getClientAddress, 'searchmiss');
  // The regions the query names, read beside the search (a small file, held once read).
  const regionNames = searchRegions(c, platform, fetch);
  let a = await searchAnswer(platform, fetch, q, n, miss, c, at);
  if ('stop' in a) return a.stop;
  // Last, a genus followed by capitalised words that nothing answered, not by a similar spelling of a whole epithet nor
  // by its first two words, is a cultivar of the genus ("Echeveria Lola", "Haworthia Big Band"): answered by the genus,
  // and only when the first word is a genus of the reference, by the answer's own names, so a common name in title case
  // never shrinks to its first word (round sixty-two; the verification review's search 1 and 2; A7, B2).
  // Still nothing: the last word read from fewer of its letters (`shorterReadings`; round eighty-four, review-s S10:
  // "lithops lesleyi" and "sansiveria", two letters off, found nothing), the first reading that answers kept and named, as
  // a retry is ("Showing results for “lithops lesl”"). At most four more searches, only for a query nothing answered; a
  // reading too common to list is passed over.
  // A first word two letters from one genus of the reference and no other (`nearestGenus`; round eighty-five, review-s
  // S6: "mamilaria" answered Cocos nucifera, "euforbia obesa" nothing) is read as that genus, and the answer says so.
  // Before a similar spelling of another word too ("sansevera" answered two Dracaenas by a word of their older names).
  // A cultivar typed without quotes (round 184, the review hand-off's 68.9): the first word a genus of the reference as
  // typed, two words or more after it, and nothing answering as written ("echeveria perle von nurnberg" was read as
  // "echeveria perle" and answered Echeveria perezcalixii by a similar spelling, which Enter opened). It is answered as
  // "monstera albo" is: no species guessed, the genus held below. A one-word slip in an epithet ("lithops lesleyi") keeps
  // its similar spellings.
  let cultivar = false;
  {
    const ws = q.trim().split(/\s+/);
    if (ws.length >= 3 && !a.narrow && !at && (!a.hits.length || nearAnswer(a.relaxed?.query ?? q, a.hits))) {
      const first = ws[0].replace(/[^\p{L}-]/gu, '').toLowerCase();
      const genera = await lookupOf(c, platform, fetch).genera();
      if (first.length >= 2 && [...genera.keys()].some((x) => x.toLowerCase() === first)) { a = { hits: [], corpus: a.corpus }; cultivar = true; }
    }
  }
  // A place spelt as typed is never read as a genus a letter or two off (round 184, 68.2: "Atacama" answered "Showing
  // results for Atalaya", "Patagonia" Pentagonia).
  const placeNames = await regionNames;
  const typed = regionWords(q).join(' ');
  const placeSpelt = !!typed && (placeSpeltAs(q) || !!placeNames?.some((n) => regionWords(n).join(' ') === typed));
  // Nor an everyday name of two words or more, a letter wrong in each at most, of the first species found (round 396:
  // "peace lilly" was read as "Peuce lilly").
  const misspelt = MISSPELT_GENUS[q.trim().toLowerCase()];
  if (misspelt && !a.narrow && !at) {
    const s = await searchAnswer(platform, fetch, misspelt, n, miss, c, at);
    if ('stop' in s) return s.stop;
    if (s.hits.length) a = { ...s, relaxed: { query: misspelt } };
  }
  const everydaySlip = a.hits.length > 0 && rankedWords(q).length > 1 && !!nearlyNames(q, a.hits[0]);
  if ((!a.hits.length || nearAnswer(q, a.hits)) && !a.narrow && !at && !a.relaxed && !cultivar && !placeSpelt && !everydaySlip) {
    const ws = q.trim().split(/\s+/);
    // The reference's genera and its older names' (`older-genera.json`, absent in a corpus built before).
    const older = ws.length <= 3 && rankedWords(q).length === ws.length ? await product<Array<[string, number]>>(c, platform, fetch, 'older-genera.json').catch(() => null) : null;
    const g = ws.length <= 3 && rankedWords(q).length === ws.length ? nearestGenus(ws[0], [...(await lookupOf(c, platform, fetch).genera()).keys(), ...(Array.isArray(older) ? older.map(([x]) => x) : [])]) : null;
    if (g) {
      const read = [g, ...ws.slice(1)].join(' ');
      const s = await searchAnswer(platform, fetch, read, n, miss, c, at);
      if ('stop' in s) return s.stop;
      if (!s.narrow && s.hits.length) a = { ...s, relaxed: { query: s.relaxed?.query ?? read } };
    }
  }
  // A reading of fewer letters answers only as written, never by a similar spelling of it (round eighty-five, review-s
  // S6: "sansiveria" took "sansiveri", one letter from two obscure Dracaenas' older names, and stopped there, where
  // "sans" is every Dracaena once a Sansevieria).
  if (!a.hits.length && !a.narrow && !at && !a.total && !cultivar && !placeSpelt && !genusReading(q)) {
    // Only a phrase whose first word is a genus here (round eighty-six; review S's S2: "false roselle" was read as "false rose").
    const genera = new Set([...(await lookupOf(c, platform, fetch).genera()).keys()].map((g) => g.toLowerCase()));
    for (const shorter of shorterReadings(q, (w) => genera.has(w.toLowerCase()))) {
      const s = await searchAnswer(platform, fetch, shorter, n, miss, c, at);
      if ('stop' in s) return s.stop;
      if (!s.narrow && s.hits.length && !s.relaxed && !nearAnswer(shorter, s.hits)) { a = { ...s, relaxed: { query: shorter } }; break; }
    }
  }
  const genus = !a.hits.length && !a.narrow ? genusReading(q) : null;
  if (genus) {
    const g = await searchAnswer(platform, fetch, genus, n, miss, c, at);
    if ('stop' in g) return g.stop;
    const own = g.hits.filter((h) => genusOfReading(genus, genusOf(h.name)));
    // Counted only when every hit is the genus's: then the genus's count is the answer's.
    if (own.length) a = { hits: own, corpus: g.corpus, relaxed: { query: genus }, ...(own.length === g.hits.length && g.total !== undefined ? { total: g.total } : {}), ...(own.length === g.hits.length && g.kept !== undefined ? { kept: g.kept } : {}) };
    else if (g.narrow) a = { hits: [], corpus: g.corpus, relaxed: { query: genus }, narrow: true };
  }
  if (listAlone(q, !!a.relaxed || nearAnswer(q, a.hits))) a = { hits: [], corpus: a.corpus, total: 0 };
  const { hits, corpus } = a;
  const narrow = a.narrow === true;
  // The words used, when the reading that answered dropped some of the query (an author, a quoted cultivar, "sp."):
  // named in the answer as a retry's are (round sixty-two; B2), with what it left out (search 3).
  const dropped = a.relaxed || narrow ? null : droppedLabel(q, hits);
  const left = dropped ? leftOut(q) : null;
  const relaxed: Relaxed | undefined = a.relaxed ?? (dropped ? { query: dropped, ...(left ? { left } : {}) } : undefined);
  const near = nearAnswer(a.relaxed?.query ?? q, hits);
  const names = await regionNames;
  // A region by a typing error only where no species answered the query as typed (round eighty-four; review-s S12).
  const regions = names ? regionsTyped(q, names, !hits.length || near).map((name) => { const label = broadRegion(name); return { name, row: { id: slugify(label), label } }; }) : [];
  // The genus that is held (round 104; the third hand-off's 15a): after every reading above, nothing answers, and the
  // query's first word, as typed, is a genus of the reference (`genera.json`, read by the readings above already). One
  // more search, of the genus alone, for its family; its species are not given as hits (rule 3).
  let held: Held | undefined;
  const words = q.trim().split(/\s+/);
  if (!hits.length && !narrow && !at && words.length >= 2) {
    const first = words[0].replace(/[^\p{L}-]/gu, '').toLowerCase();
    const genera = await lookupOf(c, platform, fetch).genera();
    const g = first.length >= 2 ? [...genera.keys()].find((x) => x.toLowerCase() === first) : undefined;
    const n = g ? genera.get(g) ?? 0 : 0;
    if (g && n > 0) {
      const s = await searchAnswer(platform, fetch, g, 6, miss, c, 0);
      const family = 'stop' in s ? undefined : s.hits.find((h) => genusOf(h.name) === g)?.family;
      held = { genus: g, n, slug: slugify(g), ...(family ? { family } : {}) };
    }
  }
  const k: Counted = { ...(a.total !== undefined ? { total: a.total } : {}), ...(a.kept !== undefined ? { kept: a.kept } : {}), ...(regions.length ? { regions } : {}), ...(held ? { held } : {}) };
  // Kept only under the corpus the answer is from (the key names the corpus loaded above, which is the one searched).
  if (edge && corpus === c.corpus) {
    const put = edge.put(key, new Response(JSON.stringify({ hits, ...(relaxed ? { relaxed } : {}), ...(near ? { near } : {}), ...(narrow ? { narrow } : {}), ...k }), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${CACHE_S}` } })).catch(() => { /* the answer is given; a copy not kept at the edge is searched again next time */ });
    if (platform?.context?.waitUntil) platform.context.waitUntil(put);
    else await put;
  }
  return answer(corpus, hits, relaxed, near, narrow, k);
};
