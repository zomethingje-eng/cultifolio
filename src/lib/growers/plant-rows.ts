/**
 * The plants that have a report, for /growers and /growers/reports (round 436). Counted from the registry's list, which
 * both pages read already; the names are the reference's own. Pure, so the rule is tested apart from the pages.
 */
export type PlantRow = { key: string; name: string; common: string | null; n: number };

/** How many plants /growers names, and /growers/reports: a name is one small file of the reference to read. */
export const PLANTS_FRONT = 12, PLANTS_ALL = 60;

/** The plants of these reports with how many each has, the one with the latest report first (the list comes newest first). */
export function plantCounts(reports: ReadonlyArray<{ key: string }>): Array<{ key: string; n: number }> {
  const n = new Map<string, number>();
  for (const r of reports) n.set(r.key, (n.get(r.key) ?? 0) + 1);
  return [...n].map(([key, c]) => ({ key, n: c }));
}
/** The rows as they are read, by the name each opens with. A plant the reference has no page for has no name here, and no row. */
export function plantRows(counts: ReadonlyArray<{ key: string; n: number }>, names: ReadonlyMap<string, { name: string; common?: string | null }>): PlantRow[] {
  const by = (p: PlantRow) => (p.common ?? p.name).toLowerCase();
  return counts.flatMap(({ key, n }) => { const c = names.get(key); return c ? [{ key, n, name: c.name, common: c.common || null }] : []; }).sort((a, b) => by(a).localeCompare(by(b), 'en-GB') || (a.name < b.name ? -1 : 1));
}
