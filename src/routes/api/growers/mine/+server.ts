import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, tokenOf, refuse, refusal, store } from '$lib/server/growers';

/** The grower's own reports, every state, with the reason one was taken down: the author always sees their own. */
export const POST: RequestHandler = async ({ request, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a grower\'s request'))); } catch { return refuse(400, 'the body is not JSON'); }
  const who = await tokenOf(body);
  if (!who) return refuse(403, 'the grower\'s key does not match');
  const a = await registry<{ ok: boolean; why?: string; grower?: unknown; reports?: Array<{ rid: string }> }>(platform, { op: 'mine', gid: who.gid, hash: who.hash });
  if (!a.ok) return refusal(a.why!);
  // The author's own documents too, whatever their state: they always see their own (GROWERS 35 b).
  const r2 = store(platform);
  const reports = await Promise.all((a.reports ?? []).map(async (r) => ({ ...r, report: r2 ? ((await (await r2.get(`growers/v1/report/${r.rid}.json`))?.json().catch(() => null)) as { report: unknown } | null)?.report ?? null : null })));
  return json({ ...a, reports }, { headers: { 'cache-control': 'no-store' } });
};
