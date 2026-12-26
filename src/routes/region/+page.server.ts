import { redirect } from '@sveltejs/kit';
import { browseOf, corpusOf, countRender, canonicalSearch, toCanonical, BROWSE_CACHE } from '$lib/browse/load.server';
import { level3With } from '$lib/browse/counts';
import { wholeCounts } from '$lib/browse/engine';
import { CONTINENTS, COUNTRIES, childrenOf, regionOf } from '$lib/browse/tdwg';
import { countryRow, liveRows, nearRows, PARTED } from '$lib/browse/where-live';
import { builtWords } from '$lib/browse/sources';
import { regionsTyped } from '$core/region-names';
import { nameOrder } from '$lib/browse/order';
import { lastmodOf } from '$lib/server/sitemap';
import type { PageServerLoad } from './$types';

/**
 * /region (round eighty-seven, C2): TDWG's regions, continent by continent, each with its species, and the countries,
 * each a preset of the level-3 regions it holds. The front page's Browse table links here, with this page's count of
 * level-3 regions (`level3With`, the front page's too). Every render counted, the HTML kept a minute by the browser alone,
 * and an address with a query moved to the page's own (round eighty-seven, the review of stage 1, S4 and S5).
 *
 * Round 415: `?where=` is the "Native where you live" box without scripts: a word that names one region moves to it, and one
 * that names several or none is answered on the page. Round 416: a word that begins no name is answered with the names a typing
 * error away, as rows; the reader is never sent to one.
 */
export const load: PageServerLoad = async ({ url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  const asked = (url.searchParams.get('where') ?? '').trim().slice(0, 80);
  if (!asked) toCanonical(url, canonicalSearch(url, 'index'));
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  const w = wholeCounts(p);
  const n = (code: string) => w.regions.get(code) ?? 0;
  const node = (code: string, label: string, slug: string) => ({ code, label, slug, n: n(code) });
  const counts = { region: n, country: (iso: string) => w.countries.get(iso) ?? 0 };
  const answer = asked ? liveRows(asked, counts) : null;
  if (answer?.one) redirect(303, answer.one.href);
  const near = answer && !answer.rows.length ? nearRows(asked, counts, regionsTyped) : [];
  setHeaders({ 'cache-control': BROWSE_CACHE });
  return {
    asked,
    found: answer?.rows.length ? answer.rows : near,
    near: near.length > 0,
    countryN: Object.fromEntries([...COUNTRIES.keys()].map((iso) => [iso, w.countries.get(iso) ?? 0])),
    total: p.t.n,
    unplaced: w.unplaced,
    level3: level3With(w),
    continents: CONTINENTS.map((l1) => ({ ...node(l1.code, l1.label, l1.slug), regions: childrenOf(l1.code).map((l2) => ({ ...node(l2.code, l2.label, l2.slug), parts: childrenOf(l2.code).map((l3) => node(l3.code, l3.label, l3.slug)) })) })),
    // Round 415: a country Kew counts by several regions holds them, for its second press; one counted whole goes to its page.
    countries: [...COUNTRIES.values()].map((x) => { const r = countryRow(x, w.countries.get(x.iso) ?? 0); return { name: x.name, n: r.n, href: r.href, said: r.said === 'the whole country' ? '' : r.said, rest: (PARTED[x.iso] ?? []).map((h) => { const o = regionOf(h.code)!; return { ...node(o.code, o.label, o.slug), part: h.part }; }), parts: x.shared || x.regions.length < 2 ? [] : x.regions.map((c) => regionOf(c)!).map((c) => node(c.code, c.label, c.slug)).sort((a, b) => nameOrder(a.label, b.label)) }; }).filter((x) => x.n > 0).sort((a, b) => nameOrder(a.name, b.name)),
    built: builtWords(lastmodOf(c.manifest?.built))
  };
};
