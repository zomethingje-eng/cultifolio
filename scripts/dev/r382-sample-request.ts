// Round 382: GBIF's SQL download of one record in forty of the species too many to read whole (bulk/api-path.txt), chosen by GBIF's own record id,
// so a region holds in the sample the share it holds of all. Validates first; --send asks for it. No name or address is sent.
//   node --import tsx scripts/dev/r382-sample-request.ts <api-path.txt> <out dir> [--send]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { sqlRequest } from '../gbif-request-lib';
const [list, out] = process.argv.slice(2), send = process.argv.includes('--send'), API = 'https://api.gbif.org/v1/occurrence/download/request';
const rows = readFileSync(list, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t').map(Number)), keys = rows.map((r) => r[0]);
const all = rows.reduce((n, r) => n + (r[1] || 0), 0);
console.log(`${keys.length} keys, ${all.toLocaleString('en')} records at GBIF when they were left out; one in forty is about ${Math.round(all / 40).toLocaleString('en')}, about ${((all / 40) * 54 / 1e9).toFixed(2)} GB zipped (54 bytes a row, as the last download)`);
const forms = ['MOD(CAST(occurrence.gbifid AS BIGINT), 40) = 0'];
for (const f of forms) {
  const body = sqlRequest(keys); body.sql = `${body.sql} AND ${f}`;
  const v = await fetch(`${API}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: 'SQL_TSV_ZIP', sql: body.sql }) });
  console.log(f.slice(0, 60), '->', v.status, v.ok ? 'accepted' : (await v.text()).slice(0, 300));
  if (!v.ok) continue;
  writeFileSync(`${out}/request.json`, JSON.stringify(body));
  if (!send) break;
  if (existsSync(`${out}/key.txt`)) { console.log('already asked:', readFileSync(`${out}/key.txt`, 'utf8')); break; }
  const u = process.env.GBIF_USER!.trim(), p = process.env.GBIF_PASSWORD!.trim();
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${u}:${p}`).toString('base64')}` }, body: JSON.stringify(body) });
  const t = (await r.text()).trim(); console.log('asked:', r.status, t.slice(0, 200)); if (r.ok) writeFileSync(`${out}/key.txt`, t); break;
}
