/**
 * The change check (round 253; the owner, 11 December 2026: "a check that flags any figure moving between daily runs when
 * its inputs did not change"). A page's figures are its dossier's, and the index carries what the site's lists, filters,
 * search and views read of each page (`IndexEntry`). A page no step wrote since the last `--index` has the same dossier,
 * so its own figures in the index must be the same as the last index wrote them. One that moved moved for a reason no
 * step records: the index's own rules, a file read at index time, or a write that went round the builder.
 *
 * - Every write of a dossier in the corpus goes through `writeAtomic` (scripts/write-atomic.ts), which, once the builder
 *   names a ledger (`setWriteLedger`), adds the page's id to it: the pages a step wrote since the last index.
 * - `--index` reads the figures the last index left (`FIGURES_FILE`), compares each page's own figures with them, and says
 *   how many moved with no step writing the page, which fields, and lists them in `MOVES_FILE`. It then keeps this
 *   index's figures for the next, and empties the ledger.
 * - A page whose change stamp moved (its dossier's substance) with no step writing it is said too: a write round the
 *   builder.
 *
 * Fields another page or a file decides (the nearest habitats, the names by another author, the slugs made unique, the
 * merged pages, the photographs' judgement against the names held elsewhere, the cultivation count of
 * scripts/species-list.txt) move with those, not with the page: they are counted apart and stop nothing.
 */
import type { IndexEntry } from '../src/lib/dossier/index-entry';

/** Decided with other pages or files read at index time, not by the page's own dossier alone. */
// Round 254: `kew`, `syn` and `older` too. At index time a page's Kew names and synonyms lose any name another page now
// holds, and a former heading Kew's file holds for another plant becomes that page's older name (build-dossiers.ts,
// `awayFormers`): the first daily run under the check (12 December) found 19 pages no step wrote whose lists moved so
// when that night's 1,000 pages came in (older 9, kew 6, syn 4).
export const CROSS_FIELDS = ['near', 'hom', 'homBy', 'slug', 'merged', 'thumb', 'credit', 'photos', 'grown', 'kew', 'syn', 'older'] as const;
export const FIGURES_FILE = 'corpus-figures.json.gz';
export const MOVES_FILE = 'index-moves.txt';
export const LEDGER_FILE = 'corpus-writes.txt';
/** Round 254: present while a finding is held (the figures and ledger kept until --accept-moves). */
export const HELD_FILE = 'corpus-figures.held';

/** `fields` (round 385): how many pages hold each part of a page's file (`heldParts`). Absent: figures kept by an index before it. */
export type Figures = { at: string; pages: Record<string, Record<string, unknown>>; fields?: Record<string, number> };

/** The parts a page's file holds: every field of it with something in it. An empty list or object is not held. Pure. */
export function heldParts(d: Record<string, unknown>): string[] {
  return Object.keys(d).filter((k) => { const x = d[k]; return x !== undefined && x !== null && !(typeof x === 'object' && Object.keys(x as object).length === 0); });
}

/**
 * Round 385: a part of the page fewer pages hold than at the index before, whoever wrote them. The change check above leaves
 * out the pages a step wrote, and a walk writes every page: the walks of 22 and 23 December 2026 dropped the type specimen's
 * line from 97% of them and no check said so. A fall of more than one in a hundred, and of more than ten pages, is a loss to read.
 */
export function lostParts(before: Record<string, number> | undefined, now: Record<string, number>): Array<{ part: string; was: number; is: number }> {
  if (!before) return [];
  return Object.entries(before).map(([part, was]) => ({ part, was, is: now[part] ?? 0 })).filter((x) => x.was - x.is > Math.max(10, x.was / 100)).sort((a, b) => b.was - b.is - (a.was - a.is) || (a.part < b.part ? -1 : 1));
}
export function lostWords(before: Figures, now: Record<string, number>): string {
  if (!before.fields) return `  the parts check: not run, the index of ${before.at} kept no counts of them; this index's are kept for the next`;
  const l = lostParts(before.fields, now);
  return `  the parts check: ${l.length} parts of a page held by fewer pages than at the index of ${before.at}${l.length ? `: ${l.map((x) => `${x.part} ${x.was} before, ${x.is} now`).join('; ')}` : ''}`;
}
export type Moves = {
  compared: number;
  written: number;
  newPages: number;
  gone: number;
  /** Pages no step wrote whose own figures moved, with the fields. */
  moved: Array<{ key: string; name: string; fields: string[] }>;
  /** Fields another page or a file decides that moved on pages no step wrote: counted, not stopped on. */
  cross: Record<string, number>;
  /** Pages whose change stamp moved with no step writing them. */
  unwrittenStamps: string[];
  /**
   * Round 311: a field the index before held on no page at all, by the pages it is new on (`rd` once): counted here, never
   * among the cross fields, and only that field: any other change to the same page still counts it as moved.
   */
  fresh: Record<string, number>;
};

const CROSS = new Set<string>(CROSS_FIELDS);

/** A page's figures as the check keeps them: every field of its index entry, the key apart. */
export function figuresOf(index: ReadonlyArray<IndexEntry>, at: string, fields?: Record<string, number>): Figures {
  const pages: Record<string, Record<string, unknown>> = {};
  for (const e of index) {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(e)) if (k !== 'key' && v !== undefined) o[k] = v;
    pages[e.key] = o;
  }
  return { at, pages, ...(fields ? { fields } : {}) };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Each page of `now` against the figures the last index kept. `written` holds the pages a step wrote since (the ledger),
 * `stamped` the pages whose change stamp this index moved.
 */
/**
 * Kew's hybrid sign on a name is the index's, from src/lib/core/hybrids.json (`signEntries`), which the count after each
 * daily run rewrites: a name that gained or lost only its "×" moved with that file, not with the page (round 254: the
 * first comparison, 11 December, found the 15 hybrids that morning's count added). Counted apart, as the fields above.
 */
export const HYBRID_SIGN = 'the hybrid sign (src/lib/core/hybrids.json)';
const unsigned = (v: unknown) => (typeof v === 'string' ? v.replace(/×\s?/g, '').replace(/\s+/g, ' ').trim() : null);
export const signOnly = (a: unknown, b: unknown): boolean => { const x = unsigned(a), y = unsigned(b); return x !== null && x === y; };


/**
 * Round 311: the index fields a round adds in the code, counted on a line of their own the first time an index holds
 * them. Once any page of the index before holds the field it is compared as every other; a name left here is harmless.
 */
export const NEW_IN_CODE: ReadonlySet<string> = new Set(['rd']);

export function compareFigures(before: Figures, now: Figures, written: ReadonlySet<string>, stamped: ReadonlySet<string>): Moves {
  const out: Moves = { compared: 0, written: 0, newPages: 0, gone: 0, moved: [], cross: {}, unwrittenStamps: [], fresh: {} };
  const known = new Set<string>();
  for (const o of Object.values(before.pages)) for (const k of Object.keys(o)) known.add(k);
  for (const [key, f] of Object.entries(now.pages)) {
    const was = before.pages[key];
    if (!was) { out.newPages++; continue; }
    if (written.has(key)) { out.written++; continue; }
    out.compared++;
    const fields: string[] = [];
    for (const k of new Set([...Object.keys(was), ...Object.keys(f)])) {
      if (same(was[k], f[k])) continue;
      if (k === 'name' && signOnly(was[k], f[k])) { out.cross[HYBRID_SIGN] = (out.cross[HYBRID_SIGN] ?? 0) + 1; continue; }
      // Round 311: a field the code names as new (NEW_IN_CODE), which the index before held on no page, arrives on every
      // page at once with the code, not with the pages: the first index with `rd` would have named every page with a
      // habitat climate. Only that field is set apart; the page's other fields are compared as before. A field the code
      // does not name is a move however new (a change stamp that appears on a page no step wrote is one: r253a).
      if (NEW_IN_CODE.has(k) && !known.has(k) && was[k] === undefined) { out.fresh[k] = (out.fresh[k] ?? 0) + 1; continue; }
      if (CROSS.has(k)) out.cross[k] = (out.cross[k] ?? 0) + 1;
      else fields.push(k);
    }
    if (fields.length) out.moved.push({ key, name: String(f.name ?? was.name ?? key), fields: fields.sort() });
    if (stamped.has(key)) out.unwrittenStamps.push(key);
  }
  for (const key of Object.keys(before.pages)) if (!now.pages[key]) out.gone++;
  out.moved.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  out.unwrittenStamps.sort();
  return out;
}

/** The pages a ledger names: one id a line, the rest of the line (the step) after a tab. */
export function ledgerKeys(text: string): Set<string> {
  const s = new Set<string>();
  for (const line of text.split('\n')) { const k = line.split('\t')[0].trim(); if (k) s.add(k); }
  return s;
}

/** The lines the builder prints: the first is what the daily plan's review reads. */
export function movesWords(m: Moves, since: string): string[] {
  const byField = new Map<string, number>();
  for (const x of m.moved) for (const f of x.fields) byField.set(f, (byField.get(f) ?? 0) + 1);
  const fieldWords = [...byField.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([f, n]) => `${f} ${n}`).join(', ');
  const crossWords = Object.entries(m.cross).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([f, n]) => `${f} ${n}`).join(', ');
  return [
    `  the change check: ${m.moved.length} pages' own figures moved with no step writing them, of ${m.compared} compared with the index of ${since} (${m.written} written by a step since, ${m.newPages} new, ${m.gone} gone)${m.moved.length ? `: ${fieldWords}; listed in ${MOVES_FILE}` : ''}`,
    `  the change check: ${m.unwrittenStamps.length} pages whose change stamp moved with no step writing them${m.unwrittenStamps.length ? ` (${m.unwrittenStamps.slice(0, 5).join(', ')}${m.unwrittenStamps.length > 5 ? ', …' : ''}; listed in ${MOVES_FILE})` : ''}`,
    `  the change check: fields another page or a file decides, moved on pages no step wrote: ${crossWords || 'none'} (counted, not stopped on)`,
    // Round 311: a fourth line only when a field is new to the index; the daily plan's stops read the first two.
    ...Object.entries(m.fresh).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([f, n]) => `  the change check: ${f}: new to the index on ${n} pages (counted, not stopped on)`)
  ];
}

/** The file of moves, one page a line: id, name, the fields that moved; then the stamps. */
export function movesText(m: Moves, since: string, at: string): string {
  return [
    `# The change check of ${at} against the index of ${since} (scripts/index-moves.ts): pages no step wrote since, whose own figures moved.`,
    ...m.moved.map((x) => `${x.key}\t${x.name}\t${x.fields.join(',')}`),
    `# Pages whose change stamp moved with no step writing them.`,
    ...m.unwrittenStamps
  ].join('\n') + '\n';
}
