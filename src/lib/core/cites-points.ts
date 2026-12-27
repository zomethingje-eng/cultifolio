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
 *
 * Round 419 (the reviewer's reply 120, the owner's yes): so too, for every plant, where this reference holds only a few wild
 * places for it (`fewPlaces`). CITES names only the plants in trade. The
 * page says how few the places are and nothing of rarity; where CITES lists the plant too, its sentence stands alone.
 */

import { kewWordsShown, LEFT_OUT, type Native } from './kew-words';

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

/**
 * A few wild places: a climate on three grid cells or fewer, or in-range records that all fall in three squares of 0.1 degree or
 * fewer, with a climate or without. Round 419 counted records where there is no climate, and four sheets from one hill are one place
 * (round 420, the reviewer's reply 124); a square counted on one grid splits a place its line runs through, and the open records are
 * not all the records (round 421, reply 125). So the squares are counted on four grids and the least is taken, over every in-range
 * record the build reads, open or restricted. No dossier holds the restricted ones, so the build says what it counted
 * (`occurrences.fewPlaces`, never served); a page with none in range is counted here, from its own points.
 */
export const FEW_PLACES = { cells: 3, squares: 3 } as const;
/** Once rounded for its few places a page stays so until it holds this much, so a record more does not turn it back and forth. */
export const ENOUGH_PLACES = { records: 12, squares: 5 } as const;
type Counted = { occurrences?: { open?: ReadonlyArray<ReadonlyArray<unknown>>; nRestrictedInRange?: number; fewPlaces?: boolean }; climate?: { status?: string; cells?: number } };
/**
 * What a build counted of its in-range records, every licence: how many it `read`, how many `records` of those may say where the plant is,
 * and the fewest squares of 0.1 degree that hold them. A record placed worse than 10 km may not, nor one iNaturalist hides, whose point it
 * moves at random inside a 0.2 degree cell: hidden records of one hill would look like several places (the reviewer's reply 126).
 */
export type InRangePlaces = { read: number; records: number; squares: number };
type Places = ReadonlyArray<ReadonlyArray<unknown>>;
/** The squares of 0.1 degree the places fall in, on the grid moved `n` of a square north and `e` east; half and half is the nearest tenth, as the map rounds. */
const squaresOn = (places: Places, n: number, e: number): number => new Set(places.map((p) => `${Math.floor((p[0] as number) * 10 + n + 1e-9)},${Math.floor((p[1] as number) * 10 + e + 1e-9)}`)).size;
/** The fewest squares of 0.1 degree that hold the places, on the plain grid and on it moved half a square north, east and both. */
export const leastSquares = (places: Places): number => Math.min(squaresOn(places, 0, 0), squaresOn(places, 0.5, 0), squaresOn(places, 0, 0.5), squaresOn(places, 0.5, 0.5));
export const inRangePlaces = (read: Places, placed: Places): InRangePlaces => ({ read: read.length, records: placed.length, squares: leastSquares(placed) });
const few = (n: number): boolean => n >= 1 && n <= FEW_PLACES.squares;
export function fewPlaces(d: Counted | null | undefined): boolean {
  const o = d?.occurrences, c = d?.climate, ok = c?.status === 'ok';
  if (ok && c.cells != null && c.cells <= FEW_PLACES.cells) return true;
  if (o?.fewPlaces != null) return o.fewPlaces;
  const open = o?.open ?? [];
  // Restricted records no build has counted yet: by its cells where there is a climate, else by the open ones, as round 420 did.
  if (o?.nRestrictedInRange) return !ok && few(squaresOn(open, 0.5, 0.5));
  return few(leastSquares(open));
}
/**
 * On a page just built: what its records say, where the page as stored would not say it. True where they are in few places, or where the
 * build before was rounded and this one does not hold enough; false where the open ones alone are in few places and all of them are not.
 * With no count (`all`), the occurrences are the build before's, and so is their mark.
 */
export function markFewPlaces(before: Counted | null | undefined, now: Counted, all: InRangePlaces | undefined): void {
  const o = now.occurrences;
  if (!o || !all) return;
  delete o.fewPlaces;
  // Read, and none of them placed well enough to say where: a few places, and never exact for that.
  const is = (all.read > 0 && all.squares <= FEW_PLACES.squares) || (fewPlaces(before) && !(all.records >= ENOUGH_PLACES.records && all.squares >= ENOUGH_PLACES.squares));
  if (is !== fewPlaces(now)) o.fewPlaces = is;
}
/** What a page's places are rounded for, or null: its CITES line first, then its few places. */
export const roundedWhy = (d: (Counted & { cites?: unknown }) | null | undefined): RoundedFor | 'few' | null => roundedFor(d?.cites as CitesLike) ?? (fewPlaces(d) ? 'few' : null);

/** Why a page's points are rounded, as it says beside its map (the reviewer's reply 94, 2; the few places' words, replies 120 and 123). */
export function roundedWords(r: { deg: number; appendix?: string; few?: true }, c: CitesLike): string {
  if (r.few) return `This reference holds few wild places for this plant, so the points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in this page's own data file.`;
  if (r.appendix) return `The points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in the published file, because CITES lists ${c?.status === 'ok' ? 'this plant' : 'a subspecies or variety of this plant'} in Appendix ${r.appendix}${c?.status === 'ok' && c.atLeast && c.appendix === r.appendix ? ' at least' : ''}.`;
  const genus = /^CITES lists the succulent species of (\S+) \(/.exec(c?.detail ?? '')?.[1], so = `is not decided here, so its points are rounded to ${r.deg}°.`;
  // A page stored before the family's listing was read for it (Pelecyphora, `cites.ts` 4) is listed, by an Appendix it does not say.
  if (/ by its own reference's genus; /.test(c?.detail ?? '')) return `How CITES lists this plant ${so}`;
  return genus ? `CITES lists the succulent species of ${genus}. Whether this is one ${so}` : `Whether CITES lists this plant ${so}`;
}

/** Whether the page has a point or a marker its rounding shows on: with none, the sentence would speak of what is not there (round 422). */
export const roundedSeen = (d: { occurrences?: { pointsRounded?: unknown; open?: readonly unknown[] }; centroid?: unknown }): boolean => !!d.occurrences?.pointsRounded && !!(d.occurrences.open?.length || d.centroid);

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
  occurrences?: { open?: ReadonlyArray<ReadonlyArray<unknown>>; pointsRounded?: unknown; fewPlaces?: boolean };
  centroid?: { lat: number; lon: number; how?: string };
  climate?: { status?: string; cells?: number; cell?: string; at?: { lat: number; lon: number }; edge?: ReadonlyArray<readonly [number, number, unknown]> };
};
/**
 * The dossier with every place in it rounded where `roundedWhy` says so, else the same object. A copy: the
 * stored dossier is not changed. `pointsRounded` says on the copy that it was done, for the map's line, and that it need
 * not be done again.
 */
export function withRoundedPoints<D>(d: D): D {
  const x = d as unknown as Placed;
  const app = roundedWhy(x);
  if (!app || x.occurrences?.pointsRounded) return d;
  const { occurrences: held, centroid: m, climate: c, summary: q } = x, { fewPlaces: _kept, ...o } = held ?? {}, at = c?.at && place(c.at);
  return {
    ...(d as object),
    ...(q?.text ? { summary: { ...q, text: withoutPosition(q.text) } } : {}),
    ...(held ? { occurrences: { ...o, ...(o.open ? { open: o.open.map((p) => (typeof p[0] === 'number' && typeof p[1] === 'number' ? [roundDeg(p[0]), roundDeg(p[1]), ...p.slice(2)] : [...p])) } : {}), pointsRounded: { deg: CITES_ROUND_DEG, ...(app === 'few' ? { few: true } : app === 'undecided' ? { undecided: true } : { appendix: app }) } } } : {}),
    ...(m ? { centroid: { ...place(m), ...(m.how ? { how: `${m.how}; shown rounded to ${CITES_ROUND_DEG}°, as its points are` } : {}) } } : {}),
    ...(at ? { climate: { ...c, at, ...(c.cell ? { cell: `${at.lat},${at.lon}` } : {}), ...(c.edge ? { edge: c.edge.map(([a, b, how]) => [roundPlace(a), roundPlace(b), how]) } : {}) } } : {})
  } as D;
}

type KewWords = { area?: string } | null | undefined;
/**
 * Kew's words for the range on a page whose points are rounded (round 427; the reviewer's reply 131, 3): a place narrower than a province is
 * left out of them, in the page's own range, in those of its subspecies and varieties, and where the climate's reason quotes them.
 */
function withKewWordsShown<D>(d: D): D {
  const x = d as { distribution?: { native?: Native; kew?: KewWords } | null; infra?: { of?: ReadonlyArray<KewWords> } | null; climate?: { detail?: string } | null } | null;
  const native = x?.distribution?.native ?? [], kew = x?.distribution?.kew, of = x?.infra?.of, was = kew?.area;
  const shown = <K extends KewWords>(k: K): K => { const a = k?.area, b = a && kewWordsShown(a, native); return !k || a === b ? k : (b ? { ...k, area: b } : (({ area: _left, ...rest }) => rest)(k)) as K; };
  const kewShown = shown(kew), ofShown = of?.map(shown), quoted = was && kewShown !== kew && x?.climate?.detail?.includes(was);
  if (kewShown === kew && !ofShown?.some((k, i) => k !== of![i])) return d;
  return {
    ...(d as object),
    ...(kewShown === kew ? {} : { distribution: { ...x!.distribution, kew: kewShown } }),
    ...(ofShown ? { infra: { ...x!.infra, of: ofShown } } : {}),
    ...(quoted ? { climate: { ...x!.climate, detail: x!.climate!.detail!.replaceAll(was, kewShown?.area ?? LEFT_OUT) } } : {})
  } as D;
}

/**
 * The dossier as it is served and published (round 375): `withRoundedPoints`, no photograph's words of place, and on a page with
 * rounded points no place in Kew's words narrower than a province (round 427). The stored dossier is not changed.
 */
export function asServed<D>(d: D): D {
  const rounded = withRoundedPoints(d), r = roundedWhy(d as never) ? withKewWordsShown(rounded) : rounded, photos = (r as { photos?: ReadonlyArray<{ place?: string }> } | null)?.photos;
  if (!photos?.some((p) => p.place != null)) return r;
  return { ...(r as object), photos: photos.map(({ place: _left, ...p }) => p) } as D;
}
