/**
 * Round 413 (the reviewer's reply 108; Design's reply 24): the counts across growers, the reasons a report comes back for,
 * and the words on an import whose page was closed.
 *
 * On 786dfb04: one grower's two records read "18 to 30 times a year, in 2 records"; a report of too little could not be
 * added to; "look at one of them" stood for the waterings an import had not written. FAILED.
 */
import { describe, it, expect } from 'vitest';
import { counts, ONE_GROWER } from '$lib/growers/counts';
import { DOWN_REASONS } from '$lib/growers/down-reasons';
import { SLIP, TOO_LITTLE, sentBack } from '$lib/growers/slip';
import { missingAfter, openWords, type OpenImport } from '$lib/import/undo';
import type { Report } from '$lib/growers/report';

const rep = (o: Partial<Report> = {}): Report => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, ...o }) as Report;
const water = (n: number) => ({ waterings: { from: '2025-01', to: '2025-12', byMonth: [n, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }) as Partial<Report>;
const of = (xs: Array<[string, Partial<Report>]>) => { const c = counts(xs.map(([grower, o], i) => ({ grower, rid: `r${i}`, report: rep(o) }))); return (k: string) => c.tiles.find((t) => t.name === k)!; };

describe('counts across growers need two growers for every figure', () => {
  const cold = (lowC: number) => ({ cold: { cameThrough: { lowC } } }) as Partial<Report>;
  it('one grower\'s two plants are no range, no night and no longest held', () => {
    const t = of([['a', { ...water(18), ...cold(-3), status: { state: 'alive', ageMonths: 24 } }], ['a', { ...water(30), ...cold(-5), status: { state: 'alive', ageMonths: 90 } }], ['b', {}], ['c', {}]]);
    for (const k of ['Watered', 'Longest held', 'Coldest nights come through']) expect(t(k), k).toMatchObject({ value: null, holding: 2, growers: 1, note: ONE_GROWER });
    expect(t('Watered').extra).toBeUndefined();
    expect(t('Coldest nights come through').nights).toEqual([]);
  });
  it('two growers\' are, and each says how many', () => {
    const t = of([['a', water(18)], ['b', water(30)], ['c', {}]]);
    expect(t('Watered')).toMatchObject({ value: '18 to 30 times a year', growers: 2 });
  });
  it('the value headed is the one most growers give, not most reports', () => {
    const t = of([['a', { setting: 'lights' }], ['a', { setting: 'lights' }], ['a', { setting: 'lights' }], ['b', {}], ['c', {}]]);
    expect(t('Setting')).toMatchObject({ value: 'in a greenhouse', leadBy: 2 });
    expect(of([['a', { setting: 'lights' }], ['a', { setting: 'lights' }], ['b', {}], ['c', { setting: 'windowsill' }]])('Setting')).toMatchObject({ value: null, note: 'no setting from more than one grower' });
  });
  it('the lost say how many growers lost one', () => {
    const lost = { kind: 'loss', status: { state: 'lost', lostMonth: '2026-01' }, cause: 'rot' } as Partial<Report>;
    expect(of([['a', lost], ['a', lost], ['b', {}], ['c', {}]])('Lost')).toMatchObject({ value: 2, growers: 1 });
  });
});

describe('a report its author may answer', () => {
  it('a slip, and one of too little; no other reason', () => {
    expect(DOWN_REASONS.filter(sentBack)).toEqual([TOO_LITTLE, SLIP]);
    expect(TOO_LITTLE).toBe('it says too little to use, such as nothing of what you do or what happened');
    expect(sentBack(null)).toBe(false);
  });
});

describe('an import whose page was closed', () => {
  const m = (o: Partial<OpenImport> = {}): OpenImport => ({ at: '2026-12-26T10:00:00.000Z', name: 'plants.csv', done: 3, total: 3, keys: ['a', 'b', 'c'], after: { watered: [0, 1, 2], repotted: [1], mothers: [2] }, ...o });
  const has = (yes: boolean) => (k: string) => ({ no: `N-${k}`, watered: yes, repotted: yes, mother: yes });
  it('names the plants without what the sheet gives them', () => {
    const x = m();
    expect(missingAfter(x, has(false))).toEqual({ watered: ['N-a', 'N-b', 'N-c'], repotted: ['N-b'], mothers: ['N-c'] });
    expect(openWords(x, missingAfter(x, has(false)))).toBe('The import of plants.csv finished: all 3 plants are in, though its page was closed before it could say so. Not written, though the sheet gives it: the last watering of 3 plants (N-a, N-b, N-c); the last repotting of 1 plant (N-b); the mother plant of 1 plant (N-c).');
  });
  it('says all of it is in where it is, and nothing where the sheet gives none', () => {
    expect(openWords(m(), missingAfter(m(), has(true)))).toContain(' What the sheet gives of waterings, repottings and mother plants is in too.');
    const none = m({ after: undefined });
    expect(openWords(none, missingAfter(none, has(false)))).toMatch(/could say so\.$/);
  });
  it('one stopped part way says it of the plants already in; an older mark points at the last ones added', () => {
    const part = m({ done: 1 });
    expect(openWords(part, missingAfter(part, (k) => (k === 'a' ? has(false)(k) : null)))).toBe('The import of plants.csv stopped at 1 of 3 plants, when its page was closed. Not written, though the sheet gives it: the last watering of 1 plant (N-a).');
    expect(openWords(m({ after: true }), missingAfter(m({ after: true }), has(false)))).toContain('look at the last ones it added');
  });
});
