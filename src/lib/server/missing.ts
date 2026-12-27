/**
 * A missing file is never kept (round 426). The adapter's `_headers` tells a browser to keep everything under
 * /_app/immutable/ for a year, and Cloudflare puts that on the "not found" as well as on the file. While a deploy rolls out
 * two builds answer side by side for some seconds; a browser that asked in them for a new build's script kept the "not
 * found", and drew My plants empty from then on, through every reload, without asking the server again. The worker is asked
 * for every file the build does not hold, so it says here that such an answer is not to be kept.
 *
 * `scripts/attach-do.mjs` puts this around the built worker, after `vite build`.
 */
type Fetcher<A extends unknown[]> = { fetch(...a: A): Promise<Response> };

/** An answer that is an error and says it may be kept for long. */
export const keptError = (r: Response): boolean => r.status >= 400 && /immutable|max-age=\d{5,}/.test(r.headers.get('cache-control') ?? '');

export function neverKeepMissing<A extends unknown[], W extends Fetcher<A>>(worker: W): W {
  return {
    ...worker,
    async fetch(...a: A): Promise<Response> {
      const r = await worker.fetch(...a);
      if (!keptError(r)) return r;
      const headers = new Headers(r.headers);
      headers.set('cache-control', 'no-store');
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
    }
  };
}
