import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, editorOk, editorKeyOf, refuse, applyViews, postingOpen, store, ridOk } from '$lib/server/growers';
import type { DeskAct, ViewChange, ReportIndex, Problem } from '$lib/server/growers-do';

const ACTS: readonly DeskAct[] = ['accept', 'take-down', 'restore', 'photo-accept', 'photo-down', 'keep', 'hold', 'unhold', 'block', 'unblock', 'trust-photos', 'untrust-photos', 'recognise', 'unrecognise'];

/**
 * The editor's desk (GROWERS 35 d): opened with the editor's passphrase, sent as x-editor-key and compared with the
 * Worker's hash of it. Body { op: 'list', q? } for what waits, what is flagged, the growers and the log; { op: 'act', act,
 * rid?, gid?, reason? } for an act, written to the desk's log with its day and its reason.
 */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  if (!postingOpen(platform)) return refuse(503, 'no editor\'s secret is set on the Worker, so the desk is closed and posting with it');
  if (!(await editorOk(platform, editorKeyOf(request)))) return refuse(403, 'that is not the editor\'s passphrase');
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a desk request'))); } catch { return refuse(400, 'the body is not JSON'); }
  if (body.op === 'list') {
    // What waits and what is flagged, each with its document and its grower, so the editor reads the report itself.
    const d = await registry<{ problems: Problem[]; waiting: ReportIndex[]; flagged: ReportIndex[]; growers: Array<{ id: string; name: string; state: string }>; log: unknown[] }>(platform, { op: 'desk', q: typeof body.q === 'string' ? body.q : undefined });
    const r2 = store(platform);
    const byId = new Map(d.growers.map((g) => [g.id, g]));
    const withDoc = async (r: ReportIndex) => ({ ...r, grower: byId.get(r.gid) ?? null, doc: r2 ? ((await (await r2.get(`growers/v1/report/${r.rid}.json`))?.json().catch(() => null)) as { report: unknown } | null)?.report ?? null : null });
    // Round 149: each grower's Helpful marks and distinct readers, beside them in Growers, to inform Recognised.
    const tallies = await registry<Record<string, { total: number; readers: number }>>(platform, { op: 'tallies' }).catch(() => ({}));
    return json({ ...d, tallies, waiting: await Promise.all(d.waiting.map(withDoc)), flagged: await Promise.all(d.flagged.map(withDoc)) }, { headers: { 'cache-control': 'no-store' } });
  }
  if (body.op === 'photo' && typeof body.rid === 'string' && ridOk(body.rid)) {
    // The editor looks at a photograph before anyone else can: it is served here, behind the passphrase, whatever its state.
    const o = await store(platform)?.get(`growers/v1/photo/${body.rid}`);
    if (!o) return refuse(404, 'no photograph');
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType ?? 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  }
  if (body.op === 'problem-checked') {
    // Round 145: a problem a reader reported, checked against its source; the note says what was found and done.
    const note = String(body.note ?? '').trim().slice(0, 300);
    if (typeof body.id !== 'string' || !/^p[a-z0-9]{12}$/.test(body.id)) return refuse(400, 'which problem?');
    if (!note) return refuse(400, 'say what was found', { field: 'note' });
    const a = await registry<{ ok: boolean; why?: string }>(platform, { op: 'problem-checked', id: body.id, note, now: new Date().toISOString() });
    return a.ok ? json(a, { headers: { 'cache-control': 'no-store' } }) : refuse(404, a.why ?? 'not done');
  }
  if (body.op !== 'act' || !ACTS.includes(body.act as DeskAct)) return refuse(400, 'an act from the list');
  const a = await registry<{ ok: boolean; why?: string; views?: ViewChange[] }>(platform, { op: 'act', act: body.act as DeskAct, rid: typeof body.rid === 'string' ? body.rid : undefined, gid: typeof body.gid === 'string' ? body.gid : undefined, reason: typeof body.reason === 'string' ? body.reason : undefined, now: new Date().toISOString() });
  if (!a.ok) return refuse(400, a.why ?? 'not done');
  await applyViews(platform, a.views ?? [], fetch, locals.forgetPage);
  return json(a, { headers: { 'cache-control': 'no-store' } });
};
