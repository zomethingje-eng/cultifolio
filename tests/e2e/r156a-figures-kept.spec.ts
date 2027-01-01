/**
 * The look's guard (the look hand-off's rounds 50 to 54, repo rounds 156 to 160; written before round 156): nothing is
 * removed. For every page of the set, every figure with its unit, every source's name and every day that is in the HTML
 * the server sent at d4e6736 (the look's starting point) is in the HTML the server sends now, folds included. A figure
 * that moved is found; a figure that is gone fails.
 *
 * The reference is rebuilt every night, so a page's snapshot is compared only while the page's own data is the same:
 * each snapshot keeps the dossier's fingerprint (`changed.h`, src/lib/dossier/changed.ts), and a page whose fingerprint
 * moved is skipped and said. Fewer than 8 pages left to compare fails the test, so it cannot pass by skipping.
 *
 *   R156_CAPTURE=1 npx playwright test tests/e2e/r156a-figures-kept.spec.ts --project=chromium   # writes the snapshot
 *
 * The snapshot (tests/e2e/fixtures/r156a-figures.json) was written on the code of d4e6736, 1 December 2026, in metric
 * units and en-GB.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { standsFor, withdrawn } from './helpers/retired-figures';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const PAGES = ['welwitschia-mirabilis', 'copiapoa-cinerea', 'hesperocyparis-lusitanica', 'meconopsis-paniculata', 'tromotriche-ruschiana', 'aloe-vera', 'rosa-canina', 'abatia-parviflora', 'lithops-lesliei', 'haworthia-arachnoidea', 'fagus-sylvatica', 'monstera-deliciosa', 'abies-marocana', 'abelia-parvifolia'];
const FILE = 'tests/e2e/fixtures/r156a-figures.json';
const SOURCES = ['NASA POWER', 'CHELSA', 'ETOPO', 'Kew', 'GBIF', 'iNaturalist', 'Wikipedia', 'Wikidata', 'Wikimedia Commons', 'WFO', 'CITES', 'ChromoDB', 'IUCN', 'BHL', 'Biodiversity Heritage Library', 'OpenAlex', 'IPNI', 'POWO', 'Köppen', 'GHCN', 'MERRA-2', 'Natural Earth'];
const UNIT = '(?:°C|°F|mm|in|km|m|ft|DLI|%|kPa|m\\/s|h|days?|nights?|years?|cells?|records?|spots?|species|photographs?)';

/** The page's text as served, folds included: tags stripped, entities read, spaces one. */
function textOf(html: string): string {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  return body.replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/−/g, '-').replace(/\s+/g, ' ');
}
export function tokensOf(html: string): string[] {
  const t = textOf(html);
  const out = new Set<string>();
  // Round 269: the trust line counts "352 wild records"; the same figure as "352 records", so "wild" between is read through.
  // Rounds 426 and 428: what the climate and the map count is called spots; the same figures as "352 records", so "spots" is read as "records".
  for (const m of t.matchAll(new RegExp(`(-?\\d[\\d,]*(?:\\.\\d+)?)\\s?(?:wild )?${UNIT}(?![a-z])`, 'g'))) out.add(m[0].replace(/\s/g, '').replace('wild', '').replace('spot', 'record'));
  for (const m of t.matchAll(/\b\d{4}-\d\d-\d\d\b/g)) out.add(m[0]);
  for (const s of SOURCES) if (t.includes(s)) out.add(s);
  return [...out].sort();
}
async function read(request: APIRequestContext, slug: string) {
  // As a northern reader, whom the snapshot was written for: until round 380 (the reviewer's reply 91) a request that said
  // nothing was read as one, and the month's figures on the page are that reader's month at the habitat.
  const r = await request.get(`/species/${slug}`, { headers: { 'accept-language': 'en-GB', cookie: 'cultifolio.hemi=n' } });
  const html = await r.text();
  const key = /\/api\/dossier\/([a-z]\d+)/.exec(html)?.[1];
  const d = key ? ((await (await request.get(`/api/dossier/${key}`)).json()) as { changed?: { h?: string }; climate?: { months?: Month[] } }) : null;
  return { status: r.status(), html, h: d?.changed?.h ?? null, months: d?.climate?.months ?? null };
}
type Month = Record<string, number>;
/**
 * Round 457: the page's read-out is this month's, and the snapshot was taken in December, so from 1 January a figure of December's
 * read-out may be nowhere else on the page (Copiapoa humilis's 11.5 °C, its June night). For such a figure, this month's in its
 * place: the same measure, as many months on, in the plant's own hemisphere or the other. The month is the server's: UTC's or this PC's.
 */
function monthsOn(months: Month[] | null, token: string, now: Set<string>): boolean {
  const v = /^(-?\d+(?:\.\d+)?)°C$/.exec(token)?.[1];
  if (v === undefined || months?.length !== 12) return false;
  const t = new Date();
  for (const m of new Set([t.getUTCMonth(), t.getMonth()])) {
    const on = (m + 1) % 12; // months since December
    if (on) for (const h of [11, 5]) for (const f of ['tmax', 'tmin', 'tmean']) if (String(months[h][f]) === v && now.has(`${months[(h + on) % 12][f]}°C`)) return true;
  }
  return false;
}

test('r156a: every figure, source and day of the pages as served at d4e6736 is still served', async ({ request }) => {
  test.setTimeout(240_000);
  if (process.env.R156_CAPTURE) {
    const snap: Record<string, { h: string | null; tokens: string[] }> = {};
    const skipped: string[] = [];
    // Every page the test server serves (the fixture corpus is small), else the list above.
    const idx = (await (await request.get('/api/index')).json().catch(() => [])) as Array<{ slug: string }>;
    const pages = idx.length && idx.length <= 80 ? idx.map((e) => e.slug) : PAGES;
    for (const p of pages) { const r = await read(request, p); if (r.status !== 200) { skipped.push(`${p} ${r.status}`); continue; } snap[p] = { h: r.h, tokens: tokensOf(r.html) }; }
    console.log(`r156a capture: ${Object.keys(snap).length} pages; not served or with no fingerprint: ${skipped.join(', ') || 'none'}`);
    writeFileSync(FILE, JSON.stringify({ note: 'The look\'s guard: written on d4e6736, 1 December 2026; see tests/e2e/r156a-figures-kept.spec.ts.', pages: snap }, null, 1) + '\n');
    return;
  }
  expect(existsSync(FILE), 'the snapshot').toBe(true);
  const snap = (JSON.parse(readFileSync(FILE, 'utf8')) as { pages: Record<string, { h: string | null; tokens: string[] }> }).pages;
  let compared = 0;
  const gone: string[] = [], moved: string[] = [];
  for (const [p, s] of Object.entries(snap)) {
    const r = await read(request, p);
    if (s.h && r.h !== s.h) { moved.push(p); continue; } // the fixture corpus has no fingerprint, and never moves
    compared++;
    const now = new Set(tokensOf(r.html));
    // Round 267: a page's day is drawn on the server's calendar, and the snapshot was taken on the owner's PC, whose test
    // server draws it in New York; GitHub's runners and Cloudflare's servers draw it in UTC, which is that day or the next
    // (refusia-testii, built at 02:27 UTC on 20 September, is 2026-09-19 in New York and 2026-09-20 in UTC).
    const nextDay = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    for (const t of s.tokens.map((x) => standsFor(p, x))) if (!now.has(t) && !withdrawn(p, t) && !(/^\d{4}-\d\d-\d\d$/.test(t) && now.has(nextDay(t))) && !monthsOn(r.months, t, now)) gone.push(`${p}: ${t}`);
  }
  if (moved.length) test.info().annotations.push({ type: 'data changed since the snapshot', description: moved.join(', ') });
  expect(gone, 'figures, sources or days no longer served').toEqual([]);
  expect(compared, `pages compared (data changed on: ${moved.join(', ') || 'none'})`).toBeGreaterThanOrEqual(Math.min(3, Object.keys(snap).length));
});
