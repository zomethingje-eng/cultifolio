/**
 * Record points rounded for species CITES lists in Appendix I or II (round 180; the review hand-off's round 82, finding
 * 82.1). The points are public at GBIF already, but some of the growers' societies object to any republication of exact
 * localities of collected plants. So where a page's CITES line says Appendix I or II (the page's own listing, or one of
 * its subspecies or varieties listed apart), each record point is shown and published rounded to a tenth of a degree
 * (about 10 km): on the map, in /api/dossier and in the export bundle. So is every other place a page gives (round 375).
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

/** A place's latitude or longitude to the tenth, never 0 where it was not: the hemisphere a page's year is read in stays. */
const roundPlace = (x: number): number => roundDeg(x) || (x ? Math.sign(x) * CITES_ROUND_DEG : 0);
const place = <P extends { lat: number; lon: number }>(p: P): P => ({ ...p, lat: roundPlace(p.lat), lon: roundPlace(p.lon) });

type Placed = {
  cites?: CitesLike;
  occurrences?: { open?: ReadonlyArray<ReadonlyArray<unknown>>; pointsRounded?: unknown };
  centroid?: { lat: number; lon: number; how?: string };
  climate?: { cell?: string; at?: { lat: number; lon: number }; edge?: ReadonlyArray<readonly [number, number, unknown]> };
};
/**
 * The dossier with every place in it rounded where its CITES line says Appendix I or II, else the same object. A copy: the
 * stored dossier is not changed. `pointsRounded` says on the copy that it was done, for the map's line, and that it need
 * not be done again.
 */
export function withRoundedPoints<D>(d: D): D {
  const x = d as unknown as Placed;
  const app = roundedFor(x?.cites);
  if (!app || x.occurrences?.pointsRounded) return d;
  const { occurrences: o, centroid: m, climate: c } = x, at = c?.at && place(c.at);
  return {
    ...(d as object),
    ...(o ? { occurrences: { ...o, ...(o.open ? { open: o.open.map((p) => (typeof p[0] === 'number' && typeof p[1] === 'number' ? [roundDeg(p[0]), roundDeg(p[1]), ...p.slice(2)] : [...p])) } : {}), pointsRounded: { deg: CITES_ROUND_DEG, appendix: app } } } : {}),
    ...(m ? { centroid: { ...place(m), ...(m.how ? { how: `${m.how}; shown rounded to ${CITES_ROUND_DEG}°, as its points are` } : {}) } } : {}),
    ...(at ? { climate: { ...c, at, ...(c.cell ? { cell: `${at.lat},${at.lon}` } : {}), ...(c.edge ? { edge: c.edge.map(([a, b, how]) => [roundPlace(a), roundPlace(b), how]) } : {}) } } : {})
  } as D;
}

/**
 * The dossier as it is served and published (round 375): `withRoundedPoints`, and no photograph's words of place. The stored
 * dossier is not changed.
 */
export function asServed<D>(d: D): D {
  const r = withRoundedPoints(d), photos = (r as { photos?: ReadonlyArray<{ place?: string }> } | null)?.photos;
  if (!photos?.some((p) => p.place != null)) return r;
  return { ...(r as object), photos: photos.map(({ place: _left, ...p }) => p) } as D;
}
