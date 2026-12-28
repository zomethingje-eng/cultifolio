/**
 * Round 411: what a grower's report asks, holds and is read by, settled before the first is posted.
 *
 * 1. A setting that moves with the seasons, format 5's; its title, its sun, its question, half a match with a reader.
 * 2. The water and the light in the grower's own words: on the allow-list, checked for length, shown under what was asked,
 *    and read for an address as the other words are.
 * 3. The closed fold's one line, of what the report holds.
 * 4. "From their record" only where the log has lines on two days, the acquisition not counted.
 * 7. From records first, then the longest held, then the newest.
 * 8. No middle; each coldest night on its own.
 * 10. The card's lines on a species page.
 * 12. Two reasons more, in one list.
 *
 * On 92d3cb2f: "seasons", waterWords, lightWords and entry were refused; an acquired date alone gave "From their record: log
 * of May 2015"; Watered said a middle; there was no near.ts, no down-reasons.ts, no `record` order. FAILED.
 */
import { describe, it, expect } from 'vitest';
import { checkReport, type Report } from '$lib/growers/report';
import { fromRecord, logEarns, heldItems, heldLine } from '$lib/growers/from-record';
import { cardTitle, factsLine, ownWords, reportText, evidenceLine, wordParts } from '$lib/growers/card';
import { nearness } from '$lib/growers/near';
import { sortItems, sortOf, REPORT_SORTS } from '$lib/growers/sort';
import { counts, agesRange } from '$lib/growers/counts';
import { glanceLine } from '$lib/growers/latest-rows';
import { stoodQuestion } from '$lib/growers/stood';
import { DOWN_REASONS } from '$lib/growers/down-reasons';
import { DOWN_REASONS as SERVER } from '$lib/server/growers-do';
import type { Accession, PlantEvent } from '$lib/db/types';

const r = (o: Partial<Report> = {}): Report => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'seasons', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Out from May.', ...o });
const ev = (d: string, t: string): PlantEvent => ({ id: `${t}${d}`, acc: 'x', d, t }) as PlantEvent;
const plant = { id: 'x', acc: '1', taxonName: 'Aloe ferox', status: 'growing', acquired: '2015-05-02', medStep: 'most', medPot: '12 cm' } as Accession;
const rec = (events: PlantEvent[], o = {}) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-12-26', species: { key: 'k1', name: 'Aloe ferox' }, plant, events, space: { type: 'greenhouse', indoor: false, floorC: 5, lightHours: null, ppfd: null, dryMonths: null }, setting: 'greenhouse', hemisphere: 'north', photos: 0, ...o });
const t = (c: number) => `${c} °C`;

describe('1: indoors in winter, outside in summer', () => {
  it('is a setting of format 5, and of none before', () => {
    expect(checkReport(r()).ok).toBe(true);
    expect(checkReport(r({ format: 4 }))).toMatchObject({ ok: false, field: 'setting' });
  });
  it('is said as a routine, with its sun said as the summer\'s', () => {
    expect(cardTitle(r({ since: '2015-09' })).rest).toBe('acquired Sep 2015 · indoors in winter, outside in summer');
    expect(cardTitle(r({ stoodMonths: 168 })).rest).toBe('14 years indoors in winter, outside in summer');
    const s = r({ sun: { kind: 'full' } });
    expect(checkReport(s).ok).toBe(true);
    expect(factsLine(s, t)).toContain('full sun in summer');
    expect(stoodQuestion({ stoodMonths: 60, since: '2024-01', heldMonths: null, until: '2026-12-26', batch: null, seasons: true })).toContain('it was grown so for 5 years');
  });
  it('is half a match with a reader indoors or outside, under a setting on the same side', () => {
    const mine = (setting: string) => ({ setting, hemisphere: null });
    expect(nearness(r(), mine('windowsill'))).toEqual({ points: 0.5, why: ['indoors too, in winter'] });
    expect(nearness(r(), mine('outdoors'))).toEqual({ points: 0.5, why: ['outside too, in summer'] });
    expect(nearness(r({ setting: 'indoors' }), mine('windowsill')).points).toBe(1);
    expect(nearness(r({ setting: 'greenhouse' }), mine('windowsill')).points).toBe(0);
    expect(nearness(r(), { setting: null, hemisphere: null })).toEqual({ points: 0, why: [] });
  });
});

describe('2 and 5: the water and the light in words, and the question asked', () => {
  const w = r({ waterWords: 'Weekly in summer, never in winter.', lightWords: 'A south window.' });
  it('are format 5\'s, each 200 characters at most, and one is a report by itself', () => {
    expect(checkReport(w).ok).toBe(true);
    expect(checkReport({ ...w, format: 4, setting: 'indoors' })).toMatchObject({ ok: false, field: 'waterWords' });
    expect(checkReport(r({ lightWords: 'x'.repeat(201) }))).toMatchObject({ ok: false, field: 'lightWords' });
  });
  it('stand on the card and in a copy under what was asked', () => {
    expect(ownWords(w)).toEqual([{ ask: 'How often they water it, in summer and in winter', text: 'Weekly in summer, never in winter.' }, { ask: 'Where its light comes from', text: 'A south window.' }]);
    expect(reportText(w, { name: 'Ana', posted: '2026-12-26T10:00:00Z', url: 'https://x', temp: t })).toContain('Where its light comes from:\nA south window.');
  });
  it('the words stand under the question the form asked', () => {
    expect(wordParts(r({ asked: 'how' }))[0].ask).toBe('How they grow it, and what happened');
    expect(checkReport(r({ asked: 'how', words: undefined, wrong: 'Rot.' } as Partial<Report>)).ok).toBe(false);
  });
});

describe('4: "From their record" is earned', () => {
  it('by lines on two days, the acquisition not one of them', () => {
    expect(logEarns([], '2026-12-26')).toBe(false);
    expect(logEarns([ev('2015-05-02', 'acquire'), ev('2026-01-02', 'water')], '2026-12-26')).toBe(false);
    expect(logEarns([ev('2026-01-02', 'water'), ev('2026-01-02', 'repot')], '2026-12-26')).toBe(false);
    expect(logEarns([ev('2026-01-02', 'water'), ev('2026-02-02', 'water')], '2026-12-26')).toBe(true);
    expect(logEarns([ev('2026-01-02', 'water'), ev('2027-02-02', 'water')], '2026-12-26')).toBe(false); // after the day written
  });
  it('with less it is from memory, and the month is said as the entry\'s own', () => {
    const x = rec([ev('2015-05-02', 'acquire'), ev('2026-01-02', 'water')]);
    expect(checkReport(x).ok).toBe(true);
    expect(x).toMatchObject({ basis: 'memory', entry: true, since: '2015-05' });
    for (const k of ['evidence', 'waterings', 'fed', 'size'] as const) expect(x[k], k).toBeUndefined();
    expect(x.status.ageMonths).toBeUndefined();
    expect(factsLine(x, t)).toContain('acquired May 2015, by their own record');
    expect(evidenceLine(x)).toBeNull();
  });
  it('with a log, what it holds leads and its span follows; the acquisition is no line of it', () => {
    const x = rec([ev('2015-05-02', 'acquire'), ev('2024-01-02', 'repot'), ev('2026-01-02', 'water'), ev('2026-02-02', 'water')]);
    expect(checkReport(x).ok).toBe(true);
    expect(x.evidence).toMatchObject({ lines: 3, first: '2024-01' });
    expect(evidenceLine(x)).toBe('2 waterings · 1 repot · log from Jan 2024 to Feb 2026');
    expect(evidenceLine(rec([ev('2025-01-02', 'note'), ev('2026-01-02', 'note')]))).toBe('2 dated lines · log from Jan 2025 to Jan 2026');
  });
  it('a format 5 report from the record with one line in its log is refused', () => {
    const x = rec([ev('2026-01-02', 'water'), ev('2026-02-02', 'water')]);
    expect(checkReport({ ...x, evidence: { ...x.evidence!, lines: 1, last: x.evidence!.first } })).toMatchObject({ ok: false, field: 'evidence' });
  });
});

describe('3: the closed fold\'s line', () => {
  it('says the month, the pot and the counts, and how many more', () => {
    const w = Array.from({ length: 78 }, (_, i) => ev(`2025-0${1 + (i % 9)}-${String(1 + (i % 28)).padStart(2, '0')}`, 'water')).map((e, i) => ({ ...e, id: `w${i}` }));
    const items = heldItems(rec(w, { leaveOut: new Set(['floor']) }), t);
    expect(items.slice(0, 3)).toEqual(['acquired May 2015', '12 cm pot', '78 waterings']);
    expect(heldLine(items.slice(0, 3))).toBe('From your record: acquired May 2015, 12 cm pot, 78 waterings.');
    expect(heldLine(['a', 'b', 'c', 'd', 'e', 'f'])).toBe('From your record: a, b, c, d, and 2 more.');
    expect(heldLine([])).toBeNull();
  });
});

describe('7: from records first', () => {
  const x = (rid: string, posted: string, report: object) => ({ rid, posted, updated: null, report });
  const list = [x('new', '2026-12-05', r()), x('mem', '2026-12-01', r({ status: { state: 'alive', ageMonths: 300 } })), x('short', '2026-12-04', { basis: 'record', status: { ageMonths: 12 } }), x('long', '2026-12-02', { basis: 'record', status: { ageMonths: 90 } }), x('unsaid', '2026-12-03', { basis: 'record', status: {} })];
  it('then the longest held, then the newest; how long not said stands after', () => {
    expect(sortItems(list, 'record').map((c) => c.rid)).toEqual(['long', 'short', 'unsaid', 'mem', 'new']);
  });
  it('is a choice on the list of reports alone', () => {
    expect(sortOf('record')).toBe('newest'); // guides, a genus page
    expect(sortOf('record', 'newest', REPORT_SORTS)).toBe('record');
  });
});

describe('8: counts without a middle', () => {
  const night = (lowC: number, setting: Report['setting'], cover?: string) => r({ setting, cold: { cameThrough: { lowC, ...(cover ? { cover } : {}) } } });
  const c = counts([{ grower: 'a', rid: 'r1', report: night(-2, 'greenhouse') }, { grower: 'b', rid: 'r2', report: night(-7, 'outdoors', 'fleece') }, { grower: 'c', rid: 'r3', report: r() }]);
  it('each coldest night with its setting and what covered it, the lowest first', () => {
    const tile = c.tiles.find((x) => x.name === 'Coldest nights come through')!;
    expect(tile.value).toBeNull();
    expect(tile.nights).toEqual([{ c: -7, detail: 'outdoors, covered by: fleece, from memory', rid: 'r2' }, { c: -2, detail: 'in a greenhouse, from memory', rid: 'r1' }]);
    expect(checkReport(night(-7, 'outdoors', 'fleece')).ok).toBe(true);
    expect(checkReport({ ...night(-7, 'outdoors', 'fleece'), format: 4 })).toMatchObject({ ok: false, field: 'cold' });
  });
  it('ages as the least and the most', () => {
    expect(agesRange([36, 96])).toBe('3 to 8 years');
    expect(agesRange([8, 24])).toBe('8 months to 2 years');
    expect(agesRange([24, 24])).toBe('2 years');
  });
});

describe('10: a report as one line of the species page\'s card', () => {
  it('its setting, how long, alive or lost, from what, by whom (round 424), and its opening words', () => {
    const grower = { name: 'Ana' };
    expect(glanceLine({ rid: 'a', grower, report: r({ stoodMonths: 168, words: 'Dry from October.\nMore.' }) })).toEqual({ rid: 'a', what: '14 years indoors in winter, outside in summer, northern hemisphere · alive when written · from memory · by Ana', opening: 'Dry from October.' });
    expect(glanceLine({ rid: 'b', grower, report: r({ basis: 'record', setting: 'greenhouse', status: { state: 'alive', ageMonths: 60 }, words: undefined }) })).toMatchObject({ what: 'In a greenhouse, northern hemisphere · held 5 years · alive when written · from their record · by Ana', opening: null });
    expect(glanceLine({ rid: 'c', grower, report: r({ kind: 'loss', setting: 'outdoors', status: { state: 'lost', lostMonth: '2026-01' } }) }).what.toLowerCase()).toContain('lost');
  });
});

describe('12: why the editor may take a report down', () => {
  it('one list, with harm and too little to use', () => {
    expect(SERVER).toBe(DOWN_REASONS);
    expect(DOWN_REASONS).toContain('it could hurt a person or an animal');
    expect(DOWN_REASONS).toContain('it says too little to use, such as nothing of what you do or what happened');
  });
});
