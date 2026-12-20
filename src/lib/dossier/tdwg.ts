/**
 * WGSRPD level-3 regions as bounding boxes: 369 rows, computed once from the
 * published geometry. Three wrap the antimeridian and are stored west > east.
 * Brummitt (2001) World Geographical Scheme for Recording Plant Distributions, ed. 2, TDWG.
 */
import rows from './tdwg3.json';
import type { Box } from '$core/geo';
import { FORMER_NAMES } from './former-names';

type Row = [string, string, number, number, number, number];
const ROWS = rows as Row[];

export const TDWG3: Record<string, Box> = {};
const BY_NAME: Record<string, string> = {};
const NAMES: Record<string, string> = {};

export const tdwgName = (s: string) =>
  String(s || '')
    .toLowerCase()
    .replace(/\bislands?\b/g, 'is')
    .replace(/[.,’'–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

for (const r of ROWS) {
  TDWG3[r[0]] = { s: r[2], w: r[3], n: r[4], e: r[5] };
  BY_NAME[tdwgName(r[1])] = r[0];
  NAMES[r[0]] = r[1];
}
// Round 313: a source's locality under a name an area had before the site took Kew's ("Turkey", "Zaïre") is read as the
// area, as it was before the round, so no record is admitted or refused otherwise than it was.
for (const [code, name] of FORMER_NAMES) if (!BY_NAME[tdwgName(name)]) BY_NAME[tdwgName(name)] = code;

/** "TDWG:SCI", "TDWG:3:SCI", "WGSRPD:L3:SCI" — prefixes vary, the three letters do not. */
export function tdwgCode(locationId: string | undefined, locality?: string): string | null {
  const m = /(?:^|:)([A-Z]{3})$/.exec(String(locationId ?? '').toUpperCase().trim());
  if (m && TDWG3[m[1]]) return m[1];
  if (locality) {
    const c = BY_NAME[tdwgName(locality)];
    if (c) return c;
  }
  return null;
}

export const tdwgLabel = (code: string) => NAMES[code] ?? code;

/**
 * Round 313 (D54): Kew's file against the table, row by row, where the builder reads it (scripts/bulk-load.ts). A row
 * whose area is not the table's name for its code, or whose code the table does not hold, is a name Kew changed: the
 * load stops and names each, and nothing is taken automatically. The rename is a commit: fixtures/kew-area-names.txt
 * made again (scripts/dev/r313-area-names.ts), the old name added to FORMER_NAMES, its redirect tested.
 */
export function kewAreaCheck() {
  const differ = new Map<string, string>();
  return {
    add(code: string, area: string): void {
      if (!code || differ.has(code)) return;
      if (NAMES[code] === undefined) differ.set(code, `${code} "${area}": no such code in the table`);
      else if (NAMES[code] !== area) differ.set(code, `${code} "${area}": the table says "${NAMES[code]}"`);
    },
    /** Null when every row agreed; else the message the load stops with. */
    problem(): string | null {
      if (!differ.size) return null;
      return `Kew's wcvp_distribution.csv names ${differ.size} area${differ.size === 1 ? '' : 's'} otherwise than the site's table (src/lib/dossier/tdwg3.json): ${[...differ.values()].join('; ')}. Make fixtures/kew-area-names.txt again (scripts/dev/r313-area-names.ts), rename the area in both tables, add its old name to FORMER_NAMES (src/lib/dossier/former-names.ts) and test its address's redirect, then load again.`;
    }
  };
}

type Named = { code?: string; name: string };
const RANGE_LISTS = ['native', 'introduced', 'reported', 'extinct', 'doubtful'] as const;
/**
 * A page's range with each area named by its code, as the table names it now (round 313): a file built before the
 * round holds "Turkey", and the page says "Türkiye" from the moment the code is deployed, whatever the file says. An area
 * with no code, or a code the table does not hold, keeps its stored name. The same object where nothing changes.
 */
export function rangeNamedByCode<D extends Partial<Record<(typeof RANGE_LISTS)[number], Named[]>>>(dist: D): D {
  let out: D | null = null;
  for (const k of RANGE_LISTS) {
    const xs = dist[k];
    if (!xs?.some((r) => r.code && NAMES[r.code] && NAMES[r.code] !== r.name)) continue;
    out ??= { ...dist };
    (out as Record<string, Named[]>)[k] = xs.map((r) => (r.code && NAMES[r.code] && NAMES[r.code] !== r.name ? { ...r, name: NAMES[r.code] } : r));
  }
  return out ?? dist;
}
