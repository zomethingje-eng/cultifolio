/**
 * A region's name as it is written and as it is typed (rounds 80, 84 and 313). A file of its own since round 415: these stood
 * in `regions.ts` beside the table of 369 regions' boxes, and every page that wrote one region's name, each species page among
 * them, sent the reader the whole table, about 9 kB compressed, and never read it.
 */

/** A TDWG unit's name as a person would say it: WCVP writes "Bahamas, The" (and "Gambia,  The" was the site's before round 313). */
export const unitName = (u: string) => u.replace(/^(.+?),\s+The$/, 'The $1');

/** Damerau-Levenshtein distance of at most one: one letter more, less, changed or two swapped. */
export function oneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length < b.length ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
}
export const regionWords = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’‘`ʼ]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
/**
 * The regions of origin a query names (round eighty; review-w 6: "cape provinces" and "provinses" gave no list and no way
 * forward), at most three, in the order of `names` (the reference's level-3 units):
 * - a query of several words: the regions of as many words, each typed word the start of the region's word in its place
 *   ("cape prov" is Cape Provinces), the last of two letters or more; failing any, those one typing error from each word
 *   of four letters or more, whole ("cape provinses");
 * - a query of one word: a region of that one word ("Madagascar"), or one typing error from it; failing any, for a word
 *   of five letters or more, the regions that have it, or a word one typing error from it, as a whole word ("provinces",
 *   "provinses": Cape Provinces, Northern Provinces).
 */
export function regionsTyped(q: string, names: readonly string[], typos = true): string[] {
  const qs = regionWords(q);
  if (!qs.length || qs[qs.length - 1].length < 2) return [];
  const all = names.map((n) => ({ n, ws: regionWords(n) }));
  // `typos` false (round eighty-four; review-s S12): the query named species as typed, so it is no misspelt region ("aster",
  // the genus, offered "Easter Is." one letter away).
  const near = (w: string, r: string) => (w.length >= 4 && typos ? oneEdit(w, r) : w === r);
  const first = (xs: typeof all) => xs.slice(0, 3).map((r) => r.n);
  const of = all.filter((r) => r.ws.length === qs.length);
  if (qs.length > 1) {
    const begun = of.filter((r) => qs.every((w, i) => r.ws[i].startsWith(w)));
    return first(begun.length ? begun : of.filter((r) => qs.every((w, i) => near(w, r.ws[i]))));
  }
  const w = qs[0];
  const one = of.filter((r) => near(w, r.ws[0]));
  if (one.length || w.length < 5) return first(one);
  const has = all.filter((r) => r.ws.length > 1 && r.ws.includes(w));
  return first(has.length ? has : all.filter((r) => r.ws.length > 1 && r.ws.some((x) => near(w, x))));
}
