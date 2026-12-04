#!/usr/bin/env node
/**
 * Telling search engines about new and changed pages (round 153; the search hand-off's 47), by IndexNow (indexnow.org:
 * a POST of {host, key, keyLocation, urlList}, at most 10,000 addresses a post, to yandex.com/indexnow (below), which shares them
 * with the engines that take part; Bing among them, not Google). Run by the daily plan's `announce` step, after the
 * upload and its live check.
 *
 * - Only addresses in the sitemap: the corpus's own sitemap files (the species pages and the genus rows), each with its
 *   own day, and the guides of the repo's guides/ folder. Never a reader's own view, a plant, the desk, or /api/.
 * - The pages whose day is after the last day sent (bulk/indexnow/state.json); on the first run, every page once.
 * - A refusal or no answer does not fail the step: it is logged as not answered, the day is not moved, and the next run
 *   sends these with its own. Each send is logged with how many addresses went and what came back (rule 6).
 *
 *   node scripts/indexnow.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const CORPUS = join(ROOT, 'static/s/v3');
const STATE = join(ROOT, 'bulk/indexnow/state.json');
const HOST = new URL('https://cultifolio.com/').host;
// Yandex's address, not api.indexnow.org (4 December 2026): Bing refuses this site's submissions sent to it or to
// api.indexnow.org ("UserForbiddedToAccessSite", though the site is verified in its Webmaster Tools) and takes them
// passed on by Yandex; IndexNow's engines share what each receives.
const ENDPOINT = 'https://yandex.com/indexnow';
export const BATCH = 10_000;

/** Every address of the corpus's sitemap files with its own day (days since 1970, or null). */
export function sitemapEntries(corpus = CORPUS) {
  const m = JSON.parse(readFileSync(join(corpus, 'manifest.json'), 'utf8'));
  const out = [];
  for (const name of Object.keys(m.files).filter((n) => /^sitemap\/\d+\.json$/.test(n)).sort()) {
    const part = JSON.parse(readFileSync(join(corpus, 'p', `${m.files[name]}.json`), 'utf8'));
    part.urls.forEach((u, i) => out.push({ url: u, day: part.days?.[i] ?? null }));
  }
  return out;
}

/** The guides of the repo's folder, each with its updated or written day. */
export function guideEntries(root = ROOT) {
  const dir = join(root, 'guides');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'guide.md'))).flatMap((d) => {
    const head = readFileSync(join(dir, d.name, 'guide.md'), 'utf8').split(/^---\s*$/m)[1] ?? '';
    const day = /^updated:\s*(\d{4}-\d\d-\d\d)/m.exec(head)?.[1] ?? /^written:\s*(\d{4}-\d\d-\d\d)/m.exec(head)?.[1];
    return day ? [{ url: `/guides/${d.name}`, day: Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) }] : [];
  });
}

/**
 * What to send: the addresses whose day is after the last day sent; on the first run (no state), every address once.
 * Only addresses of the sitemap and the guides, as given; never one under /api/ or one that is a reader's own.
 */
export function toSend(entries, lastDay) {
  const ok = (u) => u.startsWith('/') && !u.startsWith('/api/') && !/^\/(plants|places|propagation|today|settings|backup|sync|desk|labels)(\/|$|\?)/.test(u);
  return entries.filter((e) => ok(e.url) && (lastDay == null || (e.day != null && e.day > lastDay))).map((e) => `https://${HOST}${e.url}`);
}

export async function announce({ root = ROOT, dryRun = false, fetchFn = fetch, log = (s) => process.stdout.write(s), today = Math.floor(Date.now() / 86_400_000) } = {}) {
  const key = JSON.parse(readFileSync(join(root, 'src/lib/indexnow.json'), 'utf8')).key;
  const state = existsSync(join(root, 'bulk/indexnow/state.json')) ? JSON.parse(readFileSync(join(root, 'bulk/indexnow/state.json'), 'utf8')) : null;
  const entries = [...sitemapEntries(join(root, 'static/s/v3')), ...guideEntries(root)];
  const urls = toSend(entries, state?.lastDay ?? null);
  log(`indexnow: ${urls.length} of ${entries.length} addresses to announce (${state ? `changed after day ${state.lastDay}` : 'the first run: every address once'})\n`);
  if (dryRun || !urls.length) {
    if (!dryRun && !urls.length) save(root, { lastDay: today, at: new Date().toISOString(), sent: 0 });
    return { sent: 0, urls };
  }
  let sent = 0;
  for (let i = 0; i < urls.length; i += BATCH) {
    const list = urls.slice(i, i + BATCH);
    let status = 0, why = '';
    try {
      const r = await fetchFn(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: list }), signal: AbortSignal.timeout(60_000) });
      status = r.status;
    } catch (e) {
      why = String(e?.message ?? e).slice(0, 120);
    }
    log(`indexnow: batch ${i / BATCH + 1}: ${list.length} addresses: ${status ? `answered ${status}` : `not answered (${why})`}\n`);
    if (status !== 200 && status !== 202) {
      log(`indexnow: not answered as received; the day is not moved, and the next run sends these again with its own. The step is not failed.\n`);
      return { sent, urls, stopped: status || why };
    }
    sent += list.length;
  }
  save(root, { lastDay: today, at: new Date().toISOString(), sent });
  log(`indexnow: ${sent} announced; the next run sends the pages changed after day ${today}.\n`);
  return { sent, urls };
}

function save(root, s) {
  mkdirSync(join(root, 'bulk/indexnow'), { recursive: true });
  writeFileSync(join(root, 'bulk/indexnow/state.json'), JSON.stringify(s, null, 1) + '\n');
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('indexnow.mjs')) {
  announce({ dryRun: process.argv.includes('--dry-run') }).then(() => process.exit(0), (e) => { process.stdout.write(`indexnow: could not run (${e?.message ?? e}); the step is not failed.\n`); process.exit(0); });
}
