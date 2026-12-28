import type { PageServerLoad } from './$types';
import { lists, speciesCards } from '$lib/server/growers-read';
import { guides } from '$lib/server/guides';
import { postingOpen } from '$lib/server/growers';
import { sortItems } from '$lib/growers/sort';
import { unitsFor } from '$lib/server/units';
import { latestRow, latestThree, type LatestRow } from '$lib/growers/latest-rows';
import { plantsOf } from '$lib/server/growers-species';
import { PLANTS_FRONT } from '$lib/growers/plant-rows';

/**
 * Growers. Round 191 (the review hand-off's 65.11): the newest live report, read from its species' one object, is the
 * page's picture of what a report is: a real one, signed and dated, never a made-up sample (rules 3 and 7). None while
 * there is none, or its object does not answer.
 *
 * Round 436: the latest reports are one a grower, each with its plant's everyday name; and the plants that have a report.
 */
export const load: PageServerLoad = async ({ platform, setHeaders, cookies, request, fetch }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const l = await lists(platform);
  const newest = l ? sortItems(l.reports, 'newest')[0] : undefined;
  const card = newest ? ((await speciesCards(platform, newest.key))?.cards ?? []).find((c) => c.rid === newest.rid) ?? null : null;
  // Round 273 (UX-5 5.2): once a report exists the page reads first: the three newest as rows, each from its species'
  // object (one read a species), and the three newest guides. A report whose object does not answer is left out.
  const three = l ? latestThree(l.reports) : [];
  const byKey = new Map(await Promise.all([...new Set(three.map((r) => r.key))].map(async (k) => [k, (await speciesCards(platform, k).catch(() => null))?.cards ?? []] as const)));
  const plants = l ? await plantsOf(platform, fetch, sortItems(l.reports, 'newest'), PLANTS_FRONT) : null;
  const named = new Map(plants?.rows.map((p) => [p.key, p.common]));
  const latestRows: LatestRow[] = three.flatMap((r) => { const c = byKey.get(r.key)?.find((x) => x.rid === r.rid); return c ? [latestRow(c, named.get(r.key))] : []; });
  const g = guides();
  const guideRows = g.slice(0, 3).map((x) => ({ name: x.name, title: x.head.title, by: x.head.by, day: x.head.updated ?? x.head.written }));
  return { open: postingOpen(platform), growers: l ? l.growers : null, reports: l ? l.reports.length : null, guides: g.length, guideRows, latest: card, latestRows, plants, units: unitsFor(cookies, request) };
};
