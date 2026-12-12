/**
 * Round 254: the change check (round 253) counts a name that moved only by Kew's hybrid sign apart. The first comparison
 * on the live corpus (11 December 2026, 21:19 UTC, against the index of 04:25) found 15 pages whose names moved with no
 * step writing them: each gained its "×", the 15 hybrids that morning's count had added to src/lib/core/hybrids.json,
 * which the index reads as it is written. That file is rewritten after every daily run, so each new hybrid would have
 * stopped the next night's review. A name that changed in any other way is still the page's own figure and still stops it.
 *
 * On 170ee7bd: FAILED (the 15 names were the page's own moves; no `signOnly`).
 */
import { describe, it, expect } from 'vitest';
import { compareFigures, figuresOf, signOnly, HYBRID_SIGN } from '../../scripts/index-moves';

const e = (key: string, name: string) => ({ key, name, slug: key, family: 'Salicaceae' }) as never;

describe('r254c: a name that gained or lost only its hybrid sign is counted apart', () => {
  it('the rule', () => {
    expect(signOnly('Salix laurina', 'Salix × laurina')).toBe(true);
    expect(signOnly('× Agarista marmorata', 'Agarista marmorata')).toBe(true);
    expect(signOnly('Salix laurina', 'Salix × lauriana')).toBe(false);
    expect(signOnly('Salix laurina', 'Salix laurina var. x')).toBe(false);
    expect(signOnly(undefined, 'Salix × laurina')).toBe(false);
  });
  it('in the comparison: the sign apart, any other change of name stops the review', () => {
    const before = figuresOf([e('k1', 'Salix laurina'), e('k2', 'Rubus neglectus'), e('k3', 'Rosa grovesii')], '2026-12-11 04:25 UTC');
    const now = figuresOf([e('k1', 'Salix × laurina'), e('k2', 'Rubus neglecta'), e('k3', 'Rosa grovesii')], '2026-12-11 21:19 UTC');
    const m = compareFigures(before, now, new Set(), new Set());
    expect(m.moved.map((x) => [x.key, x.fields])).toEqual([['k2', ['name']]]);
    expect(m.cross[HYBRID_SIGN]).toBe(1);
  });
});

describe('r254c 2: the name lists other pages decide are counted apart', () => {
  it('kew, syn and older moved on a page no step wrote stop nothing', async () => {
    const { CROSS_FIELDS } = await import('../../scripts/index-moves');
    for (const f of ['kew', 'syn', 'older']) expect(CROSS_FIELDS as readonly string[]).toContain(f);
    const before = figuresOf([{ ...(e('k1', 'Rosa grovesii') as object), kew: ['Rosa a', 'Rosa b'], older: [] } as never], 'x');
    const now = figuresOf([{ ...(e('k1', 'Rosa grovesii') as object), kew: ['Rosa a'], older: ['Rosa c'] } as never], 'y');
    const m = compareFigures(before, now, new Set(), new Set());
    expect(m.moved).toEqual([]);
    expect(m.cross).toEqual({ kew: 1, older: 1 });
  });
});
