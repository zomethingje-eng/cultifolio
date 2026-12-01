import { json } from '@sveltejs/kit';
import { utcDay } from '$lib/growers/card';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, species, tokenOf, refuse, refusal, ridOk, clientIp } from '$lib/server/growers';
import { guideNamed } from '$lib/server/guides';

/**
 * Helpful (GROWERS round 40's server): anyone may press it, once per reader (the reader's random id, made on the device and
 * kept with the collection, so a reader on two synced devices counts once); pressed again it is taken back. A grower
 * cannot mark their own report. The count is exact, kept in the species' object with the report's card.
 */
export const POST: RequestHandler = async ({ request, platform, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a Helpful press'))); } catch { return refuse(400, 'the body is not JSON'); }
  if (typeof body.reader !== 'string' || !/^[a-z0-9]{20,40}$/.test(body.reader)) return refuse(400, 'which reader?');
  const who = body.token ? await tokenOf(body) : null;
  // Round 149: Helpful on a guide (a file of the site), once per reader, never on one's own; counted with its grower's.
  if (typeof body.guide === 'string') {
    const g = guideNamed(body.guide);
    if (!g) return refuse(404, 'no such guide');
    if (who?.gid && g.head.grower === who.gid) return refuse(403, 'a grower cannot mark their own guide');
    const lim = await registry<{ ok: boolean; why?: string }>(platform, { op: 'helpful-limit', ip: clientIp(getClientAddress), day: utcDay(new Date().toISOString()) });
    if (!lim.ok) return refusal(lim.why!, 'midnight UTC');
    const a = await registry<{ ok: boolean; helpful: number; on: boolean }>(platform, { op: 'guide-helpful', name: g.name, reader: body.reader, on: body.on !== false, gid: g.head.grower ?? null });
    return json(a, { headers: { 'cache-control': 'no-store' } });
  }
  if (typeof body.rid !== 'string' || !ridOk(body.rid)) return refuse(400, 'which report?');
  const own = await registry<{ ok: boolean; why?: string; key?: string; gid?: string }>(platform, { op: 'helpful-own', rid: body.rid, gid: who?.gid ?? null, hash: who?.hash ?? null });
  if (!own.ok) return own.why === 'own' ? refuse(403, 'a grower cannot mark their own report') : refuse(404, 'that report is not live');
  const lim = await registry<{ ok: boolean; why?: string }>(platform, { op: 'helpful-limit', ip: clientIp(getClientAddress), day: utcDay(new Date().toISOString()) });
  if (!lim.ok) return refusal(lim.why!, 'midnight UTC');
  const a = await species<{ ok: boolean; helpful?: number; on?: boolean; changed?: boolean }>(platform, own.key!, { op: 'helpful', rid: body.rid, reader: body.reader, on: body.on !== false });
  if (!a.ok) return refuse(404, 'that report is not live');
  // Round 149: the grower's own tally of marks and readers, moved only by a mark that changed.
  if (a.changed && own.gid) await registry(platform, { op: 'helpful-tally', gid: own.gid, reader: body.reader, on: !!a.on });
  return json(a, { headers: { 'cache-control': 'no-store' } });
};
