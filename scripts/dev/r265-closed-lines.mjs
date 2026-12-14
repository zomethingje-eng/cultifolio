// Round 265 (UX-3's round 109, its tests): the closed lines measured on real pages, before the gate. The 300 most grown
// species and 1,000 more drawn at random with a fixed seed, each at 390 px (no closed line over two lines; the two-line
// rows counted by section), at 320 px and at 390 px with the text at 200% (no line clipped or ending in an ellipsis, no
// sideways scroll). Then the two pages' heights on a first visit at 390 px: Welwitschia mirabilis under 3,400 px and
// Sophora toromiro under 2,400 px. Reads the index and a running server; writes nothing but its report.
//
//   node scripts/dev/r265-closed-lines.mjs --base http://localhost:5174 --index static/s/v3/index.json [--n 1000] [--top 300]
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--base', 'http://localhost:5174');
const INDEX = arg('--index', 'static/s/v3/index.json');
const N = Number(arg('--n', '1000'));
const TOP = Number(arg('--top', '300'));
const OUT = arg('--out', 'r265-closed-lines.txt');
const WORKERS = Number(arg('--workers', '3'));

const index = JSON.parse(readFileSync(INDEX, 'utf8')).filter((e) => e.slug);
const top = [...index].filter((e) => (e.grown ?? 0) > 0).sort((a, b) => b.grown - a.grown).slice(0, TOP);
// A fixed seed (mulberry32), so the same 1,000 are drawn each run from the same index.
let seed = 265;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const topSet = new Set(top.map((e) => e.slug));
const rest = index.filter((e) => !topSet.has(e.slug));
const drawn = new Set();
while (drawn.size < Math.min(N, rest.length)) drawn.add(rest[Math.floor(rnd() * rest.length)].slug);
// --only a,b,c measures those pages alone (a rerun of what a first run could not read or found wrong).
const only = arg('--only', '');
const pages = only ? only.split(',') : [...top.map((e) => e.slug), ...drawn];
console.log(`r265 closed lines, ${new Date().toISOString()}: read ${INDEX}, ${index.length} species; ${top.length} most grown and ${drawn.size} at random (seed 265); ${BASE}`);

const ALL_MODES = [
  { name: '390', w: 390, zoom: false },
  { name: '320', w: 320, zoom: false },
  { name: '390 at 200% text', w: 390, zoom: true }
];
// --modes 0,2 runs those passes alone.
const MODES = arg('--modes', '') ? arg('--modes', '').split(',').map((i) => ALL_MODES[Number(i)]) : ALL_MODES;

async function measure(page) {
  return page.evaluate(() => {
    const rows = [];
    for (const d of document.querySelectorAll('details.sfold:not(.opener)')) {
      if (!d.getClientRects().length) continue;
      const c = d.querySelector(':scope > summary .cline');
      if (!c || d.open) { rows.push({ id: d.dataset.fold, open: d.open, lines: 0, clipped: false, text: '' }); continue; }
      const cs = getComputedStyle(c);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      const h = c.getBoundingClientRect().height;
      const clipped = c.scrollWidth > c.clientWidth + 1 || (cs.textOverflow === 'ellipsis' && cs.overflow !== 'visible') || /…$/.test(c.textContent ?? '');
      rows.push({ id: d.dataset.fold, open: d.open, lines: Math.round(h / lh), clipped, text: (c.textContent ?? '').trim() });
    }
    const W = document.documentElement.clientWidth;
    const sideways = document.documentElement.scrollWidth > W;
    // What runs past the screen's edge, where the page scrolls sideways: the innermost elements, named.
    const past = sideways ? [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > W + 1 && e.getBoundingClientRect().width > 0 && ![...e.children].some((c) => c.getBoundingClientRect().right > W + 1)).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${Math.round(e.getBoundingClientRect().right)} px "${(e.textContent ?? '').trim().slice(0, 30)}"`) : [];
    return { rows, sideways, past, height: document.documentElement.scrollHeight };
  });
}

const browser = await chromium.launch();
const report = [];
const say = (s) => { report.push(s); console.log(s); };
const status = new Map();
for (const m of MODES) {
  const two = new Map(), over = [], clipped = [], sideways = [], failed = [], openOnFirst = [];
  let done = 0;
  const queue = [...pages];
  const work = async () => {
    const ctx = await browser.newContext({ viewport: { width: m.w, height: 844 }, locale: 'en-GB' });
    if (m.zoom) await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }); });
    const page = await ctx.newPage();
    for (let slug; (slug = queue.shift()); ) {
      try {
        const r = await page.goto(`${BASE}/species/${slug}`, { waitUntil: 'load', timeout: 60_000 });
        status.set(slug, r?.status() ?? 0);
        if (!r || r.status() !== 200) { failed.push(`${slug} ${r?.status()}`); continue; }
        const x = await measure(page);
        for (const row of x.rows) {
          if (row.open) { openOnFirst.push(`${slug} ${row.id}`); continue; }
          if (m.name === '390' && row.lines === 2) two.set(row.id, (two.get(row.id) ?? 0) + 1);
          if (m.name === '390' && row.lines > 2) over.push(`${slug} ${row.id} ${row.lines} lines: ${row.text}`);
          if (row.clipped) clipped.push(`${slug} ${row.id}: ${row.text}`);
        }
        if (x.sideways) sideways.push(`${slug} (${x.past.join('; ')})`);
      } catch (e) {
        failed.push(`${slug} ${String(e).split('\n')[0].slice(0, 100)}`);
      }
      if (++done % 100 === 0) console.log(`  ${m.name}: ${done} of ${pages.length}`);
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: WORKERS }, work));
  say(`\n${m.name}: ${pages.length} pages, ${failed.length} not read`);
  if (m.name === '390') {
    say(`  closed lines over two lines: ${over.length}`);
    for (const o of over) say(`    ${o}`);
    say(`  two-line rows by section: ${[...two].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
  }
  say(`  a section open on a first visit: ${openOnFirst.length}`);
  for (const o of openOnFirst.slice(0, 20)) say(`    ${o}`);
  say(`  clipped or ending in an ellipsis: ${clipped.length}`);
  for (const c of clipped.slice(0, 40)) say(`    ${c}`);
  say(`  the page scrolls sideways: ${sideways.length}${sideways.length ? `: ${sideways.slice(0, 20).join(', ')}` : ''}`);
  for (const f of failed.slice(0, 20)) say(`    not read: ${f}`);
}

// The heights on a first visit at 390 px.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' });
const page = await ctx.newPage();
say('\nheights at 390 px, first visit:');
for (const [slug, limit] of [['welwitschia-mirabilis', 3400], ['sophora-toromiro', 2400]]) {
  const r = await page.goto(`${BASE}/species/${slug}`, { waitUntil: 'networkidle', timeout: 90_000 });
  if (r?.status() !== 200) { say(`  ${slug}: not read (${r?.status()})`); continue; }
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  say(`  ${slug}: ${h} px (under ${limit}: ${h < limit ? 'yes' : 'NO'})`);
}
await browser.close();
writeFileSync(OUT, `${report.join('\n')}\n`);
console.log(`\nwrote ${OUT}`);
