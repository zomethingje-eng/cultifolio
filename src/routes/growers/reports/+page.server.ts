import type { PageServerLoad } from './$types';
import { lists, speciesCards, tallies } from '$lib/server/growers-read';
import { sortItems, sortOf } from '$lib/growers/sort';
import { unitsFor } from '$lib/server/units';

/** Every live report, newest first or as `?sort=` asks (round 149); with ?species=<page key>, one species' reports, from its one object. Each grower's Helpful tally beside their name. */
export const load: PageServerLoad = async ({ platform, url, cookies, request, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const units = unitsFor(cookies, request);
  const sort = sortOf(url.searchParams.get('sort'));
  const species = url.searchParams.get('species');
  if (species && /^[a-z]\d+$/.test(species)) {
    const s = await speciesCards(platform, species);
    const cards = s ? sortItems(s.cards.map((c) => ({ ...c, key: species })), sort) : null;
    return { units, species, sort, cards, tallies: cards ? await tallies(platform, [...new Set(cards.map((c) => c.grower.id))]) : {} };
  }
  const l = await lists(platform);
  if (!l) return { units, species: null, sort, cards: null, tallies: {} };
  const keys = [...new Set(l.reports.map((r) => r.key))];
  const byKey = new Map(await Promise.all(keys.map(async (k) => [k, (await speciesCards(platform, k))?.cards ?? []] as const)));
  const cards = l.reports.flatMap((r) => { const c = byKey.get(r.key)?.find((x) => x.rid === r.rid); return c ? [{ ...c, key: r.key }] : []; });
  return { units, species: null, sort, cards: sortItems(cards, sort), tallies: await tallies(platform, [...new Set(cards.map((c) => c.grower.id))]) };
};
