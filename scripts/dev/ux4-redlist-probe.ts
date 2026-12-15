// Round 276 (UX-4's round 111): the first read of IUCN's Red List API v4, to learn its answers' shape before the count.
// The token is read from IUCN_REDLIST_TOKEN by name and never printed, logged or written; the answers are kept under
// <bulk>/redlist/probe/ (not in git). One request at a time, a pause of two seconds after each.
//   node --import tsx scripts/dev/ux4-redlist-probe.ts <bulk dir>
import { mkdirSync, writeFileSync } from 'node:fs';

const bulk = process.argv[2];
const token = process.env.IUCN_REDLIST_TOKEN?.trim();
if (!bulk) { console.error('usage: node --import tsx scripts/dev/ux4-redlist-probe.ts <bulk dir>'); process.exit(2); }
if (!token) { console.error('IUCN_REDLIST_TOKEN is not set: nothing asked (no other source of categories is read).'); process.exit(2); }
const out = `${bulk}/redlist/probe`;
mkdirSync(out, { recursive: true });
const BASE = 'https://api.iucnredlist.org';
const pause = () => new Promise((r) => setTimeout(r, 2000));
let auth: 'bearer' | 'bare' | null = null;

async function get(path: string): Promise<unknown> {
  const tries: Array<'bearer' | 'bare'> = auth ? [auth] : ['bearer', 'bare'];
  for (const how of tries) {
    const res = await fetch(BASE + path, { headers: { Authorization: how === 'bearer' ? `Bearer ${token}` : token!, Accept: 'application/json', 'User-Agent': 'cultifolio-build' } });
    await pause();
    if (res.status === 401 && !auth) { console.log(`  ${path}: HTTP 401 with the ${how} form`); continue; }
    if (!auth) { auth = how; console.log(`  the ${how} form of the Authorization header is taken`); }
    const text = await res.text();
    console.log(`  ${path}: HTTP ${res.status}, ${text.length} bytes`);
    if (!res.ok) return null;
    return JSON.parse(text);
  }
  return null;
}

/** The shape of a value: keys and types, arrays by their first element; short strings and numbers shown. */
function shape(v: unknown, depth = 0): unknown {
  if (Array.isArray(v)) return v.length ? [`${v.length} items, the first:`, shape(v[0], depth + 1)] : [];
  if (v && typeof v === 'object') return depth > 4 ? '{…}' : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x, depth + 1)]));
  return typeof v === 'string' ? (v.length > 60 ? `string(${v.length})` : v) : v;
}

for (const [name, path] of [
  ['red_list_version', '/api/v4/information/red_list_version'],
  ['api_version', '/api/v4/information/api_version'],
  ['scopes', '/api/v4/scopes/'],
  ['categories', '/api/v4/red_list_categories/'],
  ['plantae-p1', '/api/v4/taxa/kingdom/Plantae?page=1&latest=true&scope_code=1'],
  ['sis-example', '/api/v4/taxa/scientific_name?genus_name=Echinocactus&species_name=grusonii']
] as const) {
  const j = await get(path);
  if (j == null) continue;
  writeFileSync(`${out}/${name}.json`, JSON.stringify(j, null, 1));
  console.log(JSON.stringify(shape(j), null, 1).slice(0, 2500));
}
