import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { registry, editorOk, editorKeyOf, refuse, applyViews, postingOpen, store, ridOk, clientIp, growersFault, purgeDue, exportDue, copyLog } from '$lib/server/growers';
import { utcDay } from '$lib/growers/card';
import { nameFold, type DeskAct, type ViewChange, type ReportIndex, type Problem } from '$lib/server/growers-do';
import { guides } from '$lib/server/guides';

const ACTS: readonly DeskAct[] = ['accept', 'take-down', 'take-down-all', 'restore', 'photo-accept', 'photo-down', 'keep', 'hold', 'unhold', 'block', 'unblock', 'trust-photos', 'untrust-photos', 'recognise', 'unrecognise', 'name-accept', 'name-refuse'];

/**
 * The editor's desk (GROWERS 35 d): opened with the editor's key (a passphrase until round 169; now a generated key,
 * `$lib/growers/desk-key`), sent as x-editor-key and compared with the Worker's hash of it. Body { op: 'list', q? } for what waits, what is flagged, the growers and the log; { op: 'act', act,
 * rid?, gid?, reason? } for an act, written to the desk's log with its day and its reason.
 *
 * Round 193 (the review hand-off's 65.6, 65.13, 65.14): each list a page of 50 (`wpage`, `fpage`, `spage`), and the
 * documents read for that page alone (it read one for every waiting and flagged report, which fails near a thousand);
 * "Since you last looked": what went live or changed since the editor marked it read (`{ op: 'seen' }`), each changed
 * report with its earlier text; a grower whose name reads as a guide's author marked as a same name is.
 */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  if (!postingOpen(platform)) return refuse(503, 'no editor\'s secret is set on the Worker, so the desk is closed and posting with it');
  // Round 169: five wrong keys an hour from one address; the sixth is refused whatever it is, and each wrong one is
  // counted for the owner (the desk's own count, and a fault of the kind 'desk'). A counter that does not answer leaves
  // the key's own check.
  const ok = await editorOk(platform, editorKeyOf(request));
  const now = new Date().toISOString();
  // The Worker's settings may give a larger figure (`DESK_FAILS_PER_HOUR`), as GROWERS_PER_ADDRESS does: the e2e server
  // sends every engine's wrong key from one address.
  const per = Number((platform?.env as Record<string, unknown> | undefined)?.DESK_FAILS_PER_HOUR);
  const tried = await registry<{ ok: boolean; why?: string }>(platform, { op: 'desk-try', ip: clientIp(getClientAddress), ok, now, ...(Number.isInteger(per) && per > 0 ? { limit: per } : {}) }).catch(() => ({ ok, why: ok ? undefined : 'key' }));
  if (!ok) await growersFault(platform, 'desk');
  if (tried.why === 'locked') return refuse(429, 'too many wrong keys from this address in the last hour; the desk opens again within the hour');
  if (!ok || !tried.ok) return refuse(403, 'that is not the editor\'s key');
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(new TextDecoder().decode(await readBody(request, 4096, 'a desk request'))); } catch { return refuse(400, 'the body is not JSON'); }
  if (body.op === 'list') {
    await purgeDue(platform, now); // round 173: a desk visit is one of the day's doors for the withdrawn texts' purge
    await exportDue(platform, now); // round 197 (79.7): and for the registry's copy out
    // What waits and what is flagged, each with its document and its grower, so the editor reads the report itself.
    const pg = (v: unknown) => (Number.isInteger(v) && (v as number) >= 1 ? (v as number) : 1);
    type G = { id: string; name: string; state: string; pending?: string | null; sameName?: boolean; pendingSame?: boolean; guideName?: boolean };
    const d = await registry<{ problems: Problem[]; waiting: ReportIndex[]; flagged: ReportIndex[]; since: ReportIndex[]; growers: G[]; rowGrowers: G[]; names: G[]; wrongKeys: number; log: unknown[] }>(platform, { op: 'desk', q: typeof body.q === 'string' ? body.q : undefined, day: utcDay(now), wpage: pg(body.wpage), fpage: pg(body.fpage), spage: pg(body.spage) });
    // Round 193 (65.13): a name that reads as a guide's author, unless the guide names this grower as its author.
    const authors = guides().map((g) => ({ by: nameFold(g.head.by), grower: g.head.grower ?? null }));
    const asAuthor = (g: G, name = g.name) => authors.some((a) => a.by === nameFold(name) && a.grower !== g.id);
    const mark = (g: G): G => ({ ...g, guideName: asAuthor(g) || (!!g.pending && asAuthor(g, g.pending)) });
    // Round 213: the lists an object on the previous build does not return (since and rowGrowers, round 193) read as none.
    const growers = (d.growers ?? []).map(mark), names = (d.names ?? []).map(mark);
    const r2 = store(platform);
    const byId = new Map((d.rowGrowers ?? d.growers ?? []).map((g) => [g.id, mark(g)]));
    const docOf = async (rid: string) => (r2 ? ((await (await r2.get(`growers/v1/report/${rid}.json`))?.json().catch(() => null)) as { report: unknown; revisions?: Array<{ at: string; report: unknown }> } | null) : null);
    const withDoc = async (r: ReportIndex) => { const doc = await docOf(r.rid); return { ...r, grower: byId.get(r.gid) ?? null, doc: doc?.report ?? null, was: r.updated ? (doc?.revisions?.at(-1) ?? null) : null }; };
    // Round 149: each grower's Helpful marks and distinct readers, beside them in Growers, to inform Recognised.
    const tallies = await registry<Record<string, { total: number; readers: number }>>(platform, { op: 'tallies' }).catch(() => ({}));
    const { rowGrowers: _, ...rest } = d;
    return json({ ...rest, growers, names, tallies, waiting: await Promise.all((d.waiting ?? []).map(withDoc)), flagged: await Promise.all((d.flagged ?? []).map(withDoc)), since: await Promise.all((d.since ?? []).map(withDoc)) }, { headers: { 'cache-control': 'no-store' } });
  }
  if (body.op === 'seen') {
    // Round 193 (65.13): "Since you last looked" marked read, in the log.
    // Round 213: an object on the previous build has no such op; its undefined is said as not marked, never sent as a body.
    return json((await registry(platform, { op: 'desk-seen', now })) ?? { ok: false, error: 'not marked: the registry did not answer this; try again shortly' }, { headers: { 'cache-control': 'no-store' } });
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
  if (a.ok) await copyLog(platform); // round 197 (79.7): the act's line of the log copied out as it is made
  return json(a, { headers: { 'cache-control': 'no-store' } });
};
