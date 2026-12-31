import { error, redirect } from '@sveltejs/kit';
import { browseOf, corpusOf, countRender } from '$lib/browse/load.server';
import { slugAt } from '$lib/browse/table';
import { codeOf, regionBySlug, regionByFormerSlug, regionOf } from '$lib/browse/tdwg';
import { flowerFew, flowerHead, flowerSaid, monthOf, monthSlug } from '$lib/browse/flowering-page';
import { flowersOf } from '$dossier/flowering-regions';
import { flowersTable } from '$lib/server/find';
import { KEWS_NAME_FOR, TAKES_IN } from '$lib/browse/place-names';
import type { PageServerLoad } from './$types';

/** /flowering/<region>?month=april (round 451): the plants native to one of Kew's regions recorded in flower there in a month; with none asked, this one (by UTC). */
export const load: PageServerLoad = async ({ params, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  const r = regionBySlug(params.slug.toLowerCase()) ?? (codeOf(params.slug) ? regionOf(codeOf(params.slug)!) : undefined) ?? regionByFormerSlug(params.slug.toLowerCase());
  if (r?.level !== 3) error(404, { message: 'No region of Kew’s has this address' });
  const asked = url.searchParams.get('month'), given = monthOf(asked);
  if (r.slug !== params.slug || (asked !== null && (given === null || asked !== monthSlug(given)))) redirect(301, `/flowering/${r.slug}${given === null ? '' : `?month=${monthSlug(given)}`}`);
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const [{ t }, table] = await Promise.all([browseOf(c, platform, fetch), flowersTable(c, platform, fetch)]);
  setHeaders({ 'cache-control': 'private, max-age=60' });
  const month = given ?? new Date().getUTCMonth(), g = table?.regions[r.code] ?? { native: 0, enough: 0, rows: '' }, list = flowersOf(g, month);
  return {
    read: !!table, region: r.label, nameFor: KEWS_NAME_FOR[r.code] ?? null, takesIn: TAKES_IN[r.code] ?? null, slug: r.slug, month, given: given !== null, head: flowerHead(r.label, month),
    said: flowerSaid({ region: r.label, month, native: g.native, enough: g.enough, n: list.length }), few: list.length || g.enough ? flowerFew(g) : '',
    counts: Array.from({ length: 12 }, (_, m) => flowersOf(g, m).length),
    doi: table?.doi ?? '', made: table?.made ?? '',
    rows: list.map(({ at, n }) => ({ slug: slugAt(t, at), name: t.name[at], common: t.common[at] || null, family: t.family[at] >= 0 ? t.families[t.family[at]] : null, n }))
  };
};
