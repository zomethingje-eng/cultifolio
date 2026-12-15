/**
 * Round 276 (UX-4's round 111): a species page's IUCN Red List entry, read from what the build stored
 * (`scripts/redlist-build.ts`): the bucket's s/redlist/now.json names the read, and the page's shard holds its entry.
 * Never from the dossier, and never from IUCN: no request leaves the site when a page is served. The bucket only:
 * static/s is kept out of the Worker's assets, so no route serves these files; a corpus read from static files (a
 * developer's) reads them the same way, and the fixture corpus reads its own made-up entries.
 *
 * Null where there is no read at all (the page then says what it said before); `entry` null where the read was made
 * before the page joined the index (not asked).
 */
import { REDLIST_NOW, redListShardOf, redListShardPath, type RedListEntry, type RedListNow, type RedListShard, type RedListShown } from '$dossier/redlist';
import type { Loaded, Platform, Fetch } from './dossiers';

export type { RedListShown };

const fixture = (import.meta.glob('/fixtures/redlist.json', { eager: true, import: 'default' }) as Record<string, { now: RedListNow; pages: Record<string, RedListEntry> }>)['/fixtures/redlist.json'] ?? null;

const isNow = (x: unknown): x is RedListNow => !!x && typeof x === 'object' && (x as RedListNow).v === 1 && typeof (x as RedListNow).version === 'string' && /^\d{4}-\d+$/.test((x as RedListNow).version) && typeof (x as RedListNow).day === 'string' && Number.isInteger((x as RedListNow).shards);
const isShard = (x: unknown, now: RedListNow): x is RedListShard => !!x && typeof x === 'object' && (x as RedListShard).v === 1 && (x as RedListShard).version === now.version && !!(x as RedListShard).pages && typeof (x as RedListShard).pages === 'object';

// What an isolate holds: the read for five minutes (an upload of a new version is seen within them), and the shards of
// that read it has served, at most 64.
let held: { at: number; now: RedListNow | null } | null = null;
const shards = new Map<string, RedListShard>();
const MINUTES5 = 5 * 60_000;

async function readJson(platform: Platform, fetch: Fetch, c: Loaded, path: string): Promise<unknown> {
  const store = platform?.env?.STORE;
  if (store) {
    const obj = await store.get(path);
    if (obj) return obj.json().catch(() => null);
    if (c.fromStore) return null;
  }
  try {
    const r = await fetch(`/${path}`);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function getRedList(platform: Platform, fetch: Fetch, key: string, c: Loaded): Promise<RedListShown | null> {
  if (c.corpus === 'fixture') {
    if (!fixture) return null;
    return { version: fixture.now.version, day: fixture.now.day, entry: fixture.pages[key] ?? null };
  }
  try {
    if (!held || Date.now() - held.at > MINUTES5) {
      const n = await readJson(platform, fetch, c, REDLIST_NOW);
      held = { at: Date.now(), now: isNow(n) ? n : null };
    }
    const now = held.now;
    if (!now) return null;
    const s = redListShardOf(key, now.shards);
    const id = `${now.version}/${s}`;
    let shard = shards.get(id);
    if (!shard) {
      const x = await readJson(platform, fetch, c, redListShardPath(now.version, s));
      // A shard not there or not of this read: the page says what it said before, never "no assessment".
      if (!isShard(x, now)) return null;
      shard = x;
      if (shards.size >= 64) shards.delete(shards.keys().next().value!);
      shards.set(id, shard);
    }
    return { version: now.version, day: now.day, entry: shard.pages[key] ?? null };
  } catch (e) {
    console.warn('the Red List read could not be read', e);
    return null;
  }
}
