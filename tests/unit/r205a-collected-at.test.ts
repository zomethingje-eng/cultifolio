/**
 * r205a: where a plant or its seed was collected (round 205; the review hand-off's 85.3).
 *
 * 1. A latitude or longitude is read as a grower types it (decimal, with a hemisphere letter either side, degrees and
 *    minutes with or without seconds); a letter of the other axis, a sign with a letter, minutes of 60 or a value out of
 *    range is refused, never guessed. An altitude is read in metres or feet and kept in metres.
 * 2. What the record holds is read checked: a point only whole and in range; the line says the place, the point and the
 *    altitude in the reader's units.
 * 3. A sheet's Locality, Latitude, Longitude and Altitude columns are read into their fields; a cell that cannot be read
 *    is said on its row and kept in the notes, and half a point is no point (both halves kept in the notes).
 * 4. plants.csv writes the four columns before the id and the import reads them back to the same record; the change log
 *    types them (a string and three numbers), so a backup carries them as it carries every field.
 *
 * On 8ad255b + d13bcc2: FAILED, each (no $core/collected-at; the columns went to the notes; no such fields).
 */
import { describe, it, expect } from 'vitest';
import { readCoord, readAlt, collectedAtOf, collectedAtWords, readCollectedCells } from '$core/collected-at';
import { plantsCsv } from '$lib/backup/backup';
import { parseCsv, guessMapping } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';
import { FIELD_TYPES, materialise, type Record_ } from '$core/log';
import type { Accession } from '$lib/db/types';

describe('1. read as typed', () => {
  it('latitudes and longitudes', () => {
    expect(readCoord('-25.41', 'lat')).toBe(-25.41);
    expect(readCoord('25.41 S', 'lat')).toBe(-25.41);
    expect(readCoord('S 25.41', 'lat')).toBe(-25.41);
    expect(readCoord('25.41°S', 'lat')).toBe(-25.41);
    expect(readCoord('25°24\'36"S', 'lat')).toBe(-25.41);
    expect(readCoord('25 24 36 S', 'lat')).toBe(-25.41);
    expect(readCoord('70°28.8\'W', 'lon')).toBe(-70.48);
    expect(readCoord('17,5 E', 'lon')).toBe(17.5);
  });
  it('refused, never guessed', () => {
    expect(readCoord('25.41 E', 'lat')).toBeNull(); // a longitude's letter on a latitude
    expect(readCoord('-25.41 S', 'lat')).toBeNull(); // a sign and a letter
    expect(readCoord('25 60 S', 'lat')).toBeNull();
    expect(readCoord('91', 'lat')).toBeNull();
    expect(readCoord('181 W', 'lon')).toBeNull();
    expect(readCoord('near Taltal', 'lat')).toBeNull();
    expect(readCoord('', 'lat')).toBeNull();
  });
  it('altitudes', () => {
    expect(readAlt('1200')).toBe(1200);
    expect(readAlt('1,200 m')).toBe(1200);
    expect(readAlt('3900 ft')).toBe(1188.7);
    expect(readAlt("3900'")).toBe(1188.7);
    expect(readAlt('-400')).toBe(-400);
    expect(readAlt('9000')).toBeNull(); // above the highest plants recorded: a slip
    expect(readAlt('high')).toBeNull();
  });
});

describe('2. what the record holds', () => {
  it('a point only whole, the words in the reader\'s units', () => {
    expect(collectedAtOf({ collLat: -25.41 })).toEqual({ locality: null, lat: null, lon: null, altM: null });
    const c = collectedAtOf({ locality: ' N of Taltal, Chile ', collLat: -25.41, collLon: -70.48, collAltM: 300 });
    expect(collectedAtWords(c, 'metric')).toBe('N of Taltal, Chile (25.41° S, 70.48° W; 300\u00a0m)');
    expect(collectedAtWords(c, 'us')).toBe('N of Taltal, Chile (25.41° S, 70.48° W; 984\u00a0ft)');
    expect(collectedAtWords(collectedAtOf({ collAltM: 1200 }), 'metric')).toBe('1,200\u00a0m');
    expect(collectedAtWords(collectedAtOf({}), 'metric')).toBeNull();
    expect(collectedAtOf({ collAltM: 12000 }).altM).toBeNull();
  });
});

describe('3. a sheet\'s columns', () => {
  it('read into their fields', () => {
    const sheet = [['species', 'Locality', 'Latitude', 'Longitude', 'Altitude'], ['Copiapoa cinerea', 'N of Taltal', '25.41 S', '70.48 W', '300 m']];
    const m = guessMapping(sheet, true);
    const { rows } = rowsFromSheet(sheet, m, true, '2026-12-04');
    expect(rows[0].ident).toEqual({ locality: 'N of Taltal', collLat: -25.41, collLon: -70.48, collAltM: 300 });
    expect(rows[0].problems).toEqual([]);
    expect(rows[0].notes ?? null).toBeNull();
  });
  it('what cannot be read is said and kept in the notes; half a point is no point', () => {
    const sheet = [['species', 'Locality', 'Latitude', 'Longitude', 'Altitude'], ['Copiapoa cinerea', 'Paposo', '25.41 E', '70.48 W', 'high']];
    const { rows } = rowsFromSheet(sheet, guessMapping(sheet, true), true, '2026-12-04');
    expect(rows[0].ident).toEqual({ locality: 'Paposo' });
    expect(rows[0].problems).toHaveLength(3);
    expect(rows[0].notes).toBe('Latitude: 25.41 E\nLongitude: 70.48 W\nAltitude: high');
    const r = readCollectedCells({ collLat: '-25.41' });
    expect(r.fields).toEqual({});
    expect(r.problems[0]).toMatch(/half a point/);
  });
});

describe('4. plants.csv and the change log', () => {
  it('written before the id and read back to the same record', () => {
    const p = { kind: 'accession', id: 'r1', acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', provenance: 'unknown', locality: 'N of Taltal, Chile', collLat: -25.41, collLon: -70.48, collAltM: 300 } as unknown as Accession & Record_;
    const sheet = parseCsv(plantsCsv([p], new Map([['accession:r1', p]])));
    const head = sheet[0];
    expect(head.slice(-5)).toEqual(['locality', 'latitude', 'longitude', 'altitude m', 'id']);
    const { rows } = rowsFromSheet(sheet, guessMapping(sheet, true), true, '2026-12-04');
    expect(rows[0].ident).toMatchObject({ locality: 'N of Taltal, Chile', collLat: -25.41, collLon: -70.48, collAltM: 300 });
  });
  it('typed in the change log, so a backup carries them', () => {
    expect(FIELD_TYPES.accession).toMatchObject({ locality: 'string', collLat: 'number', collLon: 'number', collAltM: 'number' });
    const ch = (n: number, field: string, value: unknown) => ({ t: `${1700000000000 + n}-0000-dev1`, kind: 'accession', id: 'r1', field, value }) as never;
    const { state } = materialise([ch(1, 'taxonName', 'Copiapoa cinerea'), ch(2, 'locality', 'Paposo'), ch(3, 'collLat', -25.0), ch(4, 'collLon', -70.45), ch(5, 'collAltM', 150)]);
    expect(state.get('accession:r1')).toMatchObject({ locality: 'Paposo', collLat: -25, collLon: -70.45, collAltM: 150 });
  });
});
