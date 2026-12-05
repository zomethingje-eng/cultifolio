/**
 * Round 213 (the posting specs run once each, 5 December): a species page is dropped from the page cache after its
 * reports are written into the species' object, not before.
 *
 * `applyViews` (a post, the desk's acts, a flag) dropped the page first and wrote the object after: a reader who loaded
 * the page between the two put the old page back in the cache for the copy's life. r161a 2 read an accepted report's page
 * three reports behind its object for 20 s and more, three runs in five, once r161a 1 no longer took the species' reports
 * down (which had dropped the page again).
 *
 * Proves: the drop comes after every write; a write that fails still drops the page, and the failure is not swallowed.
 *
 * On 03621bf: 1 FAILED (the drop came first: forget, then the writes); 2 passed (the drop came first there too, before
 * the write that failed).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/growers-species', async (orig) => ({ ...(await orig<object>()), pagesOfKeys: async () => [{ slug: 'copiapoa-cinerea' }] }));

const order: string[] = [];
let failWrite = false;
function platform() {
  const obj = {
    species: async (o: { op: string }) => { if (failWrite) throw new Error('the object did not answer'); order.push(`write ${o.op}`); return { ok: true }; },
    growers: async () => undefined
  };
  return { env: { COUNTERS: { idFromName: (n: string) => n, get: () => obj } } } as unknown as App.Platform;
}
const forget = async (path: string) => { order.push(`forget ${path}`); };

beforeEach(() => { order.length = 0; failWrite = false; });

describe('r213f the page cache after the object', () => {
  it('drops the species page after the object is written', async () => {
    const { applyViews } = await import('$lib/server/growers');
    await applyViews(platform(), [{ key: 'k2735933', rid: 'rabcdefghjkmn', show: false } as never, { key: 'k2735933', rid: 'rbcdefghjkmnp', show: false } as never], fetch, forget);
    expect(order).toEqual(['write hide', 'write hide', 'forget /species/copiapoa-cinerea']);
  });
  it('a write that fails still drops the page, and the failure is not swallowed', async () => {
    const { applyViews } = await import('$lib/server/growers');
    failWrite = true;
    await expect(applyViews(platform(), [{ key: 'k2735933', rid: 'rabcdefghjkmn', show: false } as never], fetch, forget)).rejects.toThrow('the object did not answer');
    expect(order).toEqual(['forget /species/copiapoa-cinerea']);
  });
});
