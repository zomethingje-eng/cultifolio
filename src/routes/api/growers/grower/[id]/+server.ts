import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, gidOk } from '$lib/server/growers';

/** A grower's page's data: the name, the day of the first post, Recognised, and their live reports by address and species. */
export const GET: RequestHandler = async ({ params, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'reference');
  if (stop) return stop;
  if (!gidOk(params.id)) return json({ error: 'not a grower\'s address' }, { status: 404 });
  const g = await registry<unknown>(platform, { op: 'grower', gid: params.id });
  if (!g) return json({ error: 'no grower has this address' }, { status: 404 });
  return json(g, { headers: { 'cache-control': 'no-store' } });
};
