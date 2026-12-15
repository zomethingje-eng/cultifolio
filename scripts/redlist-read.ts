/**
 * Round 276 (UX-4's round 111): the IUCN Red List read once for each Red List version, by IUCN's written permission of
 * 14 December 2026 (category, year and a link only; on the page only; cited with the version and the day read).
 *
 *   node --import tsx scripts/redlist-read.ts <bulk dir>
 *
 * Asks IUCN's API v4, with the owner's token from IUCN_REDLIST_TOKEN (read by name, never printed, logged or written; if it
 * is not set the step stops and reads no other source), for the Red List version, the categories' words, and every latest
 * assessment of global scope in the kingdom Plantae, 100 a page, one request at a time with two seconds between. Writes
 * <bulk>/redlist/<version>/: plantae.jsonl (one assessment a line, as IUCN answers), categories.json, read.json (the
 * version, the day read, the pages and the count). Raw answers stay in bulk/, out of git, as every source's do. A version
 * already read whole is not read again.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync, appendFileSync, rmSync } from 'node:fs';

const bulk = process.argv[2];
const token = process.env.IUCN_REDLIST_TOKEN?.trim();
if (!bulk) { console.error('usage: node --import tsx scripts/redlist-read.ts <bulk dir>'); process.exit(2); }
if (!token) { console.error('IUCN_REDLIST_TOKEN is not set: the Red List is not read, and no other source of categories is.'); process.exit(2); }
const BASE = 'https://api.iucnredlist.org';
const PAUSE_MS = 2000;
let asked = 0;

async function get(path: string): Promise<any> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'User-Agent': 'cultifolio-build' } });
    asked++;
    await new Promise((r) => setTimeout(r, PAUSE_MS));
    if (res.ok) return res.json();
    // A refusal for pace or a server's error is waited out and asked again, at most five times; any other answer stops.
    if ((res.status === 429 || res.status >= 500) && attempt < 5) { console.log(`  ${path}: HTTP ${res.status}; waiting ${30 * attempt} s`); await new Promise((r) => setTimeout(r, 30_000 * attempt)); continue; }
    throw new Error(`${path}: HTTP ${res.status}`);
  }
}

const version: string = (await get('/api/v4/information/red_list_version')).red_list_version;
const dir = `${bulk}/redlist/${version}`;
if (existsSync(`${dir}/read.json`)) { console.log(`Red List version ${version} was read whole on ${JSON.parse(readFileSync(`${dir}/read.json`, 'utf8')).day}: not read again (${dir})`); process.exit(0); }
mkdirSync(dir, { recursive: true });
rmSync(`${dir}/plantae.jsonl`, { force: true });
writeFileSync(`${dir}/categories.json`, JSON.stringify(await get('/api/v4/red_list_categories/'), null, 1) + '\n');
const day = new Date().toISOString().slice(0, 10);
let n = 0, page = 1;
for (;;) {
  const j = await get(`/api/v4/taxa/kingdom/Plantae?page=${page}&latest=true&scope_code=1`);
  const xs: unknown[] = j.assessments ?? [];
  if (xs.length) appendFileSync(`${dir}/plantae.jsonl`, xs.map((x) => JSON.stringify(x)).join('\n') + '\n');
  n += xs.length;
  if (page % 50 === 0) console.log(`  page ${page}: ${n} assessments so far`);
  if (xs.length < 100) break;
  page++;
}
writeFileSync(`${dir}/read.json`, JSON.stringify({ version, day, pages: page, assessments: n, asked, query: '/api/v4/taxa/kingdom/Plantae?latest=true&scope_code=1' }, null, 1) + '\n');
console.log(`Red List version ${version}, read ${day}: ${n} latest global assessments of Plantae in ${page} pages; ${asked} requests (${dir})`);
