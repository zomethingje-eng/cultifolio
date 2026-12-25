/**
 * Round 399: the Undo of an import added in more than one press (stopped part way and finished, or a sheet of over 2,000
 * lines taken in passes) covers every press. 1: the plants and spaces of both go, none twice. 2: an edit made between the
 * two presses is found, by the first press's own stamp; one newest stamp over all the plants hid it. 3: what the second
 * press itself filled on a plant of the first is not the grower's work. 4: the mark is kept and read with its parts, and
 * one with none reads as before.
 *
 * On b89f44a2, read from its code and not run there: fails (`joinImports` and `touchedIn` did not exist; the page kept the last press's mark alone).
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { joinImports, touchedIn, readImport, keepImport, LAST_IMPORT, type ImportMark } from '$lib/import/undo';
vi.setConfig({ testTimeout: 60_000 });

async function start() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
  const { collection: c } = await import('$lib/db/collection.svelte');
  await c.load();
  const press = async (n: number, places: string[]): Promise<ImportMark> => {
    const ids = (await c.addAccessions(n, { taxonName: 'Aloe vera', locationId: places[0] ?? null } as never)).map((a) => a.id);
    return { at: new Date().toISOString(), until: c.newestStamp(ids), plants: ids, places };
  };
  const touched = (m: ImportMark) => touchedIn(m, (ids, x) => c.touchedSince(ids, x));
  return { c, press, touched };
}

describe('r399b: one Undo for a sheet added in parts', () => {
  it('1 and 2. both presses go, but for a plant edited between them', async () => {
    const { c, press, touched } = await start();
    const place = await c.addLocation({ name: 'Bench' } as never);
    const first = await press(3, [place.id]);
    await c.put('accession', first.plants[1], { notes: 'two heads' });
    const next = await press(2, [place.id]);
    const both = joinImports(first, next);
    expect(both.plants).toEqual([...first.plants, ...next.plants]);
    expect(both.places).toEqual([place.id]);
    expect(await touched(both)).toEqual([first.plants[1]]);
    expect(await c.touchedSince(both.plants, { at: next.at, until: c.newestStamp(both.plants) })).toEqual([]); // the one stamp that would hide it
    const third = joinImports(both, await press(1, []));
    expect(third.parts).toHaveLength(3);
    expect(await touched(third)).toEqual([first.plants[1]]);
    const all = [...first.plants, ...third.plants.slice(3)];
    expect(third.plants).toEqual(all);
    expect(await c.undoImport(all.filter((id) => id !== first.plants[1]), third.places)).toEqual({ plants: 5, places: 0, kept: ['Bench'] });
    expect(await touched(third)).toEqual([first.plants[1]]);
  });
  it('3. a field the second press filled on a plant of the first is not work done since', async () => {
    const { c, press, touched } = await start();
    const first = await press(2, []);
    await c.put('accession', first.plants[0], { sourceFrom: 'Mesa' }); // as the import's own fill writes it
    const next = await press(1, []);
    expect(await touched(joinImports(first, next))).toEqual([first.plants[0]]);
    const filled = { at: next.at, until: c.newestStamp([first.plants[0]]), plants: [first.plants[0]] };
    const both = joinImports(first, next, filled);
    expect(both.plants).toHaveLength(3);
    expect(await touched(both)).toEqual([]);
    await c.put('accession', first.plants[0], { sourceFrom: 'Uhlig' });
    expect(await touched(both)).toEqual([first.plants[0]]);
  });
  describe('4. the mark on this device', () => {
    const store = new Map<string, string>();
    beforeEach(() => { store.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) }); });
    it('is read with its parts; one of a shape not known is not read', () => {
      const at = new Date().toISOString();
      const both = joinImports({ at, until: 'a', plants: ['p1'], places: ['l1'] }, { at, until: 'b', plants: ['p2'], places: ['l1', 'l2'] });
      keepImport(both);
      expect(readImport(Date.now(), () => true)).toEqual({ at, plants: ['p1', 'p2'], places: ['l1', 'l2'], parts: [{ at, until: 'a', plants: ['p1'] }, { at, until: 'b', plants: ['p2'] }] });
      store.set(LAST_IMPORT, JSON.stringify({ at, plants: ['p1'], places: [], parts: [{ plants: 'p1' }] }));
      expect(readImport(Date.now(), () => true)).toBeNull();
    });
  });
});
