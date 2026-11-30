import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { species, ridOk } from '$lib/server/growers';

/** A species' live reports, as its page draws them: one object read, never a listing (GROWERS 34 b). */
export const GET: RequestHandler = async ({ params, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'reference');
  if (stop) return stop;
  if (!/^[a-z]\d+$/.test(params.key)) return json({ error: 'not a page key' }, { status: 400 });
  void ridOk;
  const r = await species<{ cards: unknown[] }>(platform, params.key, { op: 'read' }).catch(() => null);
  if (!r) return json({ error: 'the growers\' reports could not be read just now', cards: null }, { status: 503, headers: { 'cache-control': 'no-store' } });
  return json(r, { headers: { 'cache-control': 'no-store' } });
};
