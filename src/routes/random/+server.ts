import { browseOf, corpusOf } from '$lib/browse/load.server';
import { slugAt } from '$lib/browse/table';
import type { RequestHandler } from './$types';

/**
 * /random (round 250; the second review's 89, REVIEW 77.12): "A species at random". Each species in the index is as
 * likely as any other: a place in the browse table drawn from the platform's random source, its page sent as a redirect.
 * Never kept by any cache (each visit draws again). Where the build holds no browse table, the browse pages' own 503.
 */
export const GET: RequestHandler = async ({ platform, fetch, locals }) => {
  const c = await corpusOf(locals, platform, fetch);
  const p = await browseOf(c, platform, fetch);
  // A 32-bit draw by modulo: for an index of under 100,000 species the bias is below one part in 40,000.
  const i = crypto.getRandomValues(new Uint32Array(1))[0] % p.t.n;
  return new Response(null, { status: 302, headers: { location: `/species/${slugAt(p.t, i)}`, 'cache-control': 'no-store' } });
};
