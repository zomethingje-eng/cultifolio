/**
 * r177a: the backup's age said where the grower works, and asked for again (round 177; the review hand-off's 70.1 and 70.4).
 *
 * What it proves:
 * 1. The line says what is on this device only: the plants, their log and photographs; after a backup, what was added or
 *    changed since (round 365; it counted changes until then); a mark this device cannot read is said as that, never as today.
 * 2. The changes since are the stamps whose wall clock is past the backup, whoever wrote them.
 * 3. A backup is asked for again after 30 days with changes and no sync; not with sync, not with nothing changed, not
 *    sooner. "Not now" holds 30 days and then lapses if there are changes (it held for good).
 * 4. On an iPhone in the browser the "Keep your plants" sheet comes back once a backup is more than seven days old with
 *    changes since (one backup silenced it for good).
 * 5. "Not now" is kept on the device as the moment it was pressed, and a new tab still reads it as put away until it lapses.
 * 6. The storage version refused by a newer page is said in words, not as an error's name.
 *
 * On ac7a199: src/lib/ui/backup-since.ts did not exist, nudgeDue took no changes and no moment, sheetDue returned false for any
 * collection with a backup, and "Not now" was stored as "1": every test here FAILED (the module could not be imported).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { backupLine, changesSince, askAgain, AGAIN_DAYS, AGAIN_DAYS_IOS, firstLineDue, dayWords } from '$lib/ui/backup-since';
import { nudgeDue, hideNudge, nudgeHidden, nudgePutAwayAt, backupReminder } from '$lib/ui/backup-reminder.svelte';
import { sheetDue } from '$lib/ui/grow/keep-sheet.svelte';

const DAY = 86_400_000;
const stamp = (ms: number, n = 0) => `${String(ms).padStart(13, '0')}${String(n).padStart(4, '0')}abcdefghabcdefgh`;

describe('r177a the line', () => {
  const one = { plants: 1, batches: 0 }, three = { plants: 3, batches: 2 };
  it('says what is at risk, never a count of changes (round 365)', () => {
    expect(backupLine({ last: '2026-11-12T10:00:00', changes: 37, photos: 4 }, '2026-12-04', one)).toBe('Last backup 12 November. What you added or changed since, 4 photographs among it, is on this device only.');
    expect(backupLine({ last: '2026-11-12T10:00:00', changes: 1, photos: 0 }, '2026-12-04', one)).toBe('Last backup 12 November. What you added or changed since is on this device only.');
    expect(backupLine({ last: '2026-11-12T10:00:00', changes: 0, photos: 0 }, '2026-12-04', one)).toBe('Last backup 12 November. Nothing added or changed since.');
    expect(backupLine({ last: null, changes: 22, photos: 0 }, '2026-12-04', one)).toBe('1 plant and its log are on this device only.');
    expect(backupLine({ last: null, changes: 37, photos: 4 }, '2026-12-04', three)).toBe('3 plants, 2 seed batches, their log and 4 photographs are on this device only.');
    expect(backupLine({ last: null, changes: 9, photos: 0 }, '2026-12-04', { plants: 0, batches: 1 })).toBe('1 seed batch and its log are on this device only.');
    expect(backupLine({ last: null, changes: 2, photos: 0 }, '2026-12-04', { plants: 0, batches: 0 })).toBe('What you keep here is on this device only.');
    expect(backupLine({ last: '2025-11-12T10:00:00', changes: 2, photos: 0 }, '2026-12-04', one)).toContain('Last backup 12 November 2025. ');
  });
  it('the first line waits for three plants or a day (round 365)', () => {
    const now = Date.parse('2026-12-20T12:00:00Z'), s = { last: null, changes: 22, photos: 0, first: now - 3_600_000 };
    expect(firstLineDue(s, one, now)).toBe(false);
    expect(firstLineDue(s, three, now)).toBe(true);
    expect(firstLineDue({ ...s, first: now - DAY }, one, now)).toBe(true);
    expect(firstLineDue({ ...s, last: '2026-12-20T10:00:00Z' }, one, now)).toBe(true);
  });
  it('a mark it cannot read is said as that, never as today', () => {
    expect(dayWords('not a date', '2026-12-04')).toBeNull();
    expect(backupLine({ last: 'not a date', changes: 3, photos: 0 }, '2026-12-04', one)).toBe('Last backup on a date this device cannot read. What you added or changed since is on this device only.');
  });
  it('counts the stamps past the backup, whoever wrote them', () => {
    const at = Date.parse('2026-11-12T10:00:00Z');
    const stamps = [stamp(at - 1000), stamp(at), stamp(at + 1), stamp(at + DAY, 3), stamp(at + 2 * DAY)];
    expect(changesSince(stamps, at)).toBe(3);
    expect(changesSince(stamps, null)).toBe(5);
  });
});

describe('r177a asked again', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const last = '2026-11-12T10:00:00Z';
  it('after 30 days with changes and no sync', () => {
    expect(AGAIN_DAYS).toBe(30);
    expect(askAgain({ last, changes: 5, synced: false, now })).toBe(true);
    expect(askAgain({ last, changes: 0, photos: 1, synced: false, now })).toBe(true);
    expect(askAgain({ last, changes: 0, photos: 0, synced: false, now })).toBe(false);
    expect(askAgain({ last, changes: 5, synced: true, now })).toBe(false);
    expect(askAgain({ last, changes: 5, synced: false, now: Date.parse(last) + 29 * DAY })).toBe(false);
    expect(askAgain({ last: null, changes: 5, synced: false, now })).toBe(false);
  });
  it('"Not now" holds 30 days, then lapses with changes', () => {
    const putAwayAt = now - 10 * DAY;
    expect(nudgeDue({ plants: 12, lastBackup: last, synced: false, putAway: true, putAwayAt, changes: 5, now })).toBe(false);
    expect(nudgeDue({ plants: 12, lastBackup: last, synced: false, putAway: true, putAwayAt: now - 31 * DAY, changes: 5, now })).toBe(true);
    expect(nudgeDue({ plants: 12, lastBackup: last, synced: false, putAway: true, putAwayAt: now - 31 * DAY, changes: 0, now })).toBe(false);
    // no backup: the tenth plant's line, put away, comes back after 30 days with changes
    expect(nudgeDue({ plants: 12, lastBackup: null, synced: false, putAway: true, putAwayAt: now - 31 * DAY, changes: 5, now })).toBe(true);
    expect(nudgeDue({ plants: 12, lastBackup: null, synced: false, putAway: true, putAwayAt: now - 3 * DAY, changes: 5, now })).toBe(false);
  });
  it('the iPhone sheet comes back after seven days with changes', () => {
    expect(AGAIN_DAYS_IOS).toBe(7);
    const base = { iosSafari: true, plants: 3, synced: false, now };
    const recent = new Date(now - 3 * DAY).toISOString();
    const old = new Date(now - 8 * DAY).toISOString();
    expect(sheetDue({ ...base, lastBackup: old, lastShown: null, changes: 2 })).toBe(true);
    expect(sheetDue({ ...base, lastBackup: old, lastShown: null, changes: 0 })).toBe(false);
    expect(sheetDue({ ...base, lastBackup: recent, lastShown: null, changes: 2 })).toBe(false);
    expect(sheetDue({ ...base, lastBackup: old, lastShown: now - 2 * DAY, changes: 2 })).toBe(false);
    expect(sheetDue({ ...base, lastBackup: old, lastShown: null, changes: 2, synced: true })).toBe(false);
  });
  it('"Not now" is kept as its moment, and a new tab still reads it as put away', () => {
    const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
    const local = store();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', store());
    try {
      const before = Date.now();
      hideNudge();
      expect(Number(local.m.get('cultifolio.backupNudgeDone'))).toBeGreaterThanOrEqual(before);
      backupReminder.hidden = false;
      vi.stubGlobal('sessionStorage', store());
      expect(nudgeHidden()).toBe(true);
      expect(nudgePutAwayAt()).toBeGreaterThanOrEqual(before);
      local.m.set('cultifolio.backupNudgeDone', '1'); // kept before round 177: long ago
      expect(nudgePutAwayAt()).toBe(1);
    } finally {
      backupReminder.hidden = false;
      vi.unstubAllGlobals();
    }
  });
});

describe('r177a a newer storage version', () => {
  it('is said in words where the collection opens', () => {
    const src = readFileSync('src/lib/db/collection.svelte.ts', 'utf8');
    expect(src).toContain("This device's storage was opened by a newer version of Cultifolio than this page. Your collection is safe and unchanged.");
    expect(src).toMatch(/VersionError/);
  });
});
