/**
 * r207a: fields of the grower's own (round 207; the review hand-off's 85.2).
 *
 * 1. The names are read from the setting records own-field-1 to 5, in slot order, a removed or empty one left out; a name
 *    is refused when empty, too long, already the grower's, or one the app's own sheet or import already reads as a field.
 * 2. A sheet's column named as one of the grower's fields is read into it, never into the notes; a value too long is said
 *    and kept in the notes; the line's import key is the one it had when the column was a column no field takes, so a
 *    sheet imported before the field was named finds its plants again.
 * 3. plants.csv writes each field under its name before the id, and the import reads it back into the field of that name.
 * 4. The change log types own1 to own5 as text, so a backup carries them as every field.
 *
 * On 8ad255b + d13bcc2: FAILED, each (no $core/own-fields; no such fields, columns or reading).
 */
import { describe, it, expect } from 'vitest';
import { ownFieldsOf, ownNameProblem, freeSlot, ownSettingId, OWN_VALUE_MAX } from '$core/own-fields';
import { headerTaken, ownColumns, guessMapping, parseCsv } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';
import { plantsCsv } from '$lib/backup/backup';
import { recordOf } from '$lib/import/commit';
import { FIELD_TYPES, type Record_ } from '$core/log';
import type { Accession } from '$lib/db/types';

const names = (m: Record<number, string | null>) => (id: string) => { const n = Number(id.replace(/\D/g, '')); return m[n] === undefined ? null : { name: m[n] }; };

describe('1. the names', () => {
  it('read in slot order; refused where they cannot be', () => {
    const fields = ownFieldsOf(names({ 1: 'Bench code', 3: 'Grade', 4: '  ' }));
    expect(fields).toEqual([{ key: 'own1', name: 'Bench code', slot: 1 }, { key: 'own3', name: 'Grade', slot: 3 }]);
    expect(freeSlot(fields)).toBe(2);
    expect(ownSettingId(2)).toBe('own-field-2');
    expect(ownNameProblem('Tag', fields, headerTaken)).toBeNull();
    expect(ownNameProblem(' ', fields, headerTaken)).toBe('A field needs a name.');
    expect(ownNameProblem('x'.repeat(41), fields, headerTaken)).toMatch(/40 characters/);
    expect(ownNameProblem('bench-code', fields, headerTaken)).toMatch(/already have a field/);
    expect(ownNameProblem('Bench code', fields, headerTaken, 1)).toBeNull(); // its own name, renamed in place
    for (const n of ['Locality', 'Notes', 'Field number', 'id', 'accsta', 'Bench']) expect(ownNameProblem(n, fields, headerTaken)).toMatch(/app's own fields/); // Bench is read as the space
    expect(freeSlot(ownFieldsOf(names({ 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e' })))).toBeNull();
  });
});

describe('2. a sheet\'s column', () => {
  const fields = ownFieldsOf(names({ 2: 'Grade' }));
  const sheet = [['species', 'Grade', 'Habitat'], ['Copiapoa cinerea', 'B-12', 'coast'], ['Copiapoa humilis', 'x'.repeat(OWN_VALUE_MAX + 1), '']];
  it('read into the field, never the notes; too long said and kept in the notes', () => {
    const m = guessMapping(sheet, true);
    const own = ownColumns(sheet, true, fields, m);
    expect(own).toEqual([{ i: 1, key: 'own2', name: 'Grade' }]);
    const { rows } = rowsFromSheet(sheet, m, true, '2026-12-04', { own });
    expect(rows[0].own).toEqual({ own2: 'B-12' });
    expect(rows[0].notes).toBe('Habitat: coast');
    expect(rows[1].own).toBeUndefined();
    expect(rows[1].problems.join()).toMatch(/Grade is longer than 200 characters; kept in the notes/);
    expect((recordOf(rows[0], undefined, null) as Record<string, unknown>).own2).toBe('B-12');
  });
  it('the same import key as when it was a column no field takes', () => {
    const m = guessMapping(sheet, true);
    const now = rowsFromSheet(sheet, m, true, '2026-12-04', { own: ownColumns(sheet, true, fields, m) }).rows;
    const before = rowsFromSheet(sheet, m, true, '2026-12-04').rows;
    expect(now.map((r) => r.importKeys)).toEqual(before.map((r) => r.importKeys));
    expect(now.map((r) => r.importKeysBare)).toEqual(before.map((r) => r.importKeysBare));
  });
});

describe('3. plants.csv', () => {
  it('each field under its name before the id, read back into it', () => {
    const p = { kind: 'accession', id: 'r1', acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', provenance: 'unknown', own2: 'B-12', own4: 'kept' } as unknown as Accession & Record_;
    const state = new Map<string, Record_>([['accession:r1', p], ['setting:own-field-2', { kind: 'setting', id: 'own-field-2', name: 'Grade' } as unknown as Record_], ['setting:own-field-4', { kind: 'setting', id: 'own-field-4', name: 'Gone', _deleted: true } as unknown as Record_]]);
    const sheet = parseCsv(plantsCsv([p], state));
    expect(sheet[0].slice(-2)).toEqual(['Grade', 'id']); // a removed field is no column
    const m = guessMapping(sheet, true);
    const own = ownColumns(sheet, true, ownFieldsOf(names({ 2: 'Grade' })), m);
    expect(rowsFromSheet(sheet, m, true, '2026-12-04', { own }).rows[0].own).toEqual({ own2: 'B-12' });
  });
});

describe('4. the change log', () => {
  it('types them as text', () => {
    expect(FIELD_TYPES.accession).toMatchObject({ own1: 'string', own2: 'string', own3: 'string', own4: 'string', own5: 'string' });
    expect(FIELD_TYPES.setting.name).toBe('string');
  });
});
