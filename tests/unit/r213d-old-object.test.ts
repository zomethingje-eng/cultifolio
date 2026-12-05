/**
 * r213d: replies of an object still on the previous build (the deploy of 941092c, 4 December 2026: 38 of 40 species pages
 * answered 500 because genus-live's reply was dereferenced inside `.then`'s success handler; rolled back). An object on the
 * previous build answers an op it does not know with undefined, and a list it did not yet return is absent. Each must read
 * as nothing read, never as a TypeError.
 *
 * 1. The day's purge, the registry's copy out and the log's copy out, against an object that answers undefined: no throw,
 *    no error logged, nothing written to the bucket. On 941092c: FAILED (no throw, as each sat in a try, but three
 *    TypeErrors logged as faults: reading 'rids', 'rows' and 'entries' of undefined).
 * 2. The desk's list against 8ad255b's reply (no `since`, `rowGrowers`, pages or renames): 200, its lists read as given and
 *    "since" as none. On 941092c: FAILED (500: reading 'map' of undefined).
 * 3. The desk's "mark read" against an object with no desk-seen: a body that says not marked, not an empty one. On
 *    941092c: FAILED (an empty body, which the desk could not read as JSON).
 *
 * genus-live, which a reader's species page reaches, is the coordinator's fix on main (r201b-genus-live-old-object).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { E2E_EDITOR as KEY, E2E_EDITOR_HASH as HASH } from '../e2e/helpers/editor';

vi.mock('$lib/server/sync', async (orig) => ({ ...(await orig<object>()), limited: async () => null }));
vi.mock('$lib/server/guides', async (orig) => ({ ...(await orig<object>()), guides: () => [] }));

type Reply = (o: { op: string }) => unknown;
let reply: Reply;
const writes: string[] = [];
function platform() {
  const obj = { growers: async (o: { op: string }) => reply(o), fault: async () => undefined };
  return { env: { EDITOR_KEY_HASH: HASH, COUNTERS: { idFromName: (n: string) => n, get: () => obj }, STORE: { put: async (k: string) => { writes.push(`put ${k}`); }, delete: async (k: unknown) => { writes.push(`delete ${String(k)}`); }, get: async () => null } } } as unknown as App.Platform;
}
// 8ad255b's desk reply, as its object wrote it: no pages, no since, no rowGrowers, no renames.
const OLD_DESK = { problems: [], waiting: [], flagged: [], growers: [{ id: 'g1', name: 'A Grower', state: 'ok' }], names: [], wrongKeys: 0, log: [] };
const old: Reply = (o) => (o.op === 'desk-try' ? { ok: true } : o.op === 'desk' ? OLD_DESK : o.op === 'tallies' ? {} : o.op === 'purge-due' ? { rids: [] } : undefined);

beforeEach(() => { writes.length = 0; reply = old; });

describe('an object on the previous build', () => {
  it('1. the purge and the copies out read an unknown op as nothing to do', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    reply = () => undefined;
    const { purgeDue, exportDue, copyLog } = await import('$lib/server/growers');
    await purgeDue(platform(), '2026-12-04T12:00:00.000Z');
    await exportDue(platform(), '2026-12-04T12:00:00.000Z');
    await copyLog(platform());
    expect(err).not.toHaveBeenCalled();
    expect(writes).toEqual([]);
    err.mockRestore();
  });
  const call = async (body: unknown) => {
    const { POST } = await import('../../src/routes/api/growers/desk/+server');
    const request = new Request('http://x/api/growers/desk', { method: 'POST', headers: { 'x-editor-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return (POST as unknown as (e: unknown) => Promise<Response>)({ request, platform: platform(), fetch, getClientAddress: () => '192.0.2.1', locals: {} });
  };
  it('2. the desk\'s list in the old shape', async () => {
    const res = await call({ op: 'list' });
    expect(res.status).toBe(200);
    const d = (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(d.since).toEqual([]);
    expect(d.growers.map((g: { id: string }) => g.id)).toEqual(['g1']);
  });
  it('3. "mark read" with no such op is said as not marked', async () => {
    const res = await call({ op: 'seen' });
    const d = (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(d.ok).toBe(false);
    expect(d.error).toMatch(/not marked/);
  });
});
