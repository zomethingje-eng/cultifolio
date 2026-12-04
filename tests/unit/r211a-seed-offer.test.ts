/**
 * r211a: "Seed I can offer" (round 211; the review hand-off's 85.7).
 *
 * 1. The years offered are those with a "Set seed" line on a growing plant, newest first.
 * 2. A year's list: each growing plant with a seed line that year, by name; the origin is garden seed with the parent's
 *    provenance as recorded ("not stated" said as such, never as garden or wild); the field number; where the parent
 *    was collected only when asked.
 * 3. As text and as a sheet: one line a plant; the sheet's cells guarded against formulas, the locality column only
 *    when asked.
 *
 * On 8ad255b + d13bcc2: FAILED, each (no $lib/ui/grow/seed-offer).
 */
import { describe, it, expect } from 'vitest';
import { offerYears, offerRows, offerText, offerCsv } from '$lib/ui/grow/seed-offer';
import type { Accession } from '$lib/db/types';

const P = (id: string, f: Partial<Accession>) => ({ id, acc: id, status: 'growing', provenance: 'unknown', ...f }) as Accession;
const plants = [
  P('2026-0002', { taxonName: 'Copiapoa cinerea', provenance: 'wild', fieldNumber: 'KK 1462', locality: 'Taltal' }),
  P('2026-0001', { taxonName: 'Aloe vera', cultivar: 'Variegata' }),
  P('2026-0003', { taxonName: 'Lithops lesliei', status: 'dead' }),
  P('2026-0004', { taxonName: '=Odd name' })
];
const L: Record<string, Array<{ t: string; d: string }>> = {
  '2026-0002': [{ t: 'seed', d: '2026-06-01' }, { t: 'flower', d: '2026-04-01' }],
  '2026-0001': [{ t: 'seed', d: '2025-07-02' }, { t: 'seed', d: '2026-07-02' }],
  '2026-0003': [{ t: 'seed', d: '2024-01-01' }],
  '2026-0004': [{ t: 'flower', d: '2026-01-01' }]
};
const lines = (acc: string) => L[acc] ?? [];

describe('seed I can offer', () => {
  it('1. the years with a seed line on a growing plant', () => {
    expect(offerYears(plants, lines)).toEqual(['2026', '2025']);
  });
  it('2. a year\'s list, the origin as recorded, the locality only when asked', () => {
    const rows = offerRows(plants, lines, '2026');
    expect(rows.map((r) => r.no)).toEqual(['2026-0001', '2026-0002']);
    expect(rows[0]).toEqual({ no: '2026-0001', name: "Aloe vera 'Variegata'", year: '2026', origin: "garden seed; the parent's provenance not stated", fieldNumber: null, locality: null });
    expect(rows[1]).toMatchObject({ origin: 'garden seed; parent wild-collected', fieldNumber: 'KK 1462', locality: null });
    expect(offerRows(plants, lines, '2026', true)[1].locality).toBe('Taltal');
    expect(offerRows(plants, lines, '2025').map((r) => r.no)).toEqual(['2026-0001']);
  });
  it('3. as text and as a sheet', () => {
    const rows = offerRows(plants, lines, '2026', true);
    expect(offerText(rows).split('\n')).toEqual([
      "Aloe vera 'Variegata', garden seed; the parent's provenance not stated, seed of 2026, my number 2026-0001",
      'Copiapoa cinerea, KK 1462, garden seed; parent wild-collected, collected at Taltal, seed of 2026, my number 2026-0002'
    ]);
    const csv = offerCsv(rows, true).slice(1).split('\r\n');
    expect(csv[0]).toBe('name,field number,origin,locality,year,my number');
    expect(csv[2]).toBe('Copiapoa cinerea,KK 1462,garden seed; parent wild-collected,Taltal,2026,2026-0002');
    expect(offerCsv(offerRows([P('x', { taxonName: '=SUM(A1)' })], () => [{ t: 'seed', d: '2026-01-01' }], '2026')).split('\r\n')[1]).toMatch(/^'=SUM\(A1\)/);
    expect(offerCsv(rows).slice(1).split('\r\n')[0]).toBe('name,field number,origin,year,my number');
  });
});
