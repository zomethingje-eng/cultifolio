import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getIndex } from '$lib/server/dossiers';

/** A report from memory (GROWERS round 38): the species by its page's address, for a grower with no such plant in the tracker. */
export const load: PageServerLoad = async ({ url, platform, fetch }) => {
  const slug = url.searchParams.get('species') ?? '';
  const e = (await getIndex(platform, fetch).catch(() => [])).find((x) => x.slug === slug);
  if (!e) error(404, 'No species page has this address.');
  return { species: { key: e.key as string, name: e.name, slug: e.slug } };
};
