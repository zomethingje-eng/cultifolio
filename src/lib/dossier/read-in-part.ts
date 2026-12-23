/**
 * Round 376 (the reviewer's reply 91, 2): the most recorded species, whose climate rests on a sample that read some regions far
 * more than others, so it is close to no middle of where they grow. Until they are read again their pages say so, and they stand
 * in none of the lists that hold a climate up as an example: the front page's fifty and its examples, and the closest climates.
 */
import LIST from './read-in-part.json';

const KEYS: ReadonlySet<string> = new Set(LIST.keys);
export const readInPart = (key: unknown): boolean => KEYS.has(String(key));

/** Whether a page's climate may stand among the closest climates of others: twelve months, and not read in part. */
export const forNearest = (d: { key: unknown; climate: { status: string; months?: readonly unknown[] } }): boolean => d.climate.status === 'ok' && d.climate.months?.length === 12 && !readInPart(d.key);

/** The dossier with `climate.readInPart` set where its page is one of them, else the same object. */
export function markedInPart<D extends { key: unknown; climate: { status: string } }>(d: D): D {
  return d.climate.status === 'ok' && readInPart(d.key) ? { ...d, climate: { ...d.climate, readInPart: true } } : d;
}
