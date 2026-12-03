import type { RequestHandler } from './$types';

/**
 * Every public page may be crawled at its own address, and the sitemap names every species page; the collection pages
 * hold nothing a crawler can read (the collection is on the device). Kept out:
 * - /api/, the app's own calls;
 * - the browse pages' CSV files (round eighty-seven, C1): each view's table as a file, every species of a region or a
 *   genus again, which a crawler would fetch once per view it found;
 * - every filtered, sorted, mapped or paged view (round 169, the review hand-off's 61.11): /browse with a query, and a
 *   region's, a genus's or a family's page with one. Each view links to dozens more (`in`, `r`, `sort`, `view`, `more`,
 *   `at`, about 1,240 pages a view), each built on request, so a crawler following them had no practical end (GPTBot
 *   sent about a third of 1.74 million requests in a day, 3 December 2026). A robots rule is matched against the path
 *   and the query, so `/browse?` leaves /browse itself open, and `/region/*?` leaves each region's own page open. The
 *   front page's `/?by=family&open=` and `/?by=genus&open=` are left open: one address a family or genus, no filter
 *   links onward. Crawlers are not answered differently by user agent in the Worker.
 */
export const GET: RequestHandler = () =>
  new Response('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /browse/csv\nDisallow: /browse?\nDisallow: /region/*?\nDisallow: /genus/*?\nDisallow: /family/*?\nSitemap: https://cultifolio.com/sitemap.xml\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
