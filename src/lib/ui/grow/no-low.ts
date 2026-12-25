/** What a species' sheet says of its climate, as far as this rule reads it. */
export type LowIn = { status: string; extremes?: unknown; extremesStatus?: string };

/**
 * Why Today has no cold figure to set beside the forecast for a species, in a sentence; null where it has one (the reviewer's
 * reply 101: a plant whose figure went was left out of the list without a word, as if all were well). `c` is its sheet's
 * climate, undefined where the reference holds no page under the name. The species page says each reason in full
 * (`notDerived`, $lib/ui/ref/cold-words): not imported here, since the species page's first download would carry the join.
 */
export function whyNoLow(c: LowIn | undefined): string | null {
  if (!c) return 'This reference has no page under this name.';
  if (c.status === 'none') return 'Its page has no habitat climate, and says why.';
  if (c.status !== 'ok') return 'Its habitat climate is not read yet: not checked, not none.';
  if (c.extremes && !c.extremesStatus) return null;
  if (c.extremesStatus === 'sea') return 'Its weather cell is mostly sea, and nights are read only from a cell that is mostly land.';
  if (c.extremesStatus === 'lapse') return "Its cold figures were set aside, because they do not fit the habitat's height or months. Its page says which.";
  if (c.extremesStatus === 'coarse') return "Its records are placed too loosely to read a night's low from.";
  if (c.extremesStatus === 'refused') return 'NASA POWER did not answer when its page was built: not checked, not none.';
  return 'No daily series was read for its page.';
}
