import type { PageServerLoad } from './$types';
import { lists, speciesCards } from '$lib/server/growers-read';
import { unitsFor } from '$lib/server/units';

/** Every live report, newest first; with ?species=<page key>, one species' reports, from its one object. */
export const load: PageServerLoad = async ({ platform, url, cookies, request, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const units = unitsFor(cookies, request);
  const species = url.searchParams.get('species');
  if (species && /^[a-z]\d+$/.test(species)) {
    const s = await speciesCards(platform, species);
    return { units, species, cards: s ? s.cards.map((c) => ({ ...c, key: species })) : null };
  }
  const l = await lists(platform);
  if (!l) return { units, species: null, cards: null };
  const keys = [...new Set(l.reports.map((r) => r.key))];
  const byKey = new Map(await Promise.all(keys.map(async (k) => [k, (await speciesCards(platform, k))?.cards ?? []] as const)));
  const cards = l.reports.flatMap((r) => { const c = byKey.get(r.key)?.find((x) => x.rid === r.rid); return c ? [{ ...c, key: r.key }] : []; });
  return { units, species: null, cards };
};
