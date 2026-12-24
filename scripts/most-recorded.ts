/**
 * Round 382 (the reviewer's reply 96): the most recorded species, which the download leaves out, are read from downloads
 * of their own in the bulk folder and no longer from GBIF's search, whose newest 300 for the species and 300 for each of up
 * to five regions weighed some regions far more than others. `most-recorded.json` says which species is read from which; it
 * is a list kept, not worked out by a build, so a page cannot move from one to the other by itself.
 *
 * Each download is its own index, apart from the main one: a page reads each of its keys from one file, and the main
 * download's rows of a species below one of these (round 362, part 5) are never taken for all of the species' records.
 */
import { existsSync, readFileSync } from 'node:fs';
import type { Inside, MostRead } from '../src/lib/dossier/bulk';
import type { ExtraKey } from '../src/lib/dossier/extra-keys';
import { loadOccurrences } from './bulk-load';

export const MOST_RECORDED = 'scripts/most-recorded.json';
export interface MostRecorded {
  /** The fewest records in the native range the sample must hold of a species for its page to be read from it. */
  bar: number;
  /** `beside`: keys a page of `keys` reads beside its own that the main download leaves out too. */
  /**
   * `unplaced`, by key: the keys GBIF files under it whose names Kew's file does not hold, or that could not be matched to it (the
   * reviewer's reply 99). `out`: they were over a twentieth of the page's records, and are left out; else the page says how many.
   */
  sample: { folder: string; oneIn: number; keys: number[]; beside: number[]; unplaced?: Record<string, { keys: number[]; out?: boolean }> };
  native: { folder: string; keys: number[] };
  /** Species whose sample is nearly all one plot's: every record of them, wherever it lies. */
  all: { folder: string; keys: number[] };
}
const own = (m: MostRecorded) => [...m.sample.keys, ...m.sample.beside, ...m.native.keys, ...m.all.keys];

/** The list; empty, and said, where a folder has none (a test's), so its species are read as the download left them. */
export function mostRecorded(path = MOST_RECORDED): MostRecorded {
  if (!existsSync(path)) { console.log(`  no ${path}: no species is read from a download of its own`); return { bar: 0, sample: { folder: '', oneIn: 1, keys: [], beside: [] }, native: { folder: '', keys: [] }, all: { folder: '', keys: [] } }; }
  const m = JSON.parse(readFileSync(path, 'utf8')) as MostRecorded;
  const all = own(m), twice = all.filter((k, i) => all.indexOf(k) !== i);
  if (twice.length) throw new Error(`${path} lists ${twice.length} key${twice.length === 1 ? '' : 's'} twice (${twice.slice(0, 5).join(', ')}): each is read from one download`);
  return m;
}

/** The list's `unplaced` onto the keys the pages read. */
export function markUnplaced(m: MostRecorded, lists: Iterable<readonly ExtraKey[]>): void {
  for (const xs of lists) for (const x of xs) { const u = m.sample.unplaced?.[x.key]; if (u) x.unplaced = u; }
}

/**
 * The other keys the sample's pages read from the main download (`pages`: each page's keys, its own and the others).
 * Their records are taken at the sample's own share, by the same rule, or a synonym's 2,000 would outweigh one in forty of
 * the plant's own (Bistorta officinalis: 99,578 under another key).
 */
export function thinnedKeys(m: MostRecorded, pages: Iterable<readonly number[]>): Set<number> {
  const sample = new Set(m.sample.keys), listed = new Set(own(m));
  return new Set([...pages].filter((ks) => ks.some((k) => sample.has(k))).flat().filter((k) => !listed.has(k)));
}

/**
 * The listed keys among `wanted`, each with its download's index; no file is read for a build that wants none of them. A
 * key whose download is not in the folder is given with no index, so its page says it was not read (never GBIF's search in
 * its place). `insideOf`: the native range of the page a key is read for. The native countries' records, and all of a species', are cut to it before
 * the 2,000 are drawn, or those outside it take the places of those inside (the reviewer's reply 98: 1,852 of the 2,000 of
 * Impatiens parviflora); a key whose range is not known is drawn uncut.
 */
export async function loadMostRecorded(bulkDir: string, m: MostRecorded, wanted: ReadonlySet<number>, under?: ReadonlyMap<number, readonly number[]>, insideOf?: (key: number) => Promise<Inside | undefined>): Promise<Map<number, MostRead>> {
  const out = new Map<number, MostRead>();
  for (const part of ['sample', 'native', 'all'] as const) {
    const all = part === 'sample' ? [...m.sample.keys, ...m.sample.beside] : m[part].keys;
    const keys = new Set(all.filter((k) => wanted.has(k)));
    if (!keys.size) continue;
    const dir = `${bulkDir}/${m[part].folder}`;
    const inside = new Map<number, Inside>();
    if (part !== 'sample' && insideOf) for (const k of keys) { const t = await insideOf(k); if (t) inside.set(k, t); }
    // The names left out take none of the 2,000 places either (Anchusa arvensis: 1,165 in range with them, 3 under the bar).
    if (part === 'sample') for (const k of keys) { const u = m.sample.unplaced?.[k]; if (u?.out) { const names = new Set(u.keys); inside.set(k, (o) => (o.taxonKey != null && names.has(o.taxonKey) ? undefined : true)); } }
    const loaded = existsSync(`${dir}/occurrence.zip`) || existsSync(`${dir}/occurrence.csv`) ? await loadOccurrences(dir, 2000, keys, under, inside.size ? { inside } : {}) : null;
    if (loaded && !loaded.occ.doi) throw new Error(`${dir} does not say which download it is (status.json: key, doi, created): a page could not cite it`);
    if (!loaded) console.log(`  ${dir} holds no download: ${keys.size} species are read from it, and none of them can be read again by this build`);
    const bare = loaded ? [...keys].filter((k) => !loaded.occ.heldOf(k)) : [];
    if (bare.length) console.log(`  ${dir} holds no record of ${bare.length} of the ${keys.size}: GBIF's key${bare.length === 1 ? '' : 's'} ${bare.join(', ')}`);
    for (const k of keys) out.set(k, { part, folder: m[part].folder, ...(loaded ? { occ: loaded.occ } : {}) });
  }
  return out;
}
