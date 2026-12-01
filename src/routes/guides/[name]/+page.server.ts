import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { guideNamed } from '$lib/server/guides';
import { renderBody } from '$lib/growers/guide';
import { getIndex } from '$lib/server/dossiers';
import { guideCounts } from '$lib/server/growers-read';

export const load: PageServerLoad = async ({ params, platform, fetch }) => {
  const g = guideNamed(params.name);
  if (!g) error(404, 'No guide has this address.');
  const sp = g.head.covers.find((c) => c.rank === 'species');
  const entry = sp ? (await getIndex(platform, fetch).catch(() => [])).find((e) => e.name.toLowerCase() === sp.name.toLowerCase()) : undefined;
  const link = entry ? `/species/${entry.slug}` : undefined;
  const helpful = (await guideCounts(platform))[g.name] ?? 0;
  return { helpful, head: g.head, name: g.name, html: renderBody(g.body, `/guides/${g.name}`, link), species: entry ? { slug: entry.slug, name: entry.name } : null };
};
