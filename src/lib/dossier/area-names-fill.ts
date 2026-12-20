/**
 * Round 313's fill (`--fill area-names`; D54, D57's option 1: two fills and one index). Every page file's range lists
 * (native, introduced, reported, extinct, doubtful) hold each area as its code, its name and its box; fifteen areas
 * were stored under the names the site gave before it took Kew's. This sets each stored name to the table's by its
 * code (`rangeNamedByCode`, which the species page also reads), in the pages that hold one otherwise. No network, no
 * box or code changes, and a page whose names are already the table's is not written. A second run changes nothing.
 */
import { rangeNamedByCode } from './tdwg';

type Named = { code?: string; name: string };
type Page = { key?: string; name?: { scientific?: string }; distribution?: Partial<Record<'native' | 'introduced' | 'reported' | 'extinct' | 'doubtful', Named[]>> };
export interface AreaNamesStore {
  files(): string[];
  read<T>(file: string): T;
  write(file: string, d: unknown): void;
}
export interface AreaNamesCount {
  read: number;
  /** Pages whose stored names were (or, in a dry run, would be) set to the table's. */
  pages: number;
  /** Areas renamed, over every list of every page. */
  areas: number;
  /** By the stored name and the name now ("Turkey → Türkiye"): how many areas, in any list. */
  byName: Map<string, number>;
  /** Pages with no range to read. */
  noRange: number;
}

export function fillAreaNames(store: AreaNamesStore, write = true): AreaNamesCount {
  const c: AreaNamesCount = { read: 0, pages: 0, areas: 0, byName: new Map(), noRange: 0 };
  for (const f of store.files()) {
    const d = store.read<Page>(f);
    c.read++;
    if (!d.distribution) { c.noRange++; continue; }
    const named = rangeNamedByCode(d.distribution);
    if (named === d.distribution) continue;
    for (const k of ['native', 'introduced', 'reported', 'extinct', 'doubtful'] as const) {
      const was = d.distribution[k] ?? [], now = named[k] ?? [];
      was.forEach((r, i) => {
        if (r.name === now[i]?.name) return;
        c.areas++;
        const key = `${r.name} → ${now[i].name}`;
        c.byName.set(key, (c.byName.get(key) ?? 0) + 1);
      });
    }
    c.pages++;
    if (write) store.write(f, { ...d, distribution: named });
  }
  return c;
}
