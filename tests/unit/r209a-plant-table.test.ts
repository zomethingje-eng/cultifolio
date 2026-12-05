/**
 * r209a: My plants for a collection of hundreds (round 209; the review hand-off's 85.1).
 *
 * 1. A column's value is the plant's own record (the genus from its name, its field number, provenance, source, acquired,
 *    price, last repotted and flowered, photographs, its own fields), the family the reference entry's; a sort on a column
 *    puts values in order, numbers read as numbers, counts most first, a plant with none stated last.
 * 2. The filters: genus, family, source, provenance, year acquired and "has a field number", each alone and together; the
 *    choices count the plants, none offered for a value no plant states.
 * 3. Bulk: a line recorded on every ticked plant in one commit, its Undo removing exactly those lines; the source or the
 *    provenance set in one commit, its Undo putting back each plant's own value, and only where it is still the one set.
 *
 * On 8ad255b + d13bcc2: FAILED, each (no $lib/ui/grow/plant-table; no recordOnPlants or setOnPlants).
 */
import { describe, it, expect } from 'vitest';
import { colValue, colSorter, filterOk, filterChoices, NO_FILTERS, type TableCtx } from '$lib/ui/grow/plant-table';
import { recordOnPlants, setOnPlants, undoSet, type SetStore } from '$lib/ui/grow/select-actions';
import type { Accession, PlantEvent } from '$lib/db/types';

const P = (id: string, f: Partial<Accession>) => ({ id, acc: id, taxonName: 'Aloe vera', status: 'growing', provenance: 'unknown', ...f }) as Accession;
const plants = [
  P('a', { taxonName: 'Copiapoa cinerea', fieldNumber: 'KK 1462', provenance: 'wild', sourceFrom: 'Uhlig', acquired: '2024-05-01', price: '12' }),
  P('b', { taxonName: 'Copiapoa humilis', sourceFrom: 'Mesa Garden', acquired: '2019', price: '9' }),
  P('c', { taxonName: 'Crassula ovata', acquired: '2024-01-03', own1: 'T-2' }),
  P('d', { taxonName: 'Unknown thing' })
];
const ctx: TableCtx = {
  family: (a) => ({ Copiapoa: 'Cactaceae', Crassula: 'Crassulaceae' } as Record<string, string>)[a.taxonName.split(' ')[0]] ?? null,
  last: (id, t) => (t === 'repot' ? ({ a: '2025-03-01', c: '2023-09-09' } as Record<string, string>)[id] ?? null : null),
  photos: (id) => ({ a: 3, b: 12 } as Record<string, number>)[id] ?? 0
};
const byId = (a: Accession, b: Accession) => a.id.localeCompare(b.id);
const order = (col: Parameters<typeof colSorter>[0]) => [...plants].sort(colSorter(col, ctx, byId)).map((p) => p.id);

describe('1. columns and their sorts', () => {
  it('values from the record, the family from the reference', () => {
    expect(colValue('family', plants[2], ctx)).toBe('Crassulaceae');
    expect(colValue('family', plants[3], ctx)).toBeNull();
    expect(colValue('genus', plants[0], ctx)).toBe('Copiapoa');
    expect(colValue('provenance', plants[0], ctx)).toBe('wild-collected');
    expect(colValue('provenance', plants[1], ctx)).toBeNull(); // not stated is not a value
    expect(colValue('repotted', plants[0], ctx)).toBe('2025-03-01');
    expect(colValue('photos', plants[1], ctx)).toBe(12);
    expect(colValue('own1', plants[2], ctx)).toBe('T-2');
  });
  it('sorted, none stated last', () => {
    expect(order('family')).toEqual(['a', 'b', 'c', 'd']);
    expect(order('acquired')).toEqual(['b', 'c', 'a', 'd']);
    expect(order('price')).toEqual(['b', 'a', 'c', 'd']); // 9 before 12: numbers read as numbers
    expect(order('photos')).toEqual(['b', 'a', 'c', 'd']); // most first
    expect(order('repotted')).toEqual(['c', 'a', 'b', 'd']);
    expect(order('fieldNumber')).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('2. filters', () => {
  const ids = (f: Partial<typeof NO_FILTERS>) => plants.filter((p) => filterOk(p, { ...NO_FILTERS, ...f }, ctx)).map((p) => p.id);
  it('each alone and together', () => {
    expect(ids({})).toEqual(['a', 'b', 'c', 'd']);
    expect(ids({ genus: 'Copiapoa' })).toEqual(['a', 'b']);
    expect(ids({ family: 'Crassulaceae' })).toEqual(['c']);
    expect(ids({ source: 'Uhlig' })).toEqual(['a']);
    expect(ids({ prov: 'unknown' })).toEqual(['b', 'c', 'd']);
    expect(ids({ year: '2024' })).toEqual(['a', 'c']);
    expect(ids({ fn: true })).toEqual(['a']);
    expect(ids({ genus: 'Copiapoa', year: '2024' })).toEqual(['a']);
  });
  it('the choices, counted', () => {
    const c = filterChoices(plants, ctx);
    expect(c.genus).toEqual([['Copiapoa', 2], ['Crassula', 1], ['Unknown', 1]]);
    expect(c.family).toEqual([['Cactaceae', 2], ['Crassulaceae', 1]]);
    expect(c.year).toEqual([['2024', 2], ['2019', 1]]);
    expect(c.source).toEqual([['Mesa Garden', 1], ['Uhlig', 1]]);
  });
});

describe('3. bulk', () => {
  it('a line on each ticked plant, one commit, and its Undo', async () => {
    const written: Array<Array<Omit<PlantEvent, 'id'>>> = [];
    const removed: string[][] = [];
    const store = { addEventsIds: async (l: Array<Omit<PlantEvent, 'id'>>) => { written.push(l); return l.map((_, i) => `e${i}`); }, removeEvents: async (ids: string[]) => { removed.push(ids); } };
    const ids = await recordOnPlants(store, ['a', 'b'], { t: 'treat', d: '2026-12-01', note: ' half rate ', used: 'Neem' });
    expect(written).toHaveLength(1);
    expect(written[0]).toEqual([{ acc: 'a', d: '2026-12-01', t: 'treat', note: 'half rate', used: 'Neem' }, { acc: 'b', d: '2026-12-01', t: 'treat', note: 'half rate', used: 'Neem' }]);
    await store.removeEvents(ids);
    expect(removed).toEqual([['e0', 'e1']]);
    expect((await recordOnPlants(store, ['a'], { t: 'feed', d: '2026-12-01', used: 'Neem' }))).toEqual(['e0']);
    expect(written[1][0]).not.toHaveProperty('used'); // a product only on a treatment
  });
  it('a field set in one commit; its Undo puts back each own value where it is still the one set', async () => {
    const recs = new Map<string, Record<string, unknown>>([['a', { sourceFrom: 'Uhlig' }], ['b', { sourceFrom: null }], ['c', { sourceFrom: 'Club sale' }]]);
    let commits = 0;
    const store: SetStore = {
      accession: (id) => recs.get(id),
      putWith: async (_k, id, f, _e, also = []) => { commits++; for (const x of [{ id, fields: f }, ...also]) recs.set(x.id, { ...recs.get(x.id), ...x.fields }); }
    };
    const done = await setOnPlants(store, ['a', 'b', 'c'], 'sourceFrom', 'Club sale');
    expect(commits).toBe(1);
    expect(done.before.map((b) => b.acc)).toEqual(['a', 'b']); // c already said it
    recs.set('b', { sourceFrom: 'Changed since' });
    expect(await undoSet(store, done)).toBe(1);
    expect([...recs.values()].map((r) => r.sourceFrom)).toEqual(['Uhlig', 'Changed since', 'Club sale']);
  });
});
