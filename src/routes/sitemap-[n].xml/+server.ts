import { error } from '@sveltejs/kit';
import { corpusNow, fromFiles, product, UNREADABLE } from '$lib/server/dossiers';
import { limited } from '$lib/server/sync';
import { sitemapParts, sitemapPart, lastmodOf, sitemapParam, sitemapCorpus, servedPart, SITEMAP_FILE_CACHE, SITEMAP_OTHER_CACHE } from '$lib/server/sitemap';
import { browseOf, entranceUrls, entranceDays, hasBrowse } from '$lib/browse/load.server';
import type { RequestHandler } from './$types';
import { lists } from '$lib/server/growers-read';
import { postingOpen } from '$lib/server/growers';
import { guides } from '$lib/server/guides';

/**
 * One file of the sitemap index: `/sitemap-1.xml` holds the first `SITEMAP_CHUNK` addresses, and so on (round forty, own).
 * Since round eighty the index names them `/sitemap-<corpus id>-<n>.xml`, kept a day under that corpus's address; the bare
 * number, or another corpus's id, is the current corpus's file, kept five minutes (src/lib/server/sitemap.ts). The file
 * after the species' last is the browse entrance pages' (round eighty-seven, C2), each with the corpus's build day.
 */
export const GET: RequestHandler = async ({ params, platform, fetch, getClientAddress }) => {
  const asked = sitemapParam(params.n);
  const n = asked?.n ?? NaN;
  const stop = await limited(platform, getClientAddress, 'reference'); // every request reaches the Worker, counted (round fifty-eight; round sixty)
  if (stop) return stop;
  const c = await corpusNow(platform, fetch);
  const own = !!asked?.corpus && asked.corpus === sitemapCorpus(c.corpus);
  const headers = { 'content-type': 'application/xml; charset=utf-8', 'cache-control': own ? SITEMAP_FILE_CACHE : SITEMAP_OTHER_CACHE };
  // The file after the last of the species' files: the browse entrance pages.
  const speciesFiles = fromFiles(c) ? Object.keys(c.manifest!.files).filter((x) => /^sitemap\/\d+\.json$/.test(x)).length : sitemapParts(c.idx!).length;
  // Round 145 (GROWERS 44 b): the Corrections page with them, the public end of the log.
  // Round 151 (the search hand-off's 45): each entrance page's own day, the newest of the species it lists; Corrections none.
  if (n === speciesFiles + 1 && hasBrowse(c)) { const p = await browseOf(c, platform, fetch); return new Response(sitemapPart([...entranceUrls(p), '/about/corrections'], [...entranceDays(p), null]), { headers }); }
  // Round 141 (GROWERS 37): the file after those, growers' pages: the lists, each guide, each live report and each grower
  // with one. Kept five minutes whatever its name, as reports come and go between uploads.
  if (n === speciesFiles + (hasBrowse(c) ? 2 : 1) && postingOpen(platform)) {
    const l = await lists(platform);
    // Round 188: a list with nothing in it yet is left out until it has its first entry.
    const hasReports = !!l?.reports?.length, hasGuides = hasReports || guides().length > 0;
    const urls = ['/growers', ...(hasGuides ? ['/guides'] : []), ...guides().map((g) => `/guides/${g.name}`), ...(l?.reports ?? []).map((r) => `/guides/${r.rid}`), ...(l?.growers ?? []).map((g) => `/growers/${g.id}`)];
    // Round 151: the lists their newest entry's day: /growers its newest posted guide's, /guides (round 458: the one list) the newer of
    // that and the newest file's; not none.
    const dayOf = (iso: string) => Math.floor(Date.parse(iso) / 86_400_000);
    const newestReport = (l?.reports ?? []).reduce<number | null>((m, r) => Math.max(m ?? 0, dayOf(r.updated ?? r.posted)), null);
    const newestGuide = guides().reduce<number | null>((m, g) => Math.max(m ?? 0, dayOf(g.head.updated ?? g.head.written)), null);
    const days = [newestReport, ...(hasGuides ? [Math.max(newestReport ?? 0, newestGuide ?? 0)] : []), ...guides().map((g) => Date.parse(g.head.updated ?? g.head.written) / 86_400_000), ...(l?.reports ?? []).map((r) => Date.parse(r.updated ?? r.posted) / 86_400_000), ...(l?.growers ?? []).map((g) => Date.parse(g.latest) / 86_400_000)].map((d) => (d == null ? null : Math.floor(d)));
    return new Response(sitemapPart(urls, days, lastmodOf(c.manifest?.built)), { headers: { ...headers, 'cache-control': SITEMAP_OTHER_CACHE } });
  }
  if (fromFiles(c)) {
    // The build's file of these addresses and their days (round seventy-six): the index is not read.
    if (!Number.isInteger(n) || n < 1 || !Object.hasOwn(c.manifest!.files, `sitemap/${n}.json`)) error(404, 'no such sitemap file');
    const part = await product<{ urls: string[]; days: Array<number | null> }>(c, platform, fetch, `sitemap/${n}.json`);
    if (!part || !Array.isArray(part.urls) || !Array.isArray(part.days)) error(503, { message: UNREADABLE });
    const s = servedPart(n, part.urls, part.days); // round 184: the old catalogue's rows out, the fixed pages in
    return new Response(sitemapPart(s.urls, s.days, lastmodOf(c.manifest?.built)), { headers });
  }
  // Round 188 (REVIEW 73): the index's own files, a tier each (climate, other, the barest), as the build writes them.
  const parts = sitemapParts(c.idx!);
  if (!Number.isInteger(n) || n < 1 || n > parts.length) error(404, 'no such sitemap file');
  return new Response(sitemapPart(parts[n - 1].urls, parts[n - 1].days, lastmodOf(c.manifest?.built)), { headers });
};
