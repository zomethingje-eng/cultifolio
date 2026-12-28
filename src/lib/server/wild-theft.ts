/**
 * The third reason to round a plant's places (round 433; the owner's yes): it is known to be taken from the wild illegally. CITES names
 * only the plants in trade between countries, and a plant dug up by the hundred can still have many places here. The list is short, kept by
 * hand in `corrections/wild-theft.json`, each entry with a published source that says so (rules 1 and 3), and the site names it nowhere.
 *
 * It is read by `$core/cites-points`, for the copy served and published, and stands under `$lib/server`, so a page's script that came to
 * import it would stop the build. A page says the reason and no more.
 */
import raw from '../../../corrections/wild-theft.json';
import { isPageId } from '../core/page-id';

export interface WildTheft { /** The page's key, as its dossier has it. */ key: string; name: string; /** The source's title. */ title: string; publisher: string; url: string; /** The day it was read. */ day: string; /** A quotation of fewer than 15 words that says the plant is taken from the wild. */ words: string }

const said = (x: unknown, max: number): x is string => typeof x === 'string' && !!x.trim() && x.trim() === x && x.length <= max;
/** What such words say: the taking, by one of its names. */
const TAKEN = /\b(?:poach|illegal|ilegal|illicit|stolen|steal|theft|thie[fv]|smuggl|traffick|wild|collect|dug|remov|uproot|strip|loot|plunder)/i;
/** A position or a distance: an entry never holds one. */
const PLACE = /\d\s*°|-?\d{1,3}\.\d{2,}|\b\d+(?:\.\d+)?\s*(?:km|miles?)\b/i;

/** Why an entry does not hold, or null. */
export function checkWildTheft(e: unknown): string | null {
  const x = e as Record<string, unknown> | null;
  if (!x || typeof x !== 'object') return 'not an object';
  if (!isPageId(x.key)) return 'key';
  if (!said(x.name, 120)) return 'name';
  if (!said(x.title, 300)) return 'title';
  if (!said(x.publisher, 160)) return 'publisher';
  if (!said(x.url, 500) || !/^https?:\/\/[^\s/]+\.[^\s]+$/.test(x.url)) return 'url';
  if (typeof x.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x.day) || Number.isNaN(Date.parse(x.day))) return 'day';
  if (!said(x.words, 200) || x.words.split(/\s+/).length >= 15 || !TAKEN.test(x.words)) return 'words';
  if (PLACE.test(`${x.title} ${x.words}`)) return 'a position';
  const known = ['key', 'name', 'title', 'publisher', 'url', 'day', 'words'], other = Object.keys(x).find((k) => !known.includes(k));
  return other ? `no field is called ${other}` : null;
}

/** The keys, and nothing else of the list. An entry the tests would refuse still rounds its page, where it has a key: the exact places are never the safe side. */
const KEYS: ReadonlySet<string> = new Set((raw.entries as ReadonlyArray<{ key?: unknown }>).map((e) => e?.key).filter(isPageId));
export const takenFromWild = (key: unknown): boolean => typeof key === 'string' && KEYS.has(key);
