import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal } from '$lib/server/growers';

/** The grower's own reports, every state, with the reason one was taken down: the author always sees their own. */
export const POST: RequestHandler = async ({ request, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a grower\'s request'))); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  const a = await registry<{ ok: boolean; why?: string }>(platform, { op: 'mine', gid: who.gid, hash: who.hash });
  if (!a.ok) return refusal(a.why!);
  return json(a, { headers: { 'cache-control': 'no-store' } });
};
