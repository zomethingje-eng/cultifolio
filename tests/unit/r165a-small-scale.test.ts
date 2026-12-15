/**
 * Rounds 165 and 166 (the charts hand-off's 59 and 60; docs/REVIEW-ROUND-165.md and 166): the scale of each small chart
 * under "The year at the habitat".
 *
 * - Round 165: no figure is drawn anywhere but at its own height. Until round 164 the panel clamped each month to one
 *   fixed span per measure (humidity 40 to 75%, VPD 0 to 2 kPa, wind 0 to 6 m/s), so a month beyond it was drawn at the
 *   edge (12,725 pages on 2 December 2026), and a reader's month with no figure was drawn at the foot.
 * - Round 166: each chart scaled to the species: the larger of the measure's minimum span and everything it draws with 6%
 *   room, centred, slid back inside what is possible; "wider scale" where it needed more than the minimum. The spans the
 *   code holds are the ones the record and both pages say.
 *
 * On 1fe2aa8: FAILED, every test ($climate/small-scale does not exist; YearPanel clamps to SPANS).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { smallScale, MIN_SPAN, LIMITS, ROOM, SPAN_WORDS } from '$climate/small-scale';

const src = (p: string) => readFileSync(p, 'utf8');

describe('r165a: the small charts\' scale', () => {
  it('1: a range inside the minimum span takes the minimum span, centred on the range, with no mark', () => {
    const s = smallScale('rh', [67, 68, 62, 72]);
    expect(s.hi - s.lo).toBeCloseTo(MIN_SPAN.rh, 9);
    expect((s.lo + s.hi) / 2).toBeCloseTo(67, 9);
    expect(s.wider).toBe(false);
  });

  it('2: a range wider than the minimum takes the range with its room, and the mark', () => {
    // Ceropegia sahyadrica's humidity on 2 December 2026: 43 to 84, spread included (the line 46 to 82).
    const s = smallScale('rh', [46, 82, 43, 84]);
    expect(s.hi - s.lo).toBeCloseTo((84 - 43) * (1 + ROOM), 9);
    expect(s.lo).toBeLessThan(43);
    expect(s.hi).toBeGreaterThan(84);
    expect(s.wider).toBe(true);
  });

  it('3: nothing below zero: cloud cover of 0 to 8% is on 0 to its minimum span', () => {
    const s = smallScale('cloud', [0, 3, 8, 1]);
    expect(s.lo).toBe(0);
    expect(s.hi).toBeCloseTo(MIN_SPAN.cloud, 9);
    expect(s.wider).toBe(false);
    const v = smallScale('vpd', [0.05, 0.2]);
    expect(v.lo).toBe(0);
    expect(v.hi).toBeCloseTo(MIN_SPAN.vpd, 9);
  });

  it('4: nothing above 100%, and day length held to 0 to 24 h', () => {
    const r = smallScale('rh', [92, 99, 100]);
    expect(r.hi).toBe(100);
    expect(r.hi - r.lo).toBeCloseTo(MIN_SPAN.rh, 9);
    // A habitat beyond the polar circle: its days run 0 to 24 h; the scale is 0 to 24, said wider.
    const d = smallScale('day', [0, 3, 9, 15, 21, 24]);
    expect([d.lo, d.hi, d.wider]).toEqual([0, 24, true]);
    expect(LIMITS.day).toEqual([0, 24]);
  });

  it('5: every figure it is given lies inside the scale, the reader\'s too; a missing month is not a figure', () => {
    const habitat = [2.7, 5.4, 2.4, 5.9], yours = [7.8, 1.1, null, undefined];
    const s = smallScale('wind', [...habitat, ...yours]);
    for (const v of [...habitat, 7.8, 1.1]) { expect(v).toBeGreaterThanOrEqual(s.lo); expect(v).toBeLessThanOrEqual(s.hi); }
    expect(s.lo).toBeGreaterThanOrEqual(0);
  });

  it('6: the minimum spans are the ones the rounds\' record and both pages say', () => {
    expect(MIN_SPAN).toEqual({ day: 7, rh: 20, vpd: 1.2, wind: 3.5, cloud: 50 });
    expect(SPAN_WORDS).toBe('7\u00a0h for day length, 20 points of humidity, 1.2\u00a0kPa for the dryness of the air, 3.5\u00a0m/s of wind and 50 points of cloud cover');
    const record = src('docs/REVIEW-ROUND-166.md');
    for (const w of ['7 h', '20 points', '1.2 kPa', '3.5 m/s', '50 points']) expect(record).toContain(w);
    // Round 186 (71.12): "wider scale" gone, each chart printing its scale's two ends.
    // Round 268 (UX-5 7.3, the owner's list of 15 December): the species page's sentence reworded, the same claim.
    expect(src('src/routes/species/[slug]/+page.svelte')).toContain("never tighter than {SPAN_WORDS}. The two ends of its scale are printed at its right edge.");
    expect(src('src/routes/about/how/+page.svelte')).toContain("Each is never tighter than a set span: {SPAN_WORDS}. Each prints its scale's two ends at its right edge");
  });

  it('7: the panel draws every small chart on its own scale, with no clamp and no fixed spans', () => {
    const p = src('src/lib/ui/ref/YearPanel.svelte');
    expect(p).not.toMatch(/\bclamp\(/);
    expect(p).not.toMatch(/\bSPANS\b/);
    expect(p).toContain("smallScale(r.k, [...r.v, ...(r.lo ?? []), ...(r.hi ?? []), ...(oRow(r.k) ?? []), ...(r.k === 'day' && sDays ? sDays : [])])");
    expect(p).not.toContain('wider scale</span>'); // round 186: the ends are printed instead (r186a 2)
  });
});
