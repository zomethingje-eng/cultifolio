import { error, redirect } from '@sveltejs/kit';
import { getGenus } from '$lib/server/dossiers';
import { browseView, corpusOf, figuresOf, browseOf, countRender, canonicalSearch, toCanonical, BROWSE_HEADERS } from '$lib/browse/load.server';
import { wholeCounts, rowsWhere, regionsOfRows, queryString, EMPTY, GENUS_PAGE_MIN } from '$lib/browse/engine';
import { slugAt } from '$lib/browse/table';
import { slugify } from '$core/names';
import { unitsFor } from '$lib/server/units';
import { guides } from '$lib/server/guides';
import { publishedOfGenus } from '$lib/server/published';
import type { PageServerLoad } from './$types';

/**
 * /genus/<slug> (round eighty-seven, C2): a genus of two species or more here, as the browse engine's view of its
 * species, with Wikipedia's lead for the genus where the reference read one (the genus record the species pages
 * quote), and the regions its species are native to. A genus of one species moves to that species' page.
 */
/** The tiles a browse page shows at once: past them, the genus page lists every species by name (round 184). */
const EVERY_FROM = 48;
export const load: PageServerLoad = async ({ cookies, request, params, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  // Round 188 (73.12): an address in capitals moves to its own with a 301, as a species' does ("/genus/Lithops" was a 404).
  if (params.slug !== params.slug.toLowerCase() && p.genusBySlug.has(params.slug.toLowerCase())) redirect(301, `/genus/${params.slug.toLowerCase()}${url.search}`);
  const g = p.genusBySlug.get(params.slug);
  if (g === undefined) error(404, { message: 'The reference holds no genus of this name', browse: true });
  const rows = rowsWhere(p, { genus: g });
  // Permanent (round 188, 73.12): a genus of one species is that species' page while it stays one; a 301 a browser keeps is
  // only wrong once a second species joins, and the genus address then answers its own page to anyone who asks again.
  if (rows.length < GENUS_PAGE_MIN) redirect(301, `/species/${slugAt(p.t, rows[0])}`);
  toCanonical(url, canonicalSearch(url, 'entrance')); // its own query only (round eighty-seven, S5)
  const [{ view, answer }, record] = await Promise.all([browseView(c, platform, fetch, url, { g: params.slug }, `/genus/${params.slug}`, unitsFor(cookies, request)), getGenus(platform, fetch, params.slug, c).catch(() => null)]);
  const family = wholeCounts(p).genusFamily[g];
  setHeaders(BROWSE_HEADERS);
  return {
    units: unitsFor(cookies, request),
    genus: p.genera[g],
    slug: params.slug,
    family: family ? { name: family, slug: slugify(family) } : null,
    figures: figuresOf(answer),
    regions: regionsOfRows(p, rows).slice(0, 12).map((r) => ({ ...r, href: `/browse${queryString({ ...EMPTY, g: params.slug, r: [r.code] })}` })),
    record: record ? { status: record.status, detail: record.detail ?? null, summary: record.summary ?? null } : null,
    // Round 184 (the review hand-off's 68.7): every species of the genus by name, on the genus page's own address only,
    // where the genus holds more than the first page shows: a species past the first 48 was linked from no page a
    // search engine reads but the old catalogue's row, which now moves here.
    // Round 191 (65.17): the guide that covers the genus as a whole, with its author; read from the build's own files.
    guide: (() => { const x = guides().filter((y) => y.head.covers.some((c) => c.rank === 'genus' && c.name.toLowerCase() === p.genera[g].toLowerCase())).sort((a, b) => (a.head.written < b.head.written ? 1 : -1))[0]; return x ? { name: x.name, title: x.head.title, by: x.head.by } : null; })(),
    /** Round 462: the published guides written about the genus. */
    published: publishedOfGenus(p.genera[g]),
    every: !view.qs && rows.length > EVERY_FROM ? rows.map((i) => ({ name: p.t.name[i], slug: slugAt(p.t, i) })).sort((a, b) => a.name.localeCompare(b.name)) : null,
    view
  };
};
