import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, store, ridOk } from '$lib/server/growers';
import { publicReport, type ReportIndex } from '$lib/server/growers-do';

/**
 * One report: the document and its state. A withdrawn or taken-down report's address says which it was, with the reason
 * the editor gave; it never answers as if nothing had been there (GROWERS 35 b). A report waiting or held answers only
 * that it waits: its author sees it through `mine`.
 */
export const GET: RequestHandler = async ({ params, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'reference');
  if (stop) return stop;
  if (!ridOk(params.id)) return json({ error: 'not a report\'s address' }, { status: 404 });
  const idx = await registry<ReportIndex | null>(platform, { op: 'report', rid: params.id });
  if (!idx) return json({ error: 'no report has this address' }, { status: 404 });
  const base = { rid: idx.rid, key: idx.key, gid: idx.gid, posted: idx.posted, updated: idx.updated };
  if (idx.state === 'withdrawn') return json({ ...base, state: 'withdrawn' }, { status: 410, headers: { 'cache-control': 'no-store' } });
  if (idx.state === 'down') return json({ ...base, state: 'down', reason: idx.reason }, { status: 410, headers: { 'cache-control': 'no-store' } });
  if (idx.state !== 'live' || idx.hidden) return json({ ...base, state: idx.hidden ? 'hidden' : 'waiting' }, { status: 404, headers: { 'cache-control': 'no-store' } });
  const doc = await (await store(platform)?.get(`growers/v1/report/${idx.rid}.json`))?.json().catch(() => null) as { report: unknown; revisions: unknown[]; writtenAs?: string | null } | null;
  if (!doc) return json({ error: 'the report could not be read just now' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  return json({ ...base, state: 'live', report: publicReport(doc.report), writtenAs: doc.writtenAs ?? null, photo: idx.photo === 'live' ? `/api/growers/photo/${idx.rid}` : null }, { headers: { 'cache-control': 'no-store' } });
};
