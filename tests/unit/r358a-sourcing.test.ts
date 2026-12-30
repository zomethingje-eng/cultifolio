/**
 * Round 358 (stage 1 of the first-visit rework). Proves, of src/lib/ui/ref/sourcing.ts:
 * 1. every record read is kept or left out for a stated reason, and the sheet's numbers add up to those read;
 * 2. where they do not, or the page kept no counts, no list is drawn and the page says it was not kept;
 * 3. the kept count is the climate's own, never the count in range; a range not tested is not claimed;
 * 4. the cold figure is one spot's, the others the cells'; 5. a page with no yearly lows says nothing of nights.
 * New on this round: on 56bb479e there was no such module, and the page's trust line gave no reason for a record left out.
 */
import { describe, it, expect } from 'vitest';
import { gbifTotal, howWeKnow, leftOut, placeSteps, recordSteps, type SourceIn } from '../../src/lib/ui/ref/sourcing';

const snake = (over: Partial<SourceIn['occurrences']> = {}, clim: Partial<SourceIn['climate']> = {}, wild = true): SourceIn => ({
  occurrences: { nOpenInRange: 29, nRestrictedInRange: 13, nVague: 25, rangeTested: true, sample: { cap: 2000, keys: [{ key: 1, n: 3007 }] }, funnel: { read: 2000, living: 40, introduced: 60, notes: 35, gardens: 60, defaults: 7, outside: 1749, inRange: 49 }, ...over },
  climate: { records: 17, cells: 17, place: 'Nord-Kivu, Democratic Republic of the Congo', ...clim }, wild
});
const flat = (s: { t: string; s: string }[]) => s.map((x) => `${x.t} | ${x.s}`).join(' / ');

describe('r358a: where a figure comes from', () => {
  it('1. kept plus every reason is the number read', () => {
    const s = snake(), l = leftOut(s)!;
    expect(l.reduce((t, x) => t + x.n, 0) + 17).toBe(2000);
    expect(l.find((x) => x.k === 'merged')!.n).toBe(7);
    expect(l.find((x) => x.k === 'rough')!.n).toBe(25);
    expect(l.some((x) => x.k === 'unread')).toBe(false);
    expect(recordSteps(s).steps[0].t).toBe('3,007 published records of it with a position; 2,000 read');
    expect(recordSteps(s).left).toMatch(/^Left out: 40 marked as living in a collection; .*25 placed more roughly than 10\u00a0km\.$/);
  });
  it('2. counts that do not add up, or were not kept, give no list, and the page says so', () => {
    expect(leftOut(snake({ funnel: { read: 1999, living: 40, introduced: 60, notes: 35, gardens: 60, defaults: 7, outside: 1749, inRange: 49 } }))).toBeNull();
    const old = snake({ funnel: undefined });
    expect(leftOut(old)).toBeNull();
    expect(recordSteps(old).left).toMatch(/not kept when this page was built/);
    expect(recordSteps(old).steps[0].t).toBe('3,007 published records of it with a position; at most 2,000 read');
    expect(recordSteps(snake({ funnel: undefined, sample: undefined })).steps[0].s).toMatch(/total was not kept/);
  });
  it('2b. a total is said only where one key tells it whole', () => {
    expect(gbifTotal(snake({ keys: [{ key: 2, name: 'x', kew: 'y', n: 3, from: 'download' }] }).occurrences)).toBeNull();
    // Round 371 (the reviewer's reply 81): a page that counts its records read and holds no total says so.
    expect(recordSteps(snake({ sample: undefined })).steps[0]).toEqual({ t: '2,000 published records of it with a position read', s: "GBIF. GBIF's total is not on this page" });
    expect(recordSteps(snake()).steps[0].s).toBe('GBIF');
  });
  it('3. the kept count, and a range not tested is not claimed', () => {
    expect(howWeKnow(snake(), 44)).toBe("42 wild spots in Kew's native range; the climate rests on the 17 placed to within 10\u00a0km. Cold from 44 years at one place.");
    expect(howWeKnow(snake({}, {}, false), 44)).toBe('42 spots; the climate rests on the 17 placed to within 10\u00a0km. Cold from 44 years at one place.');
    expect(recordSteps(snake({}, {}, false)).steps[1].s).not.toMatch(/native range/);
    expect(recordSteps(snake()).steps[1].s).toBe("Inside its native range (Kew's World Checklist), placed to within 10\u00a0km, and not noted as planted");
    expect(recordSteps(snake({}, {}, false)).steps[1].s).toBe('Placed to within 10\u00a0km, and not noted as planted');
  });
  it('4. the cold figure is one spot, corrected for height; the others are read across the cells', () => {
    const spot = { from: 1981, to: 2024, corrected: true };
    expect(flat(placeSteps('cold', snake(), { spot }))).toMatch(/One typical spot: Nord-Kivu.*close to the middle of the recorded places read here\. The page keeps this place while it still fits.*added \/ Every night there, 1981 to 2024 \| NASA POWER, a weather model, not a station, corrected for the spot's height/);
    expect(flat(placeSteps('rain', snake(), { spot }))).toMatch(/17 grid cells.*rain in an average year.*median.*CHELSA/);
    expect(flat(placeSteps('cold', snake(), { spot: null }))).toMatch(/average nightly low/);
  });
  it('4b. round 364: a cell with no height is counted, and why (the map of heights reads it as sea); all with one, nothing is said', () => {
    const ground = (elevationRange?: { cells: number }) => flat(placeSteps('ground', snake({}, { cells: 15, elevationRange }), { spot: null }));
    expect(ground({ cells: 14 })).toMatch(/14 of the 15 have a height on land; the map reads the other as sea$/);
    expect(ground({ cells: 12 })).toMatch(/12 of the 15 have a height on land; the map reads the other 3 as sea$/);
    for (const g of [ground({ cells: 15 }), ground()]) expect(g).toMatch(/The height of each, and their median \| ETOPO 2022, a map of heights$/);
  });
  it('4c. round 364: no sentence of the steps ends in a stop of its own, since the sheet adds one', () => {
    for (const s of [snake({ funnel: undefined, sample: undefined }), snake()]) for (const x of [...recordSteps(s).steps, ...placeSteps('ground', s, { spot: null })]) expect(x.s).not.toMatch(/\.$/);
  });
  it('5. no yearly lows: nothing is said of nights; records placed to 30 km say so', () => {
    expect(howWeKnow(snake(), null)).toBe("42 wild spots in Kew's native range; the climate rests on the 17 placed to within 10\u00a0km.");
    expect(howWeKnow(snake({}, { coarse: { km: 30 } }), null)).toMatch(/placed only to within 30\u00a0km/);
    const c = snake({ funnel: { read: 50, living: 0, introduced: 0, gardens: 0, defaults: 0, outside: 1, inRange: 49 } }, { coarse: { km: 30 } });
    expect(leftOut(c)!.map((x) => x.k)).toEqual(['outside', 'merged', 'close', 'unread']); // round 445: the closely placed ones apart
  });
});
