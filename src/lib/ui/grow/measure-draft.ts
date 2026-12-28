/**
 * A measurement half typed, kept while the reader goes to Settings by the form's own link and comes back (round 436; an
 * outside review of 28 December 2026: the figures, the date and the note were gone). As the drafts of $lib/ui/grow/keep-draft:
 * one key of the tab's session storage, read once and taken off, and nothing typed in the address. The draft names its
 * plant, so no other plant's page takes it, and the length unit its figures were typed in: the form then stays in that
 * unit, whatever Settings says now, since 25 typed in millimetres is not 25 inches.
 */
import type { LengthUnits } from '$lib/ui/prefs.svelte';

export const MEASURE_DRAFT = 'cultifolio.measureDraft';
export interface MeasureDraft {
  /** The plant, by its identity. */
  acc: string;
  d: string;
  note: string;
  measures: Record<string, string | number | null>;
  unit: LengthUnits;
  /** The line of the log being corrected, else null: a new one. */
  line: string | null;
}

export function keepMeasure(m: MeasureDraft): void {
  try { sessionStorage.setItem(MEASURE_DRAFT, JSON.stringify(m)); } catch { /* a tab that stores nothing: the form opens empty, as it did */ }
}
export function dropMeasure(): void {
  try { sessionStorage.removeItem(MEASURE_DRAFT); } catch { /* it goes with the tab */ }
}
/** This plant's draft, once; null when there is none, it is another plant's, or it cannot be read. */
export function takeMeasure(acc: string): MeasureDraft | null {
  let m: Partial<MeasureDraft> | null = null;
  try { m = JSON.parse(sessionStorage.getItem(MEASURE_DRAFT) ?? 'null') as Partial<MeasureDraft> | null; } catch { dropMeasure(); return null; }
  if (!m || m.acc !== acc) return null;
  dropMeasure();
  if (typeof m.d !== 'string' || (m.unit !== 'mm' && m.unit !== 'in') || !m.measures || typeof m.measures !== 'object') return null;
  const measures = Object.fromEntries(Object.entries(m.measures).filter(([, v]) => typeof v === 'number' || typeof v === 'string'));
  return { acc, d: m.d, note: typeof m.note === 'string' ? m.note : '', measures, unit: m.unit, line: typeof m.line === 'string' ? m.line : null };
}
