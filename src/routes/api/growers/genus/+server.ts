import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { genusLive } from '$lib/server/growers-read';
import { pagesOfKeys } from '$lib/server/growers-species';
import { genusOf } from '$core/names';

/**
 * The live reports on the species of one genus, counted by species (round 191; the review hand-off's 65.17): what a
 * genus page says in one line, "3 growers' reports on 2 species of Lithops", with which species. Asked by the page after
 * it is drawn, so a crawler that reads the page alone never reaches the growers' store, and kept five minutes. A count
 * and the species' names only: no report's figures are merged or summed across species (rule 7). The registry not
 * answering is said as such (`unread`), never as none (rule 2).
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
  return json({ genus: g, reports: species.reduce((a, s) => a + s.n, 0), species }, { headers: { 'cache-control': 'public, max-age=300' } });
};
