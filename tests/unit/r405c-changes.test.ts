/**
 * Round 405: /changes says first what a reader may have to check, and which printed figures moved.
 *
 * 1. `check` marks round 392's import and `figures` the rounds that moved figures, each a plain sentence.
 * 2. Round 392's entry says what its own record says could be copied, and that it was corrected.
 * 3. The months hold every round once, in the list's order.
 *
 * On a0e3518d, read from its code and not run there: all fail (no such fields, and "dates ... and notes were not affected").
 */
import { it, expect } from 'vitest';
import { ROUNDS, byMonth } from '$lib/changes/rounds';

it('r405c 1: the two short lists', () => {
  expect(ROUNDS.filter((r) => r.check).slice(0, 3).map((r) => r.n)).toEqual([442, 423, 413]); // round 457: 442's, a light retyped as lux
  expect(ROUNDS.filter((r) => r.figures).map((r) => r.n)).toEqual(expect.arrayContaining([391, 395, 398, 401]));
  for (const r of ROUNDS) for (const t of [r.check, r.figures]) if (t) { expect(t).toMatch(/^[A-Z][^—!]*\.$/); expect(t.split(/\s+/).length, `round ${r.n}`).toBeLessThanOrEqual(40); }
});
it('r405c 2: round 392, corrected', () => {
  const t = ROUNDS.find((r) => r.n === 392)!.lines.join(' ');
  for (const w of ['pot', 'collector', 'clone', 'locality and date collected', 'who identified the plant and when', 'your own fields', 'no longer held']) expect(t).toContain(w);
  expect(t).toContain('Corrected on 25 December 2026');
  expect(t).not.toMatch(/dates, sources, spaces and notes were not affected/);
});
it('r405c 3: by month', () => {
  const m = byMonth();
  expect(m.flatMap((x) => x.rounds)).toEqual([...ROUNDS]);
  expect(new Set(m.map((x) => x.month)).size).toBe(m.length);
  expect(m.at(-1)!.month).toBe('October 2026');
});
