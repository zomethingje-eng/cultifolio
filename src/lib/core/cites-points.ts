/**
 * Record points rounded for species CITES lists in Appendix I or II (round 180; the review hand-off's round 82, finding
 * 82.1). The points are public at GBIF already, but some of the growers' societies object to any republication of exact
 * localities of collected plants. So where a page's CITES line says Appendix I or II (the page's own listing, or one of
 * its subspecies or varieties listed apart), each record point is shown and published rounded to a tenth of a degree
 * (about 10 km): on the map, in /api/dossier and in the export bundle.
 *
 * Only what is shown changes. The dossier stored in the corpus keeps the exact points, which the offline checks read
 * (the range test, the default-coordinate check), and every figure was worked out from the exact records, so no figure
 * changes. "Not decided" and "not asked" round nothing: the page does not say the species is listed (rule 3), and the
 * page says beside the map which rule applied.
 */

/** The step the points are rounded to, in degrees. */
export const CITES_ROUND_DEG = 0.1;

type CitesLike = { status?: string; appendix?: string; infra?: ReadonlyArray<{ appendix?: string }> } | null | undefined;

/** The Appendix the rounding is for ('I' before 'II'), or null where the page's CITES line says neither. */
export function roundedFor(c: CitesLike): 'I' | 'II' | null {
  if (!c || c.status !== 'ok') return null;
  const apps = [c.appendix, ...(c.infra ?? []).map((i) => i.appendix)];
  return apps.includes('I') ? 'I' : apps.includes('II') ? 'II' : null;
}

/** One coordinate to the tenth, never "-0". */
export const roundDeg = (x: number): number => {
  const r = Math.round(x * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
};

/**
 * The dossier with its open record points rounded where its CITES line says Appendix I or II, else the same object.
 * A copy: the stored dossier is not changed. `pointsRounded` says on the copy that it was done, for the map's line.
 */
export function withRoundedPoints<D>(d: D): D {
  const x = d as unknown as { cites?: CitesLike; occurrences?: { open?: ReadonlyArray<ReadonlyArray<unknown>> } };
  const app = roundedFor(x?.cites);
  const open = x?.occurrences?.open;
  if (!app || !open) return d;
  const rounded = open.map((p) => (typeof p[0] === 'number' && typeof p[1] === 'number' ? [roundDeg(p[0]), roundDeg(p[1]), ...p.slice(2)] : [...p]));
  return { ...(d as object), occurrences: { ...x.occurrences, open: rounded, pointsRounded: { deg: CITES_ROUND_DEG, appendix: app } } } as D;
}
