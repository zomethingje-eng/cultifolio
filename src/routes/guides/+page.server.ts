import type { PageServerLoad } from './$types';
import { guides } from '$lib/server/guides';
import { guideCounts, lists, speciesCards, tallies } from '$lib/server/growers-read';
import { REPORT_SORTS, orderReports, sortItems, sortOf } from '$lib/growers/sort';
import { unitsFor } from '$lib/server/units';
import { genusOf } from '$core/names';
import { PAGE_SIZE, pageOf, pageParam } from '$lib/growers/paging';
import { plantOfKey, plantsOf } from '$lib/server/growers-species';
import { PLANTS_ALL } from '$lib/growers/plant-rows';
import { lostAmong } from '$lib/growers/card';
import type { Report } from '$lib/growers/report';
import { countRender } from '$lib/browse/load.server';

/**
 * The one list of guides (round 458: growers' reports and guides made one thing; this was /growers/reports, and /guides the
 * editor's files alone): those growers posted, and the longer ones the editor added (`editors`), on the first page or
 * under the genus or species each covers.
 *
 * Every live guide posted, newest first or as `?sort=` asks (round 149); with ?species=<page key>, one species' guides, from
 * its one object; with ?genus=<Genus>, the guides on the species of one genus, each on its own species (round 161).
 * Each grower's Helpful tally beside their name.
 *
 * Round 189's batch, round 191 (the review hand-off's 65.19): a species whose object does not answer is counted and said
 * ("Reports on 2 species could not be read just now"), never dropped without a word, and when none answers the page says
 * the reports could not be read, never "No reports yet" (rule 2). The list is paged at 50 (`?page=`): newest and oldest
 * read only the objects of the page's reports; Most helpful, From records first and a genus need every card, to order or to name the genus.
 * Each render is counted under the `render` bucket, as the browse pages are: a page past the address's allowance is a 429
 * in words.
 *
 * Round 442: one plant's list opens From records first, the order its species page picks by, and names the plant (`plant`).
 *
 * Round 436: over the whole list, the plants that have a report (`plants`; null where the list is one plant's or a genus's).
 */
export const load: PageServerLoad = async ({ platform, url, fetch, cookies, request, setHeaders, getClientAddress }) => {
  await countRender(platform, getClientAddress);
  setHeaders({ 'cache-control': 'no-store' });
  const units = unitsFor(cookies, request);
  const page = pageParam(url.searchParams.get('page'));
  const species = url.searchParams.get('species');
  const onePlant = !!species && /^[a-z]\d+$/.test(species), usual = onePlant ? 'record' as const : 'newest' as const;
  const sort = sortOf(url.searchParams.get('sort'), usual, REPORT_SORTS);
  const files = guides().length ? await guideCounts(platform) : {};
  const editorsOf = (covers: (c: { rank: string; name: string }) => boolean) => sortItems(guides().filter((g) => g.head.covers.some(covers)).map((g) => ({ name: g.name, title: g.head.title, by: g.head.by, covers: g.head.covers, written: g.head.updated ?? g.head.written, helpful: files[g.name] ?? 0 })), sort === 'record' ? 'newest' : sort);
  if (onePlant) {
    const [s, plant] = await Promise.all([speciesCards(platform, species), plantOfKey(platform, fetch, species)]);
    const all = s ? orderReports(s.cards.map((c) => ({ ...c, key: species })), sort) : null;
    const p = all ? pageOf(all, page) : null;
    const editors = plant ? editorsOf((c) => c.name === plant.name || (c.rank === 'genus' && c.name === genusOf(plant.name))) : [];
    return { editors, units, species, plant, genus: null, usual, sort, page: p?.page ?? 1, pages: p?.pages ?? 1, total: all?.length ?? null, lost: all ? lostAmong(all.map((c) => c.report)) : null, unread: s ? 0 : 1, plants: null, cards: p?.items ?? null, tallies: p ? await tallies(platform, [...new Set(p.items.map((c) => c.grower.id))]) : {} };
  }
  const l = await lists(platform);
  const genus = url.searchParams.get('genus')?.trim() || null;
  const editors = page > 1 ? [] : editorsOf((c) => !genus || genusOf(c.name) === genus);
  if (!l) return { editors, units, species: null, plant: null, genus, usual, sort, page: 1, pages: 1, total: null, lost: null, unread: 0, plants: null, cards: null, tallies: {} };
  // The reports whose objects are read: the page's own, where the order needs nothing from the cards; else all.
  const wholeList = sort === 'helpful' || sort === 'record' || !!genus;
  const listed = wholeList ? l.reports : pageOf(sortItems(l.reports, sort), page).items;
  const keys = [...new Set(listed.map((r) => r.key))];
  const read = new Map(await Promise.all(keys.map(async (k) => [k, (await speciesCards(platform, k))?.cards ?? null] as const)));
  const unread = [...read.values()].filter((c) => c === null).length;
  if (keys.length && unread === keys.length) return { editors, units, species: null, plant: null, genus, usual, sort, page: 1, pages: 1, total: null, lost: null, unread, plants: null, cards: null, tallies: {} };
  const found = listed.flatMap((r) => { const c = read.get(r.key)?.find((x) => x.rid === r.rid); return c ? [{ ...c, key: r.key }] : []; });
  const kept = genus ? found.filter((c) => genusOf((c.report as Report).species.name) === genus) : found;
  const ordered = orderReports(kept, sort);
  const plants = genus ? null : ((await plantsOf(platform, fetch, sortItems(l.reports, 'newest'), PLANTS_ALL)) ?? 'unread' as const);
  const p = wholeList ? pageOf(ordered, page) : { items: ordered, page: Math.min(page, Math.max(1, Math.ceil(l.reports.length / PAGE_SIZE))), pages: Math.max(1, Math.ceil(l.reports.length / PAGE_SIZE)) };
  return { editors, units, species: null, plant: null, genus, usual, sort, page: p.page, pages: p.pages, total: wholeList ? kept.length : l.reports.length,
    // Round 458: how many are of plants that died, where every guide counted was read; the registry's rows do not say.
    lost: !unread && kept.length === (wholeList ? kept.length : l.reports.length) ? lostAmong(kept.map((c) => c.report)) : null, unread, plants, cards: p.items, tallies: await tallies(platform, [...new Set(p.items.map((c) => c.grower.id))]) };
};
