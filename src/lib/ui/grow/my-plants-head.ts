/**
 * Round 274 (UX-5 6.1, board 29): the words at the head of My plants, as rules the page and its tests share.
 *
 * - The count under the title: growing plants, spaces and batches in progress, each said only when there is one
 *   ("12 growing · 4 spaces · 1 batch"; "3 growing" for a collection with no space and no batch yet).
 * - The line that leads to Today: the plants Today lists to look at, counted as Today counts them (past a rhythm you
 *   set, or not seen at a stock check), and where they are. Shown only when there is one.
 * - The first visit's lead and the example's card.
 */

/** The first visit's lead: the sync clause as the live wording has it (UX-5 amendment 3). */
export const FIRST_LEAD = 'A record of your own: plants, spaces, seed batches and a log. Kept on this device unless you turn on sync. No account is needed.';

/** The example's card. Its counts are the example's own (tests/unit/r274a holds them to demo-seed). */
export const EXAMPLE_CARD = {
  head: 'See it with plants in it',
  body: 'An example collection of 12 plants in 4 spaces. It is kept apart from your own, and leaving deletes it.'
} as const;

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** "12 growing · 4 spaces · 1 batch": spaces and batches only when there is one. */
export function countWords(growing: number, spaces: number, batches: number): string {
  return [`${growing} growing`, spaces ? many(spaces, 'space', 'spaces') : '', batches ? many(batches, 'batch', 'batches') : ''].filter(Boolean).join(' · ');
}

/** The plants Today lists to look at, and the spaces they are in (null: no space). */
export interface LookLine { n: number; spaces: Array<string | null> }

/**
 * Today's count (src/routes/today/+page.svelte, `todo`): each growing plant once, if it is due by its rhythm (which
 * already leaves out a plant its space keeps dry, one left dry lately and one watered ahead of today) or not seen at a
 * stock check. Null when there is none, so the line is not drawn.
 */
export function lookLine<A extends { status: string }>(plants: readonly A[], due: (a: A) => boolean, unseen: (a: A) => boolean, spaceOf: (a: A) => string | null): LookLine | null {
  let n = 0;
  const spaces = new Set<string | null>();
  for (const a of plants) {
    if (a.status !== 'growing' || !(due(a) || unseen(a))) continue;
    n++;
    spaces.add(spaceOf(a));
  }
  return n ? { n, spaces: [...spaces] } : null;
}

/** After the count: the one space by its own name, else how many spaces. */
export function lookWhere(l: LookLine, name: (id: string) => string): string {
  if (l.spaces.length === 1) return l.spaces[0] ? name(l.spaces[0]) : 'no space';
  return many(l.spaces.length, 'space', 'spaces');
}

/** Today's own count, in plants as My plants' line says it (round 436: "2 spaces to look at" stood under a line of "3 to look at today"). */
export const plantsToLook = (n: number): string => `${many(n, 'plant', 'plants')} to look at`;
/** The line that asks for the hemisphere, with how many of the plants to look at it is about: `n` of `all`. */
export function hemisphereAsk(n: number, all: number): string {
  const ask = `ay which hemisphere you grow in to see ${n === 1 ? "it grouped by its habitat's season" : "them grouped by their habitat's season"}.`;
  return n >= all ? `S${ask}` : `For ${n === 1 ? 'one' : n} of the ${all}: s${ask}`;
}
