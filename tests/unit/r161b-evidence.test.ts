/**
 * Round 161 (the look hand-off's 55 e): what stands behind a report from the record. The format's second version adds
 * three optional whole numbers, `evidence` (waterings, repots, photographs), counted from the plant's record on the day
 * the report is written, each only where it is one or more; a report of the first version is still taken and shows no
 * line; a report from memory carries none; the grower may leave them out; the card reads "From their record: 2 years ·
 * 5 waterings · 1 repot · 3 photographs".
 *
 * On d4e6736: `evidence` was not a field a report may hold (refused by name), and the card had no such line. FAILED.
 *
 * Moved in round 173 (the review hand-off's 64.4): the evidence also says what the log holds, how many dated lines and the
 * months of the first and the last, and the card's line reads them ("log from Apr 2025 to Oct 2026") in place of the
 * years since the acquisition date; with no dated line, `lines: 0` and "no log yet". The setting is said (a record with
 * no space no longer reads as indoors).
 */
import { describe, it, expect } from 'vitest';
import { checkReport, REPORT_FORMAT, type Report } from '$lib/growers/report';
import { fromRecord } from '$lib/growers/from-record';
import { evidenceLine } from '$lib/growers/card';
import type { Accession, PlantEvent } from '$lib/db/types';

const plant = { id: 'r1', acc: '2026-0011', taxonName: 'Welwitschia mirabilis', status: 'growing', acquired: '2024-05-14' } as Accession;
const ev = (d: string, t: PlantEvent['t']): PlantEvent => ({ id: `${t}${d}`, acc: 'r1', d, t }) as PlantEvent;
const events = [...['2026-10-01', '2026-10-05', '2026-10-09', '2026-10-13', '2026-12-18'].map((d) => ev(d, 'water')), ev('2025-04-02', 'repot')];
const build = (o: Partial<Parameters<typeof fromRecord>[0]> = {}) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-29', species: { key: 'k339841', name: 'Welwitschia mirabilis' }, plant, events, space: null, setting: 'windowsill', hemisphere: 'north', photos: 3, ...o });

describe('r161b: the counts behind a report from the record', () => {
  it('counts waterings and repots up to the day written, and the photographs held, in format 2', () => {
    const r = build();
    expect(REPORT_FORMAT).toBe(6); // rounds 187, 406, 411 and 458: formats 3 to 6 keep the counts
    expect(r.format).toBe(REPORT_FORMAT);
    expect(r.evidence).toEqual({ lines: 5, first: '2025-04', last: '2026-10', waterings: 4, repots: 1, photos: 3 }); // the watering of 18 December is after the day written
    expect(checkReport(r).ok).toBe(true);
  });
  it('a count of none is left out, and a plant with no log is reported from memory (round 411)', () => {
    expect(build({ photos: 0 }).evidence).toEqual({ lines: 5, first: '2025-04', last: '2026-10', waterings: 4, repots: 1 });
    expect(build({ events: [], photos: 0 }).evidence).toBeUndefined();
    expect(build({ events: [], photos: 0 }).basis).toBe('memory');
  });
  it('the grower may leave them out', () => {
    expect('evidence' in build({ leaveOut: new Set(['evidence']) })).toBe(false);
  });
  it('refused in format 1, in a report from memory, empty, or with a count of nought', () => {
    const { waterings: _w, ...r } = build(); // round 187: waterings by month are format 3's and a record's
    expect(checkReport({ ...r, format: 1 })).toMatchObject({ ok: false, field: 'evidence' });
    expect(checkReport({ ...r, basis: 'memory' })).toMatchObject({ ok: false, field: 'evidence' });
    expect(checkReport({ ...r, evidence: {} })).toMatchObject({ ok: false, field: 'evidence' });
    expect(checkReport({ ...r, evidence: { waterings: 0 } })).toMatchObject({ ok: false, field: 'evidence' });
    expect(checkReport({ ...r, evidence: { days: 3 } })).toMatchObject({ ok: false, field: 'evidence' });
  });
  it('a report of format 1, posted before, is still taken and shows no line', () => {
    const { evidence: _e, waterings: _w, ...old } = build(); // round 187: format 1 had no waterings by month
    const r1 = { ...old, format: 1 } as Report;
    expect(checkReport(r1).ok).toBe(true);
    expect(evidenceLine(r1)).toBeNull();
  });
  it('the card\'s line: the counts, each in its number, then the span of the log (round 411; the span led)', () => {
    expect(evidenceLine(build())).toBe('4 waterings · 1 repot · 3 photographs · log from Apr 2025 to Oct 2026');
    expect(evidenceLine({ ...build(), basis: 'memory' } as Report)).toBeNull();
  });
});
