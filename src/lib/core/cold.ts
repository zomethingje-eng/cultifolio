/**
 * A cold night (round 138; GROWERS round 32 b): a plant's line of type `cold`, holding
 *
 *   lowC     the lowest temperature at the plant, stored in °C (entered in the reader's unit)
 *   roots    dry, damp or wet at the time; optional
 *   outcome  unharmed, marked, died back, or died; optional, and unset reads "not said"
 *
 * Two figures, never merged:
 *   - "The coldest night it has come through": the lowest cold-night line whose outcome is not "died" (`cameThrough`).
 *   - "The space gets no colder than": the space's `floorC`, which the grower set. A setting, not an event.
 * A cold night recorded for a whole space is written by a place-wide action (`auto`), so it never counts as the plant
 * being seen. Pure.
 */

export type Roots = 'dry' | 'damp' | 'wet';
export type Outcome = 'unharmed' | 'marked' | 'diedback' | 'died';
export const ROOTS: ReadonlyArray<{ k: Roots; label: string }> = [
  { k: 'dry', label: 'dry' },
  { k: 'damp', label: 'damp' },
  { k: 'wet', label: 'wet' }
];
export const OUTCOMES: ReadonlyArray<{ k: Outcome; label: string }> = [
  { k: 'unharmed', label: 'unharmed' },
  { k: 'marked', label: 'marked' },
  { k: 'diedback', label: 'died back' },
  { k: 'died', label: 'died' }
];
export const rootsLabel = (r: string | null | undefined): string | null => ROOTS.find((x) => x.k === r)?.label ?? (r || null);
/** An unset outcome reads "not said" (rule 2: not checked is never said as none). */
export const outcomeLabel = (o: string | null | undefined): string => OUTCOMES.find((x) => x.k === o)?.label ?? (o || 'not said');

/** The lowest temperature the frost watch and the forms accept, as a space's floor is checked: −50 to 50 °C. */
export const LOW_RANGE = { min: -50, max: 50 } as const;

export interface ColdLine {
  id?: string;
  d: string;
  t: string;
  lowC?: number | null;
  roots?: string | null;
  outcome?: string | null;
  _deleted?: boolean;
}

/** The lowest cold night a plant came through: outcome not "died", lowest first, the earliest day on a tie. */
export function cameThrough<T extends ColdLine>(lines: readonly T[]): T | null {
  let best: T | null = null;
  for (const e of lines) {
    if (e._deleted || e.t !== 'cold' || typeof e.lowC !== 'number' || !Number.isFinite(e.lowC) || e.outcome === 'died') continue;
    if (!best || e.lowC < best.lowC! || (e.lowC === best.lowC && e.d < best.d)) best = e;
  }
  return best;
}

/** A cold line's words after its type: "−3.5 °C · roots dry · marked", the temperature in the reader's unit by `temp`. */
export function coldWords(e: ColdLine, temp: (c: number) => string): string {
  return [typeof e.lowC === 'number' ? temp(e.lowC) : '', e.roots ? `roots ${rootsLabel(e.roots)}` : '', e.outcome ? outcomeLabel(e.outcome) : 'outcome not said'].filter(Boolean).join(' · ');
}
