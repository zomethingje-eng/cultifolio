import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { limited, readBody } from '$lib/server/sync';
import { handlePost } from '$lib/server/growers';
import { GROWER_DOC_BYTES, GROWER_PHOTO_BYTES } from '$lib/server/caps';

/**
 * Post a grower's report (round 140; GROWERS round 34 c). Body: { gid, token, name?, report, photo? } as JSON, the
 * photograph base64. Refused, saying which field or which limit, by `handlePost`; with no editor's secret set, refused
 * with the words that say reports are not being taken yet.
 */
export const POST: RequestHandler = async ({ request, platform, fetch, getClientAddress, locals }) => {
  const stop = await limited(platform, getClientAddress, 'growers');
  if (stop) return stop;
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get('content-type') ?? '')) return json({ error: 'the body must be application/json' }, { status: 415, headers: { 'cache-control': 'no-store' } });
  const raw = await readBody(request, GROWER_DOC_BYTES + Math.ceil((GROWER_PHOTO_BYTES * 4) / 3) + 4096, 'a grower\'s report');
  return handlePost(platform, fetch, getClientAddress, raw, locals.forgetPage);
};
