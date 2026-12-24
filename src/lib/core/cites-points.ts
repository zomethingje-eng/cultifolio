/**
 * Record points rounded for species CITES lists, or may list (round 180; the review hand-off's round 82, finding
 * 82.1). The points are public at GBIF already, but some of the growers' societies object to any republication of exact
 * localities of collected plants. So where a page's CITES line says Appendix I, II or III (the page's own listing, or one of
 * its subspecies or varieties listed apart), or says the listing is not decided, each record point is shown and published rounded to a tenth of a degree
 * (about 10 km): on the map, in /api/dossier and in the export bundle. So is every other place a page gives (round 375).
 *
 * Only what is shown changes. The dossier stored in the corpus keeps the exact points, which the offline checks read
 * (the range test, the default-coordinate check), and every figure was worked out from the exact records, so no figure
 * changes. The page says beside the map which rule applied. Appendix III and "not decided" since round 377 (the reviewer's
 * reply 94): South Africa listed the whole genus Conophytum in Appendix III for the trade in it, and CITES lists the succulent
 * species of Euphorbia, which no source read here tells apart. "Not asked" rounds nothing.
 */

/** The step the points are rounded to, in degrees. */
export const CITES_ROUND_DEG = 0.1;

type CitesLike = { status?: string; appendix?: string; detail?: string; atLeast?: boolean; infra?: ReadonlyArray<{ appendix?: string }> } | null | undefined;

export type RoundedFor = 'I' | 'II' | 'III' | 'undecided';
/** What the rounding is for: the strictest Appendix of the page's line, else that its listing is not decided; null where the line says neither. */
export function roundedFor(c: CitesLike): RoundedFor | null {
  if (!c) return null;
  const apps = [c.status === 'ok' ? c.appendix : undefined, ...(c.infra ?? []).map((i) => i.appendix)];
  return (['I', 'II', 'III'] as const).find((a) => apps.includes(a)) ?? (c.status === 'undecided' ? 'undecided' : null);
}

/** Why a page's points are rounded, as it says beside its map (the reviewer's reply 94, 2). */
export function roundedWords(r: { deg: number; appendix?: string }, c: CitesLike): string {
  if (r.appendix) return `The points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in the published file, because CITES lists ${c?.status === 'ok' ? 'this plant' : 'a subspecies or variety of this plant'} in Appendix ${r.appendix}${c?.status === 'ok' && c.atLeast && c.appendix === r.appendix ? ' at least' : ''}.`;
  const genus = /^CITES lists the succulent species of (\S+) \(/.exec(c?.detail ?? '')?.[1], so = `is not decided here, so its points are rounded to ${r.deg}°.`;
  // A page stored before the family's listing was read for it (Pelecyphora, `cites.ts` 4) is listed, by an Appendix it does not say.
  if (/ by its own reference's genus; /.test(c?.detail ?? '')) return `How CITES lists this plant ${so}`;
  return genus ? `CITES lists the succulent species of ${genus}. Whether this is one ${so}` : `Whether CITES lists this plant ${so}`;
}

/** One coordinate to the tenth, never "-0". */
export const roundDeg = (x: number): number => {
  const r = Math.round(x * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
};

/** A place's latitude or longitude to the tenth, never 0 where it was not: the hemisphere a page's year is read in stays. */
const roundPlace = (x: number): number => roundDeg(x) || (x ? Math.sign(x) * CITES_ROUND_DEG : 0);
const place = <P extends { lat: number; lon: number }>(p: P): P => ({ ...p, lat: roundPlace(p.lat), lon: roundPlace(p.lon) });

/**
 * A position written out in a quoted text: two decimals a comma apart, or degrees and minutes, each with its other half, and
 * the brackets and the words for it around them. A length or a height in decimals is not one: both halves are asked for.
 */
const HALF = String.raw`(?:-?\d{1,3}\.\d{2,}\s*°?\s*[NSEWO]?|\d{1,3}\s*°\s*\d{1,2}(?:\.\d+)?\s*[′'’](?:\s*\d{1,2}(?:\.\d+)?\s*(?:[″"”]|['′’]{2}))?\s*[NSEWO]?)`;
const WRITTEN = new RegExp(String.raw`(?:(?:geographical |GPS )?coordinates?:?\s*)?${HALF}\s*[,;/ ]\s*${HALF}(?!\.?\d)`, 'gi');
/** The text with each written position left out and marked "[…]", as a quotation marks what it leaves out (round 383). */
export const withoutPosition = (t: string): string => t.replace(WRITTEN, '[…]').replace(/\(\[…\]\)/g, '[…]');

type Placed = {
  cites?: CitesLike;
  summary?: { text?: string };
  occurrences?: { open?: ReadonlyArray<ReadonlyArray<unknown>>; pointsRounded?: unknown };
  centroid?: { lat: number; lon: number; how?: string };
  climate?: { cell?: string; at?: { lat: number; lon: number }; edge?: ReadonlyArray<readonly [number, number, unknown]> };
};
/**
 * The dossier with every place in it rounded where `roundedFor` says so, else the same object. A copy: the
 * stored dossier is not changed. `pointsRounded` says on the copy that it was done, for the map's line, and that it need
 * not be done again.
 */
export function withRoundedPoints<D>(d: D): D {
  const x = d as unknown as Placed;
  const app = roundedFor(x?.cites);
  if (!app || x.occurrences?.pointsRounded) return d;
  const { occurrences: o, centroid: m, climate: c, summary: q } = x, at = c?.at && place(c.at);
  return {
    ...(d as object),
    ...(q?.text ? { summary: { ...q, text: withoutPosition(q.text) } } : {}),
    ...(o ? { occurrences: { ...o, ...(o.open ? { open: o.open.map((p) => (typeof p[0] === 'number' && typeof p[1] === 'number' ? [roundDeg(p[0]), roundDeg(p[1]), ...p.slice(2)] : [...p])) } : {}), pointsRounded: { deg: CITES_ROUND_DEG, ...(app === 'undecided' ? { undecided: true } : { appendix: app }) } } } : {}),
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
