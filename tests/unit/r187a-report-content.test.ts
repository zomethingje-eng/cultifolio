/**
 * Round 187 (the review hand-off's 65, decision 9; docs/REVIEW-ROUND-187.md): what a grower's report carries, format 3.
 *
 * 1. A batch's germination from its own record (sown, up, the days to the first and the last, how treated, bottom heat,
 *    covered), on the card as "23 of 40 up · first at day 14, last at day 25 · …" (65.1).
 * 2. The waterings counted by month of the year over the whole record, with its span, in place of the middle of the
 *    last six gaps; the dry months their own field, posted without waterings; `watered` refused in format 3 and still
 *    read in 1 and 2 (65.8).
 * 3. The months it flowered and the years, feeds in the last year, one measure then and now, the month of a loss; the
 *    cultivar or field number only when ticked (65.10).
 * 4. The grower's zone or class in any setting from format 3; the water, a mount (never with a medium), the sun outdoors
 *    and under glass only; two causes more (65.2, 65.10, 65.23).
 * 5. The tiles: no tie and no one report's value headlined; Watered and Medium of living plants, the lost apart; the
 *    coldest the lowest of N with its setting and its report; records and memory counted under each; Germination and
 *    First flowered (65.1, 65.9).
 *
 * On 91563a7 + e231f7e: FAILED (format 2: no germination, waterings, dryMonths, fed, size, form, water, mounted, sun or
 * lostMonth; a climate refused on a windowsill; the tiles headlined ties and counted the lost in Watered).
 */
import { describe, it, expect } from 'vitest';
import type { Accession, PlantEvent, Sowing } from '$lib/db/types';
import { fromRecord, FORM_OPT_IN } from '$lib/growers/from-record';
import { checkReport, CAUSES, REPORT_FORMAT, type Report } from '$lib/growers/report';
import { germinationWords, wateringsWords } from '$lib/growers/card';
import { factsLine } from './helpers/guide-facts';
import { counts } from '$lib/growers/counts';

let n = 0;
const ev = (acc: string, d: string, t: PlantEvent['t'], o: Partial<PlantEvent> = {}): PlantEvent => ({ id: `e${++n}`, acc, d, t, ...o }) as PlantEvent;
const sp = { key: 'k339841', name: 'Astrophytum asterias' };
const batch = { id: 'b1', taxonName: sp.name, method: 'seed', sown: '2026-09-01', count: 40, status: 'active', treatment: 'soaked a night', bottomHeatC: 0, covered: true } as Sowing;
const plant = { id: 'p1', acc: '2026-0001', taxonName: sp.name, status: 'growing', acquired: '2022-04-10', cultivar: 'Super Kabuto', fieldNumber: 'SB 829', restMonths: [12, 1, 2] } as Accession;
const temp = (c: number) => `${c} °C`;

describe('r187a: what a report carries', () => {
  it("1: a batch's germination from its record, and on the card", () => {
    const events = [ev('b1', '2026-09-15', 'germinate', { n: 17 }), ev('b1', '2026-09-26', 'germinate', { n: 23 })];
    const r = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-01', species: sp, batch: { ...batch, germinated: 23, lost: 2 }, events, setting: 'windowsill', hemisphere: 'north' });
    expect(REPORT_FORMAT).toBe(6); // round 458
    expect(r.germination).toEqual({ sown: 40, up: 23, firstDay: 14, lastDay: 25, treatment: 'soaked a night', bottomHeat: false, covered: true });
    expect(r.count).toEqual({ alive: 21 });
    expect(checkReport(r).ok).toBe(true);
    expect(germinationWords(r)).toBe('23 of 40 up · first at day 14, last at day 25 · soaked a night · no bottom heat · covered');
    expect(factsLine(r, temp)).toContain('23 of 40 up · first at day 14, last at day 25 · soaked a night · no bottom heat · covered');
    expect(checkReport({ ...r, subject: 'plant' })).toMatchObject({ ok: false, field: 'germination' });
    expect(checkReport({ ...r, germination: { sown: 4, up: 9 } })).toMatchObject({ ok: false, field: 'germination' });
  });

  it('2: waterings by month over the whole record; dry months on their own', () => {
    const events = ['2023-06-02', '2024-06-20', '2024-07-01', '2025-01-15', '2026-06-03'].map((d) => ev('p1', d, 'water'));
    const r = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-01', species: sp, plant, events, setting: 'greenhouse', hemisphere: 'north' });
    expect(r.waterings).toEqual({ byMonth: [1, 0, 0, 0, 0, 3, 1, 0, 0, 0, 0, 0], from: '2023-06', to: '2026-06' });
    expect('watered' in r).toBe(false);
    expect(r.dryMonths).toEqual([1, 2, 12]);
    expect(wateringsWords(r)).toMatch(/^waterings by month, Jun 2023 to Jun 2026: Jan 1, Feb 0/);
    // Dry months posted with no watering logged (65.8: they were posted only inside the watering figure).
    const dryOnly = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-01', species: sp, plant, events: [], setting: 'greenhouse', hemisphere: 'north' });
    expect(dryOnly.dryMonths).toEqual([1, 2, 12]);
    expect(checkReport(dryOnly).ok).toBe(true);
    expect(checkReport({ ...r, watered: { medianDays: 7, gaps: 4 } })).toMatchObject({ ok: false, field: 'watered' });
    const { waterings: _w, dryMonths: _d, ...two } = r;
    expect(checkReport({ ...two, format: 2, watered: { medianDays: 7, gaps: 4 } }).ok).toBe(true); // a format 2 report is still read
    expect(checkReport({ ...r, basis: 'memory', evidence: undefined })).toMatchObject({ ok: false });
  });

  it('3: flowering months, feeds, a size, the month of a loss; the form only when ticked', () => {
    const events = [ev('p1', '2024-03-02', 'flower'), ev('p1', '2025-03-20', 'flower'), ev('p1', '2025-04-02', 'flower'), ev('p1', '2026-02-01', 'feed'), ev('p1', '2026-05-01', 'feed'), ev('p1', '2025-01-01', 'feed'),
      ev('p1', '2023-03-01', 'measure', { measures: { diam: 12 } }), ev('p1', '2026-10-01', 'measure', { measures: { diam: 48 } })];
    const base = { kind: 'growing' as const, draft: 'dbppppppppp', written: '2026-11-01', species: sp, plant, events, setting: 'greenhouse' as const, hemisphere: 'north' as const };
    const r = fromRecord(base);
    expect(r.flowered).toEqual({ gotMonths: 22, months: [3, 4], years: 2 }); // round 458: the day it was sown is not in this log, so from when it was got
    expect(r.fed).toEqual({ lastYear: 2 });
    expect(r.size).toEqual({ metric: 'diam', first: 12, firstOn: '2023-03', last: 48, lastOn: '2026-10' });
    expect('form' in r).toBe(false); // out until ticked
    expect(FORM_OPT_IN.has('form')).toBe(true);
    const ticked = fromRecord({ ...base, optIn: new Set(['form']) });
    expect(ticked.form).toEqual({ cultivar: 'Super Kabuto', field: 'SB 829' });
    expect(checkReport(ticked).ok).toBe(true);
    const f = factsLine(ticked, temp);
    expect(f).toEqual(expect.arrayContaining(["'Super Kabuto'", 'field number SB 829', 'fed twice in the year before this was written', 'flowered in March and April, in 2 years', 'diameter 12 mm (Mar 2023) to 48 mm (Oct 2026)']));
    const lost = fromRecord({ ...base, kind: 'loss', lostOn: '2026-10-20' });
    expect(lost.status).toMatchObject({ state: 'lost', lostMonth: '2026-10' });
    expect(checkReport(lost).ok).toBe(true);
    expect(checkReport({ ...r, status: { state: 'alive', lostMonth: '2026-10' } })).toMatchObject({ ok: false, field: 'status' });
  });

  it("4: the grower's zone in any setting; water, a mount, the sun; two causes more", () => {
    const r = fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-01', species: sp, plant, events: [], setting: 'windowsill', hemisphere: 'north', climate: { usda: '6b' } });
    expect(r.climate).toEqual({ usda: '6b' });
    expect(checkReport(r).ok).toBe(true);
    expect(checkReport({ ...r, format: 2, dryMonths: undefined } as unknown as Report)).toMatchObject({ ok: false, field: 'climate' }); // as before round 187
    expect(checkReport({ ...r, water: 'rain', mounted: true }).ok).toBe(true);
    expect(checkReport({ ...r, water: 'river' })).toMatchObject({ ok: false, field: 'water' });
    expect(checkReport({ ...r, mounted: true, medium: { step: 'all' } })).toMatchObject({ ok: false, field: 'mounted' });
    expect(checkReport({ ...r, sun: { kind: 'full' } })).toMatchObject({ ok: false, field: 'sun' }); // a windowsill has no sun field
    expect(checkReport({ ...r, setting: 'greenhouse', sun: { kind: 'shade', pct: 30 } }).ok).toBe(true);
    expect(checkReport({ ...r, setting: 'greenhouse', sun: { kind: 'full', pct: 30 } })).toMatchObject({ ok: false, field: 'sun' });
    expect(factsLine({ ...r, setting: 'greenhouse', sun: { kind: 'shade', pct: 30 }, water: 'ro', mounted: true }, temp)).toEqual(expect.arrayContaining(['under 30% shade cloth', 'RO or distilled', 'mounted or no medium']));
    expect(CAUSES.map((c) => c.label)).toEqual(expect.arrayContaining(['Never rooted', 'Sun scorch']));
  });

  it('5: the tiles say a count, never a tie or one report as the figure', () => {
    const rep = (o: Partial<Report>): Report => ({ format: 3, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: sp, written: '2026-11-01', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', ...o }) as Report;
    const c = counts([
      { grower: 'g1', rid: 'r1', report: rep({ setting: 'windowsill', medium: { step: 'all' }, cold: { cameThrough: { lowC: -4, roots: 'dry', outcome: 'marked' } } }) },
      { grower: 'g2', rid: 'r2', report: rep({ setting: 'lights', medium: { step: 'all' }, basis: 'memory', cold: { cameThrough: { lowC: -9 } } }) },
      { grower: 'g3', rid: 'r3', report: rep({ kind: 'loss', status: { state: 'lost' }, medium: { step: 'none' }, subject: 'batch', germination: { sown: 40, up: 23, firstDay: 14 } }) },
      { grower: 'g4', rid: 'r4', report: rep({ subject: 'batch', germination: { sown: 20, up: 5, firstDay: 21 }, raised: 'seed', flowered: { ageMonths: 30 } }) }
    ]);
    const t = (k: string) => c.tiles.find((x) => x.name === k)!;
    expect(t('Setting')).toMatchObject({ value: 'in a greenhouse', under: [{ label: 'in a greenhouse', n: 2 }] }); // the reviewer's reply 127: no part one grower gave
    expect(counts([{ grower: 'a', report: rep({ setting: 'windowsill' }) }, { grower: 'b', report: rep({ setting: 'lights' }) }, { grower: 'c', report: rep({}) }]).tiles[0]).toMatchObject({ value: null, note: 'no setting from more than one grower' });
    expect(counts([{ grower: 'a', report: rep({ setting: 'windowsill' }) }, { grower: 'b', report: rep({ setting: 'windowsill' }) }, { grower: 'c', report: rep({}) }, { grower: 'd', report: rep({}) }]).tiles[0]).toMatchObject({ value: null, note: 'no one setting from more growers than another' });
    expect(t('Medium')).toMatchObject({ value: 'all mineral', holding: 2, of: 3, lostApart: 0 }); // the rotted batch's medium is not counted, nor said where one grower's (reply 127)
    expect(t('Coldest nights come through')).toMatchObject({ holding: 2, basis: { record: 1, memory: 1 } });
    expect(t('Coldest nights come through').nights?.[0]).toEqual({ c: -9, rid: 'r2', detail: 'under lights, from memory' }); // round 411: each night listed, the lowest first
    expect(t('Germination')).toMatchObject({ value: 28, holding: 2, extra: { up: 28, sown: 60, sowings: 2, firstMin: 14, firstMax: 21 } });
    expect(t('First flowered')).toMatchObject({ value: null, holding: 1, note: 'recorded by one grower' });
  });
});
