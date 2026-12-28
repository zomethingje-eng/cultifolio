/**
 * A measurement half typed, kept while the reader goes to Settings by the form's own link and comes back (round 436; an
 * outside review of 28 December 2026: the figures, the date and the note were gone). It is held in the open page's memory
 * and nowhere else: a note is the grower's private words, and the browser's storage would hold them in the clear beside a
 * collection that may be encrypted (the reviewer's reply 137). A reload lets it go. The draft names its plant, so no other
 * plant's page takes it, and the length unit its figures were typed in: the form then stays in that unit, whatever
 * Settings says now, since 25 typed in millimetres is not 25 inches.
 */
import type { LengthUnits } from '$lib/ui/prefs.svelte';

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

let held: MeasureDraft | null = null;
export function keepMeasure(m: MeasureDraft): void { held = m; }
export function dropMeasure(): void { held = null; }
/** This plant's draft, once; null when there is none or it is another plant's. */
export function takeMeasure(acc: string): MeasureDraft | null {
  if (held?.acc !== acc) return null;
  const m = held;
  held = null;
  return m;
}
