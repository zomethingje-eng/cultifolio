import type { RequestHandler } from './$types';

/**
 * RFC 9116's security.txt (round 169; the review hand-off's round 61, item 10): the contact SECURITY.md gives. Served by
 * the Worker, since the build copies no folder whose name begins with a dot. `Expires` is a year from this round and must
 * be moved on before it passes (the record says so).
 */
const SECURITY_TXT = [
  'Contact: mailto:security@cultifolio.com',
  'Expires: 2027-12-03T00:00:00.000Z',
  'Preferred-Languages: en',
  'Canonical: https://cultifolio.com/.well-known/security.txt',
  'Policy: https://github.com/zomethingje-eng/cultifolio/blob/main/SECURITY.md',
  ''
].join('\n');

export const GET: RequestHandler = () => new Response(SECURITY_TXT, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
