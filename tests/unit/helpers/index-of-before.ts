/**
 * Round 319: an index of before, for the mounted tests of the pages' words where a column is not held. The browser
 * suite's fixture index is the builder's own and holds every column (scripts/dev/r319-fixture-index.ts), so the served
 * pages now draw the held state; these tests read the same fixture without the columns asked, run the page's own
 * loader on it (`browseView`, a route's `load`) and mount the page's own component with what it returns, in Chromium
 * (helpers/mount.ts). Nothing in src/ knows of it.
 */
import { readFileSync } from 'node:fs';
import { BUCKETS } from '$core/bucket';
import type { Loaded, IndexEntry } from '$lib/server/dossiers';

export type IndexColumn = 'low' | 'night' | 'rain' | 'yr' | 'group' | 'life' | 'rec';

/** The fixture's corpus, its index without `cols`. */
export function fixtureWithout(cols: readonly IndexColumn[]): Loaded {
  const idx = (JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<Record<string, unknown>>).map((e) => {
    const x = { ...e };
    for (const k of cols) delete x[k];
    return x as unknown as IndexEntry;
  });
  return { at: Date.now(), idx, bySlug: new Map(idx.map((e) => [e.slug, e.key])), corpus: 'fixture', etag: null, fromStore: false, manifest: null, buckets: BUCKETS } as Loaded;
}

export const noStatic = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
export const platform = { env: {} } as unknown as App.Platform;

/** A request for a route's `load`, its corpus the one given (`corpusOf` reads `locals.corpus` first). */
export function eventFor(c: Loaded, path: string, params: Record<string, string> = {}) {
  const url = new URL(`https://cultifolio.com${path}`);
  return { url, params, platform, fetch: noStatic, locals: { corpus: c }, setHeaders: () => {}, getClientAddress: () => '127.0.0.1', cookies: { get: () => undefined }, request: new Request(url) } as never;
}
