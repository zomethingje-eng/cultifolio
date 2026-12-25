/**
 * Round 401 (the reviewer's reply 104). What each test holds:
 * 1 to 4  a corrected sheet's update can be undone for a day: the values it changed, and only those, are kept in the
 *         collection's store, and the mark beside them holds a moment and a count; a plant edited since stays; past the day,
 *         or once the values are gone, nothing is undone; in an encrypted collection they are encrypted;
 * 5       a low from a weather cell part sea, or from fewer than 12 records, has no rank and is not counted;
 * 6       a quotation that stops on a list's heading ends on a whole sentence, and one cut inside a sentence says so still;
 * 7       a genus's quotation that ends in "…" and was read before this round is asked once more, and one read since is not.
 * On ccff912b, read from its code and not run there: 1 to 4 fail (nothing was kept past the import's page), 5 fails (each had a rank), 6 and 7 fail.
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { sentenceCut } from '$lib/core/text';
import { genusPassedBy } from '$lib/dossier/genus-fill';
import { figuresOf, PositionsTally } from '$lib/dossier/positions';
import { undoneWords, updatedWords, readUpdate, LAST_UPDATE, UNDO_MS } from '$lib/import/undo';
import { readFileSync } from 'node:fs';
vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 });

async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  await import('$lib/db/open').then((o) => o.openStore());
  const { collection } = await import('$lib/db/collection.svelte');
  const update = await import('$lib/import/update');
  await collection.load();
  return { vault, c: collection, update };
}
let b: Awaited<ReturnType<typeof boot>>;
const kept = new Map<string, string>();
/** Two plants, and a sheet's change to the notes and pot of each. */
async function updated() {
  const out = [];
  for (const [i, no] of ['A1', 'A2'].entries()) {
    const a = await b.c.addAccession({ taxonName: 'Copiapoa cinerea', notes: `old words ${i}`, medPot: '9 cm' } as never);
    const id = (a as unknown as { id: string }).id;
    out.push({ id, no: (await import('$lib/db/types')).accNo(b.c.accession(id)!), name: no, line: i + 2, group: id, fields: { notes: `new words ${i}`, medPot: '11 cm' }, was: { notes: `old words ${i}`, medPot: '9 cm' }, changes: [], notes: [] });
  }
  const done = await b.update.commitUpdate({ changed: out, same: 0, left: [], makes: [] } as never);
  expect(done.failed).toBeNull();
  expect(done.plants).toHaveLength(2);
  return { ids: out.map((x) => x.id), done };
}
const notes = (id: string) => (b.c.accession(id) as unknown as { notes: string; medPot: string });

describe('the undo of an update lasts a day', () => {
  beforeEach(async () => {
    kept.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
    b = await boot();
    await b.vault.wipeVault();
    await wipeMeta(b.vault);
    await b.vault.setMeta('device', 'aaaaaaaaaaaa');
    b = await boot();
  });
  it('1. from another page: every value back, and nothing of it left on the device', async () => {
    const { ids, done } = await updated();
    expect(Object.keys(done.plants[0].before).sort()).toEqual(['medPot', 'notes']); // the fields it changed, and no others
    expect(await b.update.keepUpdate(done)).toBe(true);
    expect(JSON.parse(kept.get(LAST_UPDATE)!)).toEqual({ at: expect.any(String), plants: 2 }); // no plant, no word of one
    b = await boot(); // the page left, and My plants opened
    const m = readUpdate(Date.now())!;
    expect(updatedWords(m, new Date().toLocaleDateString('sv'))).toBe('Updated 2 plants from a sheet today.');
    const r = (await b.update.undoKept(m))!;
    expect(undoneWords(r)).toBe('2 plants put back as they were.');
    expect(ids.map((id) => [notes(id).notes, notes(id).medPot])).toEqual([['old words 0', '9 cm'], ['old words 1', '9 cm']]);
    expect(readUpdate(Date.now())).toBeNull();
    expect(await b.vault.getMeta('lastUpdate')).toBeNull();
  });
  it('2. a plant edited since stays as it is, and is named', async () => {
    const { ids, done } = await updated();
    await b.update.keepUpdate(done);
    await b.c.put('accession', ids[0], { notes: 'my own words since' });
    const r = (await b.update.undoKept(readUpdate(Date.now())!))!;
    expect(undoneWords(r)).toBe(`1 plant put back as it was. Edited or removed since the update, so left as it is: ${done.plants[0].no}.`);
    expect([notes(ids[0]).notes, notes(ids[1]).notes]).toEqual(['my own words since', 'old words 1']);
  });
  it('3. past the day, or with the values gone, nothing is undone', async () => {
    const { ids, done } = await updated();
    await b.update.keepUpdate(done);
    expect(readUpdate(Date.now() + UNDO_MS + 1000)).toBeNull();
    const m = readUpdate(Date.now())!;
    expect(await b.update.undoKept({ ...m, at: '2026-01-01T00:00:00.000Z' })).toBeNull(); // another update's mark
    expect(notes(ids[0]).notes).toBe('new words 0');
    await b.update.keepUpdate(done);
    await b.vault.wipeVault();
    expect(await b.vault.getMeta('lastUpdate')).toBeUndefined();
  });
  it('4. with the collection encrypted, what the plants held is encrypted too', async () => {
    const { done } = await updated();
    await b.update.keepUpdate(done);
    const raw = async () => (await b.vault.openVault()).get('meta', 'lastUpdate') as Promise<unknown>;
    expect(JSON.stringify(await raw())).toContain('old words 0');
    await b.vault.sealVault('a long passcode');
    expect(Object.keys((await raw()) as object)).toEqual(['#sealed']);
    expect((await b.vault.getMeta<{ done: { plants: unknown[] } }>('lastUpdate'))!.done.plants).toHaveLength(2);
    await b.update.keepUpdate(done); // and one written after
    expect(Object.keys((await raw()) as object)).toEqual(['#sealed']);
    await b.vault.unsealVault();
    expect(JSON.stringify(await raw())).toContain('old words 0'); // and plain again with the collection
  });
});

describe('the cold rank, the list left off, and the genera read again', () => {
  it('5. a low the page gives no zone for has no rank, and is not counted', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')) as Parameters<typeof figuresOf>[0] & { climate: Record<string, unknown> };
    const as = (x: Record<string, unknown>) => ({ ...d, climate: { ...d.climate, ...x } }) as never;
    const whole = as({ landFraction: 1, records: 40 });
    expect(figuresOf(whole)!.cold).not.toBeNull();
    const sea = figuresOf(as({ landFraction: 0.58, records: 40 }))!;
    expect(sea.cold).toBeNull();
    expect(sea.rain).not.toBeNull(); // the rest is ranked as before
    expect(figuresOf(as({ landFraction: 1, records: 11 }))).toBeNull(); // round 404: none of the six under 12 records
    const t = new PositionsTally();
    for (const x of [{ landFraction: 1, records: 40 }, { landFraction: 0.58, records: 40 }, { landFraction: 1, records: 11 }]) t.add(as(x));
    expect([t.table()!.of.cold.n, t.table()!.of.rain.n]).toEqual([1, 2]);
  });
  it('6. a list\'s heading', () => {
    const cases: Array<[string, string]> = [
      ['Boscia is a genus of plants in the family Capparaceae. It contains the following species:', 'Boscia is a genus of plants in the family Capparaceae.'],
      ['Mezzettia is a genus of plant in family Annonaceae. It contains the following species, according to The Plant List (which list may be incomplete):', 'Mezzettia is a genus of plant in family Annonaceae.'],
      ['Benincasa is a genus in the Cucurbitaceae. It includes two species native to Indomalaya and Australasia:', 'Benincasa is a genus in the Cucurbitaceae. It includes two species native to Indomalaya and Australasia.'],
      ['Lacistema is a genus of Lacistemataceae consisting of 12 species :', 'Lacistema is a genus of Lacistemataceae consisting of 12 species.'],
      // Neither: more follows, and it is said so.
      ['Acmadenia is a genus of the Rutaceae. The species are mostly from the western Cape, including:', 'Acmadenia is a genus of the Rutaceae. The species are mostly from the western Cape, including…'],
      ['Arthraxon is a genus of grasses, containing the following species:', 'Arthraxon is a genus of grasses, containing the following species…']
    ];
    for (const [a, z] of cases) expect(sentenceCut(a)).toEqual({ text: z, cut: true });
    expect(sentenceCut('Aloe is a genus. It has many species.')).toEqual({ text: 'Aloe is a genus. It has many species.', cut: false });
  });
  it('7. a genus whose quotation ends in a cut is asked once more', () => {
    const rec = (text: string, at: string) => JSON.stringify({ genus: 'Haworthia', slug: 'haworthia', status: 'ok', at, summary: { text, title: 'Haworthia' } });
    const known = { family: 'Asphodelaceae', epithets: new Set(['retusa']) };
    const cut = 'Haworthia is a large genus of small succulent plants endemic to Southern Africa…';
    expect(genusPassedBy(rec(cut, '2026-11-08T16:08:52.086Z'), false, known)).toBe(false);
    expect(genusPassedBy(rec(cut, '2026-12-25T13:00:00.000Z'), false, known)).toBe(true);
    expect(genusPassedBy(rec('Haworthia is a genus of succulent plants.', '2026-11-08T16:08:52.086Z'), false, known)).toBe(true);
  });
});
