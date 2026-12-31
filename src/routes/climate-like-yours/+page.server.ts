import { countRender } from '$lib/browse/load.server';
import { unitsFor } from '$lib/server/units';
import type { PageServerLoad } from './$types';

/** /climate-like-yours (round 451): the page alone; the town is asked, and its climate read, on the reader's device. */
export const load: PageServerLoad = async ({ cookies, request, platform, getClientAddress, setHeaders }) => {
  await countRender(platform, getClientAddress);
  setHeaders({ 'cache-control': 'private, max-age=60', vary: 'accept-language, cookie' });
  return { units: unitsFor(cookies, request) };
};
