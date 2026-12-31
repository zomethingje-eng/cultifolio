/**
 * Round 451: which plants native to a region of Kew's were recorded in flower there, by month (the owner's ask of 31 December 2026; the
 * rule is the reviewer's, reply 147). From GBIF's download of iNaturalist's research-grade observations marked "flowers", counted by month
 * and by GADM's first-level area; each area is placed in the region of Kew's most of its observations fall in (scripts/flowering-areas.ts,
 * once a download). No area finer than Kew's region leaves this file, here or on a page.
 *
 * A plant is listed for a month where Kew gives it as native to the region, 10 or more of its observations there are in flower, and the
 * month holds at least two of them and one in twenty. Cone-bearing plants and ferns are left out, as on their pages. A page's
 * observations are those counted under its own keys, as its flowering section's are (`rowsUnder`).
 */
import { isConePlant } from '$core/cone-plant';
import { isSporePlant } from '$core/spore-plant';
import { rowsUnder, type FloweringTable, type PageKeys } from './flowering-gbif';

export const FLOWER_FILE = 'flowering-regions.json';
export const FLOWER_LEAST = 10;
export const FLOWER_SHARE = 1 / 20;
export const inFlower = (n: number, total: number): boolean => total >= FLOWER_LEAST && n >= 2 && n >= total * FLOWER_SHARE;

/**
 * One region: `native` is how many of the index's flowering plants Kew gives as native there, `enough` how many have 10 or more observations
 * there. `rows`, one a plant with enough and a month to list: its place in the index less the one before's, and each month listed as a
 * letter (a for January) and its count, both in base 36.
 */
export interface FlowerRegion { native: number; enough: number; rows: string }
export interface FlowerTable { v: 1; doi: string; made: string; regions: Record<string, FlowerRegion> }

export interface FlowerPage { family?: string | null; regions: readonly string[]; keys: PageKeys }
export function flowerTable(t: FloweringTable, dl: { doi: string; made: string }, pages: Iterable<FlowerPage>): FlowerTable {
  const at = new Map<string, { native: number; enough: number; last: number; rows: string[] }>();
  let i = -1;
  for (const p of pages) {
    i++;
    if (isConePlant(p.family) || isSporePlant(p.family) || !p.regions.length) continue;
    const months = new Map<string, number[]>();
    for (const r of rowsUnder(t, p.keys)) if (r.region) (months.get(r.region) ?? months.set(r.region, Array(12).fill(0)).get(r.region)!)[r.month - 1] += r.n;
    for (const code of new Set(p.regions)) {
      const g = at.get(code) ?? at.set(code, { native: 0, enough: 0, last: 0, rows: [] }).get(code)!;
      g.native++;
      const m = months.get(code), total = m?.reduce((a, n) => a + n, 0) ?? 0;
      if (!m || total < FLOWER_LEAST) continue;
      g.enough++;
      const said = m.map((n, k) => (inFlower(n, total) ? String.fromCharCode(65 + k) + n.toString(36) : '')).join('');
      if (!said) continue;
      g.rows.push((i - g.last).toString(36) + said);
      g.last = i;
    }
  }
  return { v: 1, doi: dl.doi, made: dl.made, regions: Object.fromEntries([...at].sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, g]) => [c, { native: g.native, enough: g.enough, rows: g.rows.join(' ') }])) };
}

/** The plants of one region listed for a month (0 to 11), the most observed in it first: each one's place in the index and its count. */
export function flowersOf(g: FlowerRegion, month: number): Array<{ at: number; n: number }> {
  const letter = String.fromCharCode(65 + month), out: Array<{ at: number; n: number }> = [];
  let at = 0;
  for (const row of g.rows ? g.rows.split(' ') : []) {
    at += parseInt(/^[0-9a-z]+/.exec(row)![0], 36);
    const m = new RegExp(`${letter}([0-9a-z]+)`).exec(row);
    if (m) out.push({ at, n: parseInt(m[1], 36) });
  }
  return out.sort((a, b) => b.n - a.n || a.at - b.at);
}
export const isFlowerTable = (x: unknown): x is FlowerTable => {
  const t = x as FlowerTable;
  return !!t && t.v === 1 && typeof t.doi === 'string' && typeof t.made === 'string' && !!t.regions && Object.values(t.regions).every((g) => Number.isInteger(g.native) && Number.isInteger(g.enough) && typeof g.rows === 'string');
};
