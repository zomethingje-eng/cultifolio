import type { RequestHandler } from './$types';
import { ROBOTS_TXT } from '$lib/server/crawl-limit';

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
 * - a care group's page with a query (round 254): /group/<slug>, added in round 202 beside the other three, holds the
 *   same `in` and `at` links on its own path and was left out of this list. And /search with a query: each results page
 *   links to the next (`at`), so every query a crawler found was walked to its end. /search itself stays open.
 *   tests/unit/r254b-crawl-lists.test.ts fails on a list route that draws query links on its own path and is not kept
 *   out here.
 * - Semrush's crawler from everything, in a group of its own (round 285, 16 December 2026): it reads pages for marketing
 *   reports and sends no reader. Every other crawler is under the first group, as before.
 * The file's text is in $lib/server/crawl-limit (round 258), where the page hook reads the same rules for its limit on
 * cloud networks.
 */
export const GET: RequestHandler = () =>
  new Response(ROBOTS_TXT, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
