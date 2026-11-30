import type { RequestHandler } from './$types';
import { limited } from '$lib/server/sync';
import { registry, store, ridOk } from '$lib/server/growers';
import type { ReportIndex } from '$lib/server/growers-do';

/** A report's photograph, only once the editor has looked at it (or trusted the grower's), and only while the report is live. */
export const GET: RequestHandler = async ({ params, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'reference');
  if (stop) return stop;
  if (!ridOk(params.id)) return new Response('not found', { status: 404 });
  const idx = await registry<ReportIndex | null>(platform, { op: 'report', rid: params.id });
  if (!idx || idx.state !== 'live' || idx.hidden || idx.photo !== 'live') return new Response('not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  const o = await store(platform)?.get(`growers/v1/photo/${idx.rid}`);
  if (!o) return new Response('not found', { status: 404 });
  return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType ?? 'image/jpeg', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
};
