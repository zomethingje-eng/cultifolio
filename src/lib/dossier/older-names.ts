/**
 * `--fill older-names --bulk <dir> [--dry-run]` (round 429; the reviewer's reply 131, part 5): the English names GBIF holds
 * under a page's older name, for a page with no English name of its own.
 *
 * GBIF files a plant's common names under the name they were given with. Where GBIF holds Kew's accepted name as a
 * synonym, or Kew has moved the plant, the usage the page reads has none: the loquat's page, Eriobotrya japonica, reads
 * GBIF's usage 10786206, Rhaphiolepis bibas, while "Loquat" stands on 3024146, GBIF's usage of the page's own name.
 *
 * The rule (rule 3: matched, never guessed):
 *   - **Which pages:** a page whose own rows, GBIF's and Wikidata's, give it no English name to show. The day it gains one of its own
 *     the names taken here go, with their record.
 *   - **Which names are read:** the page's own Kew name, and the names Kew gives as its homotypic synonyms (the same type,
 *     so the same plant), at species rank alone, each GBIF usage matched by exact name and author
 *     (`scripts/older-names.ts`, which makes the list and asks GBIF). A synonym on another type is another plant to some
 *     sources, and is never read; nor is one spelt as another page's name.
 *   - **Which rows:** those a source marks as English, less what the rule for Wikidata's names refuses (`nameRefusal`: a
 *     scientific name, a genus alone, another script, mis-encoded text) and the names rule's words (`$core/names-rule`).
 *     Which of them leads is `englishNames`' choice, as of any page's names.
 *   - **What is kept:** each row says the name it was given under (`under`), and the page says it once.
 *
 * Rule 2: a usage not yet answered is "not asked", and leaves its page as it was until every one of its usages is. A page
 * whose names answer with none gets no record: the file says nothing of it, which is "not read", never "none".
 *
 * Pure: the step in `scripts/build-dossiers.ts` reads the two files and the dossiers, and writes them.
 */
import type { Upstream } from './schema';
import { englishNames, generaOf, type VernacularName } from './index-entry';
import { nameRefusal, type WdNameScope } from './wikidata-names';
import { slurName, withLeftOut } from '../core/names-rule';

/** The record of the names read under a page's older names. */
export const OLDER_NAMES = 'gbif.older-names';

/** One GBIF usage to read for a page: the page's id, the usage, its name, and how Kew holds that name for the page's plant. */
export interface OlderUsage { page: string; usage: number; name: string; how: 'own' | 'homotypic' }
/** A line of the list as the script writes it: [page, usage, name, how, whether GBIF holds it as a synonym]. */
export type UsageRow = [string, number, string, 'own' | 'homotypic', string?];
/** GBIF's answer for one usage, one line of the answers' file. `s` "none": GBIF no longer holds the usage. `cut`: the list was read to its limit. */
export interface OlderAnswer { k: number; s: 'ok' | 'none'; at: string; rows: Array<{ n: string; l?: string; s?: string; p?: 1 }>; cut?: boolean }

/** The usages of each page: the page's own name first, then the others by the alphabet, so the same files give the same rows. */
export function usagesByPage(list: readonly UsageRow[]): Map<string, OlderUsage[]> {
  const out = new Map<string, OlderUsage[]>();
  for (const [page, usage, name, how] of list) {
    const at = out.get(page);
    if (at?.some((x) => x.usage === usage)) continue;
    if (at) at.push({ page, usage, name, how }); else out.set(page, [{ page, usage, name, how }]);
  }
  for (const xs of out.values()) xs.sort((a, b) => Number(a.how !== 'own') - Number(b.how !== 'own') || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.usage - b.usage));
  return out;
}

/** The answers by usage, from the file's text; a line cut short by a stop is not an answer. */
export function answersOf(text: string): Map<number, OlderAnswer> {
  const out = new Map<number, OlderAnswer>();
  for (const l of text.split('\n')) {
    if (!l) continue;
    try { const a = JSON.parse(l) as OlderAnswer; if (typeof a.k === 'number' && Array.isArray(a.rows)) out.set(a.k, a); } catch { /* the last line of a run that was stopped */ }
  }
  return out;
}

/** Whether a row was taken here. */
export const fromOlderName = (v: Pick<VernacularName, 'under'>) => !!v.under;
/**
 * Whether a page's own rows, whatever was taken here, give it an English name to show: a word no page is named by ("Cactus") is
 * none, as `--fill wikidata-names --keyed` reads it.
 */
export const hasOwnEnglish = (d: { name: { scientific: string; vernacular?: VernacularName[] } }): boolean => {
  const own = (d.name.vernacular ?? []).filter((v) => v.lang === 'eng' && !fromOlderName(v));
  return !!own.length && !!englishNames(own, { genus: d.name.scientific }).common;
};

/** What the rule makes of a page's answers: the rows, each exact spelling once with its sources pooled, and what it refused. */
export function olderRows(usages: readonly OlderUsage[], answers: ReadonlyMap<number, OlderAnswer>, scope: WdNameScope): { rows: VernacularName[]; refused: string[]; left: number } {
  const refuse = nameRefusal({ ...scope, synonyms: [...(scope.synonyms ?? []), ...usages.map((u) => u.name)] });
  const by = new Map<string, { row: VernacularName; from: Set<string>; anonymous: number }>();
  const refused = new Set<string>(), left = new Set<string>();
  for (const u of usages) for (const r of answers.get(u.usage)?.rows ?? []) {
    if (r.l !== 'eng' || typeof r.n !== 'string') continue;
    const name = r.n.trim().replace(/\s+/g, ' ');
    if (!name) continue;
    if (slurName(name)) { left.add(name); continue; }
    if (refuse(name)) { refused.add(name); continue; }
    let e = by.get(name);
    if (!e) by.set(name, (e = { row: { name, lang: 'eng', under: { name: u.name, gbif: u.usage } }, from: new Set(), anonymous: 0 }));
    // One source's name read under two of the plant's names is one source's.
    if (r.s) e.from.add(r.s); else e.anonymous++;
    if (r.p) e.row.preferred = true;
  }
  const rows = [...by.values()].map(({ row, from, anonymous }) => {
    const [source, ...also] = [...from], n = from.size + anonymous;
    const { under, ...rest } = row;
    return { ...rest, ...(source ? { source } : {}), ...(n > 1 ? { sources: n } : {}), ...(also.length ? { alsoFrom: also } : {}), under };
  });
  return { rows, refused: [...refused], left: left.size };
}

export type OlderPage = {
  key: string;
  name: { scientific: string; synonyms?: string[]; vernacular: VernacularName[]; kew?: { synonyms?: string[] } };
  upstream: Record<string, Upstream | undefined>;
};
export interface OlderCounts {
  /** Pages with a usage to read, and of them the ones with an English name of their own since, not yet wholly asked, and answered. */
  listed: number; own: number; waiting: number; answered: number;
  /** Pages answered with an English name taken, with none, and the names the rule refused. */
  taken: number; none: number; refused: number;
  /** Pages whose names taken here went, and pages changed. */
  gone: number; changed: number;
  lines: string[];
}
export const olderCounts = (): OlderCounts => ({ listed: 0, own: 0, waiting: 0, answered: 0, taken: 0, none: 0, refused: 0, gone: 0, changed: 0, lines: [] });

/** The page's record: the usages names were taken from, and how many names. */
function recordOf(rows: readonly VernacularName[], usages: readonly OlderUsage[], answers: ReadonlyMap<number, OlderAnswer>, r: { refused: string[]; left: number }): Upstream {
  const used = usages.filter((u) => rows.some((v) => v.under?.gbif === u.usage));
  const at = used.map((u) => answers.get(u.usage)!.at).sort().at(-1)!;
  const detail = [
    `${rows.length} English name${rows.length === 1 ? '' : 's'} GBIF holds under ${used.map((u) => `${u.name} (${u.usage})`).join(', ')}`,
    ...(r.refused.length ? [`refused: ${r.refused.map((x) => `"${x}"`).join(', ')}`] : []),
    ...(used.some((u) => answers.get(u.usage)!.cut) ? ['truncated: the first 1,000 rows of a name only'] : [])
  ].join('; ');
  return { status: 'ok', at, detail: r.left ? withLeftOut(detail, r.left)! : detail };
}

/** One page against its usages (none: it is not in the list) and GBIF's answers. True when it changed. The page is changed in place. */
export function applyOlderNames(d: OlderPage, listed: readonly OlderUsage[] | undefined, answers: ReadonlyMap<number, OlderAnswer>, scope: Omit<WdNameScope, 'scientific' | 'synonyms'>, c: OlderCounts): boolean {
  // An older name spelt as another page's name (another author's, 110 of 37,052 on 27 December 2026) is not read: a source
  // that wrote the common name with no author may have meant that plant.
  const usages = listed?.filter((u) => !scope.heldElsewhere?.(u.name));
  const said = () => JSON.stringify([d.name.vernacular, d.upstream[OLDER_NAMES] ?? null]);
  const before = said(), had = d.name.vernacular.some(fromOlderName);
  const own = d.name.vernacular.filter((v) => !fromOlderName(v));
  const drop = (why: string) => {
    d.name.vernacular = own;
    delete d.upstream[OLDER_NAMES];
    if (had) { c.gone++; c.lines.push(`${d.name.scientific} [${d.key}]: ${why}: the names read under its older names are taken off`); }
  };
  if (usages) c.listed++;
  if (hasOwnEnglish(d)) { if (usages) c.own++; drop('it has an English name of its own now'); }
  else if (!usages) drop("Kew's file no longer gives the name they were found under as this plant's");
  else if (usages.some((u) => !answers.has(u.usage))) { c.waiting++; return false; }
  else {
    c.answered++;
    const r = olderRows(usages, answers, { ...scope, scientific: d.name.scientific, synonyms: [...(d.name.synonyms ?? []), ...(d.name.kew?.synonyms ?? [])] } as WdNameScope);
    c.refused += r.refused.length;
    if (!r.rows.length) { c.none++; drop('GBIF gives none the rule takes'); }
    else {
      c.taken++;
      if (!had) c.lines.push(`${d.name.scientific} [${d.key}]: ${r.rows.map((v) => `${v.name} (${v.under!.name})`).join('; ')}`);
      d.name.vernacular = [...own, ...r.rows];
      d.upstream[OLDER_NAMES] = recordOf(r.rows, usages, answers, r);
    }
  }
  if (said() === before) return false;
  c.changed++;
  return true;
}

/**
 * A page built again keeps the names taken here, with their record as it was (its day is the day GBIF was asked), while
 * the page is the same plant's and the build gives it no English name of its own; a build asks GBIF for the page's own key
 * alone, so it would otherwise lose them until the next fill. True when it carries them.
 */
export function carryOlderNames(prev: Pick<OlderPage, 'name' | 'upstream'> | null | undefined, d: Pick<OlderPage, 'name' | 'upstream'>): boolean {
  d.name.vernacular = d.name.vernacular.filter((v) => !fromOlderName(v));
  delete d.upstream[OLDER_NAMES];
  const rec = prev?.upstream?.[OLDER_NAMES], rows = (prev?.name?.vernacular ?? []).filter(fromOlderName);
  if (!rec || !rows.length || prev!.name.scientific !== d.name.scientific || hasOwnEnglish(d)) return false;
  d.name.vernacular = [...d.name.vernacular, ...rows];
  d.upstream[OLDER_NAMES] = rec;
  return true;
}

/** What the list of usages needs of a page (`scripts/older-names.ts`): its id, its own GBIF key and its Kew entry. */
export interface ListPage { key: string; gbif?: number; entry: string }
/** A page as the list reads it, or nothing where it has an English name of its own or no Kew entry. */
export function listPage(d: { key: string; ids?: { gbif?: number }; name: { scientific: string; vernacular?: VernacularName[]; kew?: { entry?: string } } }): ListPage | null {
  const entry = d.name.kew?.entry || (/^k\d+$/.test(d.key) ? d.key.slice(1) : '');
  return !entry || hasOwnEnglish(d) ? null : { key: d.key, gbif: d.ids?.gbif, entry };
}

type Store = { files(): string[]; read<T>(file: string): T; write(file: string, d: unknown): void };
/**
 * The fill over a store of page files: every page read once, for the reference's names and for the pages the list is made
 * of; then `sources` gives the list and GBIF's answers; then each page with a usage in the list, or with a name taken
 * before, is read again and written where it changes (never with `dry`).
 */
export async function fillOlderNames(store: Store, sources: (pages: ListPage[]) => Promise<{ list: readonly UsageRow[]; answers: ReadonlyMap<number, OlderAnswer> }>, dry = false): Promise<OlderCounts> {
  const names = new Map<string, string>(), pages: ListPage[] = [], held: Array<[string, string]> = [], fileOf = new Map<string, string>();
  for (const file of store.files()) {
    let d: OlderPage;
    try { d = store.read<OlderPage>(file); } catch { continue; }
    names.set(d.name.scientific.toLowerCase(), d.key);
    const p = listPage(d as never);
    if (p) { pages.push(p); fileOf.set(p.key, file); }
    if (d.name.vernacular?.some(fromOlderName)) held.push([d.key, file]);
  }
  const { list, answers } = await sources(pages);
  const by = usagesByPage(list), genera = generaOf(names.keys()), c = olderCounts();
  for (const [key, file] of new Map([...[...by.keys()].flatMap((k): Array<[string, string]> => (fileOf.has(k) ? [[k, fileOf.get(k)!]] : [])), ...held])) {
    let d: OlderPage;
    try { d = store.read<OlderPage>(file); } catch { continue; }
    if (applyOlderNames(d, by.get(key), answers, { genera, heldElsewhere: (x) => { const k = names.get(x.toLowerCase()); return k != null && k !== key && x !== d.name.scientific; } }, c) && !dry) store.write(file, d);
  }
  return c;
}

const n = (x: number) => x.toLocaleString('en-GB');
/** The fill's line (rule 6). */
export const olderNamesLine = (c: OlderCounts, dry: boolean): string =>
  `  --fill older-names${dry ? ' (dry run: nothing written)' : ''}: ${n(c.listed)} pages with a name to read at GBIF: ${n(c.answered)} answered (${n(c.taken)} ${dry ? 'would show' : 'with'} English names from it, ${n(c.none)} with none the rule takes; ${n(c.refused)} names refused), ${n(c.waiting)} not asked yet, left as they were, ${n(c.own)} with an English name of their own; ${n(c.gone)} pages ${dry ? 'would lose' : 'lost'} names taken before; ${n(c.changed)} files ${dry ? 'would be written' : 'written'}`;
