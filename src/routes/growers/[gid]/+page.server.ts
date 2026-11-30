import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { growerPage } from '$lib/server/growers-read';
import { gidOk } from '$lib/server/growers';
import { guides } from '$lib/server/guides';
import { unitsFor } from '$lib/server/units';

export const load: PageServerLoad = async ({ params, platform, cookies, request, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!gidOk(params.gid)) error(404, 'No grower has this address.');
  const g = await growerPage(platform, params.gid);
  if (g === null) error(404, 'No grower has this address.');
  if (g === 'unread') error(503, 'The grower could not be read just now.');
  const theirs = guides().filter((x) => x.head.grower === params.gid).map((x) => ({ name: x.name, title: x.head.title, written: x.head.updated ?? x.head.written }));
  return { g, guides: theirs, units: unitsFor(cookies, request) };
};
