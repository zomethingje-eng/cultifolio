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
import { isListMarks, marksOf, type ListMarks } from '$dossier/list-marks';
import { foodNote } from '$dossier/food-note';
import { listMarksPath, listReader, LIST_SETS_READ, type ListCard, type ListEntry, type ListNow, type ListRead, type ListSet, type ListShown, type ListTableSet } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';
import type { Loaded, Platform, Fetch } from './dossiers';

type Fixture = { cards: ListCard[]; now: ListNow; pages: Record<string, Record<string, ListEntry>>; areas?: Record<string, { all: string[]; invasive: string[] }>; listsOf?: { lists: string[]; asksInvasive: string[] } };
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

/**
 * Each set's cards with no read asked for (round 333): what /about/data lists by when the reads could not be asked
 * for, or the corpus itself could not be read (then the real cards, since which corpus is served is the corpus's to say).
 */
export function listsUnasked(c: Loaded | null): ListTableSet[] {
  if (c?.corpus === 'fixture') return fixture ? [{ cards: fixture.cards, now: null, set: fixture.now.set, failed: true }] : [];
  return LIST_SETS_READ.map((set) => ({ cards: LIST_CARDS, now: null, set, failed: true }));
}

/**
 * The reads the site serves, for /about/data's table: each set's cards with its read. Round 333: a set with no read
 * still gives its cards (`now: null`), since the table lists every card the site is built to show; `failed` where the
 * read could not be asked for.
 */
export async function listsNow(platform: Platform, fetch: Fetch, c: Loaded): Promise<ListTableSet[]> {
  if (c.corpus === 'fixture') return fixture ? [{ cards: fixture.cards, now: fixture.now }] : [];
  const read = reading(platform, fetch, c);
  return Promise.all([...readers].map(async ([set, r]): Promise<ListTableSet> => {
    try {
      const now = await r.now(read);
      return now ? { cards: LIST_CARDS, now } : { cards: LIST_CARDS, now: null, set };
    } catch (e) {
      console.warn('the list sources could not be read', e);
      return { cards: LIST_CARDS, now: null, set, failed: true };
    }
  }));
}

let marksHeld: { read: string; marks: ListMarks } | null = null;
/** Round 451: the read's marks for a list of many plants (`$dossier/list-marks`); null where the read has none or did not answer. */
export async function listMarks(platform: Platform, fetch: Fetch, c: Loaded): Promise<ListMarks | null> {
  if (c.corpus === 'fixture') return fixture ? marksOf(Object.keys(fixture.pages).filter((k) => foodNote(true, [{ cards: fixture.cards, now: fixture.now, entries: fixture.pages[k] }])), new Map(Object.entries(fixture.areas ?? {})), fixture.listsOf) : null;
  const read = reading(platform, fetch, c);
  try {
    const now = await readers.get('open')?.now(read);
    if (!now?.marks) return null;
    if (marksHeld?.read !== now.read) { const x = await read(listMarksPath('open', now.read)); if (!isListMarks(x)) return null; marksHeld = { read: now.read, marks: x }; }
    return marksHeld.marks;
  } catch (e) {
    console.warn("the list sources' marks could not be read", e);
    return null;
  }
}
