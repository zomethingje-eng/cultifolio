import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { pageOfSlug } from '$lib/server/growers-species';
import { isSporePlant } from '$core/spore-plant';
import { isConePlant } from '$core/cone-plant';

/**
 * A report from memory (GROWERS round 38): the species by its page's address, for a grower with no such plant in the
 * tracker. Through the lookups (round 172): it asked for the whole index, which the live corpus does not serve, and
 * turned the refusal into a 404 for every species. A lookup not read is the site's 503, never "no such page".
 */
export const load: PageServerLoad = async ({ url, platform, fetch }) => {
  const slug = url.searchParams.get('species') ?? '';
  // Round 241 (REVIEW-2's 88.5): the bare address names no species, and is sent to where a report is started, not told
  // "Not found". A species named and not held stays a 404.
  if (!slug.trim()) redirect(303, '/growers#growers-write');
  const e = await pageOfSlug(platform, fetch, slug);
  if (!e) error(404, 'No species page has this address.');
  return { species: { key: e.key as string, name: e.name, slug: e.slug }, hasClimate: e.hasClimate, noFlowers: isSporePlant(e.family) || isConePlant(e.family) };
};
