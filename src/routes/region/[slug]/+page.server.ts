import { error, redirect } from '@sveltejs/kit';
import { browseView, corpusOf, figuresOf, hasBrowse, countRender, canonicalSearch, toCanonical, BROWSE_HEADERS } from '$lib/browse/load.server';
import { wholeCounts, queryString, nativeNamesOf, EMPTY } from '$lib/browse/engine';
import { nextDoor } from '$lib/browse/neighbours';
import { regionBySlug, regionByFormerSlug, regionOf, codeOf, lineOf, childrenOf, countriesIn, level3Of, name2001 } from '$lib/browse/tdwg';
import KEW from '$lib/browse/kew-region-counts.json';
import { KEWS_NAME_FOR, TAKES_IN } from '$lib/browse/place-names';
import { nativeWords } from '$lib/browse/native-words';
import { unitsFor } from '$lib/server/units';
import { flowersTable } from '$lib/server/find';
import type { PageServerLoad } from './$types';

/**
 * /region/<slug> (round eighty-seven, C2): one of TDWG's regions, at any level, as the browse engine's view of the
 * species native to it, with its own figures, the regions beside it and in it, and its countries. A TDWG code
 * ("/region/cpp", "/region/27") moves to the region's address.
 *
 * Stage 2: the regions next door (`nextDoor`, whose outlines touch), and for the collection lens (C8), worked out in the
 * browser, the origin names of the index that are native here and in each region next door: the same for every reader.
 */
export const load: PageServerLoad = async ({ cookies, request, params, url, platform, fetch, setHeaders, getClientAddress, locals }) => {
  // Round 188 (73.12): "/region/Angola" was a 404; read in lower case, it moves to its own address below with a 301.
  // Round 313: an address a former name made ("/region/turkey") moves to the region's own the same way.
  const r = regionBySlug(params.slug) ?? regionBySlug(params.slug.toLowerCase()) ?? (codeOf(params.slug) ? regionOf(codeOf(params.slug)!) : undefined) ?? regionByFormerSlug(params.slug.toLowerCase());
  // A 404 says whether the browse pages it links are there (B2): an unknown region of a corpus with no table links none.
  if (!r) error(404, { message: 'No region of TDWG\'s scheme has this address', browse: await Promise.resolve(corpusOf(locals, platform, fetch)).then(hasBrowse, () => false) });
  // The region's address and the page's own query in one move (round eighty-seven, S5).
  const search = canonicalSearch(url, 'entrance');
  if (r.slug !== params.slug) redirect(301, `/region/${r.slug}${search}`);
  toCanonical(url, search);
  await countRender(platform, getClientAddress);
  const c = await corpusOf(locals, platform, fetch);
  const { view, p, answer } = await browseView(c, platform, fetch, url, { r: [r.code] }, `/region/${r.slug}`, unitsFor(cookies, request));
  const w = wholeCounts(p);
  // Round 457 (an outside review): the plants of the region recorded in flower there, month by month, where any has records enough.
  const flowers = r.level === 3 ? await flowersTable(c, platform, fetch) : null;
  const link = (code: string) => { const x = regionOf(code)!; return { label: x.label, slug: x.slug, code, n: w.regions.get(code) ?? 0 }; };
  setHeaders(BROWSE_HEADERS);
  return {
    units: unitsFor(cookies, request),
    region: { code: r.code, label: r.label, name: r.name, level: r.level, slug: r.slug, parts: level3Of(r.code).length, name2001: name2001(r.code) ?? null, kewsNameFor: KEWS_NAME_FOR[r.code] ?? null, takesIn: TAKES_IN[r.code] ?? null },
    line: lineOf(r.code).slice(0, -1).map((x) => ({ label: x.label, href: `/region/${x.slug}` })),
    up: r.up ? link(r.up) : null,
    siblings: (r.up ? childrenOf(r.up) : []).filter((x) => x.code !== r.code).map((x) => link(x.code)),
    parts: childrenOf(r.code).map((x) => link(x.code)),
    countries: countriesIn(r.code).map((x) => ({ name: x.name, n: w.countries.get(x.iso) ?? 0, href: `/browse${queryString({ ...EMPTY, r: [...x.regions] })}` })).filter((x) => x.n > 0),
    figures: figuresOf(answer),
    // Round 415: how many species Kew lists as native here (scripts/kew-region-counts.mjs), so the page says its list is not all of them.
    native: nativeWords(r.label, (KEW.n as Record<string, number>)[r.code] ?? 0, figuresOf(answer).total, r.level < 3),
    lens: nativeNamesOf(p, r.code),
    inFlower: flowers?.regions[r.code]?.enough ?? 0,
    next: (() => {
      const n = nextDoor(r.code);
      return n === null ? null : n.map((code) => ({ ...link(code), key: code, native: nativeNamesOf(p, code) })).sort((a, b) => b.n - a.n).slice(0, 14);
    })(),
    view
  };
};
