/**
 * Round 291: sends the GBIF download request round 290 wrote (scripts/dev/r290-gbif-request.ts) for the pages added
 * since the held archive, by the owner's decision of 17 December 2026 (D28). Sending only: it fetches nothing, and the
 * fetch waits for his yes on GBIF's own figure.
 *
 *   npx tsx scripts/dev/r291-gbif-send.ts <request.json> <state.json> [--status]
 *
 * It asks GBIF to validate the SQL first (no account needed) and stops if GBIF refuses it. Then it posts the request
 * under the account in GBIF_USER and GBIF_PASSWORD, read from the environment and never printed, logged or written; the
 * body names the account as its creator, as GBIF requires, sends no address and asks for no notification. It writes
 * the download's key and the time to <state.json> and prints the key. It refuses to send where the state file already
 * holds a key: one request, once.
 *
 * With --status it sends nothing: it reads GBIF's public record of the download named in the state file and prints
 * its status and, once prepared, its DOI, record count and size.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const GBIF = 'https://api.gbif.org/v1';
const args = process.argv.slice(2).filter((a: string) => !a.startsWith('--'));
const [requestFile, stateFile] = args;
if (!requestFile || !stateFile) { console.error('usage: npx tsx scripts/dev/r291-gbif-send.ts <request.json> <state.json> [--status]'); process.exit(2); }
const n = (x: number) => x.toLocaleString('en-GB');

if (process.argv.includes('--status')) {
  if (!existsSync(stateFile)) { console.error(`${stateFile} is not there: nothing was sent`); process.exit(2); }
  const state = JSON.parse(readFileSync(stateFile, 'utf8')) as { key: string; requested: string };
  const r = await fetch(`${GBIF}/occurrence/download/${state.key}`);
  if (!r.ok) { console.error(`GBIF answered ${r.status} for the download ${state.key}`); process.exit(1); }
  const d = (await r.json()) as { status: string; doi?: string; totalRecords?: number; size?: number; created?: string; modified?: string };
  console.log(`gbif: download ${state.key}, requested ${state.requested}: ${d.status}${d.doi ? `; DOI ${d.doi}` : ''}${d.status === 'SUCCEEDED' ? `; ${n(d.totalRecords ?? 0)} records; ${n(d.size ?? 0)} B zipped` : ''}${d.modified ? `; GBIF's record last changed ${d.modified}` : ''}`);
  process.exit(d.status === 'SUCCEEDED' ? 0 : ['PREPARING', 'RUNNING', 'SUSPENDED'].includes(d.status) ? 3 : 1);
}

if (existsSync(stateFile)) { console.error(`${stateFile} already holds a request (${(JSON.parse(readFileSync(stateFile, 'utf8')) as { key: string }).key}): not sent again`); process.exit(2); }
const request = JSON.parse(readFileSync(requestFile, 'utf8')) as { format: string; sql: string; [k: string]: unknown };
if (request.format !== 'SQL_TSV_ZIP' || typeof request.sql !== 'string' || Object.keys(request).some((k) => k !== 'format' && k !== 'sql')) { console.error(`${requestFile} is not the request round 290 wrote (a format and the SQL, nothing else)`); process.exit(2); }
const user = process.env.GBIF_USER?.trim(), password = process.env.GBIF_PASSWORD?.trim();
if (!user || !password) { console.error('GBIF_USER and GBIF_PASSWORD are not both set in the environment: not sent'); process.exit(2); }

const v = await fetch(`${GBIF}/occurrence/download/request/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: request.format, sql: request.sql }) });
if (!v.ok) { console.error(`GBIF's validation refused the SQL (HTTP ${v.status}): ${(await v.text()).slice(0, 600)}`); process.exit(1); }
console.log(`gbif: GBIF's validation accepted the SQL (HTTP ${v.status}; ${n(request.sql.length)} characters)`);

const res = await fetch(`${GBIF}/occurrence/download/request`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64') },
  body: JSON.stringify({ creator: user, sendNotification: false, format: request.format, sql: request.sql })
});
const text = (await res.text()).trim();
if (!res.ok) {
  // GBIF's answer may repeat the request; nothing of the account is in it, and only its first words are shown.
  console.error(`GBIF refused the request (HTTP ${res.status}): ${res.status === 401 ? 'the account was not accepted' : text.slice(0, 300)}`);
  process.exit(1);
}
if (!/^[0-9]{7}-[0-9]{15}$/.test(text)) { console.error(`GBIF answered ${res.status} with something that is not a download key (${text.length} characters): not recorded`); process.exit(1); }
const requested = new Date().toISOString();
writeFileSync(stateFile, JSON.stringify({ key: text, requested, request: requestFile.replace(/\\/g, '/').split('/').pop() }, null, 1) + '\n');
console.log(`gbif: requested ${requested}: download ${text}. GBIF prepares it in minutes to hours; nothing is fetched.`);
