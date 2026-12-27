/**
 * Round 385: a rebuild keeps the type specimen's line, and an index says when a part of the pages is gone.
 *
 * The walks of 22 and 23 December 2026 built every page anew and dropped the line round 278's fill had written: it stood on 97% of the
 * pages before and on none of 2,500 read after, and nothing said so, since the change check leaves out the pages a step wrote.
 * On db80d8ea 1 FAILED (`type` undefined), and 2 and 3 had nothing to call.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { carryLinks } from '$dossier/links-carry';
import { figuresOf, heldParts, lostParts, lostWords } from '../../scripts/index-moves';

const type = { status: 'none', download: '10.15468/dl.mmhn4x', read: '2026-12-14' } as const;

describe('round 385: the parts a rebuild keeps', () => {
  it('1: the type line is carried on the same page, and not to another', () => {
    const d = { key: 'k11', ids: {} } as { type?: unknown };
    carryLinks({ key: 'k11', ids: {}, type } as never, d as never);
    expect(d.type).toEqual(type);
    const other = { key: 'k12', ids: {} } as { type?: unknown };
    carryLinks({ key: 'k11', ids: {}, type } as never, other as never);
    expect(other.type).toBeUndefined();
    const own = { key: 'k11', ids: {}, type: { ...type, read: '2027-01-01' } };
    carryLinks({ key: 'k11', ids: {}, type } as never, own as never);
    expect(own.type.read).toBe('2027-01-01');
  });

  it('2: a part held by over one in a hundred fewer pages is a loss, by name and count; a small drift is not', () => {
    expect(heldParts({ a: 1, b: [], c: {}, d: null, e: undefined, f: 0, g: 'x', h: [1] })).toEqual(['a', 'f', 'g', 'h']);
    expect(lostParts({ type: 71000, climate: 73372, parents: 900 }, { type: 2, climate: 73372, parents: 895 })).toEqual([{ part: 'type', was: 71000, is: 2 }]);
    expect(lostParts({ photos: 50000 }, { photos: 49600 })).toEqual([]);
    expect(lostParts({ parents: 900 }, {})).toEqual([{ part: 'parents', was: 900, is: 0 }]);
    expect(lostParts(undefined, { type: 1 })).toEqual([]);
  });

  it('3: the words the plan reads: none is 0, and an index with no counts kept says it was not run', () => {
    const re = /the parts check: ([\d,]+) parts of a page held by fewer pages/;
    expect(re.exec(lostWords(figuresOf([], 'x', { type: 5 }), { type: 5 }))?.[1]).toBe('0');
    expect(lostWords(figuresOf([], 'x', { type: 500 }), { type: 5 })).toMatch(/1 parts of a page .*: type 500 before, 5 now$/);
    expect(lostWords(figuresOf([], 'x'), { type: 5 })).toContain('not run');
    const plan = readFileSync('scripts/corpus-plan-daily.txt', 'utf8');
    expect(plan).toMatch(/dossier --fill types --bulk bulk\r?\n(?:#.*\r?\n|redlist\r?\n|dossier --fill [^\n]*\n)*dossier --index/); // round 429: steps between them
    expect(plan).toContain('expect let PL /the parts check: ([\\d,]+) parts of a page held by fewer pages/');
    expect(plan).toMatch(/expect PL = 0/);
  });
});
