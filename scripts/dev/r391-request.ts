// Round 391: GBIF's two downloads for the keys the remade extra-keys lists add (their records with a position, and their photographs other
// than iNaturalist's), under the filter every request here has. Validates first; --send asks for them; --status reads how they stand.
// No name or address is sent beyond the account's own.
//   node --import tsx scripts/dev/r391-request.ts <keys.json> <out dir> [--send | --status]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { sqlRequest, mediaRequest } from '../gbif-request-lib';
const [file, out] = process.argv.slice(2), API = 'https://api.gbif.org/v1/occurrence/download';
const keys = (JSON.parse(readFileSync(file, 'utf8')) as Array<number | string>).map(Number), bodies = { records: sqlRequest(keys), images: mediaRequest(keys, {}, { inat: false }) };
mkdirSync(out, { recursive: true });
for (const [name, body] of Object.entries(bodies)) {
  const kept = `${out}/${name}-key.txt`;
  if (process.argv.includes('--status')) {
    const d = (await (await fetch(`${API}/${readFileSync(kept, 'utf8')}`)).json()) as { status: string; doi?: string; totalRecords?: number; size?: number };
    console.log(name, readFileSync(kept, 'utf8'), d.status, d.doi, d.totalRecords, 'records', d.size, 'bytes');
    continue;
  }
  if ('sql' in body) {
    const v = await fetch(`${API}/request/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: body.format, sql: body.sql }) });
    console.log(name, keys.length, 'keys; validate:', v.status, v.ok ? 'accepted' : (await v.text()).slice(0, 400));
    if (!v.ok) process.exit(1);
  }
  writeFileSync(`${out}/request-${name}.json`, JSON.stringify(body));
  if (!process.argv.includes('--send')) continue;
  if (existsSync(kept)) throw new Error(`already asked: ${readFileSync(kept, 'utf8')}`);
  const u = process.env.GBIF_USER!.trim(), p = process.env.GBIF_PASSWORD!.trim();
  const r = await fetch(`${API}/request`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${u}:${p}`).toString('base64')}` }, body: JSON.stringify({ creator: u, ...body }) });
  const t = (await r.text()).trim(); console.log(name, 'asked:', r.status, t.slice(0, 200));
  if (!r.ok) process.exit(1);
  writeFileSync(kept, t);
}
