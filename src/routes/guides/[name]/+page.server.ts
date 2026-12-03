import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { guideNamed } from '$lib/server/guides';
import { renderBody } from '$lib/growers/guide';
import { pageOfName } from '$lib/server/growers-species';
import { guideCounts } from '$lib/server/growers-read';

export const load: PageServerLoad = async ({ params, platform, fetch }) => {
  const g = guideNamed(params.name);
  if (!g) error(404, 'No guide has this address.');
  const sp = g.head.covers.find((c) => c.rank === 'species');
  // Through the lookups (round 172); a lookup not read is the site's 503, not a guide with no species.
  const entry = sp ? await pageOfName(platform, fetch, sp.name) : null;
  const link = entry ? `/species/${entry.slug}` : undefined;
  const helpful = (await guideCounts(platform))[g.name] ?? 0;
  return { helpful, head: g.head, name: g.name, html: renderBody(g.body, `/guides/${g.name}`, link), species: entry ? { slug: entry.slug, name: entry.name } : null };
};
