/**
 * Photographs for the pages that show none, looked for again on iNaturalist once a month (round 461). A page's sets are read
 * once, by the build or the daily fill; an observation added, confirmed or given an open licence after that never reached it.
 * On 1 January 2027, 146 of 17,030 such pages could be given one: 31 first added since iNaturalist's open data was read in October.
 *
 * iNaturalist says in one request how many observations it holds of each of two hundred taxa (`species_counts`), so all of
 * the pages cost about 150 requests. Only a taxon with a photograph the rules may take has its sets read, by the same reader and
 * rules as the daily fill (`inat.photos`: open licences, research grade, or cultivated with identifications that agree;
 * Kew's names below the species). A page given none is not written: its record of the day it was asked before stands.
 *
 * Asked of the API itself, never of the open data on this PC, which holds none of these. The record carries
 * `MOST_VOTED_RULE`, so no later fill reads the page's set again from that older file and takes the photographs off.
 */
import type { JsonFetcher } from './fetch';
import type { Dossier } from './schema';
import type { DossierStore } from './corpus-run';
import { inatPhotoId } from './dedupe';
import { kindNamesOf, shownPhotos, type HeldNames } from './photo-kind';
import * as inat from './sources/inat';
import { MOST_VOTED_RULE, WILD_PER_TAXON } from './inat-open';

type Page = Pick<Dossier, 'key' | 'ids' | 'photos' | 'upstream'> & { name: { scientific: string }; links: Record<string, string | undefined> };
export type KewReading = { filter: (taxonName: string) => string | null; mark: string };
export type EmptyCounts = { empty: number; noTaxon: number; asked: number; requests: number; held: number; elsewhere: number; filled: number; photos: number; none: number; failed: number; lines: string[] };

/** Taxa a request, and the answers a request may hold (iNaturalist's most): a batch whose answer is longer is asked in halves. */
export const TAXA_A_REQUEST = 200, COUNTS_A_REQUEST = 500;
/** Days between two lookups of `--monthly`. */
export const EVERY_DAYS = 28;

/** How many photographs a page shows, by the page's own rule (`shownPhotos`: no pressed specimen, drawing, hand-hidden one or one another page holds), a paper's picture aside. */
const shows = (d: Page, held?: HeldNames | null) => shownPhotos((d.photos ?? []).filter((p) => p.src !== 'paper'), kindNamesOf(d as never, held ?? undefined)).length;
export const showsNone = (d: Page, held?: HeldNames | null) => shows(d, held) === 0;

/** The day a monthly lookup is next due, given the day of the last; null where it is due now. */
export function notDueTill(last: string | undefined, today: string): string | null {
  if (!last || !/^\d{4}-\d{2}-\d{2}$/.test(last)) return null;
  const due = new Date(Date.parse(`${last}T00:00:00Z`) + EVERY_DAYS * 86_400_000).toISOString().slice(0, 10);
  return today < due ? due : null;
}

const SETS = { wild: 'quality_grade=research&captive=false', cultivated: 'captive=true&identifications=most_agree' } as const;
export const countsUrl = (set: keyof typeof SETS, taxa: readonly number[]) =>
  `${inat.INAT}/observations/species_counts?taxon_id=${taxa.join(',')}&photo_license=cc0,cc-by,cc-by-sa&photos=true&${SETS[set]}&per_page=${COUNTS_A_REQUEST}`;

type Counted = { total_results: number; results: Array<{ count: number; taxon: { id: number; ancestor_ids?: number[] } }> };
/** Which of these taxa iNaturalist holds such an observation of, the taxa below each counted as its own; or why it did not answer. */
export async function heldOf(f: JsonFetcher, set: keyof typeof SETS, taxa: readonly number[], c: { requests: number }): Promise<Set<number> | string> {
  c.requests++;
  const r = await f<Counted>(countsUrl(set, taxa));
  if (r.status === 'none') return new Set();
  if (r.status !== 'ok') return ('detail' in r && r.detail) || r.status;
  if (r.data.total_results > COUNTS_A_REQUEST && taxa.length > 1) {
    const half = Math.ceil(taxa.length / 2), a = await heldOf(f, set, taxa.slice(0, half), c), b = typeof a === 'string' ? a : await heldOf(f, set, taxa.slice(half), c);
    return typeof a === 'string' ? a : typeof b === 'string' ? b : new Set([...a, ...b]);
  }
  const asked = new Set(taxa), out = new Set<number>();
  for (const x of r.data.results) if (x.count > 0) for (const t of [x.taxon.id, ...(x.taxon.ancestor_ids ?? [])]) if (asked.has(t)) out.add(t);
  return out;
}

/**
 * `--fill inat-empty` over every dossier. `ahead` asks several taxa's cultivated sets in one request where the fetcher can
 * (`inat-batch.ts`); `kewOf` is Kew's reading of a page's names below species. A dry run's store writes nothing.
 */
export async function fillInatEmpty(store: DossierStore, f: JsonFetcher, o: { held?: HeldNames | null; kewOf?: (d: Page) => KewReading | null; ahead?: (cultivated: number[]) => Promise<string | undefined>; now?: () => string; progress?: (c: EmptyCounts) => void } = {}): Promise<EmptyCounts> {
  const c: EmptyCounts = { empty: 0, noTaxon: 0, asked: 0, requests: 0, held: 0, elsewhere: 0, filled: 0, photos: 0, none: 0, failed: 0, lines: [] };
  const now = o.now ?? (() => new Date().toISOString());
  const pages: Array<{ file: string; taxon: number }> = [];
  // Every iNaturalist photograph the other pages show. One taken here as well would be hidden on both (`markShared`), and that page lose it.
  const taken = new Set<number>();
  for (const file of store.files()) {
    const d = store.read<Page>(file);
    if (!showsNone(d, o.held)) { for (const p of d.photos) { const i = inatPhotoId(p.url); if (i) taken.add(Number(i)); } continue; }
    c.empty++;
    // Only an id checked as this species' own (`inat.taxon`): another is the daily fill's to check first.
    if (!d.ids.inat || d.upstream?.['inat.taxon']?.status !== 'ok') { c.noTaxon++; continue; }
    pages.push({ file, taxon: d.ids.inat });
  }
  const has = { wild: new Set<number>(), cultivated: new Set<number>() };
  const unanswered = new Set<number>();
  const taxa = [...new Set(pages.map((p) => p.taxon))];
  for (let i = 0; i < taxa.length; i += TAXA_A_REQUEST) {
    const some = taxa.slice(i, i + TAXA_A_REQUEST);
    for (const set of ['wild', 'cultivated'] as const) {
      const got = await heldOf(f, set, some, c);
      if (typeof got === 'string') { if (!c.lines.includes(got)) c.lines.push(got); for (const t of some) unanswered.add(t); continue; }
      for (const t of got) has[set].add(t);
    }
    o.progress?.(c);
  }
  c.asked = pages.filter((p) => !unanswered.has(p.taxon)).length;
  c.failed = pages.length - c.asked;
  const found = pages.filter((p) => !unanswered.has(p.taxon) && (has.wild.has(p.taxon) || has.cultivated.has(p.taxon)));
  c.held = found.length;
  const refused = await o.ahead?.([...new Set(found.filter((p) => has.cultivated.has(p.taxon)).map((p) => p.taxon))]);
  if (refused) { c.failed += found.length; c.lines.push(refused); return c; }
  for (const { file, taxon } of found) {
    const d = store.read<Page>(file), kew = o.kewOf?.(d) ?? null;
    const own = { key: d.key, held: o.held ?? null, ...(kew ? { kew: kew.filter } : {}) };
    const wild = has.wild.has(taxon) ? await inat.photos(f, taxon, true, WILD_PER_TAXON, own) : null;
    const cult = has.cultivated.has(taxon) ? await inat.photos(f, taxon, false, 12, own) : null;
    const bad = [wild, cult].find((r) => r && r.status !== 'ok' && r.status !== 'none');
    if (bad) { c.failed++; const why = ('detail' in bad && bad.detail) || bad.status; if (!c.lines.includes(why)) c.lines.push(why); continue; }
    // Nor one this page holds already, marked as another species' page's too: it stays as it is.
    const theirs = new Set((d.photos ?? []).filter((p) => p.src === 'inat' && p.shared?.length).map((p) => p.id));
    const all = [...(wild?.status === 'ok' ? wild.data : []), ...(cult?.status === 'ok' ? cult.data : [])];
    const fresh = all.filter((p) => !taken.has(Number(p.id)) && !theirs.has(p.id));
    if (!fresh.length) { if (all.length) c.elsewhere++; else c.none++; continue; }
    const at = now(), stamp = `filled ${at.slice(0, 10)}`, mark = kew ? `; ${kew.mark}` : '';
    const ids = new Set(fresh.map((p) => p.id));
    d.photos = [...fresh, ...(d.photos ?? []).filter((p) => p.src !== 'inat' || !ids.has(p.id))];
    d.links.inat = `https://www.inaturalist.org/taxa/${taxon}`;
    if (wild?.status === 'ok') d.upstream['inat.photos.wild'] = { status: 'ok', at, detail: `from iNaturalist's API, asked again as the page showed no photograph: research-grade observations not marked captive with an open-licence photograph, ${MOST_VOTED_RULE}, ${WILD_PER_TAXON} at most; ${stamp}${mark}` };
    if (cult?.status === 'ok') d.upstream['inat.photos.cultivated'] = { status: 'ok', at, detail: `${inat.CULTIVATED_RULE}; ${stamp}` };
    // One the hand list hides gives the page nothing to show: left as it was.
    const n = shows(d, o.held);
    if (!n) { c.none++; continue; }
    store.write(file, d);
    c.filled++; c.photos += n;
    o.progress?.(c);
  }
  return c;
}
