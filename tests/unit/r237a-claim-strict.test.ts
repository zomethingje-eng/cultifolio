/**
 * Round 237 (docs/REVIEW-ROUND-237.md; the split in docs/REVIEW-ROUND-235.md): a write that mints numbers (Add, a sowing,
 * a pot-up, a split; `appendChangesClaiming`) stores its changes strictly. They are minted on this device, in the claim's
 * own transaction, so a stamp already stored is a bug: `add` refuses it and the claim aborts whole. The loose path read
 * every stamp first, each read awaited before the next (20 for one plant, 0.33 s in WebKit on Windows), and let a stored
 * copy stand with a warning. Real vault over fake-indexeddb, as clock-park does. Proves:
 *
 * 1. A claim of one plant's 20 changes reads no change from the store, and stores the 20 with their outbox and order rows
 *    and the number on the ledger.
 * 2. A claim whose change has a stamp already stored is refused, and the stored change is as it was.
 * 3. A claim refused so leaves nothing behind: none of its other changes, no outbox or order row, no number on the ledger,
 *    and the next claim takes the number it would have taken.
 * 4. The loose writes keep their reading: a change from the server or a file under a stored stamp is still met as a
 *    re-send (`appendChanges`, not strict), stored once, with no error.
 *
 * On 04b4a85 (merge8): 1 FAILED (20 reads of the changes store); 2 and 3 FAILED (the claim resolved, the stored copy
 * kept with a warning, the rest of the claim stored and the number issued).
 */
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { hlcEncode } from '$core/hlc';
import type { Change } from '$core/log';

type Vault = typeof import('$lib/db/vault');
const DEV = 'aaaaaaaaaaaa';
let vault: Vault;

beforeEach(async () => {
  vi.resetModules();
  vault = await import('$lib/db/vault');
  await vault.wipeVault();
  await vault.setMeta('device', DEV);
  await vault.setMeta('sync', null);
  await vault.setMeta('issued:accession', []);
  await vault.setMeta('issued:sowing', []);
});
afterEach(() => vi.restoreAllMocks());

const T0 = Date.UTC(2026, 11, 7, 12);
const stamp = (i: number) => hlcEncode({ wall: T0 + i, count: 0, device: DEV });
/** One plant's changes as a claim mints them: 20 fields of one accession, its number among them. */
function plant(id: string, no: string, from = 0): Change[] {
  const fields: [string, unknown][] = [['acc', no], ['taxonName', 'Copiapoa cinerea'], ['status', 'growing']];
  for (let i = fields.length; i < 20; i++) fields.push([`note${i}`, `field ${i}`]);
  return fields.map(([field, value], i) => ({ t: stamp(from + i), kind: 'accession', id, field, value }));
}
const counts = async () => {
  const db = await vault.openVault();
  return { changes: await db.count('changes'), outbox: await db.count('outbox'), order: await db.count('order'), issued: ((await vault.getMeta<string[]>('issued:accession')) ?? []).length };
};

describe('r237a: a claim is stored strictly', () => {
  it('1. one plant\'s 20 changes: no change read from the store; the 20 stored, with outbox, order and the ledger', async () => {
    const reads: string[] = [];
    const get = IDBObjectStore.prototype.get;
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(function (this: IDBObjectStore, ...a: Parameters<typeof get>) { reads.push(this.name); return get.apply(this, a); });
    const out = await vault.appendChangesClaiming('accession', new Set(), (issued) => {
      expect(issued.size).toBe(0);
      return { changes: plant('r1', '2026-0001'), result: 'ok' };
    });
    expect(out).toBe('ok');
    expect(reads.filter((s) => s === 'changes')).toEqual([]);
    expect(await counts()).toEqual({ changes: 20, outbox: 20, order: 20, issued: 1 });
    expect(await vault.getMeta('issued:accession')).toEqual(['2026-0001']);
  });

  it('2. a change under a stamp already stored: the claim is refused, the stored change as it was', async () => {
    const held: Change = { t: stamp(5), kind: 'accession', id: 'r0', field: 'notes', value: 'already here' };
    await vault.appendChanges([held], false, true);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(vault.appendChangesClaiming('accession', new Set(), () => ({ changes: plant('r1', '2026-0001'), result: 'ok' }))).rejects.toBeTruthy();
    expect(await vault.changesByKeys([stamp(5)])).toEqual([held]);
    expect(warn).not.toHaveBeenCalled(); // refused, not met as a re-send with a warning
  });

  it('3. a refused claim leaves nothing: no other change, no outbox or order row, no number; the next claim takes it', async () => {
    const held: Change = { t: stamp(19), kind: 'accession', id: 'r0', field: 'notes', value: 'already here' };
    await vault.appendChanges([held], false, true);
    const before = await counts();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(vault.appendChangesClaiming('accession', new Set(), () => ({ changes: plant('r1', '2026-0001'), result: 'ok' }))).rejects.toBeTruthy();
    expect(await counts()).toEqual(before);
    expect(await vault.changesByKeys(plant('r1', '2026-0001').map((c) => c.t).filter((t) => t !== stamp(19)))).toEqual([]);
    // The number was not issued: the next claim sees an empty ledger and takes it.
    await vault.appendChangesClaiming('accession', new Set(), (issued) => {
      expect(issued.has('2026-0001')).toBe(false);
      return { changes: plant('r2', '2026-0001', 100), result: null };
    });
    expect(await vault.getMeta('issued:accession')).toEqual(['2026-0001']);
  });

  it('4. a loose write still meets a stored stamp as a re-send: stored once, no error', async () => {
    const c: Change = { t: stamp(7), kind: 'accession', id: 'r0', field: 'notes', value: 'from a peer' };
    await vault.appendChanges([c], true);
    const s = await vault.appendChanges([c], true);
    expect(s.kept).toEqual([c]);
    expect(s.replaced).toEqual([]);
    expect((await counts()).changes).toBe(1);
  });
});
