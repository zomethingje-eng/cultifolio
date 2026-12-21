/**
 * Round 351 (reviewer reply 69; rule 5): the about pages say when GBIF's national checklists are read, as the code reads
 * them: where Kew has no entry for the name, or holds it only under another author, and the plant's older names give no
 * range of Kew's. On 0cf57ee5 both tests FAILED: /about/how (twice), /about/data and NOTICE said "only for a name Kew's
 * checklist has no entry for", which Albuca longifolia, Monsonia lheritieri and Ceropegia macrocarpa are not.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LICENCE_ROWS } from '../../src/routes/about/data/licences';

const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');

describe('r351b: when the national checklists are read, as the about pages say it', () => {
  it('/about/how: the table and the native range rules name the other author and the older names', () => {
    const row = how.split('\n').find((l) => l.includes('National checklists, through GBIF'))!;
    expect(row).toContain('or holds only under another author whose entry is not taken as this plant\'s');
    expect(row).toContain('older names give no range');
    const rule = how.split('\n').find((l) => l.includes('the range is the countries that national checklists report'))!;
    expect(rule).toContain('or holds the name only under another author');
    expect(rule).toContain('Where they lead to one species that Kew gives a range, that range is taken.');
    expect(rule).toContain('Where they lead to more than one entry, no range is taken and no national checklist is asked.');
    expect(rule).toContain('Where they lead to none with a range, or could not be read, the range is the countries that national checklists report');
    expect(row).toContain('not asked where they lead to more than one entry');
    expect(how).not.toContain('Where Kew has no entry, the range is the countries');
  });
  it('/about/data and NOTICE say the same condition', () => {
    const r = LICENCE_ROWS.find((x) => x.from === 'National checklists, through GBIF')!;
    expect(r.part).toContain('no entry taken as this plant\'s');
    expect(r.part).toContain('older names');
    expect(readFileSync('NOTICE', 'utf8').replace(/\s+/g, ' ')).toContain("read only where Kew's checklist has no entry taken as the plant's and gives no range by its older names (not asked where those lead to more than one entry)");
    expect(r.part).toContain('not asked where those lead to more than one entry');
  });
});
