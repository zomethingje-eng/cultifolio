import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal, applyViews } from '$lib/server/growers';
import { nameProblem, cleanName } from '$lib/growers/key';
import type { ViewChange } from '$lib/server/growers-do';

/** The name a grower signs with, changed: every live report of theirs shows the new one. */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a grower\'s request'))); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  const bad = nameProblem(String(body.name ?? ''));
  if (bad) return refuse(400, bad, { field: 'name' });
  const a = await registry<{ ok: boolean; why?: string; views?: ViewChange[] }>(platform, { op: 'rename', gid: who.gid, hash: who.hash, name: cleanName(String(body.name)) });
  if (!a.ok) return refusal(a.why!);
  await applyViews(platform, a.views ?? [], fetch, locals.forgetPage);
  return json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
};
