import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { reportPage } from '$lib/server/growers-read';
import { ridOk } from '$lib/server/growers';
import { pageOfKey } from '$lib/server/growers-species';
import { unitsFor } from '$lib/server/units';

/**
 * A report's page (GROWERS round 37). A withdrawn or taken-down report's address says which, with the editor's reason;
 * it never answers as if nothing had been there. A report still waiting is not shown here; its author sees it in the app.
 */
export const load: PageServerLoad = async ({ params, platform, fetch, cookies, request, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!ridOk(params.rid)) error(404, 'No report has this address.');
  const r = await reportPage(platform, params.rid);
  if (r === null) error(404, 'No report has this address.');
  if (r === 'unread') error(503, 'The report could not be read just now.');
  // Through the lookups (round 172); a lookup not read is the site's 503, not a report on no page.
  const entry = await pageOfKey(platform, fetch, r.key);
  return { r, page: entry ? { slug: entry.slug, name: entry.name } : null, units: unitsFor(cookies, request) };
};
