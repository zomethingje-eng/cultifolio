/**
 * r370a (round 370; Design's reply 6 and the reviewer's reply 78, 22 December 2026).
 * 1. Compare's first row never holds the cold floor: a side with no yearly lows says so, with no figure; each leading row
 *    names its source.
 * 2. A picker row of another genus, found by a similar spelling, shows the English name it is near, or is left out.
 * 3 and 4. A result found by an older name says which (`foundBy`), in the box and on the results page alike.
 * On 56f91330: all FAILED (the floor with a note; "similar spelling, another genus"; no `foundBy`).
 */
import { describe, expect, it } from 'vitest';
import { PAIR_ROWS, type PairSide } from '$lib/ui/front-pair';
import { localRow, type Hit } from '$lib/ui/picker-rows';
import { foundBy } from '$lib/ui/ref/searched';

const side = (o: Partial<PairSide>): PairSide => ({ slug: 'a-b', name: 'A b', coldTypical: 3.7, coldIsMean: true, coldRecord: -2, warmHigh: 30, rainMm: 100, light: null, place: null, src: {} as never, ...o });

describe('r370a', () => {
  it('1: the first row is the yearly lows\' mean or a sentence, never the cold floor', () => {
    const cold = PAIR_ROWS[0];
    expect(cold.cell(side({}), 'metric' as never)).toMatch(/^3\.7/);
    expect(cold.cell(side({ coldIsMean: false }), 'metric' as never)).toBeNull();
    expect(cold.none).toBe('no yearly lows on this page');
    expect(PAIR_ROWS.map((r) => r.src)).toEqual(['NASA POWER', 'NASA POWER', 'CHELSA', 'CHELSA', 'CHELSA']);
  });
  const hit = (name: string, common: string, commons: string[] = []) => ({ slug: name.toLowerCase().replace(' ', '-'), name, family: 'F', common, commons, gbif: 5 }) as unknown as Hit;
  it('2: a near row says why it is there, or is not there', () => {
    expect(localRow('Mums lilly', hit('Canna indica', 'Indian shot'), true)).toMatchObject({ far: true, unread: true });
    expect(localRow('jade plent', hit('Crassula ovata', 'Jade plant'), true)).toMatchObject({ nearName: 'Jade plant' });
    expect(localRow('polyphylla', hit('Lupinus polyphyllus', 'Large-leaved lupine'), true).unread).toBeUndefined(); // the epithet typed, one letter off
    expect(localRow('Copiapoa cinera', hit('Copiapoa cinerea', 'Copiapoa'), true).unread).toBeUndefined(); // guard: the genus typed
    expect(localRow('jade plant', hit('Crassula ovata', 'Jade plant'), false).unread).toBeUndefined(); // guard: not a near row
  });
  it('3: the older name a result was found by is said', () => {
    const h = { slug: 'dracaena-trifasciata', name: 'Dracaena trifasciata', older: [], syn: ['Sansevieria trifasciata'] } as never;
    expect(foundBy('Dracaena trifasciata', h)).toBe('');
    expect(foundBy('Sansevieria trifasciata', h)).toBe('older name: Sansevieria trifasciata');
  });
  it('4: the results page says the older name on its row', async () => {
    const { render } = await import('svelte/server');
    const Page = (await import('../../src/routes/search/+page.svelte')).default;
    const hits = [{ key: 'k1', slug: 'dracaena-trifasciata', name: 'Dracaena trifasciata', family: 'Asparagaceae', syn: ['Sansevieria trifasciata'], older: [], commons: [], origin: [], photos: 0, open: 0 }];
    const draw = (q: string) => render(Page as never, { props: { data: { q, state: 'answered', at: 0, page: 50, browse: [], answer: { hits, total: 1, kept: 1 } } } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
    expect(draw('Sansevieria trifasciata')).toContain('older name: Sansevieria trifasciata');
    expect(draw('Dracaena trifasciata')).not.toContain('older name'); // guard
  });
});
