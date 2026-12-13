/**
 * Round 262 (the owner's size hand-off SIZE-3, its round 107): TRY request 55040's rows read into a stated maximum (A) and
 * the tallest of the plants measured in the native range (B), as a trial that shows nothing. Proves SIZE-3's six tests on
 * the rules in scripts/size/try55040-lib.ts: a duplicate and a row of error risk above 4 are never read; four plants give
 * no B row; a plant outside the native range is not counted; a Czech alien with a Pladias maximum gives no row; the value
 * in the table is the file's StdValue as written. Also the row's columns, what a row states, and the names a row may not
 * stand for (a hybrid, a variety). New code: there was no reader of the request before this round.
 */
import { describe, it, expect } from 'vitest';
import { parseTryLine, notRead, statedKind, notMeasuredPlant, tallestOf, statedRange, regionHolds, binomial, TRY_COLUMNS, B_MIN_PLANTS, type Plant, type DatasetClass } from '../../scripts/size/try55040-lib';

const line = (o: Partial<Record<(typeof TRY_COLUMNS)[number], string>>) => TRY_COLUMNS.map((k) => o[k] ?? '').join('\t') + '\t';
const base = { DatasetID: '1', Dataset: 'A flora', SpeciesName: 'Abies alba', AccSpeciesName: 'Abies alba', ObservationID: '7', TraitID: '3106', DataName: 'Plant height vegetative', StdValue: '12.5', ErrorRisk: '0.5' };

describe('r262a 1: the rows read', () => {
  it('a line is read by the release\'s 28 columns', () => {
    const r = parseTryLine(line({ ...base, ValueKindName: 'Maximum', Reference: 'Ref.', StdValueStr: 'x' }))!;
    expect(r).toMatchObject({ datasetId: '1', dataset: 'A flora', accName: 'Abies alba', obsId: '7', traitId: '3106', valueKind: 'Maximum', stdValue: '12.5', errorRisk: '0.5', reference: 'Ref.', stdValueStr: 'x' });
    expect(parseTryLine('a\tb')).toBeNull();
  });
  it('a duplicate is never read', () => {
    expect(notRead(parseTryLine(line({ ...base, OrigObsDataID: '12345' }))!)).toBe('duplicate');
  });
  it('a row with an error risk above 4 is never read; 4 and under are', () => {
    expect(notRead(parseTryLine(line({ ...base, ErrorRisk: '4.01' }))!)).toBe('error risk');
    expect(notRead(parseTryLine(line({ ...base, ErrorRisk: '4' }))!)).toBeNull();
    expect(notRead(parseTryLine(line({ ...base, ErrorRisk: '' }))!)).toBeNull();
  });
  it('a row with no standardised value, and PalmTraits (540), are not read', () => {
    expect(notRead(parseTryLine(line({ ...base, StdValue: '' }))!)).toBe('no value');
    expect(notRead(parseTryLine(line({ ...base, DatasetID: '540' }))!)).toBe('dataset left out');
  });
  it('what a row states: by its kind, then by a DataName that names a maximum or a minimum', () => {
    expect(statedKind({ valueKind: 'Maximum', dataName: 'Plant height vegetative' })).toBe('max');
    expect(statedKind({ valueKind: 'High', dataName: '' })).toBe('max');
    expect(statedKind({ valueKind: 'Upper 95 percentile', dataName: '' })).toBe('max');
    expect(statedKind({ valueKind: 'Low', dataName: '' })).toBe('min');
    expect(statedKind({ valueKind: '', dataName: 'Plant height maximum' })).toBe('max');
    expect(statedKind({ valueKind: 'Mean', dataName: 'Maximum height max' })).toBe('max');
    expect(statedKind({ valueKind: 'Single', dataName: 'Plant height vegetative' })).toBe('single');
    // Silva Sinica, Pladias and the FET database mark their maxima "Single": the name decides.
    expect(statedKind({ valueKind: 'Single', dataName: 'Plant height maximum' })).toBe('max');
    expect(statedKind({ valueKind: 'Single', dataName: 'Maximum height' })).toBe('max');
    expect(statedKind({ valueKind: 'Single', dataName: 'Maximum height min' })).toBe('other');
    expect(statedKind({ valueKind: 'Single', dataName: 'Min of height max' })).toBe('other');
    expect(statedKind({ valueKind: 'Mean', dataName: 'Plant height vegetative' })).toBe('other');
  });
});

describe('r262a 2: B, the tallest of the plants measured', () => {
  const plant = (value: string, lat = 1, datasetId = 'd1'): Plant => ({ value, datasetId, dataset: datasetId, reference: `ref ${datasetId}`, lat, lon: 1 });
  const inside = (lat: number) => lat > 0;
  it('a single plant with coordinates counts unless marked grown in an experiment or juvenile', () => {
    const r = { valueKind: 'Single', dataName: 'Plant height vegetative' };
    expect(notMeasuredPlant(r, { lat: '1', lon: '2', exposition: '', maturity: '' })).toBeNull();
    expect(notMeasuredPlant(r, { lat: '1', lon: '2', exposition: 'Natural environment', maturity: 'Mature' })).toBeNull();
    expect(notMeasuredPlant(r, { lat: '', lon: '2', exposition: '', maturity: '' })).toBe('no coordinates');
    expect(notMeasuredPlant(r, { lat: '1', lon: '2', exposition: 'Botanical garden', maturity: '' })).toBe('grown in an experiment or garden');
    expect(notMeasuredPlant(r, { lat: '1', lon: '2', exposition: '', maturity: 'Juvenile' })).toBe('juvenile');
    expect(notMeasuredPlant({ valueKind: 'Mean', dataName: '' }, { lat: '1', lon: '2', exposition: '', maturity: '' })).toBe('not a single plant');
  });
  it('a species with four plants gives no B row', () => {
    expect(B_MIN_PLANTS).toBe(5);
    expect(tallestOf(['1', '2', '3', '4'].map((v) => plant(v)), inside).row).toBeNull();
  });
  it('a plant outside the native range is not counted, and is counted out by its dataset', () => {
    const r = tallestOf([plant('1'), plant('2'), plant('3'), plant('4'), plant('40', -5, 'd2')], inside);
    expect(r.row).toBeNull();
    expect(r.outside.get('d2')).toBe(1);
  });
  it('the row is the tallest inside, as written, with its plants, datasets and the tallest one\'s dataset', () => {
    const r = tallestOf([plant('1.50'), plant('2'), plant('3', 1, 'd3'), plant('4'), plant('10.25', 1, 'd2'), plant('99', -1)], inside).row!;
    expect(r).toEqual({ value: '10.25', plants: 5, datasets: 3, datasetId: 'd2', dataset: 'd2', reference: 'ref d2' });
  });
});

describe('r262a 3: A, a stated maximum', () => {
  const pladias: DatasetClass = { kind: 'flora', of: 'the Czech Republic', areas: new Set(['CZE']) };
  it('a Czech alien with a Pladias maximum gives no row; a native one does', () => {
    expect(regionHolds(pladias, { areas: new Set(['NWA', 'NWC']), regions: new Set(['76']) })).toBe(false);
    expect(regionHolds(pladias, undefined)).toBe(false);
    expect(regionHolds(pladias, { areas: new Set(['CZE', 'GER']), regions: new Set(['11']) })).toBe(true);
    expect(regionHolds({ kind: 'compiled', of: 'the world' }, undefined)).toBe(true);
    expect(regionHolds({ kind: 'not used', of: '', why: 'x' }, { areas: new Set(['CZE']), regions: new Set() })).toBe(false);
  });
  it('the value is the file\'s StdValue as written; a minimum of the same dataset makes a range', () => {
    expect(statedRange([{ valueKind: 'Maximum', dataName: '', stdValue: '0.60' }])).toEqual({ what: 'maximum', max: '0.60', maxima: 1 });
    expect(statedRange([{ valueKind: 'Maximum', dataName: '', stdValue: '2.5' }, { valueKind: 'Minimum', dataName: '', stdValue: '0.3' }])).toEqual({ what: 'minimum and maximum', max: '2.5', min: '0.3', maxima: 1 });
    expect(statedRange([{ valueKind: 'Minimum', dataName: '', stdValue: '0.3' }])).toBeNull();
    expect(statedRange([{ valueKind: 'Maximum', dataName: '', stdValue: '3' }, { valueKind: 'Maximum', dataName: '', stdValue: '12' }])).toEqual({ what: 'maximum', max: '12', maxima: 2 });
  });
});

describe('r262a 4: the names a row may stand for', () => {
  it('a binomial with or without its author; not a hybrid, a variety or one word', () => {
    expect(binomial('Abies alba Mill.')).toEqual({ name: 'Abies alba' });
    expect(binomial('Abies alba')).toEqual({ name: 'Abies alba' });
    expect(binomial('Abelia × grandiflora (A. chinesis × A. uniflora)')).toEqual({ refused: 'a hybrid is not its parent' });
    expect(binomial('Pinus nigra var. laricio')).toHaveProperty('refused', 'below species rank: a variety or subspecies does not stand for its species');
    expect(binomial('Quercus')).toHaveProperty('refused');
    expect(binomial('Quercus sp.')).toHaveProperty('refused');
  });
});
