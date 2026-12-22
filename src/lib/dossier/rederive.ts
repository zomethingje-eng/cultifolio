/**
 * What a re-derivation carries from the build before it, and the fetcher of an offline one, out of the builder so they
 * are tested (round sixty-seven; triage-66 N4, S-B4, S-B5): an offline run wrote "refused" for sources it never asked,
 * and carried "not asked: N photographs already from the GBIF download" onto dossiers that no longer had them.
 */
import type { JsonFetcher, FetchOptions, FetchResult } from './fetch';
import { fromWikidata, WD_NAMES } from './wikidata-names';
import { unchain, carriedParts } from './schema';
import { LITERATURE_OFF } from './sources/openalex';

type Upstream = { status: string; at?: string; detail?: string };

/** What an offline run's record says of a request it did not send (round 279: offline fails closed). */
export const NOT_READ_OFFLINE = 'not read offline';
const OCC_SEARCH = /\/occurrence\/search\?taxonKey=(\d+)&hasCoordinate=true/;
const POWER_HOST = 'power.larc.nasa.gov';

/**
 * What an offline run may send, each named by `--offline-ask` (round 279); none by default. `power`: NASA POWER for a
 * cell its cache on disk lacks. `gbif`: GBIF's occurrence search for a species the download left to the API path. A dry
 * run takes neither. `kept`: the answers an earlier pass that asked kept with the download (round eighty-nine), read in
 * place of asking; reading them sends nothing.
 */
export interface OfflineAsk { power?: boolean; gbif?: boolean; kept?: JsonFetcher }

/** The requests an offline run did not send: the species whose records were not read, and the POWER cells not asked. */
export interface OfflineStats { notRead: Set<number>; powerCells: number }

/** A fetcher that sends nothing: every request is answered as not read offline, its host named (round 279). */
export const closedFetcher: JsonFetcher = (async (url: string) => ({ status: 'skipped', detail: `${NOT_READ_OFFLINE}: ${new URL(url).host} not asked, nothing sent` })) as JsonFetcher;

/**
 * The fetcher of an offline re-derivation. Round 279 (the reviewer's reply 4, the owner's order: offline fails closed):
 * it sends nothing unless `ask` names it. Two UX-4 dry runs had sent about 533 anonymous requests each to GBIF's search
 * for the species the download left to the API path, because the fetcher passed those requests on by default.
 *
 * - The occurrence search for such a species: the answer kept from an earlier pass if there is one; otherwise, unless
 *   `ask.gbif`, not read offline and counted in `stats.notRead` (a dossier holds only its open records, so there is
 *   nothing on disk to derive from, and the page is said as not read, never as having no records).
 * - NASA POWER for a cell its cache lacks: unless `ask.power`, not asked and counted.
 * - `/species/{key}`, which the bulk fetcher asks on its own for a name's authorship: answered from the previous dossier.
 * - Anything else is `skipped`, not asked, and never `refused`: nothing refused the site.
 */
export function offlineFetcher(net: JsonFetcher, prevName: (key: number) => { key: number; scientific: string; authorship?: string | null } | null, ask: OfflineAsk = {}): JsonFetcher & { stats: OfflineStats } {
  const stats: OfflineStats = { notRead: new Set<number>(), powerCells: 0 };
  const f = async <T = unknown>(url: string, opts?: FetchOptions): Promise<FetchResult<T>> => {
    const host = new URL(url).host;
    if (host === POWER_HOST) {
      if (ask.power) return net<T>(url, opts);
      stats.powerCells++;
      return closedFetcher<T>(url, opts);
    }
    const occ = OCC_SEARCH.exec(url);
    if (occ) {
      if (ask.gbif) return net<T>(url, opts);
      const r = await (ask.kept ?? closedFetcher)<T>(url, opts);
      if (r.status === 'skipped' && r.detail?.startsWith(NOT_READ_OFFLINE)) {
        stats.notRead.add(Number(occ[1]));
        return { status: 'skipped', detail: `${NOT_READ_OFFLINE}: the download leaves this species to GBIF's search API, and an offline run sends nothing` };
      }
      return r;
    }
    const m = /\/species\/(\d+)$/.exec(url);
    if (m) {
      const prev = prevName(Number(m[1]));
      if (prev) return { status: 'ok', data: { key: prev.key, canonicalName: prev.scientific, scientificName: prev.scientific, authorship: prev.authorship ?? undefined } as unknown as T };
    }
    return { status: 'skipped', detail: `${host} not asked: offline re-derivation` };
  };
  return Object.assign(f as JsonFetcher, { stats });
}

/** The words a run says of what it did not send (round 279), or none when it sent everything it needed. */
export function offlineWords(s: OfflineStats): string[] {
  const out: string[] = [];
  if (s.notRead.size) {
    const keys = [...s.notRead].sort((a, b) => a - b);
    out.push(`${keys.length} species not read offline: the download leaves them to GBIF's search API, no answer is kept for them, and nothing was sent (${keys.slice(0, 20).join(', ')}${keys.length > 20 ? `, and ${keys.length - 20} more` : ''}); --offline-ask=gbif asks GBIF for them, in a build that writes`);
  }
  if (s.powerCells) out.push(`${s.powerCells} NASA POWER request${s.powerCells === 1 ? '' : 's'} not sent: a cell the cache on disk lacks; --offline-ask=power asks for them, in a build that writes`);
  if (!out.length) out.push('offline: no request sent');
  return out;
}

/** `--offline-ask=power,gbif` (round 279): what an offline run may send; a word it does not know is an error. */
export function parseOfflineAsk(v: string | undefined): { power: boolean; gbif: boolean } | { error: string } {
  if (v == null) return { power: false, gbif: false };
  const words = v.split(',').map((w) => w.trim()).filter(Boolean);
  const bad = words.filter((w) => w !== 'power' && w !== 'gbif');
  if (bad.length || !words.length) return { error: `--offline-ask takes power, gbif or both (--offline-ask=power,gbif); not ${bad.join(', ') || 'nothing'}` };
  return { power: words.includes('power'), gbif: words.includes('gbif') };
}

/** The upstream rows of the one derivation (range, records, climate), never carried row by row. */
export const CORE: ReadonlySet<string> = new Set(['gbif.occurrences', 'wcvp.distribution', 'climate', 'climate.extremes']);
/**
 * The rows a re-derivation never carries (round eighty-seven): OpenAlex's. Literature is off (round seventy-eight, the
 * owner's decision 2) on every path: an offline walk kept a September build's papers and its OpenAlex row, and Conophytum
 * calculus subsp. vanzylii listed seven papers against /about/how's "No page lists papers".
 */
export const NEVER_CARRIED: ReadonlySet<string> = new Set(['openalex']);

/** Literature off on a dossier, whatever build made it (round eighty-seven): no paper, and the row that says why. */
export function literatureOff(d: { literature: unknown[]; upstream: Record<string, Upstream> }, now = new Date().toISOString()): void {
  d.literature = [];
  d.upstream.openalex = { status: 'skipped', at: d.upstream.openalex?.status === 'skipped' && d.upstream.openalex.detail === LITERATURE_OFF ? d.upstream.openalex.at : now, detail: LITERATURE_OFF };
}

/**
 * A row carried from the build before, as a re-derivation carries it (round thirty-five, R1-10; round thirty-seven, R1-6):
 * "carried from build of <the day the source was asked> (rederive); that build: <what it said>"; a row already carried
 * keeps the build that asked and its words (`unchain`).
 */
export function carriedRow(u: { status?: string; detail?: string; at?: string }, prevBuilt: string | undefined): string {
  if (u.detail?.startsWith('carried from build of')) return unchain(u.detail)!;
  const from = carriedOrigin(u, prevBuilt, ' (rederive)');
  return u.detail ? `${from}; that build: ${u.detail}` : from;
}

/**
 * A row a build carries because the source refused, failed or was not asked this time (round eighty-seven, the second stop's
 * finding): the build that asked, the words it recorded ("that build: …") and what this build got ("this build: …"). The
 * builder wrote "carried from build of …; this build: …" and dropped the asking build's words: a summary's proof
 * (`recordedProof`), a range's source, the download a set of records was read from. A row already carried keeps its
 * origin and its words. `origin` overrides the origin of a row not yet carried (the range's snapshot names the build).
 */
export function carriedDetail(u: { status?: string; detail?: string; at?: string }, prevBuilt: string | undefined, thisBuild: string, origin?: string): string {
  // Read by `carriedParts` (round eighty-seven; review M3): the asking build's words whole, though they hold "; that build: ".
  const chained = carriedParts(u.detail);
  const from = chained ? chained.origin : (origin ?? carriedOrigin(u, prevBuilt));
  const that = chained ? chained.that : u.detail;
  return `${from}${that ? `; that build: ${that}` : ''}; this build: ${thisBuild}`;
}
/** A row that says iNaturalist was not asked because the GBIF download already gave wild photographs. */
export const claimsDownloadPhotos = (u?: { status?: string; detail?: string }) => u?.status === 'skipped' && /already from the GBIF download/.test(u.detail ?? '');

/**
 * The rows a re-derivation skipped, carried from the previous build with `carried`'s note: never a row of the one
 * derivation (carried as one snapshot or not at all, so a row of the previous build's never says "ok" over a climate this
 * build did not read), and never "not asked: already from the GBIF download" without wild photographs from the download
 * in the dossier: without them the source is open again, so `--fill inat` asks it.
 */
export function carryRederivedRows(prev: { upstream?: Record<string, Upstream> }, d: { upstream: Record<string, Upstream>; photos: Array<{ src: string; captive?: boolean }> }, carried: (u: Upstream) => string | undefined, now = new Date().toISOString()): void {
  for (const k of Object.keys(prev.upstream ?? {})) {
    const was = prev.upstream![k];
    if (d.upstream[k]?.status !== 'skipped' || !was) continue;
    if (CORE.has(k) || NEVER_CARRIED.has(k)) continue;
    if (claimsDownloadPhotos(was) && !d.photos.some((p) => p.src === 'gbif' && !p.captive)) {
      d.upstream[k] = { status: 'skipped', at: now, detail: 'the wild photographs the GBIF download once gave are not in this dossier; iNaturalist is to be asked again (--fill inat)' };
      continue;
    }
    d.upstream[k] = { ...was, detail: carried(was) };
  }
}

/**
 * The build a carried row names: the one that asked the source, which is the row's own time, not the day of the build it
 * is carried from when that build was itself a re-derivation (round seventy-one; self-review 70 S-B10: 214 of 214 sampled
 * Wikidata rows read "carried from build of" a day one to three days after the read, and the 90-day limit ran late).
 */
export function carriedOrigin(u: { at?: string }, prevBuilt: string | undefined, note = ''): string {
  const days = [u.at, prevBuilt].map((x) => x?.slice(0, 10)).filter((x): x is string => !!x && /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
  return `carried from build of ${days[0] ?? '?'}${note}`;
}

/**
 * Whether a build that skipped iNaturalist keeps the previous build's iNaturalist id (round eighty, agent I), and if so
 * sets it on the new dossier: where this build has no id, or the same one, or where the previous was checked (`inat.taxon`
 * "ok") and this build's (an item's, unchecked) is another. Never when iNaturalist was asked: then the build's own check
 * decides. Nor another id than the one the list's second rule counted (round 353), which a build that skips iNaturalist
 * records as "ok".
 */
export function keptInatId(prev: InatPage, d: InatPage, skipped: boolean): boolean {
  const was = prev.ids?.inat;
  if (!skipped || !was) return false;
  if (d.ids.inat && d.ids.inat !== was && (prev.upstream?.['inat.taxon']?.status !== 'ok' || d.upstream['inat.taxon']?.status === 'ok')) return false;
  d.ids.inat = was;
  d.links.inat = prev.links?.inat ?? `https://www.inaturalist.org/taxa/${was}`;
  return true;
}


type InatPage = { ids: { inat?: number }; links: Record<string, string | undefined>; upstream: Record<string, Upstream>; built?: string };
/**
 * The rows that go with an id kept (`keptInatId`) and that the photographs' carry does not bring: the taxon row, and a set
 * the previous build answered with none (no photograph to carry). Each says it is carried, from which build, and this
 * build's reason.
 */
export function carryInatRows(prev: InatPage, d: InatPage): void {
  for (const src of ['inat.taxon', 'inat.photos.wild', 'inat.photos.cultivated']) {
    const was = prev.upstream?.[src];
    if (d.upstream[src]?.status !== 'skipped' || !was || !['ok', 'none'].includes(was.status) || (src !== 'inat.taxon' && was.status === 'ok')) continue;
    const chained = was.detail?.startsWith('carried from build of');
    const origin = chained ? was.detail!.replace(/;.*$/, '') : carriedOrigin(was, prev.built);
    d.upstream[src] = { ...was, detail: `${origin}${was.detail && !chained ? ` (that build: ${was.detail})` : ''}; this build: ${d.upstream[src].detail ?? 'skipped'}` };
  }
}

/**
 * A set of iNaturalist's photographs a fill or a build read (`ok`), kept by a build that did not ask iNaturalist (round
 * eighty-one, review B3). Its record is kept whole: the rule's words, which `cultivatedSettled` and the fill read, the day
 * it was filled (`filled <day>`, its `at`) and the mark of Kew's file, with the build that kept it said after them. Before,
 * the detail became "carried from build of <the earlier of the read's day and the page's last build>; this build: …": the
 * set was no longer settled, so the next fill asked it again, and the page's Provenance named a build that never read it.
 * A row kept again names the latest build that kept it, once.
 */
export const KEPT_BY = '; kept by the build of ';
export function keptInatSetRow(was: Upstream, thisBuild: string | undefined, day: string): Upstream {
  const base = (was.detail ?? '').replace(/; kept by the build of \d{4}-\d{2}-\d{2} \(this build: .*\)$/s, '');
  return { ...was, detail: `${base}${KEPT_BY}${day} (this build: ${thisBuild ?? 'not asked'})` };
}
/** Whether a carried row is a set to keep whole (`keptInatSetRow`): a photograph set answered, not a row already carried. */
export const keepsInatSet = (src: string, was: Upstream | undefined): boolean => /^inat\.photos\./.test(src) && was?.status === 'ok' && !(was.detail ?? '').startsWith('carried from build of');

type Names = { name?: { vernacular?: Array<{ source?: string }> }; upstream?: Record<string, Upstream> };
/**
 * Wikidata's English names, carried with their record by a re-derivation (round eighty-one, review B1). A page without a
 * GBIF key takes its names from the Wikidata item its build asks (`buildKewDossier`); an offline re-derivation asks none,
 * so it built the page with no names while `carryRederivedRows` carried the record that says they were taken ("1 English
 * name taken: "jade plant""), and the page lost them. Where the page's `wikidata.names` row is the previous build's,
 * carried, and this build has no Wikidata name, the previous build's Wikidata names come with it. True when carried.
 */
export function carryWdNames(prev: Names, d: { name: { vernacular: Array<{ source?: string }> }; upstream: Record<string, Upstream> }): boolean {
  const was = prev.upstream?.[WD_NAMES], row = d.upstream[WD_NAMES];
  if (!was || !row || row.status !== was.status || !(row.detail ?? '').startsWith('carried from build of')) return false;
  const theirs = (prev.name?.vernacular ?? []).filter((v) => fromWikidata(v as { source: string }));
  if (!theirs.length || d.name.vernacular.some((v) => fromWikidata(v as { source: string }))) return false;
  d.name.vernacular = [...d.name.vernacular, ...theirs];
  return true;
}
