/**
 * Round 383 (Design's reply 15): the comparison box's two marks are named under them, "your windowsill" and "its habitat",
 * on one line where they stand clear of each other and one above the other where not; a screen reader hears which is at
 * the left. On a3fa8258 there was no name under either mark.
 */
import { describe, it, expect } from 'vitest';
import { besideNames, besidePlaces } from '../../src/lib/ui/ref/beside-marks';

const at = (yours: number, its: number) => besidePlaces({ yours, its, yoursS: '', itsS: '' });
describe('r383a: whose each mark is', () => {
  it('far apart: one line, the lower at the left', () => {
    expect(besideNames('your windowsill', at(-10.5, 12))).toEqual({ yours: 'your windowsill', its: 'its habitat', stack: false, said: 'Two marks on one line: your windowsill at the left, its habitat at the right' });
  });
  it('close, or a long name: one above the other', () => {
    expect(besideNames('your windowsill', at(8, 6.2))).toMatchObject({ stack: true, said: 'Two marks on one line: its habitat at the left, your windowsill at the right' });
    expect(besideNames('your Upstairs bathroom window', at(-4, 6.2)).stack).toBe(true);
    expect(besideNames('your windowsill', at(6.2, 6.2)).said).toBe('Two marks on one line: your windowsill and its habitat at the same point');
  });
});
