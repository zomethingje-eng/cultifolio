import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal, applyViews, ridOk } from '$lib/server/growers';
import type { ViewChange } from '$lib/server/growers-do';

/** The grower withdraws a report of their own: its address then says it was withdrawn. */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a grower\'s request'))); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  if (typeof body.rid !== 'string' || !ridOk(body.rid)) return refuse(400, 'which report?');
  const a = await registry<{ ok: boolean; why?: string; views?: ViewChange[] }>(platform, { op: 'withdraw', gid: who.gid, hash: who.hash, rid: body.rid, now: new Date().toISOString() });
  if (!a.ok) return refusal(a.why!);
  await applyViews(platform, a.views ?? [], fetch, locals.forgetPage);
  return json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
};
