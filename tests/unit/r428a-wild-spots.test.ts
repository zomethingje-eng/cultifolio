/**
 * Round 428 (the reviewer's replies 132 and 133): what a habitat climate is read from is counted a spot at a time, one a
 * coordinate to three decimals, so its count says "wild spots" wherever it stands. Before, each said records.
 * On b9c988dc: every one FAILED.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fewRecordsSentence, fromRecords, tooFewWords } from '$core/few-records';
import { coarseSentence } from '$core/coarse';
import { trustText } from '$lib/ui/ref/trust-words';
import { noBarsLine } from '$lib/ui/ref/position-words';

describe('r428a: wild spots', () => {
  it('the words, for one and for more', () => {
    expect([fromRecords(1), fromRecords(3), fromRecords(12)]).toEqual(['from 1 wild spot', 'from 3 wild spots', '']);
    expect(tooFewWords(3)).toBe('3 wild spots: too few for a zone');
    expect(fewRecordsSentence({ records: 3, cells: 2 })).toBe('From few wild spots: this habitat climate is read from 3 spots with a wild record, in 2 grid cells; a page says so under 12 spots or 5 cells, and shows the figures as read, with no zone.');
    expect(coarseSentence({ km: 30, areas: 6 }, 14)).toContain('read from 14 wild spots in 6 areas');
    expect(trustText({ records: 14, cells: 6, wild: true, few: true, coarse: { km: 30 } })).toMatch(/^14 wild spots placed only to within 30\u00a0km, in 6 areas\./);
    expect(noBarsLine(1)).toBe('No bar under these figures: 1 wild spot is too few to rank them among other species.');
  });
  it('/about/how says what a spot is, and nowhere gives the climate\'s line in records', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toContain('A spot is one coordinate to about 100&nbsp;m, however many records stand there.');
    expect(how).toContain('A spot here is a coordinate as written, known only to 30&nbsp;km.');
    expect(how).not.toMatch(/12 records|from 3 records/);
  });
});
