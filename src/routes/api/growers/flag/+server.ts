import { json } from '@sveltejs/kit';
import { utcDay } from '$lib/growers/card';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal, applyViews, ridOk, clientIp } from '$lib/server/growers';
import { FLAG_REASONS, type ViewChange } from '$lib/server/growers-do';

/**
 * "Report a problem" on a report (GROWERS 35 c): a reason from the list, "other" with 60 characters. It reaches the desk.
 * A flag from a grower with an accepted report (the device sends their id and token) counts towards hiding: three hide a
 * report until the editor looks. Anyone else's never hides anything.
 */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a flag'))); } catch { return refuse(400, 'the body is not JSON'); }
  if (typeof body.rid !== 'string' || !ridOk(body.rid)) return refuse(400, 'which report?');
  const reason = String(body.reason ?? '');
  if (!(FLAG_REASONS as readonly string[]).includes(reason)) return refuse(400, 'a reason from the list', { field: 'reason' });
  const note = reason === 'other' ? String(body.note ?? '').trim().slice(0, 60) : '';
  if (reason === 'other' && !note) return refuse(400, 'say in a few words what is wrong', { field: 'note' });
  const who = body.token ? await tokenOf(body) : null;
  const now = new Date().toISOString();
  const a = await registry<{ ok: boolean; why?: string; until?: string; views?: ViewChange[] }>(platform, { op: 'flag', rid: body.rid, reason: note ? `other: ${note}` : reason, ip: clientIp(getClientAddress), day: utcDay(now), gid: who?.gid ?? null, hash: who?.hash ?? null });
  if (!a.ok) return a.why === 'not-live' ? refuse(404, 'that report is not live') : refusal(a.why!, a.until);
  await applyViews(platform, a.views ?? [], fetch, locals.forgetPage);
  return json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
};
