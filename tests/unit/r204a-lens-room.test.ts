/**
 * Round 204 (docs/REVIEW-ROUND-204.md; the coordinator's decision of 5 December 2026 after merge5's whole gate). Proves:
 *
 * 1. The lens's state says "reading" as soon as the collection is open with a plant growing, before the reference's
 *    entries come, so the lens's frame is drawn then and not when they come; "ready" once they have; "none" with no plant
 *    growing, so no frame is drawn for a visitor.
 * 2. The script app.html runs before the first paint sets html[data-growing] from the device's own hint, and not without
 *    it, so a grower's entrance page holds the lens's room from its first paint.
 *
 * On 3c5a031: 1's first test FAILED (the state stayed "opening" until the entries came); 2 FAILED (no data-growing).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const col = { ready: true, failed: false, accessions: [] as Array<Record<string, unknown>> };
let answer!: (m: Map<string, unknown>) => void;
vi.mock('$lib/db/collection.svelte', () => ({ collection: col }));
vi.mock('$lib/ui/index.svelte', () => ({
  entriesOr: () => new Promise((r) => (answer = r)),
  isUnreached: (x: unknown) => !!x && typeof x === 'object' && (x as { failed?: boolean }).failed === true
}));
const { LensState } = await import('$lib/browse/lens-state.svelte');

describe('r204a 1: the lens says reading before the entries come', () => {
  it('a plant growing: reading at once, ready when the entries come', async () => {
    col.accessions = [{ id: 'a', acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing' }];
    const ls = new LensState(() => ({ kind: 'genus', genus: 'Copiapoa' }));
    const p = ls.read();
    expect(ls.status).toBe('reading');
    answer(new Map([['copiapoa-cinerea', { slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea', family: 'Cactaceae', genus: 'Copiapoa', native: ['CLN'] }]]));
    await p;
    expect(ls.status).toBe('ready');
    expect(ls.lens?.species.map((s) => s.slug)).toEqual(['copiapoa-cinerea']);
  });
  it('no plant growing: none, so no frame', async () => {
    col.accessions = [{ id: 'b', acc: '2026-0002', taxonName: 'Copiapoa cinerea', status: 'dead' }];
    const ls = new LensState(() => ({ kind: 'genus', genus: 'Copiapoa' }));
    await ls.read();
    expect(ls.status).toBe('none');
  });
});

describe('r204a 2: the hint before the first paint', () => {
  const script = [...readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  const run = (local: Record<string, string>) => {
    const dataset: Record<string, string> = {};
    const store = (m: Record<string, string>) => ({ getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; }, removeItem: (k: string) => { delete m[k]; } });
    runInNewContext(script, {
      location: { pathname: '/genus/copiapoa', search: '', replace() {} }, document: { referrer: '', documentElement: { dataset } },
      history: { length: 2 }, localStorage: store(local), sessionStorage: store({}), navigator: {}, matchMedia: () => ({ matches: false }), window: {}
    });
    return dataset;
  };
  it('sets data-growing where the device says a plant grows', () => expect(run({ 'cultifolio.growing': '1' }).growing).toBe('1'));
  it('not without the hint', () => expect(run({ 'cultifolio.hasMine': '1' }).growing).toBeUndefined());
});
