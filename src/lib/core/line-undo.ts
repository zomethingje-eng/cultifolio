/**
 * A log line that also set the plant, and what removing it does (round 394). A repot into a new medium is its line and the
 * plant's medium in one commit, a death its line and the plant's status; removing the line took the line alone, so the
 * plant kept the pot of a repotting recorded by mistake, or stayed dead with no death in its log.
 *
 * The line now keeps `was`: the plant's values of exactly the fields its own write set, null where one was unset. Removed,
 * they go back in the same commit, and only while the plant still holds what the line set: a plant changed since keeps the
 * change. A line written before has no `was`, and nothing is guessed for it: the page says what stays.
 */
export type Fields = Record<string, unknown>;
export interface LogLine { id: string; t: string; d: string; was?: Fields | null }

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const holds = (rec: Fields, set: Fields) => Object.entries(set).every(([k, v]) => same(rec[k], v));

/** The plant's values of the fields about to be set on it. */
export const wasOf = (plant: object | null | undefined, set: Fields): Fields => Object.fromEntries(Object.keys(set).map((k) => [k, (plant as Fields | null | undefined)?.[k] ?? null]));

const MED = ['medStep', 'medPct', 'medParts', 'medOther', 'medPot', 'medWhy'];
/** What a line set on the plant, read back from the line; null for a line that set nothing. */
function setBy(line: LogLine): Fields | null {
  const l = line as unknown as Fields;
  if (line.t === 'death') return { status: 'dead', deacc: 'died', deaccOn: line.d };
  if (line.t !== 'repot') return null;
  const keys = line.was ? MED.filter((k) => k in line.was!) : MED.filter((k) => l[k] != null);
  return keys.length ? Object.fromEntries(keys.map((k) => [k, l[k] ?? null])) : null;
}

export interface Removal {
  /** What the line set on the plant, for the removal's own Undo. */
  set: Fields | null;
  /** What goes back on the plant with the line's removal; null for nothing. */
  back: Fields | null;
  /** A later repot that was made from this line's medium: with this line gone it was made from the one before. */
  relink: { id: string; was: Fields; had: Fields } | null;
  /** What the plant keeps although the line goes, for the page to say. */
  stays: 'mix' | 'dead' | null;
}
export function removalOf(line: LogLine, plant: object | null | undefined, lines: readonly LogLine[]): Removal {
  const p = plant as Fields | null | undefined, set = setBy(line);
  const none: Removal = { set, back: null, relink: null, stays: null };
  if (!p || !set) return none;
  if (line.was) {
    // What goes back may be more than what is compared (a death's note, which the grower may have put right since): the
    // removal's Undo has the plant's own value of each, so the note comes back too (round 399).
    if (holds(p, set)) return { ...none, set: { ...wasOf(p, line.was), ...set }, back: line.was };
    // The repot after this one, by its day; of one day, the later in the list, which runs newest first (round 399: the
    // first that fitted was the newest, and a mix used twice relinked the wrong repot).
    const fits = line.t !== 'repot' ? [] : lines.filter((x) => x.id !== line.id && x.t === 'repot' && x.d >= line.d && !!x.was && Object.keys(set).some((k) => k in x.was!) && Object.entries(set).every(([k, v]) => !(k in x.was!) || same(x.was![k], v)));
    const next = fits.reduce<LogLine | undefined>((a, x) => (!a || x.d <= a.d ? x : a), undefined);
    if (next) return { ...none, relink: { id: next.id, had: next.was!, was: { ...next.was!, ...Object.fromEntries(Object.entries(line.was).filter(([k]) => k in next.was!)) } } };
  }
  if (line.t === 'death') return { ...none, stays: p.status === 'dead' && !lines.some((x) => x.id !== line.id && x.t === 'death') ? 'dead' : null };
  // The mix is the line's still, and nothing goes back: a line of before round 394, or the pot or the why corrected since (round 399).
  const mix = Object.fromEntries(Object.entries(set).filter(([k, v]) => ['medStep', 'medPct', 'medParts', 'medOther'].includes(k) && v != null));
  return { ...none, stays: Object.keys(mix).length ? (holds(p, mix) ? 'mix' : null) : !line.was && holds(p, set) ? 'mix' : null };
}
