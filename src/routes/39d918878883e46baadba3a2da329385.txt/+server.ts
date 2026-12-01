import type { RequestHandler } from './$types';
import { key } from '$lib/indexnow.json';

/** IndexNow's key file (round 153; the search hand-off's 47): the key itself, at the site's root, as indexnow.org asks. */
export const GET: RequestHandler = () => new Response(key, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
export const prerender = true;
