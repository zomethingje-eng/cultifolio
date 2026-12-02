import type { PageServerLoad } from './$types';
import { lists, speciesCards, tallies } from '$lib/server/growers-read';
import { sortItems, sortOf } from '$lib/growers/sort';
import { unitsFor } from '$lib/server/units';
import { genusOf } from '$core/names';
import type { Report } from '$lib/growers/report';

/** Every live report, newest first or as `?sort=` asks (round 149); with ?species=<page key>, one species' reports, from its one object; with ?genus=<Genus>, the reports on the species of one genus, each on its own species (round 161). Each grower's Helpful tally beside their name. */
export const load: PageServerLoad = async ({ platform, url, cookies, request, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const units = unitsFor(cookies, request);
  const sort = sortOf(url.searchParams.get('sort'));
  const species = url.searchParams.get('species');
  if (species && /^[a-z]\d+$/.test(species)) {
    const s = await speciesCards(platform, species);
    const cards = s ? sortItems(s.cards.map((c) => ({ ...c, key: species })), sort) : null;
    return { units, species, genus: null, sort, cards, tallies: cards ? await tallies(platform, [...new Set(cards.map((c) => c.grower.id))]) : {} };
  }
  const l = await lists(platform);
  const genus = url.searchParams.get('genus')?.trim() || null;
  if (!l) return { units, species: null, genus, sort, cards: null, tallies: {} };
  const keys = [...new Set(l.reports.map((r) => r.key))];
  const byKey = new Map(await Promise.all(keys.map(async (k) => [k, (await speciesCards(platform, k))?.cards ?? []] as const)));
  const all = l.reports.flatMap((r) => { const c = byKey.get(r.key)?.find((x) => x.rid === r.rid); return c ? [{ ...c, key: r.key }] : []; });
  const cards = genus ? all.filter((c) => genusOf((c.report as Report).species.name) === genus) : all;
  return { units, species: null, genus, sort, cards: sortItems(cards, sort), tallies: await tallies(platform, [...new Set(cards.map((c) => c.grower.id))]) };
};
