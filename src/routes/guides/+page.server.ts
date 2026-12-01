import type { PageServerLoad } from './$types';
import { guides } from '$lib/server/guides';
import { guideCounts } from '$lib/server/growers-read';
import { sortItems, sortOf } from '$lib/growers/sort';

/** Every guide, newest first or as `?sort=` asks, each with its Helpful count (round 149). */
export const load: PageServerLoad = async ({ platform, url }) => {
  const counts = await guideCounts(platform);
  const sort = sortOf(url.searchParams.get('sort'));
  return { sort, guides: sortItems(guides().map((g) => ({ name: g.name, title: g.head.title, by: g.head.by, covers: g.head.covers, written: g.head.updated ?? g.head.written, helpful: counts[g.name] ?? 0 })), sort) };
};
