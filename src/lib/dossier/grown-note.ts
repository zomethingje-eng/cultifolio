/**
 * Round 444 (an outside review of 29 December 2026): a garden plant is recorded where it was planted, and a planted one not marked so is read as
 * a wild one. iNaturalist's count of a plant's observations marked captive or cultivated is held for the most seen species; where it is
 * large beside the wild records, the climate says so, as the food caution does.
 *
 * Beside what: an estimate of the published records inside the native range, not the spots the page kept. A page reads at most 2,000
 * records of a plant with more, so the saguaro's 1,585 spots stand for some 51,000 wild records, and its 30,000 cultivated observations
 * are no sign of anything. The estimate is GBIF's total by the share of the records read that lay in range; where the total is not held
 * and the read may have been cut short, there is no estimate, and nothing is said.
 */
export const GROWN_MIN = 1000;
export const GROWN_TIMES = 5;
/** The most records one read of a plant takes (`occurrences.sample.cap`). */
const READ_CAP = 2000;

export type Records = {
  part?: string | null;
  funnel?: { read: number; inRange: number } | null;
  cut?: { inside: number } | null;
  sample?: { keys?: ReadonlyArray<{ n: number }> | null } | null;
};
/** About how many published records of the plant lie in its native range; null where the page cannot tell. */
export function wildRecords(o: Records): number | null {
  const f = o.funnel;
  if (!f || o.part === 'sample') return null;
  if (o.cut) return o.cut.inside;
  const total = (o.sample?.keys ?? []).reduce((a, k) => a + (k.n || 0), 0);
  if (total > f.read) return f.read ? (total * f.inRange) / f.read : null;
  return !total && f.read >= READ_CAP ? null : f.inRange;
}

export function grownNote(climate: boolean, grown: number | null | undefined, o: Records, day: string): string | null {
  if (!climate || !grown || grown < GROWN_MIN) return null;
  const wild = wildRecords(o);
  if (wild === null || grown <= GROWN_TIMES * wild) return null;
  return `iNaturalist holds ${grown.toLocaleString('en-GB')} observations of this plant marked as cultivated (counted ${day}). Planted ones not marked so may be among the spots here.`;
}
