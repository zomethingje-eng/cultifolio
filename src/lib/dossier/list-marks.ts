/**
 * Round 451: what a list of many plants says beside one of them, from the list sources' own read: whether its page says some of its records
 * may be of planted ones because it is a food (`food-note.ts`), and where GloNAF gives it as naturalised, or calls it invasive, by Kew's areas.
 * One file a read (`marks.json`), written with the shards from the same entries, so a row and its page cannot differ.
 *
 * Species as their Kew numbers (the page id without its k), each less the one before, in base 36: 1,400 plants of a region are 6 kB.
 */
export interface ListMarks {
  v: 1; food: string; naturalised: Record<string, string>; invasive: Record<string, string>;
  /** Kew's areas GloNAF has a list for, and those where a list names the invasive plants (the reviewer's reply 148: for the rest, no plant is called invasive because none was asked). */
  lists: string[]; asksInvasive: string[];
}
export const listsFor = (m: ListMarks, code: string): 'invasive' | 'naturalised' | 'none' => (m.asksInvasive.includes(code) ? 'invasive' : m.lists.includes(code) ? 'naturalised' : 'none');
/** The areas a source's lists are of (`ListReader.lists`). */
export interface ListsOf { lists: readonly string[]; asksInvasive: readonly string[] }

const pack = (keys: readonly string[]): string => {
  let last = 0;
  return keys.filter((k) => /^k[1-9]\d*$/.test(k)).map((k) => Number(k.slice(1))).sort((a, b) => a - b).map((n) => { const s = (n - last).toString(36); last = n; return s; }).join(' ');
};
export function unpack(s: string | undefined): Set<string> {
  const out = new Set<string>();
  let n = 0;
  for (const x of s ? s.split(' ') : []) { n += parseInt(x, 36); out.add(`k${n}`); }
  return out;
}
export function marksOf(food: readonly string[], areas: ReadonlyMap<string, { all: readonly string[]; invasive: readonly string[] }>, of: ListsOf = { lists: [], asksInvasive: [] }): ListMarks {
  const by = (kind: 'all' | 'invasive') => {
    const at = new Map<string, string[]>();
    for (const [key, a] of areas) for (const code of new Set(a[kind])) (at.get(code) ?? at.set(code, []).get(code)!).push(key);
    return Object.fromEntries([...at].sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, keys]) => [c, pack(keys)]));
  };
  return { v: 1, food: pack(food), naturalised: by('all'), invasive: by('invasive'), lists: [...of.lists].sort(), asksInvasive: [...of.asksInvasive].sort() };
}
export const isListMarks = (x: unknown): x is ListMarks => {
  const m = x as ListMarks;
  return !!m && m.v === 1 && typeof m.food === 'string' && !!m.naturalised && typeof m.naturalised === 'object' && !!m.invasive && typeof m.invasive === 'object' && Array.isArray(m.lists) && Array.isArray(m.asksInvasive);
};
