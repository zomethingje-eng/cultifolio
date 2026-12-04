import { json } from '@sveltejs/kit';
import { corpusOf, browseOf } from '$lib/browse/load.server';
import { coverageOf } from '$lib/browse/coverage';
import type { RequestHandler } from './$types';

/**
 * GET /api/coverage (round 196; the review hand-off's 72): `{ corpus, all, families }`, how much of the reference this
 * Worker serves has a habitat climate and cold figures, and why the rest has none, the whole reference's and each of the
 * front page's doors' families' (`$lib/browse/coverage`). /about and /about/how show it once they run, as they show
 * /api/counts. Read from the browse table, which the browse pages read; public for five minutes, as the counts are.
 */
export const GET: RequestHandler = async ({ platform, fetch, locals }) => {
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  return json({ corpus: c.corpus, ...coverageOf(p) }, { headers: { 'cache-control': 'public, max-age=300' } });
};
