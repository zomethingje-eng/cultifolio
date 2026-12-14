/**
 * UX-3 round 110, item B: what a page costs to load, measured. A cold load (a new browser context, nothing cached) of
 * the home page and one species page, at phone and desktop width, in Chromium: every request and the bytes as
 * transferred (the encoded body and the headers, from Playwright's request.sizes()), split into the page itself,
 * script, styles, fonts, photographs and data, and the five largest scripts by name. Prints a Markdown table; changes
 * nothing. Waits for the network to go quiet, then 3 s more, so photographs drawn after the first paint are counted.
 *
 *   node scripts/dev/r110b-page-cost.mjs [--base https://cultifolio.com] [--page /species/acer-palmatum]
 */
import { chromium } from '@playwright/test';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--base', 'https://cultifolio.com');
const PAGES = ['/', arg('--page', '/species/acer-palmatum')];
const WIDTHS = [['phone', 390, 844], ['desktop', 1280, 800]];

function kindOf(req) {
  const t = req.resourceType(), u = req.url();
  if (t === 'document') return 'the page';
  if (t === 'script') return 'script';
  if (t === 'stylesheet') return 'styles';
  if (t === 'font') return 'fonts';
  if (t === 'image' || /\.(jpe?g|png|webp|avif|gif|svg)(\?|$)/i.test(u)) return 'photographs and images';
  if (t === 'fetch' || t === 'xhr' || /\.json(\?|$)/.test(u)) return 'data';
  return 'other';
}
const KINDS = ['the page', 'script', 'styles', 'fonts', 'photographs and images', 'data', 'other'];
const kb = (n) => (n / 1024).toFixed(1);

const browser = await chromium.launch();
const out = [];
console.log(`page cost, ${BASE}, ${new Date().toISOString()}, Chromium ${browser.version()}; a cold load each`);
for (const path of PAGES) for (const [label, w, h] of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', isMobile: label === 'phone', hasTouch: label === 'phone' });
  const page = await ctx.newPage();
  const reqs = [];
  page.on('requestfinished', (r) => reqs.push(r));
  const failed = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  const rows = await Promise.all(reqs.map(async (r) => {
    const s = await r.sizes().catch(() => null);
    const u = new URL(r.url());
    return { kind: kindOf(r), url: r.url(), host: u.host, bytes: s ? s.responseBodySize + s.responseHeadersSize : 0, body: s?.responseBodySize ?? 0 };
  }));
  const cookies = await ctx.cookies();
  const sum = Object.fromEntries(KINDS.map((k) => [k, { n: 0, bytes: 0 }]));
  for (const r of rows) { sum[r.kind].n++; sum[r.kind].bytes += r.bytes; }
  const total = rows.reduce((a, r) => a + r.bytes, 0);
  const scripts = rows.filter((r) => r.kind === 'script').sort((a, b) => b.body - a.body).slice(0, 5);
  const hosts = [...new Set(rows.map((r) => r.host))];
  out.push({ path, label, w, n: rows.length, total, sum, scripts, hosts, cookies: cookies.length, failed: failed.length });
  await ctx.close();
}
await browser.close();

console.log('\n| Page | Width | Requests | Transferred (KB) | ' + KINDS.map((k) => `${k} (n, KB)`).join(' | ') + ' |');
console.log('|' + ' --- |'.repeat(4 + KINDS.length));
for (const o of out) console.log(`| ${o.path} | ${o.label} ${o.w} px | ${o.n} | ${kb(o.total)} | ` + KINDS.map((k) => `${o.sum[k].n}, ${kb(o.sum[k].bytes)}`).join(' | ') + ' |');
for (const o of out) {
  console.log(`\n${o.path} at ${o.label}: the five largest scripts (as transferred): ` + o.scripts.map((s) => `${s.url.split('/').pop()} ${kb(s.body)} KB`).join('; '));
  console.log(`  hosts asked: ${o.hosts.join(', ')}; cookies set: ${o.cookies}; requests failed: ${o.failed}`);
}
