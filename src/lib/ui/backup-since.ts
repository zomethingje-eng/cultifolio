/**
 * The backup's age where the grower works (round 177; the review hand-off's 70.1 and 70.4): "Last backup 12 November. What you
 * added or changed since is on this device only. Back up" (round 365; it counted changes until then), on My plants and Today. Until round 176 nothing
 * asked for a second backup, ever: the line said "backup 92 d ago" in the same words as on day one, and one backup silenced
 * the iPhone sheet for good.
 *
 * What would be lost is judged, not the age alone: a collection that has not changed since its backup is not asked again
 * ("said once, not a nag"). The reminder comes back after 30 days with changes and no sync; on an iPhone or iPad in the
 * browser without sync, the "Keep your plants" sheet comes back once the backup is more than seven days old with changes
 * since (WebKit may clear a site's storage after seven days unused). Read on the device; nothing is sent.
 */
import { hlcWall } from '$core/log';
import { localDateOf } from '$core/dates';

/** Days after which a backup with changes since is asked for again, where there is no sync. */
export const AGAIN_DAYS = 30;
/** The same on an iPhone or iPad in the browser (the "Keep your plants" sheet). */
export const AGAIN_DAYS_IOS = 7;
const DAY_MS = 86_400_000;

/** The instant of a stored `lastBackup` mark, in ms; null for none or a mark that is no instant. */
export function backupMs(last: string | null | undefined): number | null {
  if (!last) return null;
  const t = Date.parse(last);
  return Number.isFinite(t) ? t : null;
}

/**
 * The changes in the log stamped after the backup: every stamp whose wall clock is past it, whichever device wrote it (a
 * change that came by sync is no more in the file than one made here). With no backup, every change.
 */
export function changesSince(stamps: readonly string[], lastMs: number | null): number {
  if (lastMs == null) return stamps.length;
  let n = 0;
  for (const t of stamps) { const w = hlcWall(t); if (Number.isFinite(w) && w > lastMs) n++; }
  return n;
}

export type Since = { last: string | null; changes: number; photos: number; /** The first write on this device's log, in ms (round 365): the first backup's line waits for a day or three plants. */ first?: number | null };
/** What the collection holds, for the line of a collection never backed up (round 365). */
export type Holds = { plants: number; batches: number };

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "12 November", and the year where it is not this one: "12 November 2025". */
export function dayWords(iso: string, today: string): string | null {
  const d = localDateOf(iso);
  if (!d) return null;
  const [y, m, dd] = d.split('-').map(Number);
  return `${dd} ${MONTH[m - 1]}${String(y) === today.slice(0, 4) ? '' : ` ${y}`}`;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/**
 * The line, in the grower's terms (round 365; Design's hand-off of 22 December 2026, stage 4): what is at risk, never a
 * count of changes, which counted a write a field ("22 changes" after one plant). "3 plants, their log and 4 photographs are
 * on this device only."; "Last backup 12 November. What you added or changed since is on this device only."; "Last backup
 * 12 November. Nothing added or changed since." A mark this device cannot read as a date is said as that, never as today.
 */
export function backupLine(s: Since, today: string, holds: Holds): string {
  const photos = s.photos ? count(s.photos, 'photograph', 'photographs') : '';
  if (!s.last) return `${heldWords(holds, photos)} on this device only.`;
  const day = dayWords(s.last, today);
  const head = day ? `Last backup ${day}` : 'Last backup on a date this device cannot read';
  if (!s.changes && !s.photos) return `${head}. Nothing added or changed since.`;
  return `${head}. What you added or changed since${photos ? `, ${photos} among it,` : ''} is on this device only.`;
}
/** "1 plant and its log are", "3 plants, 2 seed batches, their log and 4 photographs are"; "What you keep here is" with neither. */
function heldWords(h: Holds, photos: string): string {
  const things = [h.plants ? count(h.plants, 'plant', 'plants') : '', h.batches ? count(h.batches, 'seed batch', 'seed batches') : ''].filter(Boolean);
  if (!things.length) return 'What you keep here is';
  const all = [...things, `${h.plants + h.batches === 1 ? 'its' : 'their'} log`, ...(photos ? [photos] : [])];
  return `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]} are`;
}
/** Plants, or a day, before the first backup's line is shown under a list (round 365); /backup says it always. */
export const FIRST_LINE_PLANTS = 3;
export function firstLineDue(s: Since, holds: Holds, now = Date.now()): boolean {
  return !!s.last || holds.plants >= FIRST_LINE_PLANTS || (s.first != null && now - s.first >= DAY_MS);
}

/**
 * Whether the backup is asked for again (the reminder comes back, a "Not now" or "Hide" lapses): a backup older than
 * `days` with changes since, and no sync. A put-away counts as the start of the wait as a backup does, so "Not now" holds
 * for `days` and then lapses if there are changes. No backup at all is the tenth plant's rule (`nudgeDue`), not this.
 */
export function askAgain(o: { last: string | null | undefined; changes: number; photos?: number; synced: boolean; now: number; putAwayAt?: number | null; days?: number }): boolean {
  const lastMs = backupMs(o.last);
  if (lastMs == null || o.synced || !(o.changes + (o.photos ?? 0))) return false;
  const from = Math.max(lastMs, o.putAwayAt ?? 0);
  return o.now - from >= (o.days ?? AGAIN_DAYS) * DAY_MS;
}

/** What the vault holds since the last backup: read once a page opens, and again after a write. */
export async function readSince(photosSince: (ms: number) => number): Promise<Since> {
  const { getMeta, changeKeys } = await import('$lib/db/vault');
  const last = (await getMeta<string>('lastBackup')) ?? null;
  const ms = backupMs(last);
  const stamps = await changeKeys();
  let first: number | null = null;
  for (const t of stamps) { const w = hlcWall(t); if (Number.isFinite(w) && (first == null || w < first)) first = w; }
  return { last, changes: changesSince(stamps, ms), photos: photosSince(ms ?? 0), first };
}
