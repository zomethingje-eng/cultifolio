/**
 * Round 394: a log line that also set the plant, removed (`$core/line-undo`).
 *   1. a Repotted line removed puts the earlier medium back, only while the plant still holds the line's;
 *   2. a pot left blank on the line is not in what goes back;
 *   3. a plant changed since keeps the change;
 *   4. an earlier repot removed leaves the plant, and the later line's "before" becomes the one before the removed;
 *   5. a Died line removed gives the status and the deaccession back, and one the plant no longer holds nothing;
 *   6. lines of before round 394 put nothing back, and what stays is named.
 * On af98cffc a line held no earlier values and `removeEntry` took the line alone: the new mix and "dead" stayed.
 */
import { describe, it, expect } from 'vitest';
import { removalOf, wasOf, type LogLine } from '$core/line-undo';

const A = { medStep: 'most', medPct: null, medParts: ['pumice'], medOther: null, medPot: '9 cm', medWhy: null };
const B = { medStep: 'all', medPct: null, medParts: ['lava'], medOther: null, medPot: '12 cm', medWhy: null };
const C = { ...B, medParts: ['grit'], medPot: '15 cm' };
const repot = (id: string, d: string, set: Record<string, unknown>, before: object | null): LogLine => ({ id, t: 'repot', d, ...set, ...(before ? { was: wasOf(before, set) } : {}) }) as LogLine;

describe('r394a: a line removed puts back what it set', () => {
  it('1: a repot into a new medium, removed', () => {
    const line = repot('e1', '2026-12-01', B, { status: 'growing', ...A });
    const r = removalOf(line, { status: 'growing', ...B }, [line]);
    expect(r).toEqual({ set: B, back: A, relink: null, stays: null });
  });
  it('1b: a plant with no medium before goes back to none, as nulls', () => {
    const line = repot('e1', '2026-12-01', B, {});
    expect(removalOf(line, { ...B }, [line]).back).toEqual({ medStep: null, medPct: null, medParts: null, medOther: null, medPot: null, medWhy: null });
  });
  it('2: a pot left blank is neither set nor put back', () => {
    const { medPot: _, ...mix } = B;
    const line = { ...repot('e1', '2026-12-01', mix, A), medPot: null } as LogLine;
    const r = removalOf(line, { ...A, ...mix }, [line]);
    expect(r.back).not.toBeNull();
    expect('medPot' in r.back!).toBe(false);
    expect(r.back!.medParts).toEqual(['pumice']);
  });
  it('3: a medium corrected since stands', () => {
    const line = repot('e1', '2026-12-01', B, A);
    expect(removalOf(line, { ...B, medWhy: 'it held water' }, [line])).toMatchObject({ back: null, relink: null, stays: 'mix' }); // round 399: the mix is the line's still, and the page says it stays
  });
  it('4: the earlier of two repots', () => {
    const one = repot('e1', '2026-12-01', B, A), two = repot('e2', '2026-12-10', C, B);
    const r = removalOf(one, { ...C }, [one, two]);
    expect(r.back).toBeNull();
    expect(r.relink).toEqual({ id: 'e2', had: B, was: A });
    // The later one removed after it, with what it was relinked to, gives the first medium back.
    expect(removalOf({ ...two, was: r.relink!.was }, { ...C }, [two]).back).toEqual(A);
  });
  it('5: a Died line', () => {
    const set = { status: 'dead', deacc: 'died', deaccOn: '2026-12-05', deaccNote: 'rot' };
    const line = { id: 'd1', t: 'death', d: '2026-12-05', was: wasOf({ status: 'archived' }, set) } as LogLine;
    expect(removalOf(line, { ...set }, [line]).back).toEqual({ status: 'archived', deacc: null, deaccOn: null, deaccNote: null });
    expect(removalOf(line, { status: 'growing' }, [line])).toMatchObject({ back: null, stays: null });
    // The day corrected on the line and the plant together is still the line's.
    expect(removalOf({ ...line, d: '2026-12-04' }, { ...set, deaccOn: '2026-12-04' }, [line]).back).not.toBeNull();
  });
  it('6: lines written before, and lines that set nothing', () => {
    const old = repot('e1', '2025-05-01', B, null);
    expect(removalOf(old, { ...B }, [old])).toMatchObject({ back: null, stays: 'mix' });
    expect(removalOf(old, { ...A }, [old])).toMatchObject({ back: null, stays: null });
    const died = { id: 'd1', t: 'death', d: '2025-05-01' } as LogLine;
    expect(removalOf(died, { status: 'dead', deacc: 'died', deaccOn: '2025-05-01' }, [died]).stays).toBe('dead');
    expect(removalOf({ id: 'w', t: 'water', d: '2026-12-01' }, { ...A }, [])).toMatchObject({ set: null, back: null, stays: null });
    expect(removalOf({ id: 'r', t: 'repot', d: '2026-12-01' }, { ...A }, [])).toMatchObject({ back: null, stays: null }); // a size alone set nothing on the plant
  });
});
