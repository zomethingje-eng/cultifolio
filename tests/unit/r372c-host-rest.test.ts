/**
 * r372c (round 372): a pass sits out GBIF's rest instead of writing every page of those ten minutes "refused".
 * 1. A request met by a rest waits it out whole, sends nothing in it, and is answered. 2. Two at once wait one rest.
 * 3. After it the host is asked as at the start: one 429 is waited out by its Retry-After, not rested again.
 * 4. A host that never answers is a refusal in the end; a host not named is not waited for.
 * On baabca86: FAILED (no `restingFetcher`; the request after a rest began was refused at once).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { makeFetcher, restingFetcher, resetPacing, hostCooling, RESTS } from '$dossier/fetch';

const U = 'https://api.gbif.org/v1/occurrence/search?taxonKey=';
const res = (status: number) => new Response(JSON.stringify({ ok: 1 }), { status, headers: { 'retry-after': '1' } });
describe('r372c a host resting', () => {
  beforeEach(() => { resetPacing(); vi.useFakeTimers({ now: Date.UTC(2026, 11, 23) }); });
  afterEach(() => { vi.useRealTimers(); resetPacing(); });
  /** GBIF as it was that night: throttling until `until`, each answer's time kept. */
  const gbif = (until: number, more: (n: number) => boolean = () => false) => { const at: number[] = []; return { at, f: makeFetcher(async () => { at.push(Date.now()); return res(Date.now() < until || more(at.length) ? 429 : 200); }) }; };
  const done = async <T>(p: Promise<T>) => { let r: T | undefined; void p.then((x) => { r = x; }); for (let i = 0; i < 9000 && r === undefined; i++) await vi.advanceTimersByTimeAsync(1000); return r!; };

  it('1, 2: waits the rest out, sends nothing in it, and is answered', async () => {
    const said: string[] = [], { at, f } = gbif(Date.now() + 60_000);
    for (let i = 0; i < 3; i++) await done(f(U + i));
    expect(hostCooling('api.gbif.org')).toBe(true);
    const sent = at.length, began = Date.now(), g = restingFetcher(f, ['api.gbif.org'], (l) => said.push(l));
    const two = await done(Promise.all([g(U + 8), g(U + 9)]));
    expect(two.map((r) => r.status)).toEqual(['ok', 'ok']);
    expect(at.length - sent).toBe(2);
    expect(at[sent] - began).toBeGreaterThan(9 * 60_000);
    expect(said).toHaveLength(1);
  });
  it('3: after a rest a 429 is waited out, not rested again', async () => {
    const { at, f } = gbif(Date.now() + 60_000, (n) => n === 20);
    for (let i = 0; i < 3; i++) await done(f(U + i));
    const g = restingFetcher(f, ['api.gbif.org']);
    for (let i = 0; i < 4; i++) expect((await done(g(U + i))).status).toBe('ok');
    expect(at.length).toBeGreaterThan(20);
    expect(hostCooling('api.gbif.org')).toBe(false);
  });
  it('4: a refusal in the end; and another host is not waited for', async () => {
    const { f } = gbif(Infinity), t0 = Date.now();
    expect((await done(restingFetcher(f, ['api.gbif.org'])(U + 1))).status).toBe('refused');
    expect(Date.now() - t0).toBeLessThan((RESTS + 1) * 15 * 60_000);
    for (let i = 0; i < 3; i++) await done(f(U + i));
    const t1 = Date.now();
    expect((await done(restingFetcher(f, ['power.larc.nasa.gov'])(U + 2))).status).toBe('refused');
    expect(Date.now() - t1).toBeLessThan(5000);
  });
});
