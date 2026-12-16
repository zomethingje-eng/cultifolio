/**
 * Round 274 (docs/REVIEW-ROUND-274.md; UX-5 6.1, board 29): the words at the head of My plants. Proves, through the code
 * that makes them (no reading of source text, r85q):
 *
 * 1. The count under the title says growing plants, then spaces and batches, each only when there is one.
 * 2. The line to Today counts what Today counts: each growing plant once, due by its rhythm or not seen at a stock
 *    check; none of a plant no longer held; nothing to say draws no line. After the count, the one space by its own name,
 *    else how many spaces, and "no space" for plants in none.
 * 3. The first visit's example card says the example's own counts: its plants and spaces as demo-seed writes them.
 * 4. The first visit's lead keeps the live sync clause (amendment 3), and the other ways to start are a photo walk and an
 *    import, with no batch.
 *
 * On da54ee79: every test FAILED (no my-plants-head.ts, no OTHER_WAYS).
 */
import { describe, it, expect } from 'vitest';
import { countWords, lookLine, lookWhere, EXAMPLE_CARD, FIRST_LEAD } from '../../src/lib/ui/grow/my-plants-head';
import { OTHER_WAYS } from '../../src/lib/ui/grow/ways';
import { SAMPLE, POTTED, sampleRecords } from '../../src/lib/ui/grow/demo-seed';
import { DEFAULT_SCHEME } from '../../src/lib/core/accession';

describe('r274a 1: the count under the title', () => {
  it('growing, then spaces and batches when there are any', () => {
    expect(countWords(12, 4, 1)).toBe('12 growing · 4 spaces · 1 batch');
    expect(countWords(1, 1, 2)).toBe('1 growing · 1 space · 2 batches');
    expect(countWords(3, 0, 0)).toBe('3 growing');
    expect(countWords(0, 2, 0)).toBe('0 growing · 2 spaces');
  });
});

describe('r274a 2: the line to Today', () => {
  type P = { id: string; status: string; space: string | null; due?: boolean; unseen?: boolean };
  const line = (ps: P[]) => lookLine(ps, (a) => !!a.due, (a) => !!a.unseen, (a) => a.space);
  const name = (id: string) => ({ win: 'Kitchen windowsill', b1: 'Bench 1' })[id] ?? id;
  it('counts each growing plant once, due or unseen, and nothing else', () => {
    const l = line([
      { id: '1', status: 'growing', space: 'win', due: true, unseen: true },
      { id: '2', status: 'growing', space: 'win', unseen: true },
      { id: '3', status: 'growing', space: 'b1' },
      { id: '4', status: 'dead', space: 'b1', due: true }
    ]);
    expect(l).toEqual({ n: 2, spaces: ['win'] });
    expect(lookWhere(l!, name)).toBe('Kitchen windowsill');
  });
  it('names how many spaces when there are several, and "no space" for none', () => {
    const l = line([{ id: '1', status: 'growing', space: 'win', due: true }, { id: '2', status: 'growing', space: 'b1', due: true }]);
    expect(lookWhere(l!, name)).toBe('2 spaces');
    expect(lookWhere(line([{ id: '1', status: 'growing', space: null, due: true }])!, name)).toBe('no space');
  });
  it('draws no line with nothing to look at', () => {
    expect(line([{ id: '1', status: 'growing', space: 'win' }])).toBeNull();
    expect(line([])).toBeNull();
  });
});

describe("r274a 3: the example's card says the example's counts", () => {
  it('its plants and its spaces', () => {
    const { recs } = sampleRecords(DEFAULT_SCHEME, Date.UTC(2026, 11, 16));
    const plants = SAMPLE.length + POTTED;
    const spaces = recs.filter((r) => r.kind === 'location').length;
    expect(EXAMPLE_CARD.body).toContain(`An example collection of ${plants} plants in ${spaces} spaces.`);
    expect(recs.filter((r) => r.kind === 'accession').length).toBe(plants);
  });
});

describe('r274a 4: the first visit', () => {
  it('keeps the sync clause, and offers a walk and an import besides the main button', () => {
    expect(FIRST_LEAD).toContain('Kept on this device unless you turn on sync.');
    expect(OTHER_WAYS.map((w) => w.title)).toEqual(['Photo walk', 'Import a list']);
  });
});
