/**
 * Round 278 (UX-4's round 113): the type specimen of a page's name, from GBIF's type-only download of preserved
 * specimens, under the owner's decisions of 15 December (row 9).
 *
 * A record is read for a page in one of two ways:
 *   A, its typified name: GBIF's `typifiedName` names the page's own name, or a name Kew files under the page's entry as a
 *      homotypic synonym or a spelling, with Kew's author;
 *   B, its identification alone (no typified name): the herbarium's name for the sheet is such a name, with Kew's author,
 *      and the record is a holotype, lectotype, isotype, isolectotype, syntype or isosyntype collected no later than the
 *      year Kew gives for the name that bears the type (a new combination's basionym). Never a neotype or an epitype so.
 * Both: CC0 and CC BY records only, the herbarium's own specimens only (PRESERVED_SPECIMEN, not a paper's citation).
 *
 * The owner's rule B, with three guards:
 *   - the guard: herbaria that disagree on the lead (two holotypes in two herbaria) give no line;
 *   - the elimination test: a B record is left out where Kew places under the page's species a name that is not homotypic
 *     with it (a heterotypic synonym, or an accepted infraspecific taxon other than the autonym and the names under it),
 *     published in the record's year or later or in no known year, since the sheet may be that name's type;
 *   - UPS's Linnaean sheets carry 1600 for an unknown year: a B record of 1600 has no year, so it is left out.
 * And row 9: no basionym is required; a record whose typified or matched name Kew marks Invalid or not validly published
 * is left out.
 *
 * The line names the lead (holotype, else lectotype, else neotype; else the duplicates, else an epitype), its herbarium,
 * its year and its GBIF record, the duplicates counted, and the name on the sheet where it is not the page's.
 */
import { esc, termLink } from '../ui/ref/server-markup';

/** GBIF's licences read: the open ones the site may show. */
export const OPEN_LICENCES = new Set(['CC0_1_0', 'CC_BY_4_0']);
/** UPS's filler year for the Linnaean herbarium (337 records at 1600, none in the years beside it). */
export const FILLER_YEARS = new Set(['1600']);
export const LEADS = ['holotype', 'lectotype', 'neotype'] as const;
const DUPLICATES = ['isotype', 'isolectotype', 'isoneotype', 'isoepitype', 'syntype', 'isosyntype', 'cotype', 'isoparatype'];
const DATED = new Set(['holotype', 'lectotype', 'isotype', 'isolectotype', 'syntype', 'isosyntype']);
const UNDATED = ['neotype', 'isoneotype', 'epitype', 'isoepitype'];
const INFRA = /^(subsp\.|ssp\.|var\.|subvar\.|f\.|forma|nothosubsp\.|nothovar\.)$/;

export type TypeClass = (typeof LEADS)[number] | 'duplicate' | 'epitype';

/** GBIF's typestatus: the terms joined by \u0003, then \u0002 and the vocabulary's lineage; the terms come first. */
export const typeTerms = (s: string): string[] => (s ?? '').split('\u0002')[0].split('\u0003').map((x) => x.trim().toLowerCase()).filter(Boolean);
const classOf = (t: string): TypeClass | null => ((LEADS as readonly string[]).includes(t) ? (t as TypeClass) : t === 'epitype' ? 'epitype' : DUPLICATES.includes(t) ? 'duplicate' : null);
export const typeClasses = (terms: string[]): TypeClass[] => [...new Set(terms.map(classOf).filter((x): x is TypeClass => !!x))];
/** A status that dates the sheet to the name's description or before. */
export const datedStatus = (terms: string[]) => terms.some((t) => DATED.has(t)) && !terms.some((t) => UNDATED.includes(t));

/** A name reduced to genus, epithet and one infraspecific rank and epithet, lower case; null where it is not one. */
export function canonName(s: string | undefined | null): string | null {
  if (!s) return null;
  const w = s.replace(/×\s*/g, '').replace(/\s+/g, ' ').trim().split(' ');
  if (w.length < 2 || !/^[A-Z]/.test(w[0]) || !/^[a-z-]+$/.test(w[1])) return null;
  const out = [w[0], w[1]];
  if (w.length >= 4 && INFRA.test(w[2]) && /^[a-z-]+$/.test(w[3])) out.push(w[2] === 'ssp.' ? 'subsp.' : w[2], w[3]);
  return out.join(' ').toLowerCase();
}
/** The author part of a full name, after the words `canon` holds. */
export const authorPart = (full: string, canon: string) => full.replace(/×\s*/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(canon.split(' ').length).join(' ');

/** One row of Kew's WCVP names, as the rule reads it. */
export interface KewTypeRow {
  id: string; status: string; name: string; authors: string; accepted: string; homotypic: boolean; year: number | null;
  basionym: string; parent: string; rank: string; sp: string; infra: string; invalid: boolean;
}
/** A row of WCVP's pipe-separated file, given its header. */
export function kewTypeRow(f: string[], H: Record<string, number>): KewTypeRow {
  const y = /(\d{4})/.exec(f[H.first_published] ?? '');
  const status = f[H.taxon_status];
  return { id: f[H.plant_name_id], status, name: f[H.taxon_name], authors: f[H.taxon_authors], accepted: f[H.accepted_plant_name_id], homotypic: f[H.homotypic_synonym] === 'T', year: y ? +y[1] : null, basionym: f[H.basionym_plant_name_id] ?? '', parent: f[H.parent_plant_name_id] ?? '', rank: f[H.taxon_rank], sp: f[H.species], infra: f[H.infraspecies], invalid: status === 'Invalid' || /not validly publ|nom\. inval/i.test(f[H.nomenclatural_remarks] ?? '') };
}

export interface KewTypeIndex { byId: Map<string, KewTypeRow>; under: Map<string, KewTypeRow[]>; infraUnder: Map<string, KewTypeRow[]> }
export function kewTypeIndex(rows: Iterable<KewTypeRow>): KewTypeIndex {
  const byId = new Map<string, KewTypeRow>(), under = new Map<string, KewTypeRow[]>(), infraUnder = new Map<string, KewTypeRow[]>();
  const push = <T>(m: Map<string, T[]>, k: string, x: T) => (m.get(k) ?? m.set(k, []).get(k)!).push(x);
  for (const r of rows) {
    byId.set(r.id, r);
    if (r.accepted && r.accepted !== r.id) push(under, r.accepted, r);
    if (r.status === 'Accepted' && r.rank !== 'Species' && r.parent) push(infraUnder, r.parent, r);
  }
  return { byId, under, infraUnder };
}

/** The year of the name that bears the type: a new combination's is its basionym's; a parenthetical author with no basionym row has none. */
export const typeYear = (r: KewTypeRow, k: KewTypeIndex): number | null => (r.basionym && k.byId.get(r.basionym)?.year) || (/^\s*\(/.test(r.authors) ? null : r.year);

/** The page's own names (its entry, and the homotypic synonyms and spellings Kew files under it), by canonical name. */
export type NameHit = { how: 'own' | 'homotypic'; rows: KewTypeRow[] };
export function pageNamesIndex(pages: Iterable<{ key: string; entry: string | null }>, k: KewTypeIndex): Map<string, Map<string, NameHit>> {
  const byName = new Map<string, Map<string, NameHit>>();
  const add = (r: KewTypeRow, key: string, how: NameHit['how']) => {
    const c = canonName(r.name); if (!c) return;
    const e = byName.get(c) ?? new Map<string, NameHit>();
    if (!e.has(key)) e.set(key, { how, rows: [] });
    e.get(key)!.rows.push(r);
    byName.set(c, e);
  };
  for (const p of pages) {
    const own = p.entry ? k.byId.get(p.entry) : undefined;
    if (own) add(own, p.key, 'own');
    for (const r of (p.entry && k.under.get(p.entry)) || []) if (r.status !== 'Misapplied' && (r.status === 'Orthographic' || r.homotypic)) add(r, p.key, 'homotypic');
  }
  return byName;
}

/** Names Kew places under the page's species that are not homotypic with it (the elimination test reads their years). */
export function otherNames(entry: string | null, k: KewTypeIndex): KewTypeRow[] {
  if (!entry) return [];
  const skip = (r: KewTypeRow) => r.status === 'Misapplied' || r.status === 'Orthographic';
  const o: KewTypeRow[] = [];
  for (const r of k.under.get(entry) ?? []) if (!skip(r) && !r.homotypic) o.push(r);
  for (const a of k.infraUnder.get(entry) ?? []) {
    const autonym = a.infra === a.sp;
    if (!autonym) o.push(a);
    for (const r of k.under.get(a.id) ?? []) if (!skip(r) && (!autonym || !r.homotypic)) o.push(r);
  }
  return o;
}

/** A type record placed on a page. */
export interface TypeRecord {
  /** GBIF's occurrence id. */
  gbif: string;
  /** The herbarium's institution code. */
  inst: string;
  classes: TypeClass[];
  /** The name on the sheet, with its author. */
  name: string;
  /** The page's own name, or a homotypic synonym or spelling. */
  how: NameHit['how'];
  rule: 'A' | 'B';
  /** The year collected, as GBIF gives it; '' where none. */
  year: string;
  /** Kew marks the name Invalid or not validly published. */
  invalid: boolean;
}

/** The columns of the download the rule reads. */
export interface TypeRow { gbifid: string; typestatus: string; license: string; basisofrecord: string; typifiedname: string; scientificname: string; institutioncode: string; year: string }

/** Not placed: why, and for a name two pages hold, those pages (each is told records were found under a shared name). */
export type Placed = { key: string; rec: TypeRecord } | { why: string; shared?: string[] };
const agree = (a: string, b: string, same: (x: string, y: string) => boolean, bare: (x: string) => string) => same(a, b) || same(bare(a), bare(b));

/** One row of the download placed on a page, or why not (the counts the build prints). */
export function placeTypeRow(row: TypeRow, byName: Map<string, Map<string, NameHit>>, k: KewTypeIndex, authors: { same: (a: string, b: string) => boolean; bare: (a: string) => string }): Placed {
  const terms = typeTerms(row.typestatus);
  const classes = typeClasses(terms);
  if (!classes.length) return { why: 'no status the page shows' };
  if (!OPEN_LICENCES.has(row.license)) return { why: 'not CC0 or CC BY' };
  // The record's address is built from its id on the page's server; only digits are kept, so nothing else reaches it.
  if (!/^\d+$/.test(row.gbifid)) return { why: 'no GBIF id' };
  if (row.basisofrecord !== 'PRESERVED_SPECIMEN') return { why: 'not a preserved specimen' };
  const typified = row.typifiedname, sci = row.scientificname;
  let rule: 'A' | 'B', c: string | null, sheet: string;
  if (typified) { rule = 'A'; c = canonName(typified); sheet = c && authorPart(typified, c) ? typified : c && canonName(sci) === c ? sci : typified; }
  else { rule = 'B'; c = canonName(sci); sheet = sci; }
  if (!c) return { why: `${rule}: no readable name` };
  const hit = byName.get(c);
  if (!hit) return { why: `${rule}: the name of no page` };
  if (hit.size > 1) return { why: `${rule}: the name of two pages`, shared: [...hit.keys()] };
  const [key, { how, rows }] = [...hit][0];
  const au = authorPart(sheet, c);
  if (!au) return { why: `${rule}: no author` };
  const kr = rows.find((r) => agree(au, r.authors, authors.same, authors.bare));
  if (!kr) return { why: `${rule}: another author than Kew's` };
  const dated = datedStatus(terms);
  const ty = typeYear(kr, k);
  if (rule === 'B') {
    if (!dated) return { why: 'B: a neotype, epitype or kin with no typified name' };
    if (!row.year || ty == null) return { why: 'B: no year collected, or none for the name bearing the type' };
  }
  if (dated && row.year && ty != null && +row.year > ty) return { why: `${rule}: collected after the name bearing the type was published` };
  return { key, rec: { gbif: row.gbifid, inst: row.institutioncode || '(no code)', classes, name: sheet, how, rule, year: row.year, invalid: kr.invalid } };
}

export type TypeKind = (typeof LEADS)[number] | 'duplicates' | 'epitype';
export interface TypeLead { kind: TypeKind; lead: TypeRecord; disagree: boolean; duplicates: number }

/** The page's lead among its records: holotype, else lectotype, else neotype; else the duplicates; else an epitype. */
export function leadOf(recs: TypeRecord[]): TypeLead | null {
  for (const kind of LEADS) {
    const xs = recs.filter((r) => r.classes.includes(kind));
    if (xs.length) return { kind, lead: xs[0], disagree: new Set(xs.map((x) => x.inst)).size > 1, duplicates: recs.filter((r) => r.classes.includes('duplicate')).length };
  }
  const d = recs.filter((r) => r.classes.includes('duplicate'));
  if (d.length) return { kind: 'duplicates', lead: d[0], disagree: false, duplicates: d.length };
  const e = recs.filter((r) => r.classes.includes('epitype'));
  return e.length ? { kind: 'epitype', lead: e[0], disagree: false, duplicates: 0 } : null;
}

/** Why a record was left out of the page's line (counted by the build). */
export type LeftOut = 'invalid' | 'filler year' | 'a heterotypic name could own it';

/** The page's records the owner's rule keeps (row 9): invalid names out, B's filler year out, the elimination test. */
export function typeKept(recs: TypeRecord[], others: KewTypeRow[], left?: (why: LeftOut) => void): TypeRecord[] {
  return recs.filter((r) => {
    if (r.invalid) { left?.('invalid'); return false; }
    if (r.rule === 'A') return true;
    if (FILLER_YEARS.has(r.year)) { left?.('filler year'); return false; }
    const y = +r.year;
    if (others.some((o) => o.year == null || o.year >= y)) { left?.('a heterotypic name could own it'); return false; }
    return true;
  });
}

/** The page's line: the lead of the records kept, unless herbaria disagree on it (the guard). */
export function typeLineOf(recs: TypeRecord[], others: KewTypeRow[], left?: (why: LeftOut) => void): TypeLead | null {
  const L = leadOf(typeKept(recs, others, left));
  return L && !L.disagree ? L : null;
}

// ---- The page's field, the fill and the words ----

/**
 * What the page stores (`type` in the dossier; the schema's `TypeSpecimen`): the lead record, its herbarium, the year
 * collected, the name on the sheet and whether it is the page's own, the duplicates counted; or `withheld`, records found
 * and none named, and why (the rule left each out, herbaria disagree on the lead, or a name another page shares); or
 * `none`, read and no record found. Each carries the download (its DOI) and its day. Absent: not read, or a page with no
 * entry in Kew's checklist, which the rule cannot match (the reviewer's list of 15 December).
 */
export type TypeSpecimenField =
  /** `recorded`: the lead is read by rule B, from the herbarium's own name for the sheet, so the line attributes it. */
  | { status: 'ok'; kind: TypeKind; gbif: string; herbarium: string; name: string; own: boolean; recorded?: true; collected?: string; duplicates: number; download: string; read: string }
  | { status: 'withheld'; why: TypeWithheld; download: string; read: string }
  | { status: 'none'; download: string; read: string };

/** Why records found give no line: each left out by the rule, herbaria disagreeing on the lead, a name two pages hold. */
export type TypeWithheld = 'left out' | 'disagree' | 'shared';

export type TypeCounts = { rows: number; placed: number; why: Record<string, number>; left: Record<LeftOut, number>; read: number; lines: number; kinds: Record<string, number>; withheld: Record<TypeWithheld, number>; none: number; noEntry: number; changed: number };
type Lines = () => AsyncIterable<string>;
type Page = { key: string; name: { scientific: string; kew?: { entry?: string } }; type?: TypeSpecimenField };
const entryOfPage = (d: Pick<Page, 'key' | 'name'>): string | null => (/^k\d+$/.test(d.key) ? d.key.slice(1) : d.name.kew?.entry || null);

/**
 * `--fill types`: every page `files` names (all, by default) given its type line, or `none`, from the download's rows and
 * Kew's names file, written where it changed. Offline; a second run writes nothing.
 */
export async function fillTypes(store: { files(): string[]; read<T>(f: string): T; write(f: string, d: unknown): void }, rows: () => AsyncIterable<TypeRow>, kewLines: Lines, authors: { same: (a: string, b: string) => boolean; bare: (a: string) => string }, dl: { doi: string; day: string }, files: readonly string[] = store.files()): Promise<TypeCounts> {
  const c: TypeCounts = { rows: 0, placed: 0, why: {}, left: { invalid: 0, 'filler year': 0, 'a heterotypic name could own it': 0 }, read: 0, lines: 0, kinds: {}, withheld: { 'left out': 0, disagree: 0, shared: 0 }, none: 0, noEntry: 0, changed: 0 };
  const kewRows: KewTypeRow[] = [];
  let H: Record<string, number> | null = null;
  for await (const line of kewLines()) {
    if (!H) { H = Object.fromEntries(line.replace(/^\uFEFF/, '').split('|').map((k, i) => [k, i])); continue; }
    const f = line.split('|');
    if (f.length < 20) continue;
    kewRows.push(kewTypeRow(f, H));
  }
  const k = kewTypeIndex(kewRows);
  // Every page on disk names its own names, so a name two pages hold places no record (read across every page, not `files` alone).
  const pages: Array<{ key: string; entry: string | null; file: string }> = [];
  for (const f of store.files()) { try { const d = store.read<Page>(f); pages.push({ key: d.key, entry: entryOfPage(d), file: f }); } catch { /* unreadable: the index says so */ } }
  const byName = pageNamesIndex(pages, k);
  const per = new Map<string, TypeRecord[]>();
  const shared = new Set<string>();
  for await (const row of rows()) {
    c.rows++;
    const p = placeTypeRow(row, byName, k, authors);
    if ('why' in p) { c.why[p.why] = (c.why[p.why] ?? 0) + 1; for (const s of p.shared ?? []) shared.add(s); continue; }
    c.placed++;
    (per.get(p.key) ?? per.set(p.key, []).get(p.key)!).push(p.rec);
  }
  const want = new Set(files);
  for (const p of pages) {
    if (!want.has(p.file)) continue;
    c.read++;
    const recs = per.get(p.key) ?? [];
    const kept = typeKept(recs, otherNames(p.entry, k), (w) => c.left[w]++);
    const L0 = leadOf(kept);
    const L = L0 && !L0.disagree ? L0 : null;
    // Records found and none named is said as that, with why; "none" only where none was found; and a page with no
    // entry in Kew's checklist, which no record can be matched to, is given no field (the reviewer's list of 15 December).
    const withheld: TypeWithheld | null = L ? null : L0?.disagree ? 'disagree' : recs.length ? 'left out' : shared.has(p.key) ? 'shared' : null;
    const field: TypeSpecimenField | undefined = L
      ? { status: 'ok', kind: L.kind, gbif: L.lead.gbif, herbarium: L.lead.inst, name: L.lead.name, own: L.lead.how === 'own', ...(L.lead.rule === 'B' ? { recorded: true as const } : {}), ...(L.lead.year && !FILLER_YEARS.has(L.lead.year) ? { collected: L.lead.year } : {}), duplicates: L.duplicates, download: dl.doi, read: dl.day }
      : withheld ? { status: 'withheld', why: withheld, download: dl.doi, read: dl.day }
      : p.entry ? { status: 'none', download: dl.doi, read: dl.day }
      : undefined;
    if (L) { c.lines++; c.kinds[L.kind] = (c.kinds[L.kind] ?? 0) + 1; } else if (withheld) c.withheld[withheld]++; else if (field) c.none++; else c.noEntry++;
    const d = store.read<Page>(p.file);
    if (JSON.stringify(d.type ?? null) === JSON.stringify(field ?? null)) continue;
    if (field) d.type = field;
    else delete d.type;
    store.write(p.file, d);
    c.changed++;
  }
  return c;
}

/** The step's last line. */
export function typesLine(c: TypeCounts, dl: { doi: string; day: string }): string {
  const why = Object.entries(c.why).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join('; ');
  return `  GBIF's type specimens (doi:${dl.doi}, ${dl.day}): ${c.rows} rows read, ${c.placed} placed on a page (not placed: ${why || 'none'}); left out of a line: ${c.left.invalid} on a name Kew marks invalid, ${c.left['filler year']} on UPS's year 1600, ${c.left['a heterotypic name could own it']} that a heterotypic name could own; ${c.read} pages read: ${c.lines} with a type line (${Object.entries(c.kinds).map(([k, n]) => `${k} ${n}`).join(', ')}), ${c.withheld['left out'] + c.withheld.disagree + c.withheld.shared} with records found and none named (${c.withheld['left out']} each left out by the rule, ${c.withheld.disagree} where herbaria disagree, ${c.withheld.shared} under a name two pages hold), ${c.none} with none found, ${c.noEntry} with no entry in Kew's checklist and no field; ${c.changed} pages written.`;
}

/** Records found and none named: said so, with why, never as none (the reviewer's list of 15 December). */
const WITHHELD_WORDS: Record<TypeWithheld, string> = {
  'left out': "records found, none named here: each is left out by this site's rule for types",
  disagree: 'records found, none named here: herbaria disagree on which sheet is the type',
  shared: 'records found, none named here: they are filed under a name another page holds too'
};

const KIND_WORDS: Record<TypeKind, string> = { holotype: 'the holotype', lectotype: 'the lectotype', neotype: 'the neotype', duplicates: 'a duplicate of the type', epitype: 'an epitype' };
const fig = (n: number) => n.toLocaleString('en-GB');

/** The page's words for its type, put together by the page's server: the line, the link, and the source. */
export type TypeWords = { text: string; sheet?: string; recorded?: true; href?: string; after?: string; source: string };
export function typeWords(t: TypeSpecimenField | undefined | null, scientific: string): TypeWords | null {
  if (!t) return null;
  const source = `GBIF's type specimens, CC0 and CC BY records only; download doi:${t.download} of ${t.read}.`;
  if (t.status === 'none') return { text: 'none among the openly licensed records read', source };
  if (t.status === 'withheld') return { text: WITHHELD_WORDS[t.why] ?? 'records found, none named here', source };
  const sheet = !t.own || canonName(t.name) !== canonName(scientific) ? t.name : undefined;
  const dup = t.kind === 'duplicates' ? (t.duplicates > 1 ? `; ${fig(t.duplicates - 1)} more duplicate${t.duplicates === 2 ? '' : 's'}` : '') : t.duplicates ? `; ${fig(t.duplicates)} duplicate${t.duplicates === 1 ? '' : 's'}` : '';
  return { text: `${KIND_WORDS[t.kind]}, at ${t.herbarium}${t.collected ? `, collected ${t.collected}` : ''}`, ...(sheet ? { sheet } : {}), ...(t.recorded ? { recorded: true as const } : {}), href: `https://www.gbif.org/occurrence/${t.gbif}`, after: dup, source };
}

/** The line as markup, drawn by the page's server (`server-markup.ts`), every word escaped; null where there is no line. */
export function typeHtml(w: TypeWords | null): string | null {
  if (!w) return null;
  return `<p class="small muted" id="type-specimen"><b>${termLink('term-type-specimen', 'Type specimen')}:</b> ${esc(w.text)}${w.sheet ? `, of <i>${esc(w.sheet)}</i>` : ''}${w.recorded ? ', as the herbarium records it' : ''}${w.href ? ` (<a href="${esc(w.href)}" rel="noopener">the GBIF record</a>)` : ''}${esc(w.after ?? '')}. <span class="faint">(${esc(w.source)})</span></p>`;
}
