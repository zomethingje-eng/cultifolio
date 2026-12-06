import { redirect } from '@sveltejs/kit';
import { parseUnits } from '$core/units';
import type { RequestHandler } from './$types';

/**
 * GET /api/units?units=us&back=/species/…: the °C | °F switch before the page has started (round 214; the owner's rule of
 * 6 December 2026, b). The switch is a form sent here by GET, as a link would be (a form POST met SvelteKit's cross-site
 * check under wrangler dev, and a preference cookie needs no such guard: a link from elsewhere can only change units); the page's script answers a press itself once started, writing the same cookie in
 * the browser ($lib/ui/units.svelte). Sets `cultifolio.units` as the browser does (a year, the whole site, Lax, Secure
 * over HTTPS) and sends the reader back to the page it came from, which the server then draws in those units. The way
 * back is a path on this site only; anything else goes to the front page. Nothing else is read or kept.
 */
export const GET: RequestHandler = ({ cookies, url, setHeaders }) => {
  const u = parseUnits(url.searchParams.get('units'));
  const back = _sameSiteBack(url.searchParams.get('back') ?? '');
  setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
  if (u) cookies.set('cultifolio.units', u, { path: '/', maxAge: 31536000, sameSite: 'lax', secure: url.protocol === 'https:', httpOnly: false });
  redirect(303, back);
};

/**
 * A path on this site, with its query and fragment; anything else is the front page, so the route is no open redirect:
 * another host, `//host`, `/\host`, a scheme, a control character (a browser drops a tab or a newline from an address,
 * so `/<tab>/host` would read as `//host`), and a path that parses to one beginning `//` or `/\` (`/.//host` has the
 * pathname `//host`, which a browser given it as Location reads as another host).
 */
export function _sameSiteBack(v: string): string {
  if (!v.startsWith('/') || /[\u0000-\u001f\u007f\\]/.test(v) || v.startsWith('//')) return '/';
  try {
    const u = new URL(v, 'https://cultifolio.invalid');
    if (u.origin !== 'https://cultifolio.invalid') return '/';
    const out = `${u.pathname}${u.search}${u.hash}`;
    return out.startsWith('/') && !out.startsWith('//') && !out.includes('\\') ? out : '/';
  } catch {
    return '/';
  }
}
