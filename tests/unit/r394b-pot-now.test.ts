/**
 * Round 394: the pot a plant is in now is the newest statement of it (`$core/pot-now`).
 *   1. a repot at a new size later than the plant's own pot is the pot now, the older said beside it;
 *   2. the plant's pot corrected after the repot is the pot now;
 *   3. on one day the later stamp wins;
 *   4. the line's words the plant took are one statement, dated by the line;
 *   5. nothing said is nothing.
 * On af98cffc "Medium and pot" read the plant's own `medPot` alone: a repot at 110 mm left it on the old size.
 */
import { describe, it, expect } from 'vitest';
import { potNow, potWords } from '$core/pot-now';

const mm = (v: number) => `${v} mm`;
describe('r394b: the pot now', () => {
  it('1: a later repot size', () => {
    const r = potNow({ pot: '9 cm terracotta', on: '2026-10-01' }, [{ id: 'a', t: 'repot', d: '2026-12-24', measures: { pot: 110 } }, { id: 'w', t: 'water', d: '2026-12-24' }], mm);
    expect(potWords(r.now!)).toBe('110 mm, repotted 2026-12-24');
    expect(potWords(r.before!)).toBe('9 cm terracotta, recorded 2026-10-01');
  });
  it('2: the plant\'s own pot, set later', () => {
    const r = potNow({ pot: '12 cm', on: '2026-12-26' }, [{ id: 'a', t: 'repot', d: '2026-12-24', measures: { pot: 110 } }], mm);
    expect(r.now!.text).toBe('12 cm');
    expect(r.before!.text).toBe('110 mm');
  });
  it('3: one day, by the stamps', () => {
    const early = '1798100000000-0000-aaaaaaaa', late = '1798100009000-0000-aaaaaaaa';
    const line = [{ id: 'a', t: 'repot', d: '2026-12-24', measures: { pot: 110 } }];
    expect(potNow({ pot: '12 cm', on: '2026-12-24', at: late }, line, mm, () => early).now!.text).toBe('12 cm');
    expect(potNow({ pot: '12 cm', on: '2026-12-24', at: early }, line, mm, () => late).now!.text).toBe('110 mm');
  });
  it('4: words the plant took from a line', () => {
    const r = potNow({ pot: 'long tom', on: '2026-12-25' }, [{ id: 'a', t: 'repot', d: '2026-11-02', measures: { pot: 90 }, medPot: 'long tom' }], mm);
    expect(potWords(r.now!)).toBe('90 mm, long tom, repotted 2026-11-02');
    expect(r.before).toBeNull();
  });
  it('5: nothing said', () => {
    expect(potNow({ pot: null, on: null }, [{ id: 'a', t: 'repot', d: '2026-11-02' }], mm)).toEqual({ now: null, before: null });
  });
});
