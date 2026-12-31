import { redirect } from '@sveltejs/kit';
import { browseOf, corpusOf, countRender } from '$lib/browse/load.server';
import { CONTINENTS, childrenOf, regionBySlug } from '$lib/browse/tdwg';
import { monthOf, monthSlug } from '$lib/browse/flowering-page';
import { flowersTable } from '$lib/server/find';
import { KEWS_NAME_FOR, TAKES_IN } from '$lib/browse/place-names';
import type { PageServerLoad } from './$types';

/** /flowering (round 451): the regions with a list, to choose from; with scripts, a town or the location this device holds finds its region. */
export const load: PageServerLoad = async ({ url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  await countRender(platform, getClientAddress);
  const r = regionBySlug(url.searchParams.get('in') ?? ''), month = monthOf(url.searchParams.get('month'));
  if (r?.level === 3) redirect(303, `/flowering/${r.slug}${month === null ? '' : `?month=${monthSlug(month)}`}`);
  const c = await corpusOf(locals, platform, fetch);
  await browseOf(c, platform, fetch);
  const t = await flowersTable(c, platform, fetch);
  setHeaders({ 'cache-control': 'private, max-age=60' });
  return {
    read: !!t,
    continents: t ? CONTINENTS.map((a) => ({ label: a.label, regions: childrenOf(a.code).flatMap((b) => childrenOf(b.code)).filter((x) => (t.regions[x.code]?.enough ?? 0) > 0).map((x) => ({ code: x.code, label: x.label, slug: x.slug, ...(KEWS_NAME_FOR[x.code] ? { nameFor: KEWS_NAME_FOR[x.code] } : {}), ...(TAKES_IN[x.code] ? { takesIn: TAKES_IN[x.code] } : {}), enough: t.regions[x.code].enough })).sort((x, y) => x.label.localeCompare(y.label)) })).filter((a) => a.regions.length) : []
  };
};
