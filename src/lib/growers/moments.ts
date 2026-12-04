/**
 * When a grower is asked for a report (round 189; the review hand-off's 65.1, 65.24, 65.26), worked out on the device
 * from what the record already holds. Nothing is sent and nothing is counted. Pure but for the restore mark, which is
 * this device's (`cultifolio.lastRestore`, written by a restore from a backup).
 *
 * - A plant: its first flowering recorded; a year held, or five, only the latest that applies (five years is not
 *   followed by one year). No anniversary for a record made in the last 30 days (a plant typed in or imported with an
 *   old date is not a year's experience here), and nothing at all for 30 days after an import or a restore.
 * - A batch: its seedlings potted up, else its first germination; one card at a time, and none while its loss offer is
 *   asked. A batch's losses are asked about only when it is given up or has lost half or more of those that came up.
 * - One "Not now" quiets every moment the page offered then, until a new one arrives (`moment-<id>`, `quiet`); the
 *   round 162 answer, one moment declined (`moment-<id>-<k>`), is still read.
 */
export type MomentK = 'flower' | 'year1' | 'year5' | 'germ' | 'potted';
export interface Moment { k: MomentK; text: string }

export const QUIET_DAYS = 30;
export const LAST_RESTORE = 'cultifolio.lastRestore';
const DAY = 86_400_000;

/** Marks this device as restored from a backup now. */
export function markRestore(now = Date.now()): void {
  try { localStorage.setItem(LAST_RESTORE, String(now)); } catch { /* private mode: no mark, and offers as before */ }
}
/** Whether this device was restored from a backup in the last `days` days. */
export function restoredWithin(now = Date.now(), days = QUIET_DAYS): boolean {
  try {
    const t = Number(localStorage.getItem(LAST_RESTORE));
    return Number.isFinite(t) && t > 0 && now - t >= 0 && now - t < days * DAY;
  } catch { return false; }
}

export const MOMENT_TEXT: Record<MomentK, string> = {
  flower: 'First flowering recorded. Write up how you grew it to here?',
  year5: 'Five years with this plant. Write up what you have learned?',
  year1: 'A year with this plant. Write up what you have learned?',
  potted: 'Seedlings potted up. Write up how you raised them?',
  germ: 'First germination recorded. Write up how you sowed them?'
};
const m = (k: MomentK): Moment => ({ k, text: MOMENT_TEXT[k] });

export function plantMoments(p: { growing: boolean; heldDays: number | null; flowered: boolean; madeDays: number | null; imported: boolean; restored: boolean }): Moment[] {
  if (!p.growing) return [];
  const fresh = p.madeDays != null && p.madeDays < QUIET_DAYS;
  if (p.restored || (fresh && p.imported)) return [];
  const out: Moment[] = [];
  if (p.flowered) out.push(m('flower'));
  if (!fresh && p.heldDays != null) {
    if (p.heldDays >= 5 * 365) out.push(m('year5'));
    else if (p.heldDays >= 365) out.push(m('year1'));
  }
  return out;
}

/** Whether a batch's losses are worth asking about: given up, or half or more of those that came up lost. */
export function batchLossAsked(b: { failed: boolean; germinated: number; lost: number }): boolean {
  return b.failed || (b.lost > 0 && b.lost * 2 >= Math.max(b.germinated, 1));
}

export function batchMoments(b: { veg: boolean; failed: boolean; germinated: number; potted: number; restored: boolean; lossAsked: boolean }): Moment[] {
  if (b.veg || b.failed || b.restored || b.lossAsked) return [];
  if (b.potted > 0) return [m('potted')];
  if (b.germinated > 0) return [m('germ')];
  return [];
}

/** The moment to show: the first one offered that no "Not now" has quieted. */
export function momentShown(moments: readonly Moment[], quiet: readonly string[], declined: (k: MomentK) => boolean): Moment | null {
  return moments.find((x) => !quiet.includes(x.k) && !declined(x.k)) ?? null;
}

/**
 * Whether the loss offer is answered: "Not now", or a loss report posted. A plant whose report says it was growing is
 * offered the loss report all the same (65.16), in its own words. A report kept before round 173 named no kind, and
 * counts as answered, as it did.
 */
export function lossAnswered(kept: Record<string, unknown> | null | undefined): boolean {
  if (!kept) return false;
  if (kept.declined === true) return true;
  return typeof kept.rid === 'string' && kept.reportKind !== 'growing';
}
