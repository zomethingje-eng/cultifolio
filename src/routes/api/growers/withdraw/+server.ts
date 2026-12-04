import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal, applyViews, ridOk, store, purgeDue, exportDue } from '$lib/server/growers';
import type { ViewChange } from '$lib/server/growers-do';

/** The grower withdraws a report of their own: its address then says it was withdrawn; its photograph is deleted at once and its text after `WITHDRAWN_TEXT_DAYS` (round 173). */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a grower\'s request'))); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  if (typeof body.rid !== 'string' || !ridOk(body.rid)) return refuse(400, 'which report?');
  const now = new Date().toISOString();
  const a = await registry<{ ok: boolean; why?: string; photoGone?: boolean; views?: ViewChange[] }>(platform, { op: 'withdraw', gid: who.gid, hash: who.hash, rid: body.rid, now });
  if (!a.ok) return refusal(a.why!);
  if (a.photoGone) await store(platform)?.delete(`growers/v1/photo/${body.rid}`);
  await purgeDue(platform, now);
  await exportDue(platform, now);
  await applyViews(platform, a.views ?? [], fetch, locals.forgetPage);
  return json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
};
