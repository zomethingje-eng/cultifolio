import { error, redirect } from '@sveltejs/kit';
import { browseView, corpusOf, figuresOf, browseOf, countRender, canonicalSearch, toCanonical, BROWSE_HEADERS } from '$lib/browse/load.server';
import { facetsOf } from '$lib/browse/engine';
import { GROUP_BY_SLUG, groupTitle, groupWords } from '$lib/browse/habitat-filters';
import { aLabel } from '$core/arch';
import { unitsFor } from '$lib/server/units';
import type { PageServerLoad } from './$types';

/**
 * /group/<slug> (round 202; the review hand-off's 77.2): a care group as the browse engine's view of its species,
 * beside /region, /family and /genus. The group is the reference's own (`$core/arch`, unchanged): taken for a species only
 * where Kew's description agrees. Where this build of the index holds no groups, the page says so and lists nothing,
 * never the whole reference as if it were the group (rule 2).
 */
export const load: PageServerLoad = async ({ cookies, request, params, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  await countRender(platform, getClientAddress);
  if (params.slug !== params.slug.toLowerCase() && GROUP_BY_SLUG.has(params.slug.toLowerCase())) redirect(301, `/group/${params.slug.toLowerCase()}${url.search}`);
  const g = GROUP_BY_SLUG.get(params.slug);
  if (!g) error(404, { message: "The reference has no care group of this name", browse: true });
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  toCanonical(url, canonicalSearch(url, 'entrance'));
  const u = unitsFor(cookies, request);
  const base = { units: u, group: g, title: groupTitle(g), one: aLabel(groupWords(g)), slug: params.slug };
  setHeaders(BROWSE_HEADERS);
  if (facetsOf(p).group.absent) return { ...base, held: false as const, figures: null, view: null };
  const { view, answer } = await browseView(c, platform, fetch, url, { group: [g] }, `/group/${params.slug}`, u);
  return { ...base, held: true as const, figures: figuresOf(answer), view };
};
