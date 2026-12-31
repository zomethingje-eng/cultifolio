/**
 * Round 457 (an outside review), one repotting recorded on many plants. Proves that the pot and the mix given once are written as a plant's
 * own page writes them: a Repotted line each, the pot on it in millimetres, the mix on the line and on the plant with what it stands over;
 * a plant already in that mix has the line alone; all in one commit; and the Undo takes the lines away and puts each medium back, but not
 * on a plant whose medium was changed since.
 *
 * On 8e20cde1: FAILED whole (no `repotPlants`; the bulk line took a note and nothing else).
 */
import { describe, it, expect } from 'vitest';
import { repotPlants, undoRepot, type RepotStore } from '$lib/ui/grow/select-actions';
import { emptyMedium, type Medium } from '$core/medium';

type Rec = Record<string, unknown>;
function store(plants: Record<string, Rec>) {
  const lines = new Map<string, Rec>();
  let n = 0, commits = 0;
  const s: RepotStore = {
    accession: (id) => plants[id] as never,
    events: (acc) => [...lines.values()].filter((e) => e.acc === acc && !e._deleted) as never,
    putWith: async (kind, id, fields, events = [], also = []) => {
      commits++;
      for (const x of [{ kind, id, fields }, ...also]) if (x.kind === 'accession') Object.assign(plants[x.id], x.fields); else Object.assign(lines.get(x.id)!, x.fields);
      for (const e of events) { const eid = `e${++n}`; lines.set(eid, { ...e, id: eid }); }
    }
  };
  return { s, plants, lines, commits: () => commits };
}
const mix = (o: Partial<Medium>): Medium => ({ ...emptyMedium(), step: 'most', parts: ['pumice'], ...o });

describe('r457b: a repotting on many plants', () => {
  it('writes the pot and the mix once for all, in one commit, and its Undo puts each back', async () => {
    const t = store({ a: { medStep: 'some', medPot: 'clay, 9 cm' }, b: {}, c: { medStep: 'most', medParts: ['pumice'] } });
    const done = await repotPlants(t.s, ['a', 'b', 'c'], { d: '2026-12-30', note: ' roots good ', potMm: 90, medium: mix({}) });
    expect(done.map((x) => x.acc)).toEqual(['a', 'b', 'c']);
    expect(t.commits()).toBe(1);
    const [la, lb, lc] = done.map((x) => t.lines.get(x.line)!);
    for (const l of [la, lb, lc]) expect(l).toMatchObject({ t: 'repot', d: '2026-12-30', note: 'roots good', measures: { pot: 90 } });
    expect(la).toMatchObject({ medStep: 'most', medParts: ['pumice'], was: { medStep: 'some', medParts: null } });
    expect(la.was).not.toHaveProperty('medPot');
    expect(t.plants.a).toMatchObject({ medStep: 'most', medParts: ['pumice'], medPot: 'clay, 9 cm' }); // no pot in words given: the plant's own stays
    expect(lc).not.toHaveProperty('medStep'); // already in it
    expect(await undoRepot(t.s, done)).toBe(3);
    expect(t.commits()).toBe(2);
    expect([...t.lines.values()].every((l) => l._deleted)).toBe(true);
    expect(t.plants.a).toMatchObject({ medStep: 'some', medParts: null });
    expect(t.plants.b).toMatchObject({ medStep: null });
    expect(t.plants.c).toMatchObject({ medStep: 'most', medParts: ['pumice'] });
  });
  it('a pot alone sets no medium; a medium changed since is left', async () => {
    const t = store({ a: { medStep: 'some' }, b: { medStep: 'some' } });
    const one = await repotPlants(t.s, ['a', 'b'], { d: '2026-12-30', potMm: 70, medium: null });
    expect(t.plants.a).toEqual({ medStep: 'some' });
    await undoRepot(t.s, one);
    const two = await repotPlants(t.s, ['a', 'b'], { d: '2026-12-31', medium: mix({ pot: 'long tom' }) });
    expect(t.plants.b.medPot).toBe('long tom');
    t.plants.b.medStep = 'all';
    await undoRepot(t.s, two);
    expect(t.plants.a.medStep).toBe('some');
    expect(t.plants.b.medStep).toBe('all');
    expect(await undoRepot(t.s, two)).toBe(0);
    expect(await repotPlants(t.s, [], { d: '2026-12-31' })).toEqual([]);
  });
});
