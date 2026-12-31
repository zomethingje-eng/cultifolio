import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { guideNamed } from '$lib/server/guides';
import { renderBody } from '$lib/growers/guide';
import { pageOfKey, pageOfName } from '$lib/server/growers-species';
import { guideCounts, reportPage } from '$lib/server/growers-read';
import { ridOk } from '$lib/server/growers';
import { unitsFor } from '$lib/server/units';

/**
 * One guide (round 458: both kinds at one address). An address shaped as a posted guide's id is one a grower posted
 * (/growers/report/<id> until round 458, which leads here); any other is a file the editor added (guides/<name>/). The
 * two cannot meet: `readGuide` refuses a file whose name has an id's shape.
 *
 * A withdrawn or taken-down guide's address says which, with the editor's reason; it never answers as if nothing had been
 * there. A guide still waiting is not shown here; its author sees it in the app.
 */
export const load: PageServerLoad = async ({ params, platform, fetch, cookies, request, setHeaders }) => {
  if (ridOk(params.name)) {
    setHeaders({ 'cache-control': 'no-store' });
    const r = await reportPage(platform, params.name);
    if (r === null) error(404, 'No guide has this address.');
    if (r === 'unread') error(503, 'The guide could not be read just now.');
    // Through the lookups (round 172); a lookup not read is the site's 503, not a guide on no page.
    const entry = await pageOfKey(platform, fetch, r.key);
    return { posted: { r, page: entry ? { slug: entry.slug, name: entry.name } : null, units: unitsFor(cookies, request) }, file: null };
  }
  const g = guideNamed(params.name);
  if (!g) error(404, 'No guide has this address.');
  const sp = g.head.covers.find((c) => c.rank === 'species');
  // Through the lookups (round 172); a lookup not read is the site's 503, not a guide with no species.
  const entry = sp ? await pageOfName(platform, fetch, sp.name) : null;
  const link = entry ? `/species/${entry.slug}` : undefined;
  const helpful = (await guideCounts(platform))[g.name] ?? 0;
  return { posted: null, file: { helpful, head: g.head, name: g.name, html: renderBody(g.body, `/guides/${g.name}`, link), species: entry ? { slug: entry.slug, name: entry.name } : null } };
};
