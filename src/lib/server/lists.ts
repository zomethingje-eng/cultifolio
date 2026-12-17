/**
 * Round 291 (DATA-1's step 1): a species page's list sources, read from what a build stored (`scripts/list-build.ts`):
 * the bucket's s/lists/<set>/now.json names the read, and the page's shard holds its entries (`$dossier/lists` says
 * what they are). Never from the species file, and never from a source: no request leaves the site when a page is
 * served. One read per set per page; the open set only (the held set is the Red List's own, `./redlist`). The bucket
 * only, as the Red List's shards are: static/s is kept out of the Worker's assets, so no route serves these files; the
 * fixture corpus reads its own made-up source and entries.
 *
 * Null where there is no read (the page then says what it said before: with no build in the bucket, nothing changes).
 */
import { listReader, LIST_SETS_READ, type ListCard, type ListEntry, type ListNow, type ListRead, type ListSet, type ListShown } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';
import type { Loaded, Platform, Fetch } from './dossiers';

type Fixture = { cards: ListCard[]; now: ListNow; pages: Record<string, Record<string, ListEntry>> };
const fixture = (import.meta.glob('/fixtures/lists.json', { eager: true, import: 'default' }) as Record<string, Fixture>)['/fixtures/lists.json'] ?? null;

const readers = new Map<ListSet, ReturnType<typeof listReader>>(LIST_SETS_READ.map((s) => [s, listReader(s)] as const));

function reading(platform: Platform, fetch: Fetch, c: Loaded): ListRead {
  return async (path) => {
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
  };
}

/** The page's entries in each set the page reads, with the cards it may draw by: one for each set, null where a set has no read. */
export async function getLists(platform: Platform, fetch: Fetch, key: string, c: Loaded): Promise<Array<ListShown | null>> {
  if (c.corpus === 'fixture') return [fixture ? { cards: fixture.cards, now: fixture.now, entries: fixture.pages[key] ?? null } : null];
  const read = reading(platform, fetch, c);
  return Promise.all([...readers.values()].map(async (r) => {
    try {
      const p = await r.page(read, key);
      return p ? { cards: LIST_CARDS, now: p.now, entries: p.entries } : null;
    } catch (e) {
      console.warn('the list sources could not be read', e);
      return null;
    }
  }));
}

/** The reads the site serves, for /about/data's table: each set's read with the cards. */
export async function listsNow(platform: Platform, fetch: Fetch, c: Loaded): Promise<Array<{ cards: readonly ListCard[]; now: ListNow } | null>> {
  if (c.corpus === 'fixture') return [fixture ? { cards: fixture.cards, now: fixture.now } : null];
  const read = reading(platform, fetch, c);
  return Promise.all([...readers.values()].map(async (r) => {
    try {
      const now = await r.now(read);
      return now ? { cards: LIST_CARDS, now } : null;
    } catch (e) {
      console.warn('the list sources could not be read', e);
      return null;
    }
  }));
}
