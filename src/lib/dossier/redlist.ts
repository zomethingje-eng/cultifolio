/**
 * Round 276 (UX-4's round 111): which IUCN Red List assessment is a page's, by IUCN's written permission of 14 December
 * 2026: the global category, the year of the assessment and a link, nothing else, shown on the page only and never in a
 * species file, the CSV, the Atom feed, the Zenodo deposit, the GBIF derived dataset or JSON-LD.
 *
 * The rules (UX-4 111, "Which assessment is the page's"):
 *   1. A page that holds an IUCN id (its Wikidata item's P627, IUCN's SIS taxon id) is matched by it. Where the id names no
 *      latest global assessment (Wikidata's id is stale: IUCN gave the taxon a new one), the page is matched by name
 *      under rule 2, and one that matches nothing so is recorded as not taken, never as having no assessment (the
 *      owner's decision of 15 December, row 10).
 *   2. A page with none is matched by name: its accepted name first, then each homotypic synonym (Kew's rows filed under
 *      its entry and marked homotypic, or an orthographic variant). No name is matched by shortening, by a heterotypic
 *      synonym or by likeness: the words must be the same.
 *   3. An answer is taken only when it is one assessment, of a species, of global scope, and the latest. Read from IUCN's
 *      list of the latest global assessments of Plantae, so scope and latest hold by the list; a name of three words or
 *      more is not a species; two taxa under the page's names is two candidates. Not taken: the page keeps its line.
 *   4. Where IUCN assessed it under another name, the line says "assessed as" that name: a spelling, a homotypic synonym or
 *      Kew's name. An id whose assessment is of a name Kew sinks as a heterotypic synonym of the page's (Tulipa tarda's id
 *      assessed as T. urumiensis) is not taken: that assessment is of a plant Kew circumscribes otherwise (row 10).
 *
 * Pure: the build reads IUCN's answers (`scripts/redlist-read.ts`) and calls `matchRedList` for each page.
 */

import { esc, termLink } from '../ui/ref/server-markup';

/** One latest global assessment as IUCN's list gives it (the fields read; the rest is not kept for showing). */
export interface RedListAssessment {
  sis_taxon_id: number;
  assessment_id: number;
  taxon_scientific_name: string;
  red_list_category_code: string;
  assessment_date?: string | null;
  year_published?: string | null;
  url: string;
  latest?: boolean;
  scopes?: Array<{ code: string }>;
}

export interface RedListCategoryRow { code: string; version: string | null; description: { en: string } }

/** The words for a category code, as IUCN's own table gives them: the one description that is not "Unknown"; none where a code's versions disagree. */
export function categoryWords(code: string, table: readonly RedListCategoryRow[]): string | null {
  const ws = [...new Set(table.filter((r) => r.code === code && r.description?.en && r.description.en !== 'Unknown').map((r) => r.description.en))];
  return ws.length === 1 ? ws[0] : null;
}

const norm = (s: string) => s.replace(/×\s*/g, '× ').replace(/\s+/g, ' ').trim().toLowerCase();
const isSpecies = (name: string) => name.replace(/×\s*/g, '').trim().split(/\s+/).length === 2;

export interface RedListIndex { bySis: Map<number, RedListAssessment[]>; byName: Map<string, RedListAssessment[]> }

export function redListIndex(xs: Iterable<RedListAssessment>): RedListIndex {
  const bySis = new Map<number, RedListAssessment[]>(), byName = new Map<string, RedListAssessment[]>();
  for (const a of xs) {
    if (a.latest === false) continue;
    if (a.scopes && !a.scopes.some((s) => String(s.code) === '1')) continue;
    (bySis.get(a.sis_taxon_id) ?? bySis.set(a.sis_taxon_id, []).get(a.sis_taxon_id)!).push(a);
    const k = norm(a.taxon_scientific_name);
    (byName.get(k) ?? byName.set(k, []).get(k)!).push(a);
  }
  return { bySis, byName };
}

export type RedListMatch =
  | { status: 'taken'; how: 'id' | 'name' | 'synonym'; via?: string; staleId?: string; a: RedListAssessment }
  | { status: 'none'; asked: string[] }
  | { status: 'not-taken'; why: string };

/**
 * The page's assessment by the rules above. `names`: the accepted name first, then the homotypic synonyms; `heterotypic`:
 * the names Kew files under the page's entry as heterotypic synonyms.
 */
export function matchRedList(page: { iucnId?: string | null; names: readonly string[]; heterotypic?: readonly string[] }, idx: RedListIndex): RedListMatch {
  const species = (a: RedListAssessment) => isSpecies(a.taxon_scientific_name);
  if (page.iucnId) {
    const sis = Number(page.iucnId);
    const xs = Number.isInteger(sis) ? idx.bySis.get(sis) ?? [] : [];
    if (!xs.length) {
      const m = byName(page.names, idx);
      if (m.status === 'taken') return { ...m, staleId: page.iucnId };
      if (m.status === 'none') return { status: 'not-taken', why: `IUCN id ${page.iucnId} (from Wikidata) names no latest global assessment in IUCN's list, and no name of the page matches one` };
      return { status: 'not-taken', why: `IUCN id ${page.iucnId} (from Wikidata) names no latest global assessment in IUCN's list; by name, ${m.why}` };
    }
    if (xs.length > 1) return { status: 'not-taken', why: `IUCN id ${page.iucnId} names ${xs.length} latest global assessments` };
    if (!species(xs[0])) return { status: 'not-taken', why: `IUCN id ${page.iucnId} is of ${xs[0].taxon_scientific_name}, not a species` };
    const as = norm(xs[0].taxon_scientific_name);
    if (!page.names.some((n) => norm(n) === as) && (page.heterotypic ?? []).some((n) => norm(n) === as)) return { status: 'not-taken', why: `IUCN id ${page.iucnId} is assessed as ${xs[0].taxon_scientific_name}, which Kew sinks as a heterotypic synonym of the page's name` };
    return { status: 'taken', how: 'id', a: xs[0] };
  }
  return byName(page.names, idx);
}

function byName(names: readonly string[], idx: RedListIndex): RedListMatch {
  const found = new Map<number, { a: RedListAssessment; name: string; i: number }>();
  names.forEach((n, i) => {
    for (const a of idx.byName.get(norm(n)) ?? []) if (isSpecies(a.taxon_scientific_name) && !found.has(a.sis_taxon_id)) found.set(a.sis_taxon_id, { a, name: n, i });
  });
  if (!found.size) return { status: 'none', asked: [...names] };
  if (found.size > 1) return { status: 'not-taken', why: `two candidates: ${[...found.values()].map((f) => `${f.a.taxon_scientific_name} (IUCN ${f.a.sis_taxon_id})`).join(' and ')}` };
  const [f] = found.values();
  return f.i === 0 ? { status: 'taken', how: 'name', a: f.a } : { status: 'taken', how: 'synonym', via: f.name, a: f.a };
}

/**
 * The year of the assessment itself (its assessment date's year), else the year IUCN published it, and which. The page
 * shows the one year, the assessment's (the owner's decision of 15 December, row 11), as IUCN's own page leads with it.
 */
export function assessedYear(a: Pick<RedListAssessment, 'assessment_date' | 'year_published'>): { year: number; from: 'assessed' | 'published' } | null {
  const d = a.assessment_date && /^(\d{4})/.exec(a.assessment_date);
  if (d) return { year: +d[1], from: 'assessed' };
  const p = a.year_published && /^(\d{4})$/.exec(String(a.year_published).trim());
  return p ? { year: +p[1], from: 'published' } : null;
}

/* ---------- What the build stores, and the page reads (never the dossier) ---------- */

/**
 * One page's entry, as the build stores it for the species page's server: the category in IUCN's words with its code,
 * the year of the assessment, the link, and "assessed as" where IUCN's name is not the page's; `none` where IUCN's list
 * was read and holds no assessment of the page's names; `not-taken` where an answer could not be taken by the rules.
 * The three things the permission allows and nothing else: no criteria, text, trend or tag.
 */
export type RedListEntry = { c: string; w: string; y: number; u: string; as?: string } | 'none' | 'not-taken';

/** One shard of a read: the pages whose key hashes to it, with the version and the day read. */
export interface RedListShard { v: 1; version: string; day: string; pages: Record<string, RedListEntry> }

/** What the species page's server hands the page: the read's version and day, and the page's entry (null: not asked). */
export type RedListShown = { version: string; day: string; entry: RedListEntry | null };

/** The read the site serves: its version, the day, and how many shards. The build writes it last. */
export interface RedListNow { v: 1; version: string; day: string; shards: number }

/** The bucket's paths (R2 only: static/s is kept out of the Worker's assets, so nothing serves these as files). */
export const REDLIST_NOW = 's/redlist/now.json';
export const REDLIST_SHARDS = 256;
export const redListShardOf = (key: string, shards = REDLIST_SHARDS): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h % shards).toString(16).padStart(2, '0');
};
export const redListShardPath = (version: string, shard: string) => `s/redlist/${version}/${shard}.json`;

/** IUCN's citation year, the year of the version read ("2026-2" → 2026), never typed. */
export const citationYear = (version: string): string | null => /^(\d{4})-/.exec(version)?.[1] ?? null;

/** A page's entry from a match: the one the build stores. */
export function entryOf(m: RedListMatch, table: readonly RedListCategoryRow[], pageName: string): RedListEntry {
  if (m.status === 'none') return 'none';
  if (m.status === 'not-taken') return 'not-taken';
  const w = categoryWords(m.a.red_list_category_code, table);
  const y = assessedYear(m.a);
  // One year, the assessment's (row 11): an answer with no assessment date is not shown with the year IUCN published it.
  if (!w || y?.from !== 'assessed' || !/^https:\/\/www\.iucnredlist\.org\//.test(m.a.url)) return 'not-taken';
  const as = norm(m.a.taxon_scientific_name) !== norm(pageName) ? m.a.taxon_scientific_name : undefined;
  return { c: m.a.red_list_category_code, w, y: y.year, u: m.a.url, ...(as ? { as } : {}) };
}

/** Kew's rows the matcher reads: a name, its status, the entry it is filed under, and Kew's homotypic flag. */
export interface KewNameRow { id: string; name: string; status: string; accepted: string; homotypic: boolean }

/**
 * The names a page is matched by, from Kew's rows under its entry: the page's own name, Kew's name for the entry, then
 * every name filed under it that is homotypic or an orthographic variant (round 264's rule); and, apart, the names filed
 * under it that are neither (the heterotypic synonyms an id's "assessed as" may not be). Misapplied names are neither.
 */
export function pageNames(page: { name: string; entry: string | null }, kew: { byId: ReadonlyMap<string, KewNameRow>; under: ReadonlyMap<string, readonly KewNameRow[]> }): { names: string[]; heterotypic: string[] } {
  const own = page.entry ? kew.byId.get(page.entry) : undefined;
  const homo: string[] = [], hetero: string[] = [];
  for (const r of (page.entry && kew.under.get(page.entry)) || []) {
    if (r.status === 'Misapplied') continue;
    (r.status === 'Orthographic' || r.homotypic ? homo : hetero).push(r.name);
  }
  return { names: [...new Set([page.name, ...(own ? [own.name] : []), ...homo])], heterotypic: hetero };
}

/**
 * The words the page draws, put together by the species page's server so the page's script carries none of them: the
 * mark beside CITES's, the record's line, its citation, and the line under "Habitat in brief". Null where the line stays
 * as it was (no read, or an answer not taken).
 */
export type RedListView =
  | { kind: 'taken'; mark: string; text: string; as?: string; url: string; cite: string; brief: string; briefRest: string }
  | { kind: 'none' | 'not-asked'; text: string };

/** IUCN's citation on the record's line: the version's own year ("2026-2" is IUCN 2026), the version, the day read. */
export function redListCitation(version: string, day: string): string {
  const y = citationYear(version);
  return `IUCN${y ? ` ${y}` : ''}. The IUCN Red List of Threatened Species. Version ${version}; read ${day}. Shown with IUCN's permission.`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayWords = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso; };

/**
 * The record's Red List line as markup, drawn by the page's server (`server-markup.ts`): every word escaped there, the
 * word of art linked to its glossary entry. Null where the line stays as it was or says "not asked" (the component's own).
 */
export function redListHtml(v: RedListView | null): string | null {
  if (!v || v.kind === 'not-asked') return null;
  const rest = v.kind === 'taken' ? `${v.as ? ` as <i>${esc(v.as)}</i>` : ''}. <a href="${esc(v.url)}" rel="noopener">Read the assessment</a>. <span class="cr">${esc(v.cite)}</span>` : '';
  return `<p id="risk-iucn"><b>${termLink('term-iucn-red-list', 'IUCN Red List')}:</b> ${esc(v.text)}${rest}</p>`;
}

export function redListView(r: RedListShown | null, rest: { prediction: boolean; cites: boolean }): RedListView | null {
  if (!r) return null;
  const e = r.entry;
  if (e === null) return { kind: 'not-asked', text: `not asked: the page joined the index after version ${r.version} was read (${dayWords(r.day)}).` };
  if (e === 'none') return { kind: 'none', text: `no assessment on the IUCN Red List (version ${r.version}; asked ${r.day}).` };
  if (e === 'not-taken') return null;
  const more = [...(rest.prediction ? ["Kew's prediction"] : []), ...(rest.cites ? ['CITES'] : [])];
  return { kind: 'taken', mark: e.w, text: `${e.w}, assessed ${e.y}`, ...(e.as ? { as: e.as } : {}), url: e.u, cite: redListCitation(r.version, r.day), brief: `IUCN Red List: ${e.w}, assessed ${e.y}. More in`, briefRest: `${more.length ? `, with ${more.join(' and ')}` : ''}.` };
}
