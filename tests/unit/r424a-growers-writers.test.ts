/**
 * Round 424 (the fourth outside reviews), growers' reports: what orders them, what earns "From their record", which counts
 * are drawn, and what a writer is told of their own.
 *
 * On 9b774beb: a report from memory that said "stood there 14 years" was filed with those that say nothing; three reports by
 * one grower were the card's three lines, none with a name; a wordless report stood before one with words; a sheet's last
 * watering and last repotting made a plant's report "From their record"; every tile was drawn, "Not recorded" and
 * "Recorded by one grower" among them; 6 °C was said as 6.0 °C. By its code, not run there, the file fails (./held, ./news, `orderReports`, `glanceLines` and
 * `plainDegrees` were not there).
 */
import { describe, it, expect } from 'vitest';
import { heldMonths } from '$lib/growers/held';
import { orderReports, sortItems } from '$lib/growers/sort';
import { glanceLines } from '$lib/growers/latest-rows';
import { fromRecord, fromSheet, logEarns } from '$lib/growers/from-record';
import { counts } from '$lib/growers/counts';
import { factsLine, plainDegrees } from '$lib/growers/card';
import { answered, keptOf, newsOf, seenOf, settledOf, waitingOf } from '$lib/growers/news';
import { SLIP, TOO_LITTLE } from '$lib/growers/slip';
import { checkReport, type Report } from '$lib/growers/report';
import type { Accession, PlantEvent } from '$lib/db/types';

const r = (o: Partial<Report> = {}): Report => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Dry from October.', ...o });
const card = (rid: string, who: string, o: Partial<Report> = {}, posted = '2026-12-20T10:00:00Z') => ({ rid, posted, updated: null, report: r(o), grower: { id: who, name: `Grower ${who}` } });
const rids = (xs: Array<{ rid: string }>) => xs.map((x) => x.rid);

describe('how long a report says its plant was held', () => {
  it('its age; else from when it was got; else how long it stood there; else not said', () => {
    expect(heldMonths(r({ status: { state: 'alive', ageMonths: 30 }, since: '2015-09', stoodMonths: 168 }))).toBe(30);
    expect(heldMonths(r({ since: '2015-09' }))).toBe(135);
    expect(heldMonths(r({ stoodMonths: 168 }))).toBe(168);
    expect(heldMonths(r())).toBeNull();
  });
  it('a loss is counted to its month, and not to the day of writing where the month is not said', () => {
    expect(heldMonths(r({ since: '2020-01', status: { state: 'lost', lostMonth: '2022-01' } }))).toBe(24);
    expect(heldMonths(r({ since: '2020-01', status: { state: 'lost' } }))).toBeNull();
  });
});

describe('the order', () => {
  it('how long it stood there counts as held', () => {
    expect(rids(sortItems([card('new', 'a', {}, '2026-12-25T10:00:00Z'), card('five', 'b', { status: { state: 'alive', ageMonths: 60 } }), card('stood', 'c', { stoodMonths: 168 })], 'record'))).toEqual(['stood', 'five', 'new']);
  });
  it('a report with no words stands behind those with some, a record still before memory', () => {
    const xs = [card('mute', 'a', { basis: 'record', words: undefined, stoodMonths: 300 }), card('said', 'b', { basis: 'record' }), card('water', 'c', { basis: 'record', words: undefined, waterWords: 'Weekly.' , stoodMonths: 12 }), card('mem', 'd', { stoodMonths: 400 })];
    expect(rids(sortItems(xs, 'record'))).toEqual(['water', 'said', 'mute', 'mem']);
  });
  it('each grower once before anyone twice, in the order from records first alone', () => {
    const xs = [card('a1', 'a', { stoodMonths: 90 }, '2026-12-25T10:00:00Z'), card('a2', 'a', { stoodMonths: 80 }, '2026-12-24T10:00:00Z'), card('a3', 'a', { stoodMonths: 70 }, '2026-12-23T10:00:00Z'), card('b1', 'b'), card('c1', 'c', { words: undefined })];
    expect(rids(orderReports(xs, 'record'))).toEqual(['a1', 'b1', 'c1', 'a2', 'a3']);
    expect(rids(orderReports(xs, 'newest')).slice(0, 3)).toEqual(['a1', 'a2', 'a3']);
  });
});

describe('the lines of the species page\'s card', () => {
  it('three growers, each named, before one grower\'s second', () => {
    const l = glanceLines([card('a1', 'a', { stoodMonths: 90 }), card('a2', 'a', { stoodMonths: 80 }), card('b1', 'b'), card('c1', 'c')]);
    expect(rids(l)).toEqual(['a1', 'b1', 'c1']);
    expect(l[0].what).toBe('7 years in a greenhouse, northern hemisphere · alive when written · from memory · by Grower a');
    expect(l.map((x) => x.what).join()).not.toContain('one grower');
  });
  it('the only report says it is one grower\'s account', () => {
    expect(glanceLines([card('a1', 'a', { since: '2015-09' })])[0].what).toBe("In a greenhouse, northern hemisphere · acquired Sep 2015 · alive when written · from memory · by Grower a, one grower's account");
    expect(glanceLines([])).toEqual([]);
  });
});

describe('"From their record" is not earned by a sheet\'s lines', () => {
  const ev = (d: string, t: string, note?: string): PlantEvent => ({ id: `${t}${d}`, acc: 'x', d, t, ...(note ? { note } : {}) }) as PlantEvent;
  // The notes as src/lib/import/commit.ts writes them.
  const sheet = [ev('2026-11-01', 'water', 'as given in the imported sheet'), ev('2026-03-02', 'repot', 'into 12 cm, terracotta, as given in the imported sheet'), ev('2026-10-01', 'water', 'as given when the plant was imported'), ev('2025-01-01', 'repot', 'as given in the imported sheet')];
  const plant = { id: 'x', acc: '1', taxonName: 'Aloe ferox', status: 'growing', acquired: '2015-05-02' } as Accession;
  const rec = (events: PlantEvent[]) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-12-26', species: { key: 'k1', name: 'Aloe ferox' }, plant, events, setting: 'greenhouse', hemisphere: 'north', photos: 0 });
  it('each note of the importer\'s is known, and a grower\'s own is not taken for one', () => {
    expect(sheet.every(fromSheet)).toBe(true);
    for (const note of [undefined, 'soaked', 'as given in the imported sheet, and soaked it again', 'as given when the plant was added']) expect(fromSheet({ note }), String(note)).toBe(false);
  });
  it('a plant whose log is the sheet\'s is reported from memory, with no counts', () => {
    expect(logEarns(sheet, '2026-12-26')).toBe(false);
    const x = rec(sheet);
    expect(x).toMatchObject({ basis: 'memory', entry: true });
    expect(x.evidence).toBeUndefined();
    expect(x.waterings).toBeUndefined();
  });
  it('two lines of the grower\'s own earn it, and the counts leave the sheet\'s out', () => {
    const x = rec([...sheet, ev('2026-12-01', 'water'), ev('2026-12-10', 'water')]);
    expect(checkReport(x).ok).toBe(true);
    expect(x.basis).toBe('record');
    expect(x.evidence).toMatchObject({ lines: 2, first: '2026-12', waterings: 2 });
    expect(x.evidence!.repots).toBeUndefined();
    expect(x.waterings).toMatchObject({ from: '2026-12' });
  });
});

describe('the counts drawn', () => {
  const of = (...xs: Array<[string, Partial<Report>]>) => counts(xs.map(([grower, o]) => ({ grower, report: r(o) }))).tiles.filter((t) => t.drawn).map((t) => t.name);
  it('are those two growers or more give', () => {
    expect(of(['a', { setting: 'greenhouse' }], ['b', { setting: 'windowsill' }], ['c', { setting: 'outdoors' }])).toEqual([]);
    expect(of(['a', {}], ['b', {}], ['c', { kind: 'loss', status: { state: 'lost' }, setting: 'windowsill' }])).toEqual(['Setting']);
    expect(of(['a', { stoodMonths: 24 }], ['b', { since: '2020-01' }], ['c', { setting: 'indoors' }])).toEqual(['Setting', 'Longest held']);
  });
  it('no part of a count is one grower\'s, and none of it is a lone day or cause (the reviewer\'s reply 127)', () => {
    const t = (...xs: Array<[string, Partial<Report>]>) => (k: string) => counts(xs.map(([grower, o]) => ({ grower, report: r(o) }))).tiles.find((x) => x.name === k)!;
    const lost = { kind: 'loss', status: { state: 'lost' } } as const;
    const four = t(['a', {}], ['b', {}], ['a', {}], ['c', { setting: 'windowsill' }]);
    expect(four('Setting')).toMatchObject({ value: 'in a greenhouse', leadBy: 2, under: [{ label: 'in a greenhouse', n: 3 }] });
    const l = t(['a', { ...lost, cause: 'rot', medium: { step: 'none' } }], ['b', { ...lost, cause: 'cold', medium: { step: 'none' } }], ['c', { medium: { step: 'all' } }], ['d', { medium: { step: 'all' } }]);
    expect(l('Lost')).toMatchObject({ value: 2, growers: 2, under: [] });
    expect(l('Medium')).toMatchObject({ lostApart: 2 }); // two growers' losses are said
    const g = t(['a', { subject: 'batch', germination: { sown: 10, up: 5, firstDay: 9 } }], ['b', { subject: 'batch', germination: { sown: 10, up: 5 } }]);
    expect(g('Germination').extra).toEqual({ up: 10, sown: 20, sowings: 2 });
  });
  it('one grower\'s two plants are one grower', () => {
    const cold = { cold: { cameThrough: { lowC: -3 } } };
    expect(of(['a', { ...cold, setting: 'lights' }], ['a', { ...cold, setting: 'lights' }], ['b', {}], ['c', { setting: 'indoors' }])).toEqual([]);
  });
});

describe('a temperature as the grower gave it', () => {
  const temp = (c: number) => `${c.toFixed(1)} °C`;
  it('6 is 6, and 5.5 is 5.5', () => {
    expect([6, 5.5, -10, 0].map(plainDegrees(temp))).toEqual(['6 °C', '5.5 °C', '-10 °C', '0 °C']);
    expect(factsLine(r({ cold: { cameThrough: { lowC: 6 }, floorC: 7.5 } }), temp)).toEqual(['winters down to 7.5 °C', 'came through 6 °C']);
  });
});

describe('a writer\'s news', () => {
  const m = (rid: string, state: string, reason: string | null = null, posted = '2026-12-20') => ({ rid, state, reason, posted, updated: null, report: { species: { name: 'Aloe ferox' } } });
  it('a report up, and one sent back for a line or a slip; the latest first', () => {
    // Round 431: up is news once; one sent back is kept in the record until it is dealt with.
    const mine = [m('a', 'live'), m('b', 'down', TOO_LITTLE, '2026-12-22'), m('c', 'down', SLIP, '2026-12-21')];
    expect([...keptOf(answered(mine, null)), ...newsOf(mine, {})]).toEqual([
      { rid: 'b', species: 'Aloe ferox', kind: 'line', href: '/growers/mine' },
      { rid: 'c', species: 'Aloe ferox', kind: 'slip', href: '/growers/mine' },
      { rid: 'a', species: 'Aloe ferox', kind: 'up', href: '/growers/report/a' }
    ]);
  });
  it('nothing of what was said, waits or was withdrawn; what came down is kept and not among these (round 431)', () => {
    expect(newsOf([m('a', 'live'), m('b', 'waiting'), m('c', 'withdrawn'), m('d', 'down', 'not about this plant')], { a: 'live' })).toEqual([]);
    expect(newsOf([m('a', 'live')], { a: 'down' })).toHaveLength(1); // corrected, and up again
  });
  it('what this collection knows to be with the editor, and what the server says of it since (Design\'s reply 30)', () => {
    const rec = { states: { a: 'waiting', b: 'held', c: 'live', d: 'waiting', e: 'waiting' }, names: { a: 'Aloe ferox' } };
    expect(waitingOf(rec)).toEqual([{ rid: 'a', species: 'Aloe ferox' }, { rid: 'b', species: null }, { rid: 'd', species: null }, { rid: 'e', species: null }]);
    expect(settledOf([m('a', 'live'), m('b', 'waiting'), m('d', 'withdrawn')], rec)).toEqual({ d: 'withdrawn', e: 'gone' }); // a is news, b waits still
    expect(waitingOf(null)).toEqual([]);
  });
  it('a record of another shape says nothing was said', () => {
    expect(seenOf(null)).toEqual({});
    expect(seenOf({ states: { a: 'live', b: 3 } })).toEqual({ a: 'live' });
  });
});

describe('the form as served', () => {
  const form = async (props: object) => (await import('svelte/server')).render((await import('$lib/growers/ReportForm.svelte')).default, { props: { species: { key: 'k1', name: 'Copiapoa cinerea' }, back: { href: '/', label: 'Back' }, ...props } as never }).body;
  it('asks how you grow it first on every plant; the habitat is a line under it, where there is one', async () => {
    const [a, b] = [await form({ hasClimate: true }), await form({ hasClimate: false })];
    for (const h of [a, b]) expect(h).toContain('How do you grow it, and what happened?');
    expect(a).toContain('id="r-words-habitat"');
    expect(b).not.toContain('would not suggest');
  });
  it('asks when it was got, and not how long it was held as well', async () => {
    const h = await form({});
    expect(h).toContain('id="r-stood"');
    expect(h).toContain('id="m-since"');
    expect(h).not.toContain('id="m-age"');
  });
});
