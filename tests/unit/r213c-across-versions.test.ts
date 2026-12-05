/**
 * r213c: a backup written by the live build (8ad255b) restores into this one, and the fields rounds 203 to 211 add ride
 * on it (the coordinator's request of 4 December: rounds 205 and 207 add plant fields and setting records).
 *
 * The fixture `fixtures/r213-backup-8ad255b.zip` was written by 8ad255b's own `buildBackup` (a worktree at
 * 8ad255b, 4 December 2026) from a sample log: a numbering setting, a space, a taxon, two plants (one wild with a field
 * number, collector, supplier and lot; one with "Locality: Paposo" in its notes) and two lines.
 *
 * 1. This build reads every change of the old backup, none unreadable, and folds the same plants, space and lines.
 * 2. Nothing is moved on reading: the old plant's notes keep "Locality: Paposo" and no locality is made of them (rule 3).
 * 3. The new fields are written on top as a synced batch would bring them (locality, point, altitude, an own field and
 *    its name, a line corrected in place), and a backup of the result reads back with them.
 * 4. The rule that lets an older build read a newer one's fields: a field this build does not type passes the check and
 *    is kept as it is (so 8ad255b, which does not type `locality` or `own1`, keeps them unseen and carries them on).
 *
 * On 8ad255b (this file run in the worktree): 1, 2 and 4 passed (the format did not move); 3 FAILED at plants.csv's
 * header, with no `locality` or `Grade` column, though the fold and the backup kept every new field. The old build's
 * own reading of a new backup and a new synced batch is in docs/REVIEW-ROUND-213.md.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildBackup, readBackup, plantsCsv } from '$lib/backup/backup';
import { materialise, changeError, live, type Change } from '$core/log';

const FIX = fileURLToPath(new URL('./fixtures/r213-backup-8ad255b.zip', import.meta.url));
const W = 'abcdefabcdef0214';
let n = 0;
const rec = (kind: string, id: string, f: Record<string, unknown>) => Object.entries(f).map(([field, value]) => ({ t: `${String(1766000000000 + n++ * 1000).padStart(13, '0')}-0000-${W}`, kind, id, field, value })) as Change[];

describe('a backup from the live build (8ad255b)', async () => {
  const old = await readBackup(new Uint8Array(readFileSync(FIX)));
  const { state } = materialise(old.changes);
  const get = (k: string) => state.get(k) as Record<string, unknown>;

  it('1. reads every change and folds the same records', () => {
    expect(old.unreadable).toEqual([]);
    expect(old.changes.length).toBe(28);
    expect(get('accession:p1')).toMatchObject({ acc: '2026-0101', provenance: 'wild', fieldNumber: 'KK 1462', sourceFrom: 'Uhlig', sourceRef: 'L-77', locationId: 'L1' });
    expect(get('location:L1')).toMatchObject({ name: 'Bench R' });
    expect(get('event:e2')).toMatchObject({ acc: 'p2', t: 'treat', used: 'Neem', d: '2026-11-01' });
  });

  it('2. moves nothing on reading', () => {
    expect(get('accession:p2').notes).toBe('Locality: Paposo');
    expect(get('accession:p2').locality).toBeUndefined();
  });

  it('3. takes the new fields on top, and a backup of the result keeps them', async () => {
    n = 0;
    const more = [
      ...rec('accession', 'p1', { locality: 'N of Taltal, Chile', collLat: -25.41, collLon: -70.48, collAltM: 300, own1: 'A' }),
      ...rec('setting', 'own-field-1', { name: 'Grade' }),
      ...rec('event', 'e2', { used: 'Neem oil', d: '2026-11-02' })
    ];
    expect(more.filter((c) => changeError(c, true))).toEqual([]);
    const all = [...old.changes, ...more];
    const b = await buildBackup({ changes: all, device: 'r213c', app: 'r213c', readPhoto: async () => null });
    const back = materialise((await readBackup(b.bytes)).changes).state;
    expect(back.get('accession:p1')).toMatchObject({ locality: 'N of Taltal, Chile', collLat: -25.41, collLon: -70.48, collAltM: 300, own1: 'A' });
    expect(back.get('event:e2')).toMatchObject({ used: 'Neem oil', d: '2026-11-02' });
    const head = plantsCsv(live(back, 'accession') as never, back).replace(/^﻿/, '').split('\r\n')[0].split(',');
    expect(head).toEqual(expect.arrayContaining(['locality', 'Grade']));
  });

  it('4. a field this build does not type is kept, not refused', () => {
    const c = rec('accession', 'p1', { aFieldOfALaterBuild: 'x' })[0];
    expect(changeError(c, true)).toBeFalsy();
    expect(materialise([...old.changes, c]).state.get('accession:p1')).toMatchObject({ aFieldOfALaterBuild: 'x' });
  });
});
