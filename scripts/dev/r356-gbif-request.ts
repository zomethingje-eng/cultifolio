/**
 * Round 356 (the owner's yes of 21 December 2026, D195): the two GBIF downloads for every species the site has or has
 * queued, asked under one list of keys. Written to `--out` first; sent only with `--send`.
 *
 *   records: one SQL download, every key GBIF counts a record for, the 27 columns of round 290's request (`data1Query`: the build's 16, the note fields and
 *            what tells one collection from its duplicates), every key the species have or read (`everySpecies`,
 *            `listRequest`), but those over 100,000 records, which stay with GBIF's search as before;
 *   images:  the DWCA of the same keys' records with a still image, human observations, iNaturalist's left out
 *            (`mediaRequest`); a key without a record is left out of it, GBIF's predicate holding 101,000 items at most.
 *
 * No address is sent and no notification asked. Each download's key is written to `--out` as soon as GBIF gives it, and
 * a request whose key is there already is not sent again.
 *
 *   npx tsx scripts/dev/r356-gbif-request.ts --counts bulk/counts.json --out "<bulk>/gbif-2026-12-22" [--recount] [--send]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { everySpecies, everyListText, ADDED_FILE, SECOND_FILE, SECOND_HELD_FILE } from '../select-species-lib';
import { listRequest } from '../read-keys';
import { BACKBONE } from '../../src/lib/dossier/sources/gbif';
import { mediaRequest, predicateItems, PREDICATE_ITEMS_MAX } from '../gbif-request-lib';
import { data1Query } from './r290-gbif-request';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const OUT = arg('--out')!, COUNTS = arg('--counts') ?? 'bulk/counts.json', SEND = process.argv.includes('--send'), MAX = 100_000;
if (!OUT) { console.error('usage: --out <folder> [--counts bulk/counts.json] [--send]'); process.exit(2); }
const API = 'https://api.gbif.org/v1/occurrence/download/request';
const text = (f: string) => readFileSync(f, 'utf8');
const all = listRequest(everyListText(everySpecies(text('scripts/species-list.txt'), text(ADDED_FILE), text('scripts/species-queue.txt'), text(SECOND_FILE), text(SECOND_HELD_FILE)))).all;
const counts = JSON.parse(text(COUNTS)) as Record<string, number>;
// GBIF's limit of 101,000 items holds for a table request too (HTTP 413 on 22 December 2026, for 104,578, which its
// validation had accepted). A key with no record adds nothing to the file, so those are left out, counted again first:
// some of the counts are October's. `--recount` asks GBIF for each such key, 200 to a request.
if (process.argv.includes('--recount')) {
  const none = all.filter((k) => counts[String(k)] === 0); let found = 0;
  for (let i = 0; i < none.length; i += 200) {
    const b = none.slice(i, i + 200);
    const r = await fetch(`https://api.gbif.org/v1/occurrence/search?${b.map((k) => `taxonKey=${k}`).join('&')}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=0&facet=taxonKey&facetLimit=100000&checklistKey=${BACKBONE}`);
    if (!r.ok) { console.error(`recount: HTTP ${r.status}`); process.exit(1); }
    const d = (await r.json()) as { count: number; facets: Array<{ counts: Array<{ name: string; count: number }> }> };
    const got = new Map((d.facets[0]?.counts ?? []).map((c) => [Number(c.name), c.count]));
    for (const k of b) if (got.get(k)) { counts[String(k)] = got.get(k)!; found++; }
    if (d.count && !b.some((k) => got.get(k))) { console.error(`recount: ${d.count} records under a batch and no key of it named`); process.exit(1); }
    await new Promise((x) => setTimeout(x, 600));
  }
  writeFileSync(COUNTS, JSON.stringify(counts));
  console.log(`recounted ${none.length} keys with no record: ${found} have some now`);
}
const uncounted = all.filter((k) => !(String(k) in counts));
if (uncounted.length) { console.error(`${uncounted.length} keys have no count in ${COUNTS}: run bulk-fetch.ts gbif-count every`); process.exit(1); }
const keys = all.filter((k) => counts[String(k)] <= MAX).sort((a, b) => a - b), heavy = all.filter((k) => counts[String(k)] > MAX);
const held = keys.filter((k) => counts[String(k)] > 0);
const records = { format: 'SQL_TSV_ZIP', sendNotification: false, sql: data1Query(held) };
const images = mediaRequest(held, {}, { inat: false });
const items = predicateItems(images.predicate);
if (Math.max(items, held.length + 7) > PREDICATE_ITEMS_MAX) { console.error(`the images' request holds ${items} items, over GBIF's ${PREDICATE_ITEMS_MAX}`); process.exit(1); }
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'request-records.json'), JSON.stringify(records) + '\n');
writeFileSync(join(OUT, 'request-images.json'), JSON.stringify(images) + '\n');
// The keys GBIF counted no record for: asked, by the count, and none; a page is told so from this file.
writeFileSync(join(OUT, 'no-record-keys.txt'), `# ${new Date().toISOString().slice(0, 10)}: GBIF's count of records with a position under each key: none\n${keys.filter((k) => !counts[String(k)]).join('\n')}\n`);
writeFileSync(join(OUT, 'api-path.txt'), heavy.map((k) => `${k}\t${counts[String(k)]}`).join('\n') + '\n');
console.log(`records: ${held.length} keys with a record of ${keys.length}, ${(keys.reduce((a, k) => a + counts[String(k)], 0) / 1e6).toFixed(1)} M records by GBIF's counts; ${heavy.length} keys over ${MAX} left to the search. images: ${held.length} keys, ${items} items`);
// GBIF validates only a table request (HTTP 422 for the images' kind). Its converter writes the images' status as DETECTED.
for (const [name, body] of [['records', records]] as const) {
  const v = await fetch(`${API}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const said = (await v.text()).slice(0, 300);
  console.log(`${name}: GBIF's validation answered HTTP ${v.status}`);
  if (!v.ok) { console.error(said); process.exit(1); }
}
if (!SEND) { console.log('not sent (no --send)'); process.exit(0); }
const u = process.env.GBIF_USER?.trim(), p = process.env.GBIF_PASSWORD?.trim();
if (!u || !p) { console.error('GBIF_USER and GBIF_PASSWORD are not set'); process.exit(1); }
for (const [name, body] of [['records', records], ['images', images]] as const) {
  const state = join(OUT, `${name}-download.json`);
  if (existsSync(state)) { console.log(`${name}: already asked: ${(JSON.parse(text(state)) as { key: string }).key}`); continue; }
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${u}:${p}`).toString('base64')}` }, body: JSON.stringify(body) });
  const key = (await r.text()).trim();
  if (!r.ok) { console.error(`${name}: refused, HTTP ${r.status}: ${key.slice(0, 300)}`); process.exit(1); }
  writeFileSync(state, JSON.stringify({ key, format: body.format, requested: new Date().toISOString(), taxa: held.length, ...(name === 'images' ? { inat: false } : {}) }, null, 1) + '\n');
  console.log(`${name}: asked: ${key}`);
}
