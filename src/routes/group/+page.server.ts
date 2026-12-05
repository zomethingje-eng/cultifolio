import { browseOf, corpusOf, countRender, canonicalSearch, toCanonical, BROWSE_CACHE } from '$lib/browse/load.server';
import { facetsOf } from '$lib/browse/engine';
import { GROUPS, GROUP_SLUG, groupTitle } from '$lib/browse/habitat-filters';
import type { PageServerLoad } from './$types';

/**
 * /group (round 202; the review hand-off's 77.2): the care groups, each with its species, as /family lists the
 * families; and how many species are in none. Where this build of the index holds no groups, said so.
 */
export const load: PageServerLoad = async ({ url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  toCanonical(url, canonicalSearch(url, 'index'));
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  const f = facetsOf(p).group;
  setHeaders({ 'cache-control': BROWSE_CACHE });
  const counts = new Map<string, number>();
  let none = 0;
  if (!f.absent) for (let i = 0; i < p.t.n; i++) { const k = GROUPS.find((g) => f.inside(g, i)); if (k) counts.set(k, (counts.get(k) ?? 0) + 1); else none++; }
  return {
    held: !f.absent,
    groups: GROUPS.map((k) => ({ key: k, title: groupTitle(k), slug: GROUP_SLUG[k], n: counts.get(k) ?? 0 })),
    none,
    total: p.t.n
  };
};
