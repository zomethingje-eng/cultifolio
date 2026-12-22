/**
 * Round 357: the notes pass run in parts (habitat-leave-out-count.ts --part i/n). Each part counts every n-th record of the
 * file, and the parts merged are the pass run whole: the same counts, pages, rows and terms, and the same taken records.
 * On 56bb479e countPass had no `part` and every part counted the whole file.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { matcherOf } from '../../src/lib/dossier/habitat-words';
import { HABITAT_FIELDS, pageMap } from '../../src/lib/dossier/habitat-records';
import { countPass, mergeCounts, type LeaveOutCounts } from '../../scripts/lists/habitat-leave-out';

const DIR = 'scripts/lists/habitat-words/';
const M = matcherOf(readFileSync(`${DIR}habitat-words-v1.4.csv`, 'utf8'), readFileSync(`${DIR}habitat-words-v1.4.json`, 'utf8'), ['Copiapoa', 'Aster']);
const MAP = pageMap([{ page: 'copiapoa-cinerea', gbif: 101 }, { page: 'copiapoa-humilis', gbif: 102 }]);
const NOTES = ['cultivated in a pot', 'Coastal rocks', '', 'granite slope', 'Cultivated.'];
const rows = Array.from({ length: 103 }, (_, i) => HABITAT_FIELDS.map((f) => (({ gbifID: String(i + 1), basisOfRecord: 'PRESERVED_SPECIMEN', license: 'CC_BY_4_0', speciesKey: ['101', '102', '555'][i % 3], habitat: NOTES[i % 5], decimalLatitude: '-26.1', decimalLongitude: '-70.6' }) as Record<string, string>)[f] ?? '').join('\t'));
const file = () => Readable.from([Buffer.from([HABITAT_FIELDS.join('\t'), ...rows].join('\n') + '\n', 'utf8')]);
const pass = async (part?: { i: number; of: number }) => { const taken: string[] = []; const c = await countPass(file(), MAP, new Map(), M, { part, onTaken: (l) => taken.push(l) }); return { c, taken }; };
const sorted = <T,>(m: Map<string, T>) => [...m].sort(([a], [b]) => a.localeCompare(b));
const told = (c: LeaveOutCounts) => ({ lines: c.lines, records: c.records, noPage: c.noPage, wild: c.wild, withNote: c.withNote, out: c.out, open: c.open, pages: sorted(c.pages), rows: sorted(c.rows), terms: sorted(c.terms) });

describe('r357b: the parts of a notes pass add to the whole', () => {
  it('in one, two, four and seven parts: the same counts and the same taken records, each once', async () => {
    const whole = await pass();
    expect(whole.c.records).toBe(103);
    expect(whole.taken.length).toBeGreaterThan(20);
    for (const of of [1, 2, 4, 7]) {
      const parts = await Promise.all(Array.from({ length: of }, (_, i) => pass({ i: i + 1, of })));
      expect(told(parts.map((p) => p.c).reduce((a, b) => mergeCounts(a, b))), `${of} parts`).toEqual(told(whole.c));
      expect(parts.flatMap((p) => p.taken).sort(), `${of} parts`).toEqual([...whole.taken].sort());
      if (of > 1) expect(parts[0].c.records).toBeLessThan(whole.c.records);
    }
  });
});
