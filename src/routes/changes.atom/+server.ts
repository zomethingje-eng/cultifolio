import type { RequestHandler } from './$types';
import { atomOf } from '$lib/changes/atom';

/**
 * The Atom feed of /changes (round 179; the review hand-off's 74.7 and 74.11): one entry a round, its reader's sentence and
 * its lines, linking the round on /changes and its full record. A public file read from the same list the page reads: no
 * account, no address, nothing kept about who reads it.
 */
export const GET: RequestHandler = ({ url }) => new Response(atomOf(url.origin), { headers: { 'content-type': 'application/atom+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
