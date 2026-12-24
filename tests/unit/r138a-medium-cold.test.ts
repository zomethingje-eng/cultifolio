/**
 * Round 138 (GROWERS round 32): the record gains the medium a plant or batch is in, and a cold night.
 *
 * - The step that follows an exact share, at its edges: 0, 1, 39, 40, 59, 60, 99, 100.
 * - A step that disagrees with a part is asked, never changed: `problem` names it, and nothing is rewritten.
 * - A pot-up takes the batch's medium, its container the pot; a pot-up that sets one keeps its own.
 * - The coldest night come through: the lowest cold line whose outcome is not "died"; with none, nothing (the page reads
 *   "not recorded"), and the space's floor is never taken for one.
 * - A record from before this round (no medium fields) reads "not recorded", never "none".
 * - plants.csv keeps its old columns in their old order; the new ones come before the id, which stays last.
 *
 * On ab59c84: FAILED (no $core/medium, no $core/cold, no `cold` line, no medium columns).
 */
import { describe, it, expect } from 'vitest';
import { stepOf, problem, toFlat, fromFlat, emptyMedium, mediumLine, pottedMedium, isSet, type Medium } from '$core/medium';
import { cameThrough, coldWords } from '$core/cold';
import { EVENT_LABEL } from '$lib/db/types';
import { FIELD_TYPES } from '$core/log';
import { PLANT_COLUMNS } from '$lib/backup/plant-columns';

const med = (o: Partial<Medium>): Medium => ({ ...emptyMedium(), ...o });

describe('the medium', () => {
  it('the step follows the exact share at every edge', () => {
    expect([0, 1, 39, 40, 59, 60, 99, 100].map(stepOf)).toEqual(['none', 'some', 'some', 'half', 'half', 'most', 'most', 'all']);
    expect(toFlat(med({ step: 'all', pct: 45 })).medStep).toBe('half'); // the share is the grower's figure
  });
  it('a mismatch is asked and nothing is changed', () => {
    const m = med({ step: 'all', parts: ['pumice', 'bark'] });
    const q = problem(m);
    expect(q?.kind).toBe('mismatch');
    expect(q?.text).toMatch(/All mineral and bark disagree/);
    expect(q?.parts).toEqual(['bark']);
    expect(m).toEqual(med({ step: 'all', parts: ['pumice', 'bark'] })); // asked, not fixed
    expect(problem(med({ step: 'none', parts: ['pumice'] }))?.kind).toBe('mismatch');
    expect(problem(med({ step: 'most', parts: ['pumice', 'bark'] }))).toBeNull();
  });
  it('a step is required once any part of the group is set', () => {
    expect(problem(med({ parts: ['pumice'] }))?.kind).toBe('step');
    expect(problem(med({ pct: 101 }))?.kind).toBe('pct');
    expect(problem(emptyMedium())).toBeNull();
    // Round 392: a pot alone is kept and corrected as it is; a report gives a pot only with its medium.
    expect(problem(med({ pot: '10 cm' }))).toBeNull();
    expect(problem(med({ pot: '10 cm', parts: ['pumice'] }))?.kind).toBe('step');
    expect(problem(med({ pot: '10 cm' }), true)?.kind).toBe('step');
  });
  it('the line a plant page shows', () => {
    expect(mediumLine(med({ step: 'all', parts: ['pumice'], pot: '30 cm deep' }))).toBe('all mineral · pumice · pot 30 cm deep');
    expect(mediumLine(med({ pct: 80, parts: ['pumice', 'loam'], other: 'crushed brick' }))).toBe('mostly mineral (80%) · pumice, loam or garden soil, crushed brick');
    expect(mediumLine(emptyMedium())).toBeNull();
  });
  it('a record from before this round reads as not recorded', () => {
    const old = { id: 'p1', taxonName: 'Welwitschia mirabilis', status: 'growing' };
    expect(isSet(fromFlat(old as never))).toBe(false);
    expect(mediumLine(fromFlat(old as never)) ?? 'not recorded').toBe('not recorded');
    expect(fromFlat({ medStep: 'gravelly' }).step).toBeNull(); // a newer build's word is kept on the record, not read
  });
  it('a pot-up takes the batch\'s medium and container; one that sets its own keeps it', () => {
    const batch = { medStep: 'all', medParts: ['pumice'], container: '7 cm square' };
    expect(pottedMedium(batch)).toEqual({ medStep: 'all', medParts: ['pumice'], medPot: '7 cm square' });
    expect(pottedMedium(batch, med({ step: 'most', parts: ['pumice', 'coir'] }))).toMatchObject({ medStep: 'most', medParts: ['pumice', 'coir'], medPot: null });
    expect(pottedMedium({ container: null })).toEqual({});
  });
  it('every medium field is typed on the plant, the batch and the line', () => {
    for (const f of ['medStep', 'medPct', 'medParts', 'medOther', 'medPot', 'medWhy']) {
      expect(FIELD_TYPES.accession[f], `accession.${f}`).toBeDefined();
      expect(FIELD_TYPES.event[f], `event.${f}`).toBeDefined();
    }
    expect(FIELD_TYPES.sowing.medStep).toBe('string');
    expect(FIELD_TYPES.sowing.medPot).toBeUndefined(); // a batch's pot is its container
  });
});

describe('a cold night', () => {
  const line = (d: string, lowC: number, outcome?: string) => ({ id: d, d, t: 'cold', lowC, outcome: outcome ?? null });
  it('the coldest it came through: the lowest not "died", the earliest on a tie', () => {
    expect(EVENT_LABEL.cold).toBe('Cold night');
    const lines = [line('2026-01-02', -1), line('2026-01-05', -6, 'died'), line('2026-01-08', -3, 'marked'), line('2026-01-12', -3)];
    expect(cameThrough(lines)?.d).toBe('2026-01-08');
    expect(cameThrough(lines)?.lowC).toBe(-3);
  });
  it('none recorded: nothing, whatever the space\'s floor', () => {
    expect(cameThrough([])).toBeNull();
    expect(cameThrough([{ id: 'w', d: '2026-01-01', t: 'water' }])).toBeNull();
    expect(cameThrough([line('2026-01-05', -6, 'died')])).toBeNull();
  });
  it('an outcome unset reads "not said"', () => {
    expect(coldWords({ d: '2026-01-02', t: 'cold', lowC: -2, roots: 'dry' }, (c) => `${c} °C`)).toBe('-2 °C · roots dry · outcome not said');
  });
});

describe('plants.csv', () => {
  it('the old columns in their old order, the new before the id', () => {
    const heads = PLANT_COLUMNS.map((c) => c.head);
    const i = heads.indexOf('papers');
    expect(heads.slice(i + 1)).toEqual(['mineral share', 'medium parts', 'pot', 'why this medium', 'coldest night come through C', 'locality', 'latitude', 'longitude', 'altitude m', 'id']); // round 205 adds four before the id (moved)
    expect(heads.indexOf('number')).toBe(0);
    expect(PLANT_COLUMNS.filter((c) => ['mineral share', 'pot', 'coldest night come through C'].includes(c.head)).every((c) => c.own)).toBe(true);
  });
});
