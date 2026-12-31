import { error, json } from '@sveltejs/kit';
import { corpusOf } from '$lib/browse/load.server';
import { browseOf } from '$lib/browse/load.server';
import { likeRows, LIKE_PAGE } from '$lib/browse/like-rows';
import { regionOf } from '$lib/browse/tdwg';
import { isSeasonKey } from '$core/season-key';
import { limited } from '$lib/server/sync';
import { likeTable } from '$lib/server/find';
import { listMarks } from '$lib/server/lists';
import type { RequestHandler } from './$types';

/**
 * GET /api/climate-like?n=-3.4&d=29.8&p=1214&s=spread&w=0&r=PEN&g=a&at=0[&own=1] (round 451): forty species of one group of "A climate like
 * yours" (`$climate/like` says the rule), for three figures of a town, its season and rainy months (with `h=s` or `h=n`, its side of the equator, where warmth is even all year), and its region of Kew's. The town and
 * its position are worked out on the reader's device and are not asked.
 */
const num = (s: string | null, lo: number, hi: number): number => { const x = s === null || !/^-?\d{1,5}(\.\d)?$/.test(s) ? NaN : Number(s); if (!(x >= lo && x <= hi)) error(400, 'n and d: °C to one decimal; p: whole mm; at: a row'); return x; };
export const GET: RequestHandler = async ({ url, platform, fetch, getClientAddress, locals }) => {
  const q = url.searchParams, group = q.get('g') === 'b' ? 'b' : 'a', yr = q.get('s'), code = q.get('r');
  const town = { night: num(q.get('n'), -80, 50), day: num(q.get('d'), -80, 60), rain: num(q.get('p'), 0, 20000), yr: isSeasonKey(yr) ? yr : ('none' as const), wet: num(q.get('w') ?? '0', 0, 4095), side: q.get('h') === 's' ? (-1 as const) : (1 as const) };
  const region = code && regionOf(code)?.level === 3 ? code : null;
  const stop = await limited(platform, getClientAddress, 'render');
  if (stop) return stop;
  const c = await corpusOf(locals, platform, fetch);
  const [{ t }, like, marks] = await Promise.all([browseOf(c, platform, fetch), likeTable(c, platform, fetch), listMarks(platform, fetch, c)]);
  if (!like) return json({ error: 'The table of climates is not read just now' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  return json(likeRows(like, t, town, marks, { region, group, at: Math.floor(num(q.get('at') ?? '0', 0, 99999)), nativeOnly: q.get('own') === '1', size: LIKE_PAGE }), { headers: { 'cache-control': 'private, max-age=600' } });
};
