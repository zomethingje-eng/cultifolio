/**
 * Round 394: four small rules.
 *   1. "No plants match" says where it looked, and what is elsewhere (`none-match`);
 *   2. Clear counts the ticked plants that hold something, in every field Set… offers (`select-actions`);
 *   3. the frost watch leads with a night still to come (`nightsAhead`);
 *   4. a plant's page gives the months' real share of the rain, not the rule's 70% (`season`).
 * On af98cffc 1 was the three words alone, 2 did not exist (an empty Set wrote null on every plant), 3 led with the first
 * night of the table, dawn past or not, and 4 printed 70% on every plant.
 */
import { describe, it, expect } from 'vitest';
import { elsewhere, lookedWords, type Held } from '$lib/ui/grow/none-match';
import { holding, clearedOf } from '$lib/ui/grow/select-actions';
import { nightsAhead, type Forecast } from '$lib/weather/forecast';
import { ruleWords } from '$core/season';

describe('r394c 1: an empty list', () => {
  const h = (id: string, space: string | null, state: Held['state'] = 'growing'): Held => ({ id, space, state });
  it('says where it looked', () => {
    expect(lookedWords({ words: 'humilis', spaces: ['Office'], states: 'growing', narrowed: '' })).toBe('No plants match “humilis” in Office.');
    expect(lookedWords({ words: '', spaces: [], states: 'growing', narrowed: 'among those with no photograph' })).toBe('No plants among those with no photograph.');
    expect(lookedWords({ words: '', spaces: ['Office', 'Hall'], states: 'growing', narrowed: 'with the filters set' })).toBe('No plants in Office or Hall, with the filters set.');
    expect(lookedWords({ words: '', spaces: [], states: 'growing', narrowed: '' })).toBe('No plants match.');
  });
  it('counts what is elsewhere, the fullest space first', () => {
    const list = [h('1', 'bath'), h('2', 'hall'), h('3', 'hall'), h('4', 'office'), h('5', null), h('6', 'a'), h('7', 'x', 'archived'), h('8', null, 'gone')];
    expect(elsewhere(list, (s) => s === 'office')).toEqual({ spaces: [{ id: 'hall', n: 2 }, { id: 'bath', n: 1 }, { id: '', n: 1 }], more: 1, hidden: 1, archived: 1, gone: 1 });
    expect(elsewhere([h('1', 'bath')], null)).toMatchObject({ spaces: [], hidden: 1 });
  });
});
describe('r394c 2: Clear', () => {
  const rec: Record<string, Record<string, unknown>> = { a: { sourceFrom: 'Uhlig', provenance: 'unknown', own1: '' }, b: { sourceFrom: null, provenance: 'veg', own1: 'B2' } };
  const store = { accession: (id: string) => rec[id] };
  it('counts the plants that hold something', () => {
    expect(holding(store, ['a', 'b'], 'sourceFrom')).toEqual(['a']);
    expect(holding(store, ['a', 'b'], 'provenance')).toEqual(['b']);
    expect(holding(store, ['a', 'b'], 'own1')).toEqual(['b']);
    expect([clearedOf('sourceFrom'), clearedOf('provenance'), clearedOf('own1')]).toEqual([null, 'unknown', null]);
  });
});
describe('r394c 3: a night to come', () => {
  const f = (days: Array<[string, number, string]>): Forecast => ({ source: 'met.no', fetched: '', days: days.map(([date, tmin, tminAt]) => ({ date, tmin, tminAt, tmax: 9, precipMm: 0, steps: 1 })), firstFrost: days.find((d) => d[1] <= 0)?.[0], firstCold: days.find((d) => d[1] <= 3)?.[0], hoursCovered: 200, offsetH: 0 }) as unknown as Forecast;
  const now = Date.parse('2026-12-24T07:30:00Z');
  it('leads with it', () => {
    expect(nightsAhead(f([['2026-12-24', -2, '2026-12-24T05:00:00Z'], ['2026-12-25', -1, '2026-12-25T06:00:00Z']]), now)).toEqual({ firstFrost: '2026-12-25', firstCold: '2026-12-25' });
    // A frost past and a cold night ahead: the cold night.
    expect(nightsAhead(f([['2026-12-24', -2, '2026-12-24T05:00:00Z'], ['2026-12-25', 2, '2026-12-25T06:00:00Z']]), now)).toEqual({ firstFrost: undefined, firstCold: '2026-12-25' });
    // A six-hour interval still open is ahead.
    expect(nightsAhead(f([['2026-12-24', -2, '2026-12-24T03:00:00Z/2026-12-24T09:00:00Z']]), now).firstFrost).toBe('2026-12-24');
  });
  it('leads with none when the only cold night is over (round 403)', () => {
    expect(nightsAhead(f([['2026-12-24', -2, '2026-12-24T05:00:00Z'], ['2026-12-25', 8, '2026-12-25T06:00:00Z']]), now)).toEqual({ firstFrost: undefined, firstCold: undefined });
  });
});
describe('r394c 4: the share of the rain', () => {
  it('is the months\' own', () => {
    expect(ruleWords({ season: 'winter', rest: [], rule: 'rain', grow: [11, 12, 1], share: 83 })).toContain('83% of the twelve typical months\' rain falls in');
  });
});
