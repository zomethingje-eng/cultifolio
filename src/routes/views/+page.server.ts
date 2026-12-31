import { browseOf, corpusOf, countRender, canonicalSearch, toCanonical, BROWSE_HEADERS } from '$lib/browse/load.server';
import { facetsOf, runQuery, titleOf } from '$lib/browse/engine';
import { FACET_KEYS, type FacetKey } from '$lib/browse/habitat-filters';
import { randomPool } from '$lib/browse/table';
import { READY_VIEWS, queryOfView, hrefOfView } from '$lib/browse/views';
import { unitsFor } from '$lib/server/units';
import type { PageServerLoad } from './$types';

/**
 * /views (round 250; the second review's 89, REVIEW 77 step two): the ready-made views, each a browse address with the
 * browse engine's own title for it and the count the address gives today. A view whose filter this build of the index
 * does not hold says so and counts nothing (rule 2: never the wider view as if it were the one named). Each filter on a
 * habitat figure says how many of the species the view's other filters give it cannot place, as the browse page does.
 */
/**
 * The filters on a habitat figure: a species without the figure is not counted, and said (rule 2). Round 251: not the
 * care group or Kew's life form, where a species in none is an answer, not a figure missing (the live /views said
 * "Not counted: 50,016 with no care group" of the carnivorous plants).
 */
const FIGURES: readonly FacetKey[] = ['cold', 'night', 'rain', 'season'];

export const load: PageServerLoad = async ({ cookies, request, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  toCanonical(url, canonicalSearch(url, 'index'));
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  const u = unitsFor(cookies, request);
  const facets = facetsOf(p);
  setHeaders(BROWSE_HEADERS);
  const views = READY_VIEWS.map((v) => {
    const q = queryOfView(v);
    const base = { id: v.id, name: v.name, title: titleOf(p, q, u), href: hrefOfView(v) };
    const absent = FACET_KEYS.filter((k) => q[k].length && facets[k].absent);
    if (absent.length) return { ...base, held: false as const, n: null, unplaced: [] };
    const a = runQuery(p, q);
    const unplaced = FIGURES.filter((k) => q[k].length && a.habitat[k].unplaced > 0).map((k) => ({ key: k, n: a.habitat[k].unplaced }));
    return { ...base, held: true as const, n: a.total, unplaced };
  });
  // What /random draws from, counted from the same list (round 351): null where the index holds no such column.
  return { units: u, views, total: p.t.n, pool: randomPool(p.t)?.length || null };
};
