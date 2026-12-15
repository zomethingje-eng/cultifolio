/**
 * Round 264b (SIZE-2's round 104 with the amendment of 13 December 2026): PalmTraits' rows in the size table, by the
 * amendment's words. A palm with a stem gives its stem; a climbing palm's stem is a length; a palm the file marks
 * acaulescent gives its leaf blade and keeps a stem figure the file also gives to the fold; a stem height of 0 is never a
 * size, and with no blade either there is no row. The figure is the file's, as written.
 *
 * On 1bd09829: FAILED (no PalmTraits source; palmCand not exported).
 */
import { describe, it, expect } from 'vitest';
import { palmCand } from '../../scripts/size-table';

describe('r264b: the palm rows', () => {
  it('a palm with a stem: the stem, as written (Acanthophoenix rubra, 15 in the file)', () => {
    const c = palmCand('Acanthophoenix rubra', '0', '0', '15', '3', 'Dransfield et al. 2008');
    expect(c?.row).toMatchObject({ value: '15', unit: 'm', what: 'maximum', basis: 'stem', reference: 'Dransfield et al. 2008' });
  });
  it('a climbing palm: the stem is a length; climbing in some populations is said so', () => {
    expect(palmCand('Calamus manan', '1', '0', '170', '', '')?.row.basis).toBe('stem; a climbing palm (the stem figure is a length)');
    expect(palmCand('Desmoncus x', '2', '0', '10', '', '')?.row.basis).toBe('stem; climbing in some populations');
  });
  it('an acaulescent palm with a stem of 1 in the file gives its blade, the stem to the fold, never "stem to 1 m"', () => {
    const c = palmCand('Sabal minor', '0', '1', '1', '1.5', '');
    expect(c?.row.value).toBe('1.5');
    expect(c?.row.basis).toBe("leaf blade; no visible stem above ground, as PalmTraits records it; the file's MaxStemHeight_m: 1 (in the fold, not the row)");
    expect(c?.row.basis?.startsWith('stem')).toBe(false);
  });
  it('a stem of 0 is never a size; with no blade there is no row', () => {
    expect(palmCand('Nypa fruticans', '0', '1', '0', '', '')).toBe(null);
    expect(palmCand('Palma nulla', '0', '0', '0', 'NA', '')).toBe(null);
    const blade = palmCand('Palma lamina', '0', '0', '0', '2', '');
    expect(blade?.row.value).toBe('2');
    expect(blade?.row.basis).toBe('leaf blade; no stem height above 0 in the file');
  });
  it('with or without a visible stem, by population', () => {
    expect(palmCand('Attalea x', '0', '2', '4', '', '')?.row.basis).toBe('stem; with or without a visible stem, by population');
  });
});
