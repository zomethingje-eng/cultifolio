/**
 * Where the backup file goes on a phone (round 177; the review hand-off's 70.10 and 70.12).
 *
 * - `BIG_RESTORE_BYTES`: a restore reads the whole file into memory (io.ts `openBackup`), and a file larger than this is
 *   said first on a phone, before it is read. 300 MB is a working figure, not a measured one: what an iPhone's Safari
 *   manages has not been measured (the owner's iPhone test, docs/PLAN-IPHONE.md), and the record says so.
 * - `canShareFile`: the share sheet is offered beside Download where the browser can share a file (a touch device with
 *   `navigator.canShare({ files })`), so a phone can put the backup in Files, iCloud or Drive, and a share that resolves
 *   tells the app the file went somewhere.
 */
export const BIG_RESTORE_BYTES = 300 * 1024 * 1024;

/** A phone or tablet, by its pointer: a coarse primary pointer. */
export function phoneLike(): boolean {
  try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; } catch { return false; }
}

/** Whether the share sheet can take a zip of this name here: a touch device whose browser shares files. */
export function canShareFile(name: string): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function' || typeof File === 'undefined' || !phoneLike()) return false;
  try { return navigator.canShare({ files: [new File([new Uint8Array(0)], name, { type: 'application/zip' })] }); } catch { return false; }
}
