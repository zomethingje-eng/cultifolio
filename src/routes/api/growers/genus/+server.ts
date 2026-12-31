import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { genusLive, speciesCards } from '$lib/server/growers-read';
import { pagesOfKeys } from '$lib/server/growers-species';
import { genusOf } from '$core/names';
import { cardTitle } from '$lib/growers/card';
import { sortItems } from '$lib/growers/sort';
import type { Report } from '$lib/growers/report';

/** The species whose cards are read for a guide ticked for the whole genus, those with the most guides first, and how many of them are shown. */
const READ = 24, ALSO = 6;

/**
 * The live guides on the species of one genus, counted by species (round 191; the review hand-off's 65.17): what a
 * genus page says in one line, "3 growers' guides to 2 species of Lithops", with which species. Asked by the page after
 * it is drawn, so a crawler that reads the page alone never reaches the growers' store, and kept five minutes. A count
 * and the species' names only: no report's figures are merged or summed across species (rule 7). The registry not
 * answering is said as such (`unread`), never as none (rule 2).
 *
 * Round 458: and the guides whose growers ticked that they grow the rest of the genus the same way (`also`), each with the
 * species it is written about, which the genus page says with it; on no other species' page.
 */
export const GET: RequestHandler = async ({ url, platform, fetch }) => {
  const g = url.searchParams.get('g')?.trim() ?? '';
  if (!/^[A-Z][a-z-]{1,40}$/.test(g)) return json({ error: 'a genus by its name' }, { status: 400 });
  // Round 197 (79.3): the genus's own keys in the registry, not its whole list of reports.
  const byKey = await genusLive(platform, g);
  if (!byKey) return json({ unread: true }, { headers: { 'cache-control': 'no-store' } });
  const n = new Map(Object.entries(byKey));
  let pages;
  try { pages = await pagesOfKeys(platform, fetch, [...n.keys()]); } catch { return json({ unread: true }, { headers: { 'cache-control': 'no-store' } }); }
  const species = pages.filter((p) => genusOf(p.name) === g).map((p) => ({ name: p.name, slug: p.slug, n: n.get(p.key as string) ?? 0 })).filter((s) => s.n > 0).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const read = await Promise.all(pages.filter((p) => genusOf(p.name) === g).sort((a, b) => (n.get(b.key as string) ?? 0) - (n.get(a.key as string) ?? 0)).slice(0, READ).map(async (p) => (await speciesCards(platform, p.key as string).catch(() => null))?.cards.map((c) => ({ ...c, slug: p.slug })) ?? []));
  const also = sortItems(read.flat().filter((c) => (c.report as Report).genusToo), 'newest').slice(0, ALSO).map((c) => { const t = cardTitle(c.report as Report); return { rid: c.rid, species: t.name, slug: c.slug, rest: t.rest, by: c.grower.name }; });
  return json({ genus: g, also, reports: species.reduce((a, s) => a + s.n, 0), species }, { headers: { 'cache-control': 'public, max-age=300' } });
};
