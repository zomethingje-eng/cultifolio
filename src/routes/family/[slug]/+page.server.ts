import { error, redirect } from '@sveltejs/kit';
import { guides } from '$lib/server/guides';
import { browseView, corpusOf, figuresOf, browseOf, countRender, canonicalSearch, toCanonical, BROWSE_HEADERS } from '$lib/browse/load.server';
import { rowsWhere, regionsOfRows, queryString, EMPTY } from '$lib/browse/engine';
import { unitsFor } from '$lib/server/units';
import type { PageServerLoad } from './$types';

/** /family/<slug> (round eighty-seven, C2): a family as the browse engine's view of its species, with its genera and the regions it is native to. */
export const load: PageServerLoad = async ({ cookies, request, params, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  // Round 188 (73.12): an address in capitals moves to its own with a 301, as a species' does ("/family/Aizoaceae" was a 404).
  if (params.slug !== params.slug.toLowerCase() && p.familyBySlug.has(params.slug.toLowerCase())) redirect(301, `/family/${params.slug.toLowerCase()}${url.search}`);
  const f = p.familyBySlug.get(params.slug);
  if (f === undefined) error(404, { message: 'The reference holds no family of this name', browse: true });
  toCanonical(url, canonicalSearch(url, 'entrance')); // its own query only (round eighty-seven, S5)
  const { view, answer } = await browseView(c, platform, fetch, url, { f: params.slug }, `/family/${params.slug}`, unitsFor(cookies, request));
  setHeaders(BROWSE_HEADERS);
  // Round 191 (65.17): the guide that covers the family as a whole, with its author.
  const fg = guides().filter((y) => y.head.covers.some((c) => c.rank === 'family' && c.name.toLowerCase() === p.t.families[f].toLowerCase())).sort((a, b) => (a.head.written < b.head.written ? 1 : -1))[0];
  return {
    guide: fg ? { name: fg.name, title: fg.head.title, by: fg.head.by } : null,
    units: unitsFor(cookies, request),
    family: p.t.families[f],
    slug: params.slug,
    figures: figuresOf(answer),
    regions: regionsOfRows(p, rowsWhere(p, { family: f })).slice(0, 12).map((r) => ({ ...r, href: `/browse${queryString({ ...EMPTY, f: params.slug, r: [r.code] })}` })),
    view
  };
};
