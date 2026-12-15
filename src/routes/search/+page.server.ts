import { unitsFor } from '$lib/server/units';
import type { PageServerLoad } from './$types';
import type { Suggestion } from '$lib/browse/suggest';
import type { Found, SearchHeld, SearchRegion } from '$lib/ui/index.svelte';
import type { MostGrown } from '$core/grown-line';

/**
 * /search?q=<words> (round 184, the review hand-off's 68.4, 68.31 and 68.37): a search's results as a page of their
 * own, rendered on the server with the first hits in its HTML, its own title and `noindex`. The header's box submits
 * here, so a search works without scripts, and the front page is no longer both the front page and the results:
 * the last row of the box ("Every species matching …") and Enter on a query nothing matched opened `/?q=`, which from
 * the front page changed the address and left the page as it was. `/?q=` moves here (hooks.server.ts).
 *
 * The answers are /api/search's and /api/suggest's, asked through the request's own `fetch`, so the page counts, keeps
 * and words them as the box does; what is sent is the text typed, as /about/how says.
 */
export const _PAGE = 30;
/** Text shaped like a plant number of the year scheme, or a batch's: one of the grower's own, which the box never sends. */
const OWN = /^\d{2,4}-?\d|^S\d{4}-?\d/i;

export const load: PageServerLoad = async ({ url, fetch, cookies, request, setHeaders }) => {
  const q = [...(url.searchParams.get('q') ?? '').trim()].slice(0, 80).join('');
  const at = Math.max(0, Math.floor(Number(url.searchParams.get('at'))) || 0);
  // Private: the rows are in the reader's units; short, as the box's own answers are.
  setHeaders({ 'cache-control': 'private, max-age=60', 'x-robots-tag': 'noindex' });
  const units = unitsFor(cookies, request);
  type Answer = { hits: Found[]; relaxed?: { query: string; left?: string }; near?: boolean; narrow?: boolean; total?: number; kept?: number; regions?: SearchRegion[]; held?: SearchHeld; most?: MostGrown };
  const base = { q, at, units, page: _PAGE };
  if (!q || !/[\p{L}\p{N}]/u.test(q)) return { ...base, state: 'empty' as const, answer: null, browse: [] as Suggestion[] };
  if (OWN.test(q)) return { ...base, state: 'own' as const, answer: null, browse: [] as Suggestion[] };
  const [s, b] = await Promise.all([
    fetch(`/api/search?q=${encodeURIComponent(q)}&n=${_PAGE}&shape=2${at ? `&at=${at}` : ''}`).catch(() => null),
    at ? Promise.resolve(null) : fetch(`/api/suggest?q=${encodeURIComponent(q)}`).catch(() => null)
  ]);
  const browse = b?.ok ? (((await b.json().catch(() => null)) as { rows?: Suggestion[] } | null)?.rows ?? []) : [];
  if (!s) return { ...base, state: 'unreached' as const, answer: null, browse };
  if (s.status === 429) return { ...base, state: 'limited' as const, wait: Math.max(1, Number(s.headers.get('retry-after')) || 60), answer: null, browse };
  if (!s.ok) return { ...base, state: 'unreached' as const, answer: null, browse };
  const answer = (await s.json().catch(() => null)) as Answer | null;
  if (!answer || !Array.isArray(answer.hits)) return { ...base, state: 'unreached' as const, answer: null, browse };
  return { ...base, state: 'answered' as const, answer, browse };
};
