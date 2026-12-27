/**
 * Round 276 (UX-4's round 111): the Red List entries the species pages show, from one read of IUCN's list
 * (`scripts/redlist-read.ts`), written for the bucket, never into a dossier.
 *
 *   node --import tsx scripts/redlist-build.ts <bulk dir> <version> <corpus dir: static/s/v3> <out dir>
 *
 * For each species file of the corpus: its IUCN id from its own Wikidata item (P627, read as the page's "Elsewhere"
 * reads it), its names from Kew's rows under its entry (`pageNames`), matched by `matchRedList` (src/lib/dossier/redlist.ts)
 * and stored as `entryOf` gives: the category in IUCN's words, the year of the assessment, the link, and "assessed as".
 * Writes <out>/s/redlist/<version>/<00..ff>.json (256 shards by the page key) and then <out>/s/redlist/now.json, which
 * names the read; upload <out>/s/redlist/ to the bucket's s/redlist/ with the corpus. Nothing here goes into a species
 * file, the CSV, the Atom feed, a deposit or JSON-LD: IUCN's permission is for the page only. Reads no token and asks no
 * one: the answers are already on disk. Prints counts only.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { redListIndex, matchRedList, entryOf, pageNames, redListShardOf, redListShardPath, REDLIST_NOW, REDLIST_SHARDS, type RedListAssessment, type RedListCategoryRow, type RedListEntry, type RedListShard, type RedListNow, type KewNameRow } from '../src/lib/dossier/redlist';

const [bulk, version, corpus, out] = process.argv.slice(2);
if (!bulk || !version || !corpus || !out) { console.error('usage: node --import tsx scripts/redlist-build.ts <bulk dir> <version> <corpus dir> <out dir>'); process.exit(2); }
const dir = join(bulk, 'redlist', version);
const read = JSON.parse(readFileSync(join(dir, 'read.json'), 'utf8')) as { version: string; day: string; assessments: number; pages: number };
if (read.version !== version) { console.error(`${dir}/read.json is of version ${read.version}, not ${version}`); process.exit(2); }
const xs = readFileSync(join(dir, 'plantae.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as RedListAssessment);
if (xs.length !== read.assessments) { console.error(`${dir}/plantae.jsonl holds ${xs.length} assessments; read.json says ${read.assessments}: not a whole read`); process.exit(2); }
const table = (JSON.parse(readFileSync(join(dir, 'categories.json'), 'utf8')) as { red_list_categories: RedListCategoryRow[] }).red_list_categories;
const idx = redListIndex(xs);

// Kew's rows: each name, its status, the entry it is filed under and the homotypic flag.
const kl = readFileSync(join(bulk, 'wcvp_names.csv'), 'utf8').split('\n');
const H = Object.fromEntries(kl[0].split('|').map((k, i) => [k, i]));
const byId = new Map<string, KewNameRow>(), under = new Map<string, KewNameRow[]>();
for (let i = 1; i < kl.length; i++) {
  const f = kl[i].split('|'); if (f.length < 20) continue;
  const r: KewNameRow = { id: f[H.plant_name_id], name: f[H.taxon_name], status: f[H.taxon_status], accepted: f[H.accepted_plant_name_id], homotypic: f[H.homotypic_synonym] === 'T' };
  byId.set(r.id, r);
  if (r.accepted && r.accepted !== r.id) (under.get(r.accepted) ?? under.set(r.accepted, []).get(r.accepted)!).push(r);
}

type D = { key: string; name: { scientific: string; kew?: { entry: string } }; ids: { wikidata?: string }; elsewhere?: { wikidata?: { item: string; unanswered?: string; ids: Array<{ p: string; v: string }> } } };
// The pages on disk, not the index's (round 427): the daily plan matches the day's new pages before the index is written.
const index = readdirSync(corpus).filter((f) => /^[gk]\d+\.json$/.test(f)).map((f) => ({ key: f.slice(0, -5) }));
const shards = new Map<string, Record<string, RedListEntry>>();
const n: Record<string, number> = {};
const inc = (k: string) => (n[k] = (n[k] ?? 0) + 1);
for (const e of index) {
  const f = join(corpus, `${e.key}.json`);
  if (!existsSync(f)) { inc('no dossier'); continue; }
  const d = JSON.parse(readFileSync(f, 'utf8')) as D;
  const w = d.elsewhere?.wikidata;
  // The page's own Wikidata item, read and answered, as the page's links take it (`wdValue`).
  const iucnId = w && !w.unanswered && w.item === d.ids.wikidata ? (w.ids.find((x) => x.p === 'P627')?.v ?? null) : null;
  const { names, heterotypic } = pageNames({ name: d.name.scientific, entry: d.name.kew?.entry ?? null }, { byId, under });
  const m = matchRedList({ iucnId, names, heterotypic }, idx);
  const entry = entryOf(m, table, d.name.scientific);
  inc(typeof entry === 'string' ? entry : m.status === 'taken' ? `taken by ${m.how}${m.staleId ? ' (stale id)' : ''}` : 'taken');
  const s = redListShardOf(d.key);
  (shards.get(s) ?? shards.set(s, {}).get(s)!)[d.key] = entry;
}
mkdirSync(join(out, 's', 'redlist', version), { recursive: true });
for (let i = 0; i < REDLIST_SHARDS; i++) {
  const s = i.toString(16).padStart(2, '0');
  const shard: RedListShard = { v: 1, version, day: read.day, pages: shards.get(s) ?? {} };
  writeFileSync(join(out, redListShardPath(version, s)), JSON.stringify(shard) + '\n');
}
const now: RedListNow = { v: 1, version, day: read.day, shards: REDLIST_SHARDS };
writeFileSync(join(out, REDLIST_NOW), JSON.stringify(now) + '\n');
console.log(`Red List ${version}, read ${read.day}: ${index.length} pages`, n);
console.log(`wrote ${join(out, 's', 'redlist', version)} (${REDLIST_SHARDS} shards) and ${join(out, REDLIST_NOW)}`);
