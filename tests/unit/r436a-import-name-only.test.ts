/**
 * Round 436, part A, 1 and 2 (three outside reviews of 28 December 2026): a line of a sheet that shares only its name
 * with a plant here. Proves:
 *
 * 1. Where the date and the source are not both the same on both, the line is a question (`nameOnly`), with the plant it may
 *    be (until round 442 one whose date or source alone agreed was left out as "changed since").
 * 2. It is not added until answered, takes no room in a pass, and keeps its answer when the sheet is read again and when a
 *    stopped import is opened again; a line that a re-reading finds new is not left out by the old reading.
 * 3. The tick over the fills names the plants and what is done.
 *
 * On b40a0736: 1 FAILED (`changed` true and nothing asked); 2 and 3 FAILED (no such answers; "Fill what 1 plant you have
 * lacks").
 */
import { describe, expect, it } from 'vitest';
import * as plan from '$lib/import/plan';
import { chosenAgain, lineChoices } from '$lib/import/choices';
import * as fill from '$lib/import/fill';
import { detectHeader, guessMapping, parseCsv } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';

const read = (text: string) => { const s = parseCsv(text), h = detectHeader(s); return rowsFromSheet(s, guessMapping(s, h), h, '2026-12-28').rows; };
const again = (was: string, now: string) => {
  const plants = read(was).map((r, i) => ({ id: `r${i}`, acc: `2026-000${i + 1}`, taxonName: r.name, cultivar: null, acquired: r.acquired, sourceFrom: r.source, importKey: r.importKeys![0] }));
  const next = read(now);
  const here = new Set(plants.map((p) => p.importKey));
  return plan.markChanged(plan.markImported(next, (k) => here.has(k)), plants, new Set(next.flatMap((r) => r.importKeys ?? [])));
};
const REPORTED = () => again('Name\nAloe vera\n', 'Name,Space,Source,Notes\nAloe vera,Quartz Tray,Ochre Club,Seedling in second batch\n');

describe('r436a 1: the name alone is a question', () => {
  it("the review's own sheet: a plant kept with no date and no source", () => {
    expect(REPORTED().map((r) => [!!r.changed, r.nameOnly, r.drop, r.changedFrom, r.hereId, r.decided])).toEqual([[false, true, true, '2026-0001', 'r0', undefined]]);
  });
  it('neither date nor source on either side', () => {
    expect(again('Name,Notes\nAloe vera,one\n', 'Name,Notes\nAloe vera,two\n').map((r) => [!!r.changed, !!r.nameOnly])).toEqual([[false, true]]);
  });
  it('a date or a source alone in common is asked about too (round 442; left out until then)', () => {
    expect(again('Name,Acquired,Source,Notes\nAloe vera,2024-05-01,,one\nLithops lesliei,,Mesa,one\n', 'Name,Acquired,Source,Notes\nAloe vera,2024-05-01,Uhlig,two\nLithops lesliei,2023-03-02,Mesa,two\n').map((r) => [!!r.changed, !!r.nameOnly, r.drop])).toEqual([[false, true, true], [false, true, true]]);
  });
  it('a date that differs is another plant, with no question', () => {
    expect(again('Name,Acquired\nAloe vera,2024-05-01\n', 'Name,Acquired\nAloe vera,2024-06-01\n').map((r) => [!!r.changed, !!r.nameOnly, r.drop])).toEqual([[false, false, false]]);
  });
});

describe('r436a 2: the answer', () => {
  it('another plant is added, the same plant is left out, and neither is said twice', () => {
    const [r] = REPORTED(), keys = new Set([r.key]);
    expect(plan.undecided(r)).toBe(true);
    const [n] = plan.decide([r], keys, 'new'), [s] = plan.decide([r], keys, 'same');
    expect([[n.drop, plan.undecided(n)], [s.drop, plan.undecided(s)]]).toEqual([[false, false], [true, false]]);
    expect(plan.passOf([r, ...read('Name\nLithops lesliei\n')], 1).rows).toHaveLength(2);
  });
  it('kept when the sheet is read again; a line found new by then is not left out', () => {
    const [r] = REPORTED(), keys = new Set([r.key]);
    const [n] = plan.decide([r], keys, 'new'), [s] = plan.decide([r], keys, 'same');
    expect([r, n, s].map((b) => { const k = plan.keptChoices(r, b); return [k.drop, k.decided]; })).toEqual([[true, undefined], [false, 'new'], [true, 'same']]);
    const now = { ...r, nameOnly: undefined, drop: false };
    expect(plan.keptChoices(now, r).drop).toBe(false);
    expect(plan.keptChoices(r, { ...now, drop: false })).toMatchObject({ drop: true, nameOnly: true });
    expect(plan.keptChoices(now, { ...now, drop: true, name: 'Aloe arborescens' })).toMatchObject({ drop: true, name: 'Aloe arborescens' });
  });
  it('a stopped import opened again: answered lines as answered, the rest asked again', () => {
    const [r] = REPORTED(), keys = new Set([r.key]);
    for (const as of ['new', 'same', null] as const) {
      const was = as ? plan.decide([r], keys, as) : [r];
      const [got] = chosenAgain([r], lineChoices(was));
      expect([got.decided, got.drop]).toEqual([as ?? undefined, as !== 'new']);
    }
  });
});

describe('r436a 3: the fills', () => {
  it('names the plants, and past five the first three', () => {
    expect(fill.fillSays(['2026-0001'], [{ medPot: '9 cm' }])).toBe('Fill the empty fields of 2026-0001 from this sheet: the pot on 1 plant');
    expect(fill.fillSays(['2026-0001', '2026-0004'], [{ medPot: '9 cm' }, { medPot: '9 cm' }])).toBe('Fill the empty fields of 2026-0001 and 2026-0004 from this sheet: the pot on 2 plants');
    const nos = [1, 2, 3, 5, 7, 8].map((n) => `2026-000${n}`);
    expect(fill.fillSays(nos, nos.map(() => ({ medPot: '9 cm' })))).toBe('Fill the empty fields of 6 plants you have (2026-0001, 2026-0002, 2026-0003 and 3 more) from this sheet: the pot on 6 plants');
  });
});
