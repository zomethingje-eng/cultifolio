/**
 * Round 433 (an outside review): a grower's own species of a genus, a family or a region, as the tile or the row the server would have
 * made of it (`browseView`), from the reference's entry the lens has read already. "Yours" showed only those of the page of results in
 * hand, so of 59 species it could show one, and "Next" an empty page. Nothing is asked of the server for it.
 */
import type { IndexEntry } from '$dossier/index-entry';
import { areaNameNow, originNames } from '$dossier/former-names';
import { tileCredit } from '$lib/ui/ref/head';
import { climateWord, climateWordOf } from './climate-words';
import type { ViewItem } from './view';

const LETTER: Record<string, string> = { ok: 'o', none: 'n', pending: 'p', refused: 'r' };

/** Whether an origin is of the page's region, under the name an index of before gave it too (`belongs`). */
const isHere = (o: string, native: ReadonlySet<string>) => originNames([o]).some((x) => native.has(x));
/** The native range in a tile's words, the page's own regions first (`whereOf`, of the names alone). */
export function whereNamed(origin: readonly string[], native: ReadonlySet<string>): string {
  const here = origin.filter((o) => isHere(o, native)), ls = [...here, ...origin.filter((o) => !isHere(o, native))].map(areaNameNow);
  if (ls.length <= 3) return ls.join(', ');
  const max = here.length === 1 ? 1 : 2;
  return `${ls.slice(0, max).join(', ')}, +${ls.length - max}`;
}

/** `like`: a species of the page's own, for the columns this build of the index holds: one it lacks is said as not in it (rule 2). */
export function itemOf(e: IndexEntry, native: ReadonlySet<string>, like: ViewItem | undefined, lows: boolean): ViewItem {
  const letter = LETTER[e.climate] ?? '?', origin = e.origin ?? [], credit = e.thumb ? tileCredit(e) : null;
  const held = <K extends 'rain' | 'yr' | 'night'>(k: K) => (like && like[k] === undefined ? {} : { [k]: e[k] ?? null });
  return {
    slug: e.slug, name: e.name, common: e.common, family: e.family, where: whereNamed(origin, native), only: !!native.size && !!origin.length && origin.every((o) => isHere(o, native)),
    climate: climateWord(letter, e.gbif ?? 0), climateCell: climateWordOf(letter, e.gbif ?? 0), climateKnown: letter === 'o', grown: e.grown ?? null,
    ...(lows ? { low: e.low ?? null } : {}), ...held('rain'), ...held('yr'), ...held('night'), rec: e.rec, sea: !!e.sea, wet: !!e.wet,
    ...(e.thumb ? { thumb: e.thumb, ...(credit ? { credit } : {}) } : {})
  };
}
