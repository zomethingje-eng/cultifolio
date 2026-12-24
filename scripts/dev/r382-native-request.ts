// Round 382: GBIF's SQL download of ALL records of the species that hold too few wild records in the one-in-forty sample, each limited to the
// countries of its own native range. Validates first; --send asks for it. No name or address is sent.
//   node --import tsx scripts/dev/r382-native-request.ts <species.json: [slug, key, countries[], count][]> <out dir> [--send]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { sqlRequest, taxonFilter } from '../gbif-request-lib';
const [list, out] = process.argv.slice(2), send = process.argv.includes('--send'), API = 'https://api.gbif.org/v1/occurrence/download/request';
const rows = JSON.parse(readFileSync(list, 'utf8')) as Array<[string, number, string[], number]>;
const body = sqlRequest(rows.map((r) => r[1])), all = taxonFilter(rows.map((r) => r[1]));
const each = rows.map(([, k, cs]) => `(${taxonFilter([k])} AND occurrence.countrycode IN (${cs.map((c) => `'${c}'`).join(', ')}))`).join(' OR ');
if (!body.sql.endsWith(all)) throw new Error('the request no longer ends with the species filter');
body.sql = `${body.sql.slice(0, -all.length)}(${each})`;
const n = rows.reduce((s, r) => s + r[3], 0);
console.log(`${rows.length} species, ${n.toLocaleString('en')} records in their native countries, query of ${body.sql.length.toLocaleString('en')} characters`);
const v = await fetch(`${API}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: 'SQL_TSV_ZIP', sql: body.sql }) });
console.log('validate:', v.status, v.ok ? 'accepted' : (await v.text()).slice(0, 400));
if (!v.ok) process.exit(1);
mkdirSync(out, { recursive: true }); writeFileSync(`${out}/request.json`, JSON.stringify(body));
if (send) {
  if (existsSync(`${out}/key.txt`)) throw new Error(`already asked: ${readFileSync(`${out}/key.txt`, 'utf8')}`);
  const u = process.env.GBIF_USER!.trim(), p = process.env.GBIF_PASSWORD!.trim();
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${u}:${p}`).toString('base64')}` }, body: JSON.stringify(body) });
  const t = (await r.text()).trim(); console.log('asked:', r.status, t.slice(0, 200)); if (r.ok) writeFileSync(`${out}/key.txt`, t);
}
