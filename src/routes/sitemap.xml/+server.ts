import { corpusNow, fromFiles } from '$lib/server/dossiers';
import { limited } from '$lib/server/sync';
import { sitemapUrls, sitemapIndex, sitemapFiles, lastmodOf, SITEMAP_INDEX_CACHE } from '$lib/server/sitemap';
import { hasBrowse } from '$lib/browse/load.server';
import type { RequestHandler } from './$types';
import { postingOpen } from '$lib/server/growers';

/**
 * The sitemap index, for crawlers: the catalogue renders a window of rows at a time, so a crawler following links from
 * the front page would otherwise reach most species only through sibling links. One index of chunk files since round
 * forty (the protocol's 50,000-address cap per file). Kept five minutes since round eighty, where it was a day, and its
 * files named by the corpus's id, so an upload's sitemaps are listed everywhere within minutes (review C 2).
 */
export const GET: RequestHandler = async ({ platform, fetch, getClientAddress }) => {
  const stop = await limited(platform, getClientAddress, 'reference'); // every request reaches the Worker, counted (round fifty-eight; round sixty)
  if (stop) return stop;
  const c = await corpusNow(platform, fetch);
  // The build's sitemap files under a manifest that names them, counted from it; else the addresses from the index (round seventy-six).
  const files = fromFiles(c) ? Object.keys(c.manifest!.files).filter((n) => /^sitemap\/\d+\.json$/.test(n)).length : sitemapUrls(c.idx!);
  // The species' files, the browse entrance pages', and growers' pages' (round 141).
  const all = (typeof files === 'number' ? files : sitemapFiles(files.length)) + (hasBrowse(c) ? 1 : 0) + (postingOpen(platform) ? 1 : 0);
  return new Response(sitemapIndex(all, lastmodOf(c.manifest?.built), c.corpus), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': SITEMAP_INDEX_CACHE } });
};
