/**
 * Round 290 (DATA-1's step 0, "One GBIF download for three jobs"): the exact download request for the records the held
 * download does not carry, written to a file and NOT sent. Sending it is the coordinator's step, after the owner has
 * seen the size GBIF states.
 *
 * What is held (read by scripts/dev/r290-zip-head.mjs, 16 December 2026): bulk\occurrence.zip is a Darwin Core Archive
 * (download 0038605-260928105237408, doi:10.15468/dl.hbdw64, 146,433,123 records of 47,097 taxa, 21 October 2026). Its
 * occurrence.txt has 230 columns, among them habitat, occurrenceRemarks, fieldNotes, license, dataGeneralizations and
 * informationWithheld: the six fields the hand-off asks for are already held for every page whose key was in that
 * request (bulk\keys.json). bulk\types.zip (17 columns, type specimens only) carries none of them but license.
 *
 * So the request is for the keys of the pages added since: one SQL download (format SQL_TSV_ZIP), the 16 columns the
 * build reads (`SQL_SELECT`, src/lib/dossier/bulk.ts, so the build could read the same file) and 11 more: the six
 * fields, and what "one collection counts once" needs (the collector, the collector's number, the date, the holder
 * and its catalogue number, the record's own id). The filter is the build's (`sqlQuery`, scripts/gbif-request-lib.ts).
 * GBIF's column list (api.gbif.org/v1/occurrence/download/describe/sql, read 16 December 2026) holds each added
 * column under the name written here; `recordedby` is an array there, and how the TSV writes an array is not known
 * until a file is seen. Ask GBIF's validation (POST /v1/occurrence/download/request/validate) before sending.
 *
 *   npx tsx scripts/dev/r290-gbif-request.ts --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" \
 *     --out "..\Cultifolio v3\bulk\data1-counts" [--all] [--name gbif-request-data1]
 *
 * Writes <out>/gbif-request-data1.json (or -all.json with --all: every page's key, one file for the three jobs in
 * place of the held archive). No creator and no address is written: bulk-fetch.ts adds the account's when it sends.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { SQL_SELECT } from '../../src/lib/dossier/bulk';
import { SQL_FLAGS, taxonFilter } from '../gbif-request-lib';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const BULK = arg('--bulk') ?? 'bulk', INDEX = arg('--index') ?? 'static/s/v3/index.json', OUT = arg('--out') ?? join(BULK, 'data1-counts');
const ALL = process.argv.includes('--all');
/** Round 292: the file's name, so a corrected request is written beside the one that was sent and not over it. */
const NAME = arg('--name') ?? 'gbif-request-data1';

/** The columns added to the build's: the hand-off's six fields, then what tells one collection from its duplicates. */
export const DATA1_MORE: ReadonlyArray<readonly [expression: string, alias: string]> = [
  ['habitat', 'habitat'], ['occurrenceremarks', 'occurrenceremarks'], ['fieldnotes', 'fieldnotes'],
  ['informationwithheld', 'informationwithheld'], ['datageneralizations', 'datageneralizations'],
  ['recordedby', 'recordedby'], ['recordnumber', 'recordnumber'], ['eventdate', 'eventdate'],
  ['institutioncode', 'institutioncode'], ['catalognumber', 'catalognumber'], ['occurrenceid', 'occurrenceid']
];

export function data1Query(keys: readonly number[]): string {
  const cols = [...SQL_SELECT, ...DATA1_MORE].map(([e, a]) => (e === a || e === `"${a}"` ? e : `${e} AS ${a}`)).join(', ');
  return `SELECT ${cols} FROM occurrence WHERE ${SQL_FLAGS} AND ${taxonFilter(keys)}`;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/dev/r290-gbif-request.ts')) {
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Array<{ key: string; gbif?: number }>;
  const held = new Set(Object.values(JSON.parse(readFileSync(join(BULK, 'keys.json'), 'utf8')) as Record<string, number | null>).filter((x): x is number => x != null).map(Number));
  const withKey = index.filter((e) => e.gbif != null);
  const inHeld = withKey.filter((e) => held.has(e.gbif!)), notHeld = withKey.filter((e) => !held.has(e.gbif!));
  const keys = [...new Set((ALL ? withKey : notHeld).map((e) => e.gbif!))].sort((a, b) => a - b);
  const body = { format: 'SQL_TSV_ZIP', sql: data1Query(keys) };
  mkdirSync(OUT, { recursive: true });
  const file = join(OUT, `${NAME}${ALL ? '-all' : ''}.json`);
  writeFileSync(file, JSON.stringify(body) + '\n');
  console.log(`r290 gbif request: the index holds ${index.length} pages: ${inHeld.length} whose GBIF key is in the held download's request (${held.size} keys, bulk/keys.json), ${notHeld.length} whose key is not, ${index.length - withKey.length} with no GBIF key`);
  console.log(`r290 gbif request: ${file}: format SQL_TSV_ZIP, ${keys.length} keys${ALL ? ' (every page with a key)' : ' (the pages added since the held download)'}, ${SQL_SELECT.length + DATA1_MORE.length} columns, the request ${JSON.stringify(body).length.toLocaleString('en-GB')} B. NOT SENT.`);
  console.log(`r290 gbif request: the columns: ${[...SQL_SELECT, ...DATA1_MORE].map(([, a]) => a).join(', ')}`);
}
