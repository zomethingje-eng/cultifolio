/**
 * Round 433 (docs/REVIEW-ROUND-433.md): the lens follows the list. A region's page has links to the next one, which draw it in the same
 * page, so the lens read of the first list stood over the second. Now it reads again, and "Yours" of the first is let go. The species
 * "Yours" shows are the lens's own, as the server's tiles say them: the native range with the page's region first, "only here" where so.
 *
 * On b2741a37: FAILED (the second region's page counted the first's; no `items`).
 */
import { it, expect, vi } from 'vitest';

const col = { ready: true, failed: false, accessions: [{ id: 'a', acc: '1', taxonName: 'Aus bus', status: 'growing' }, { id: 'b', acc: '2', taxonName: 'Aus cus', status: 'growing' }] };
const e = (slug: string, origin: string[], o = {}) => [slug, { slug, name: slug.replace('-', ' ').replace('a', 'A'), origin, climate: 'ok', night: 3, low: 1, gbif: 1, ...o }] as const;
vi.mock('$lib/db/collection.svelte', () => ({ collection: col }));
vi.mock('$lib/ui/index.svelte', () => ({
  entriesOr: async () => new Map([e('aus-bus', ['Peru', 'Chile North'], { rec: 3 }), e('aus-cus', ['Peru'], { climate: 'refused', night: undefined, low: undefined })]),
  isUnreached: () => false
}));
const { LensState } = await import('$lib/browse/lens-state.svelte');

it('r433b: another region, another lens', async () => {
  let native = ['Chile North'];
  const ls = new LensState(() => ({ kind: 'region', native }));
  await ls.read();
  expect(ls.lens?.species.map((s) => s.slug)).toEqual(['aus-bus']);
  ls.show = 'mine';
  const like = { rain: null, yr: undefined, night: 1 } as never;
  expect(ls.items({ items: [like], lows: true })).toEqual([expect.objectContaining({ slug: 'aus-bus', where: 'Chile North, Peru', only: false, climate: 'climate known', climateKnown: true, night: 3, low: 1, rec: 3, rain: null, grown: null })]);
  expect('yr' in ls.items({ items: [like], lows: true })[0]).toBe(false); // a column this build lacks is lacking here too
  native = ['Peru'];
  await ls.read();
  expect(ls.show).toBe('all');
  expect(ls.lens?.species.map((s) => s.slug)).toEqual(['aus-bus', 'aus-cus']);
  expect(ls.items({ items: [like], lows: true })[1]).toMatchObject({ where: 'Peru', only: true, climate: 'climate not checked', climateKnown: false, low: null });
  ls.show = 'mine';
  await ls.read(); // the same list, its plants changed: the choice stays
  expect(ls.show).toBe('mine');
});
