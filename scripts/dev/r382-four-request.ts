// Round 382: GBIF's SQL download of every record with a position, in any country, of the four species whose one-in-forty sample lost most of its
// grid cells to one large dataset. Validates first; --send asks for it. No name or address is sent.
//   node --import tsx scripts/dev/r382-four-request.ts <out dir> [--send]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { sqlRequest } from '../gbif-request-lib';
const KEYS = [2815832, 2827083, 8313153, 3190450]; // Dimerandra emarginata, Encyclia stellata, Quercus palustris, Bursera simaruba
const out = process.argv[2], send = process.argv.includes('--send'), API = 'https://api.gbif.org/v1/occurrence/download/request';
const body = sqlRequest(KEYS);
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
