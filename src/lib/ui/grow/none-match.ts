/**
 * "No plants match", said with where it looked and what is elsewhere (round 394). A search held to one space, or to the
 * plants growing now, answered "No plants match" while the plant stood in the next room or under No longer held.
 */
export interface Held { id: string; space: string | null; state: 'growing' | 'archived' | 'gone' }
export interface Looked { words: string; spaces: string[]; states: 'growing' | 'all'; narrowed: string }
export interface Elsewhere { spaces: Array<{ id: string; n: number }>; more: number; hidden: number; archived: number; gone: number }

/** "No plants match “humilis” in Office, among the plants not photographed." */
export function lookedWords(l: Looked): string {
  const where = l.spaces.length ? ` in ${l.spaces.join(' or ')}` : '';
  if (!l.words && !where && !l.narrowed) return 'No plants match.';
  return `No plants${l.words ? ` match “${l.words}”` : ''}${where}${l.narrowed ? `${l.words || where ? ',' : ''} ${l.narrowed}` : ''}.`;
}

/**
 * What matches the words elsewhere: growing plants by space (the three with most, the rest as a count), growing plants the
 * view or a filter leaves out here, and plants not growing now. `inside`: whether a space is one the list was held to.
 */
export function elsewhere(match: readonly Held[], inside: ((space: string | null) => boolean) | null): Elsewhere {
  const by = new Map<string, number>();
  const out: Elsewhere = { spaces: [], more: 0, hidden: 0, archived: 0, gone: 0 };
  for (const m of match) {
    if (m.state === 'gone') out.gone++;
    else if (m.state === 'archived') out.archived++;
    else if (!inside || inside(m.space)) out.hidden++;
    else by.set(m.space ?? '', (by.get(m.space ?? '') ?? 0) + 1);
  }
  const all = [...by].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
  out.spaces = all.slice(0, 3);
  out.more = all.slice(3).reduce((n, x) => n + x.n, 0);
  return out;
}
