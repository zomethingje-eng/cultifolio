/**
 * Round 458: reports and guides are one thing, the guide, in format 6 (docs/REVIEW-ROUND-458.md).
 *
 * 1. Format 6's new fields are taken and checked (`winterWords`, `tips`, `plants`, `genusOthers`, a plant no longer theirs, a first
 *    flower counted from when it was got, "How has it gone?" in 300 characters); formats 1 to 5 still read, and hold none.
 * 2. Fault (a): a setting the grower changed carries none of the old space's cold floor, dry months or light.
 * 3. Fault (b): "kept dry December to February" beside a December watering says both, as planned: the months are set, not observed.
 * 4. Fault (c): the first flower of a plant that was bought is counted from when it was got, never as its age.
 * 5. Fault (d): "I no longer have it" is neither alive nor lost, on the card and in the counts.
 * 6. Words in any one box are needed, and one is enough; the server holds a post for an address in the winter or the tips.
 * 7. The card's rows stand in one order, an empty one left out; what came of the log is never set as the grower's words.
 * 8. The reviewer's reply 153: a loss is in the heading, counted over a list, and its last box asks what they would do
 *    differently; the genus is a number; a guide of both says "partly from their log".
 * 9. The reviewer's reply 155: "from their log" stands by what the log holds and not by what the grower only set; of several plants
 *    some of which died the heading says how many and the count of losses leaves them out; two counts that do not add up, and a
 *    genus beside a loss, are refused; "none logged in the other months".
 *
 * On 8e20cde1 (its growers' code put beside this file): all but 9 FAILED, and 9 cannot pass there, by reading (no `guideRows`) (format 6, `winterWords`, 'gone' and `gotMonths` refused; the greenhouse's 5 °C, dry months and 14 h
 * carried to a windowsill; "kept dry Dec Jan Feb" alone; "first flowered at 5 months" of a bought plant; no `guideRows`).
 */
import { describe, it, expect } from 'vitest';
import type { Accession, PlantEvent } from '$lib/db/types';
import { checkReport, type Report } from '$lib/growers/report';
import { fromRecord, type Chip } from '$lib/growers/from-record';
import * as card from '$lib/growers/card';
import { saysSomething } from '$lib/growers/says';
import { heldMonths } from '$lib/growers/held';
import { counts } from '$lib/growers/counts';
import { heldBy } from '$lib/server/growers';
import { ALLOWED } from '$lib/growers/report-lists';

let n = 0;
const ev = (d: string, t: PlantEvent['t'], o: Partial<PlantEvent> = {}): PlantEvent => ({ id: `e${++n}`, acc: 'p1', d, t, ...o }) as PlantEvent;
const species = { key: 'k1', name: 'Copiapoa cinerea' };
const r = (o: Partial<Report> = {}): Report => ({ format: 6, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species, written: '2026-12-31', setting: 'windowsill', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', ...o });
const t = (c: number) => `${c} °C`;
const plant = { id: 'p1', acc: '1', taxonName: species.name, status: 'growing', acquired: '2024-01-10', sourceForm: 'plant', price: '12' } as unknown as Accession;
const greenhouse = { type: 'greenhouse' as const, indoor: false, floorC: 5, lightHours: 14, ppfd: null, dryMonths: [12, 1, 2] };
const rec = (o: Partial<Parameters<typeof fromRecord>[0]> = {}) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-12-31', species, plant, events: [ev('2024-06-10', 'flower'), ev('2025-12-14', 'water'), ev('2026-06-01', 'water')], space: greenhouse, hemisphere: 'north', ...o });

describe('r458a: a guide, format 6', () => {
  it('1: the new fields are taken, checked, and of no older format', () => {
    const g = r({ words: 'It took its time.', winterWords: 'Bone dry at 5 degrees.', tips: 'Wait for the pot to feel light.', plants: 4, genusOthers: 4, flowered: { gotMonths: 5 } });
    expect(checkReport(g)).toMatchObject({ ok: true });
    for (const k of ['winterWords', 'tips', 'plants', 'genusOthers'] as const) {
      expect(ALLOWED).toContain(k);
      expect(checkReport({ ...r({ format: 5 }), [k]: g[k] }), k).toMatchObject({ ok: false, field: k });
    }
    expect(checkReport(r({ winterWords: 'x'.repeat(201) }))).toMatchObject({ ok: false, field: 'winterWords' });
    expect(checkReport(r({ tips: 'x'.repeat(500) })).ok).toBe(true);
    expect(checkReport(r({ tips: 'x'.repeat(501) }))).toMatchObject({ ok: false, field: 'tips' });
    expect(checkReport(r({ words: 'x'.repeat(301) }))).toMatchObject({ ok: false, field: 'words' });
    expect(checkReport(r({ wrong: 'x'.repeat(1500) })).ok).toBe(true);
    for (const plants of [0, 1.5, -2]) expect(checkReport(r({ plants }))).toMatchObject({ ok: false, field: 'plants' });
    expect(checkReport({ ...r(), genusOthers: 0 })).toMatchObject({ ok: false, field: 'genusOthers' });
    expect(checkReport(r({ format: 5, status: { state: 'gone' } }))).toMatchObject({ ok: false, field: 'status' });
    expect(checkReport(r({ format: 5, flowered: { gotMonths: 5 } }))).toMatchObject({ ok: false, field: 'flowered' });
    expect(checkReport(r({ flowered: { gotMonths: 5, ageMonths: 5 } }))).toMatchObject({ ok: false, field: 'flowered' });
    for (const format of [1, 2, 3, 4, 5] as const) expect(checkReport(r({ format, words: 'x'.repeat(1500) })).ok, `format ${format}`).toBe(true);
  });

  it("2: a changed setting carries nothing of the old space's", () => {
    const at = rec({ setting: 'greenhouse' });
    expect(at).toMatchObject({ light: { hours: 14 }, dryMonths: [1, 2, 12], cold: { floorC: 5 } });
    const moved = rec({ setting: 'windowsill' });
    for (const k of ['light', 'dryMonths', 'cold'] as const) expect(moved[k], k).toBeUndefined();
    // The plant's own dry months are its own wherever it stands.
    expect(rec({ setting: 'windowsill', plant: { ...plant, restMonths: [1] } as Accession }).dryMonths).toEqual([1]);
  });

  it('3: dry months beside a watering in one of them', () => {
    expect(card.dryWords(rec({ setting: 'greenhouse' }))).toBe('planned dry December to February; watered once in December');
    expect(card.dryWords(rec({ setting: 'greenhouse', events: [ev('2025-12-14', 'water'), ev('2026-01-02', 'water'), ev('2026-01-20', 'water')] }))).toBe('planned dry December to February; watered 3 times in December to January');
    expect(card.dryWords(rec({ setting: 'greenhouse', events: [ev('2026-05-14', 'water'), ev('2026-06-02', 'water')] }))).toBe('planned dry December to February');
  });

  it('4: a first flower is an age only where the day of sowing is known', () => {
    const bought = rec();
    expect(bought.flowered).toMatchObject({ gotMonths: 5 });
    expect(bought.flowered!.ageMonths).toBeUndefined();
    expect(card.flowerFacts(bought)[0]).toBe('first flowered 5 months after they got it');
    expect(card.flowerFacts(r({ flowered: { months: [5, 6], years: 1 } }))).toEqual(['flowered in May and June, in 1 year']);
    expect(card.flowerFacts(r({ flowered: { months: [4, 5, 6], years: 2 } }))).toEqual(['flowered in April, May and June, in 2 years']);
    expect(card.flowerFacts(r({ flowered: { months: [3] } }))).toEqual(['flowered in March']);
    const sown = rec({ sownOn: '2020-06-10' });
    expect(sown.flowered).toMatchObject({ ageMonths: 48 });
    expect(card.flowerFacts(sown)[0]).toBe('first flowered at 4 years');
  });

  it('5: no longer theirs is neither alive nor lost', () => {
    const gone = rec({ gone: { on: '2026-07-01' } });
    expect(gone.status).toEqual({ state: 'gone', ageMonths: 29 });
    expect(rec({ gone: { on: null } }).status).toEqual({ state: 'gone' });
    expect(heldMonths(rec({ gone: { on: null } }))).toBeNull();
    expect(checkReport({ ...gone, words: 'Sold.' }).ok).toBe(true);
    expect(card.stateChip(gone)).toBe('They no longer have it');
    expect(card.stateChip(r({ kind: 'loss', status: { state: 'lost', ageMonths: 24 } }))).toBe('It died after 2 years');
    const med = { medium: { step: 'all' as const } };
    const c = counts([{ grower: 'a', report: r(med) }, { grower: 'b', report: r(med) }, { grower: 'c', report: r({ ...med, status: { state: 'gone' } }) }]);
    expect(c.tiles.find((x) => x.name === 'Medium')).toMatchObject({ holding: 2, of: 2, lostApart: 0 });
    expect(c.tiles.find((x) => x.name === 'Lost')?.drawn ?? false).toBe(false);
  });

  it('6: words in any one box, and the server reads every one', () => {
    for (const k of ['words', 'lightWords', 'waterWords', 'winterWords', 'wrong', 'tips'] as const) expect(saysSomething(r({ [k]: 'x' })), k).toBe(true);
    expect(saysSomething(r({ stoodMonths: 12 }))).toBe(false);
    expect(saysSomething(r({ kind: 'loss', status: { state: 'lost' }, cause: 'rot' }))).toBe(false);
    for (const k of ['words', 'winterWords', 'tips'] as const) expect(heldBy(r({ [k]: 'Ask me on 555-010-2030.' })), k).toBeTruthy();
    expect(heldBy(r({ tips: 'Go slow.' }))).toBeNull();
  });

  it('7: the rows, their order, and whose words they are', () => {
    const g = r({ basis: 'record', evidence: { lines: 9, first: '2024-01', last: '2026-12' }, words: 'Slow.', lightWords: 'South window.', waterWords: 'Weekly.', winterWords: 'Dry.', wrong: 'Rot.', tips: 'Wait.', medium: { step: 'all' }, fed: { lastYear: 2 }, flowered: { gotMonths: 5 }, waterings: { byMonth: [0, 0, 0, 4, 2, 2, 1, 1, 1, 0, 0, 0], from: '2024-04', to: '2026-09' } });
    const rows = card.guideRows(g, t);
    expect(rows.map((x) => x.label)).toEqual(['Light', 'Water', 'Winter', 'Mix and pot', 'Feeding', 'Flowering', 'What went wrong', 'Tips']);
    expect(rows[1]).toMatchObject({ text: 'Weekly.', log: ['11 waterings, all between April and September'] });
    expect(card.logSaid(rows[1])).toBe('11 waterings, all between April and September, from their log');
    expect(card.guideRows(r({ words: 'Slow.', waterWords: 'Weekly.' }), t).map((x) => x.label)).toEqual(['Water']);
    expect(card.wordParts(g)).toEqual([{ ask: null, text: 'Slow.' }]);
    expect(card.cardTitle(r({ stoodMonths: 108 }))).toEqual({ name: species.name, rest: '9 years on a windowsill' });
  });

  it("8: a loss is seen first, and the genus is a number", () => {
    const lost = (o: Partial<Report> = {}, ageMonths?: number) => r({ kind: 'loss', status: { state: 'lost', ...(ageMonths != null ? { ageMonths } : {}) }, ...o });
    const rest = (x: Report) => card.cardTitle(x).rest;
    expect(rest(lost({ stoodMonths: 24 }))).toBe('died after 2 years on a windowsill');
    // Held and stood are joined only where they are one time (round 406).
    expect(rest(lost({}, 24))).toBe('died after 2 years, on a windowsill');
    expect(rest(lost({ stoodMonths: 24 }, 36))).toBe('died after 3 years, 2 years on a windowsill');
    expect(rest(lost())).toBe('died, on a windowsill');
    expect(rest(r({ status: { state: 'gone' } }))).toBe('on a windowsill');
    expect(card.guideRows(lost({ tips: 'Less water.' }), t).map((x) => x.label)).toEqual(['What they would do differently']);
    const said = (rs: Report[]) => card.guidesCounted(rs.length, card.lostAmong(rs));
    expect(said([r(), r(), r(), r(), r(), lost()])).toBe("6 growers' guides, 1 of a plant that died");
    expect(said([lost(), lost(), r({ status: { state: 'gone' } })])).toBe("3 growers' guides, 2 of plants that died");
    expect(said([r()])).toBe("1 grower's guide");
    expect(card.guidesCounted(60, null)).toBe("60 growers' guides");
    expect(card.genusWords(r({ genusOthers: 4 }))).toBe('Written about Copiapoa cinerea. The grower says they grow 4 other species of Copiapoa the same way.');
    const logged = { basis: 'record' as const, fed: { lastYear: 2 } };
    expect(card.basisChip(r({ ...logged, words: 'Slow.', tips: 'Wait.' }))).toBe('From their log');
    expect(card.basisChip(r({ ...logged, waterWords: 'Weekly.' }))).toBe('Partly from their log');
    expect(card.basisChip(r({ waterWords: 'Weekly.' }))).toBe('From memory');
    expect(card.dryWords(r({ dryMonths: [12, 1, 2] }))).toBe('kept dry December to February');
  });

  it('9: what is only set is not said to be from the log; some dead is not a loss', () => {
    const g = { ...rec({ setting: 'greenhouse' }), waterings: { byMonth: [0, 0, 0, 2, 2, 2, 1, 1, 1, 0, 0, 0], from: '2025-04', to: '2026-09' } } as Report;
    const row = (k: string) => card.logSaid(card.guideRows(g, t).find((x) => x.k === k)!);
    expect(row('water')).toBe('9 waterings, all between April and September, from their log · planned dry December to February');
    expect(row('winter')).toBe('The space is set as no colder than 5 °C');
    const night = card.guideRows({ ...g, cold: { floorC: 5, cameThrough: { lowC: 2 } } }, t).find((x) => x.k === 'winter')!;
    expect(card.logSaid(night)).toBe('Came through 2 °C, from their log · the space is set as no colder than 5 °C');
    expect(row('light')).not.toContain('log');
    const part = card.wateringsWords(r({ basis: 'record', waterings: { byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1], from: '2026-11', to: '2026-12' } }));
    expect(part).toContain('; none logged in the other months');
    const some = r({ plants: 5, count: { alive: 3, lost: 2, of: 5 }, stoodMonths: 108, words: 'x' });
    expect(checkReport(some).ok).toBe(true);
    expect(card.shareTitle(some)).toBe('Copiapoa cinerea, 9 years on a windowsill, 2 of 5 plants died');
    expect(card.stateChip(some)).toBe('3 of 5 alive when written');
    expect(card.stateChip(r({ plants: 5, count: { alive: 5, of: 5 } }))).toBe('All 5 alive when written');
    const dead = r({ kind: 'loss', status: { state: 'lost' }, plants: 5, words: 'x' });
    expect(card.stateTag(dead)).toBe('They died');
    const half = r({ kind: 'loss', subject: 'batch', status: { state: 'lost' }, count: { lost: 4, of: 10 } }), whole = { ...half, count: { lost: 10, of: 10 } };
    expect(card.lostAmong([some, dead, half, whole])).toEqual({ plants: 1, batches: 1 });
    for (const bad of [{ ...some, count: { alive: 3, lost: 1, of: 5 } }, { ...some, count: { alive: 6, of: 6 } }, { ...dead, count: { alive: 3, lost: 2, of: 5 } }]) expect(checkReport(bad)).toMatchObject({ ok: false, field: 'count' });
    expect(checkReport({ ...dead, genusOthers: 4 })).toMatchObject({ ok: false, field: 'genusOthers' });
  });

  it('what is not put in from the log is not in the guide, and a guide of none of it is from memory', () => {
    const all: Chip[] = ['raised', 'since', 'light', 'watered', 'dryMonths', 'floor', 'coldest', 'flowered', 'evidence', 'fed', 'size'];
    const none = rec({ setting: 'greenhouse', leaveOut: new Set(all) });
    expect(none.basis).toBe('memory');
    for (const k of ['raised', 'since', 'light', 'waterings', 'dryMonths', 'cold', 'flowered', 'evidence', 'entry'] as const) expect(none[k], k).toBeUndefined();
    const one = rec({ setting: 'greenhouse', leaveOut: new Set(all.filter((c) => c !== 'watered')) });
    expect(one).toMatchObject({ basis: 'record', waterings: { from: '2025-12' } });
    expect(checkReport({ ...one, words: 'x' }).ok).toBe(true);
  });
});
