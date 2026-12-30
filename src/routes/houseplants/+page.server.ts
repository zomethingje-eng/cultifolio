import { browseOf, corpusOf, countRender, toCanonical, BROWSE_CACHE } from '$lib/browse/load.server';
import { houseplantRows, HOUSEPLANTS_SOURCE } from '$lib/browse/houseplants';
import { GROWN_SOURCE } from '$lib/browse/sources';
import { slugAt } from '$lib/browse/table';
import type { PageServerLoad } from './$types';

/** /houseplants (round 444): the species Wikipedia calls houseplants, the most seen in cultivation first, all on one page. */
export const load: PageServerLoad = async ({ url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  toCanonical(url, '');
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const { t } = await browseOf(c, platform, fetch);
  setHeaders({ 'cache-control': BROWSE_CACHE });
  const rows = houseplantRows(t).sort((a, b) => t.grown[b] - t.grown[a] || a - b);
  return {
    source: HOUSEPLANTS_SOURCE,
    grownSource: GROWN_SOURCE.replace(/^Grown:/, 'Seen in cultivation:'), // the column's own words
    plants: rows.map((i) => ({ slug: slugAt(t, i), name: t.name[i], common: t.common[i] || null, family: t.family[i] >= 0 ? t.families[t.family[i]] : null, grown: t.grown[i] >= 0 ? t.grown[i] : null }))
  };
};
