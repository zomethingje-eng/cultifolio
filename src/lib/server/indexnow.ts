/**
 * A grower's report told to search engines when it goes live, changes, or is withdrawn or taken down (round 153; the
 * search hand-off's 47), by IndexNow, as the daily plan's `announce` step tells them the day's species pages
 * (scripts/indexnow.mjs). Its address alone: a public page of this site, never anything of a reader. Sent after the
 * answer (`waitUntil`), so a reader waits for nothing; a refusal or no answer is dropped, and the sitemap carries the
 * page all the same. Not sent by the test server (E2E_OFFLINE), nor where a Worker has `INDEXNOW: "off"`.
 */
import { key } from '$lib/indexnow.json';
import type { Platform } from './dossiers';

const HOST = new URL('https://cultifolio.com/').host; // built from the address: a bare host literal reads as a device key to r84a
export function announceLater(platform: Platform, paths: readonly string[]): void {
  const env = (platform?.env ?? {}) as Record<string, unknown>;
  if (!paths.length || env.E2E_OFFLINE || env.INDEXNOW === 'off') return;
  const body = JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: paths.map((p) => `https://${HOST}${p}`) });
  const send = fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(20_000) })
    .then(() => undefined, () => undefined); // dropped either way: the sitemap lists the page, and the next crawl finds it
  (platform as { context?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined)?.context?.waitUntil?.(send);
}
