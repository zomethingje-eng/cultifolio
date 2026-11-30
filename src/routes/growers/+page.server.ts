import type { PageServerLoad } from './$types';
import { lists } from '$lib/server/growers-read';
import { guides } from '$lib/server/guides';
import { postingOpen } from '$lib/server/growers';

export const load: PageServerLoad = async ({ platform, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const l = await lists(platform);
  return { open: postingOpen(platform), growers: l ? l.growers : null, reports: l ? l.reports.length : null, guides: guides().length };
};
