import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { growerPage, tallies, guideCounts } from '$lib/server/growers-read';
import { sortItems, sortOf } from '$lib/growers/sort';
import { gidOk } from '$lib/server/growers';
import { guides } from '$lib/server/guides';
import { unitsFor } from '$lib/server/units';

export const load: PageServerLoad = async ({ params, platform, cookies, request, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!gidOk(params.gid)) error(404, 'No grower has this address.');
  const g = await growerPage(platform, params.gid);
  if (g === null) error(404, 'No grower has this address.');
  if (g === 'unread') error(503, 'The grower could not be read just now.');
  const counts = await guideCounts(platform);
  const theirs = guides().filter((x) => x.head.grower === params.gid).map((x) => ({ name: x.name, title: x.head.title, written: x.head.updated ?? x.head.written, helpful: counts[x.name] ?? 0 }));
  const sort = sortOf(url.searchParams.get('sort'));
  // Round 149: their Helpful marks in all, on reports and guides, and from how many readers; a count, never a title.
  const tally = (await tallies(platform, [params.gid]))[params.gid] ?? { total: 0, readers: 0 };
  return { g: { ...g, cards: sortItems(g.cards, sort) }, guides: sortItems(theirs, sort), sort, tally, units: unitsFor(cookies, request) };
};
