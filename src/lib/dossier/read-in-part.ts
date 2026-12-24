/**
 * Round 376 (the reviewer's reply 91, 2): the most recorded species, whose climate rests on a sample that read some regions far
 * more than others, so it is close to no middle of where they grow. Until they are read again their pages say so, and they stand
 * in none of the lists that hold a climate up as an example: the front page's fifty and its examples, and the closest climates.
 *
 * Round 382: one read again from a download of its own says so itself (`occurrences.part`, and `part` in the index), and is
 * in those lists again whatever this list holds.
 */
import LIST from './read-in-part.json';
import { isPartSea } from '../core/extremes';
import { tooFewForZone, tooFewWords } from '../core/few-records';

const KEYS: ReadonlySet<string> = new Set(LIST.keys);
/** By the page's key, and whether the page, or its row in the index, says it was read again. */
export const readInPart = (key: unknown, again?: unknown): boolean => KEYS.has(String(key)) && !again;
/** The index's own line (the reviewer's reply 98), for a plan to check: how many pages were read again from a download of their own, and how many still say they are being read again. */
export function readAgainLine(index: ReadonlyArray<{ key: unknown; climate?: string; part?: unknown }>): string {
  return `the most recorded species: ${index.filter((e) => e.part).length} pages read from a download of their own; ${index.filter((e) => e.climate === 'ok' && readInPart(e.key, e.part)).length} still say their climate is being read again`;
}
type Records = { occurrences?: { part?: string } };

/** Whether a page's climate may stand among the closest climates of others: twelve months, and not read in part. */
export const forNearest = (d: { key: unknown; climate: { status: string; months?: readonly unknown[] } } & Records): boolean => d.climate.status === 'ok' && d.climate.months?.length === 12 && !readInPart(d.key, d.occurrences?.part);

/**
 * A page gives no hardiness zone or band where its weather cell is part sea (round 376; the reviewer's reply 92) or its climate
 * rests on too few records (round 395; the owner's D229). One built before a rule still holds them, and they are left out as it is served.
 */
export function withoutUnfoundedZone<D extends { climate: { status: string; landFraction?: number | null; records?: number | null }; hardiness?: unknown }>(d: D): D {
  if (d.climate.status !== 'ok' || !d.hardiness || !(isPartSea(d.climate.landFraction) || tooFewForZone(d.climate.records))) return d;
  const { hardiness: _, ...rest } = d;
  return rest as D;
}

/**
 * Why a page gives no zone and no band, for a program (round 396; the reviewer's reply 100): `/api/dossier` says it in `hardiness.usdaWhy`,
 * as the page says it in words. Null where the page gives one, or where it has no lows for either.
 */
export function whyNoZone(d: { climate: { status: string; landFraction?: number | null; records?: number | null; extremes?: unknown }; hardiness?: unknown }): string | null {
  const c = d.climate, few = tooFewForZone(c.records);
  if (c.status !== 'ok' || !c.extremes || d.hardiness) return null;
  if (few != null) return `the climate rests on ${tooFewWords(few)}`;
  return isPartSea(c.landFraction) ? 'the weather cell is under 80% land, and its nights read too mild for a zone' : null;
}

/** The dossier with `climate.readInPart` set where its page is one of them, else the same object. */
export function markedInPart<D extends { key: unknown; climate: { status: string } } & Records>(d: D): D {
  return d.climate.status === 'ok' && readInPart(d.key, d.occurrences?.part) ? { ...d, climate: { ...d.climate, readInPart: true } } : d;
}
