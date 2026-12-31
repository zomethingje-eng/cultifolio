/**
 * The build's products from an index (round fifty-three, 2; src/lib/dossier/manifest.ts): the index itself, the
 * entries and the sheets of each bucket (the count chosen for the corpus's size), the search's postings (round
 * fifty-six, 1; $core/postings), and the nine catalogues' rows; and the manifest that names them. Everything the
 * Worker used to derive from the index in memory, derived once on the PC. Pure: the script writes each body under its
 * hash, and a file already on disk under that hash is the same file, so a build that changed a little writes only the
 * files that differ, and the copy up carries only those.
 */
import { startersOf } from './starters';
import { TODAY_FILE, todayPool } from './todays-plant';
import type { IndexEntry } from './index-entry';
import type { PageId } from '$core/page-id';
import type { Sheet } from './sheet';
import { DOSSIER_V } from './schema';
import { bucketOf, bucketsFor, bucketNames } from '$core/bucket';
import { buildPostings, postingFilesFor } from '$core/postings';
import { buildSearchFiles } from '$core/search-files';
import { prepare, search } from '$core/search';
import { contentHash, SHORT_HITS, type Manifest } from './manifest';
import { md5 } from './md5';
import type { GrownRule } from './catalogue';
import { catalogueOf, rowsOnly, catalogueFile, BYS, CHIPS } from './catalogue';
import { buildCardFiles, buildOlderFiles, buildRowFiles, generaOfIndex, featuredFile } from './lookups';
import { sitemapParts } from '$lib/server/sitemap';
import { browseTableOf, browseCountsOf, BROWSE_FILE, BROWSE_COUNTS_FILE } from '$lib/browse/table';
import { entranceCountsOf } from '$lib/browse/counts';
import { POSITIONS_FILE, type Positions } from './positions';
import { LIKE_FILE, type LikeTable } from '$climate/like';
import { FLOWER_FILE, type FlowerTable } from './flowering-regions';
import { prepared } from '$lib/browse/engine';

export interface Products {
  manifest: Manifest;
  /** Each product's body by its name (stored under its hash, `manifest.files[name]`). */
  files: Map<string, string>;
  /**
   * The search's key and answer files (round seventy-seven; $core/search-files), by hash: stored under it as every product
   * is, and named not by the manifest but by the search's directories, which the manifest names. Empty when the caller
   * gave a `sink`, which took each body as it was made; `storedHashes` names them either way.
   */
  stored: Map<string, string>;
  storedHashes: Set<string>;
}

/**
 * A page merged into another by the owner's decision (round seventy-three): its old address, and the id of the page it
 * joined. Or GBIF's name for a page's key, where Kew's name heads it (`via: 'gbif'`; round eighty-five, `gbif-alias.ts`),
 * which only the sheets answer to, for a plant of that key.
 */
export type Alias = { slug: string; key: PageId; via?: 'gbif' };

/**
 * The old addresses the products answer for (round seventy-three): each alias whose page the index lists and whose slug no
 * entry holds, with that page's entry. A grower's plant, label or followed species under the old name finds the species
 * by its slug's bucket (the device asks by slug, never by key), and the entry or sheet it gets carries the old slug, so
 * the device's own lookup matches; a link to it is the old address, which the species route redirects as an older name.
 * Never in the index: the reference is its pages, and `/api/dossier/<old key>` answers 404 (its GBIF key is no page's own).
 */
export function aliasesOf(index: readonly IndexEntry[], aliases: readonly Alias[]): Array<{ slug: string; entry: IndexEntry; via?: 'gbif' }> {
  const bySlug = new Set(index.map((e) => e.slug));
  const byKey = new Map(index.map((e) => [e.key, e]));
  const out: Array<{ slug: string; entry: IndexEntry; via?: 'gbif' }> = [];
  // A merged page's old address before GBIF's name of another page's key, where the two are one address (round eighty-five).
  for (const a of [...aliases].sort((x, y) => Number(x.via === 'gbif') - Number(y.via === 'gbif'))) {
    const e = byKey.get(a.key);
    if (!e || bySlug.has(a.slug) || out.some((x) => x.slug === a.slug)) continue;
    out.push({ slug: a.slug, entry: e, ...(a.via ? { via: a.via } : {}) });
  }
  return out;
}

/**
 * The genera of the older names (`syn`, `older`) that are no genus of the reference, with how many pages hold a name in
 * each, three pages at least (round eighty-five; review-s S6): "Sansevieria", every name of it now a Dracaena's. Sorted.
 */
export function olderGeneraOf(index: readonly Pick<IndexEntry, 'name' | 'syn' | 'older'>[]): Array<[string, number]> {
  const own = new Set(index.map((e) => e.name.replace(/^×\s*/, '').split(' ')[0]));
  const n = new Map<string, number>();
  for (const e of index) {
    const gs = new Set([...(e.syn ?? []), ...(e.older ?? [])].map((x) => x.replace(/^×\s*/, '').split(' ')[0]).filter((g) => /^[A-Z][a-z-]+$/.test(g) && !own.has(g)));
    for (const g of gs) n.set(g, (n.get(g) ?? 0) + 1);
  }
  return [...n].filter(([, c]) => c >= 3).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

export function buildProducts(index: IndexEntry[], indexText: string, sheetsOf: (count: number) => Map<string, Sheet[]>, built = new Date().toISOString(), aliases: readonly Alias[] = [], synonymsOf?: (key: PageId) => readonly string[] | undefined, sink?: (hash: string, body: string) => void, o: { grown?: GrownRule; positions?: () => Positions | null; /** Round 451: the climates of "A climate like yours", and the plants in flower by region. */ like?: () => LikeTable | null; flowers?: () => FlowerTable | null } = {}): Products {
  const files = new Map<string, string>();
  const hashes: Record<string, string> = {};
  const put = (name: string, body: string) => { files.set(name, body); hashes[name] = md5(body); };
  put('index.json', indexText);
  const buckets = bucketsFor(index.length);
  const entries = new Map<string, IndexEntry[]>();
  for (const e of index) { const b = bucketOf(e.slug, buckets); (entries.get(b) ?? entries.set(b, []).get(b)!).push(e); }
  // Not GBIF's name of a page's key: an entry answers whatever plant asks by its name, and only the sheet checks the key.
  for (const { slug, entry, via } of aliasesOf(index, aliases)) { if (via === 'gbif') continue; const b = bucketOf(slug, buckets); (entries.get(b) ?? entries.set(b, []).get(b)!).push({ ...entry, slug }); }
  for (const b of bucketNames(buckets)) put(`entries/${b}.json`, JSON.stringify(entries.get(b) ?? []));
  const sheets = sheetsOf(buckets);
  for (const b of bucketNames(buckets)) put(`sheets/${b}.json`, JSON.stringify(sheets.get(b) ?? []));
  // Round 356: the six figures' cut points, from the pages the sheets were just read from (`positions.ts`). Optional.
  const pos = o.positions?.();
  if (pos) put(POSITIONS_FILE, JSON.stringify(pos));
  // Round 451: two optional tables by the index's places, for two pages of their own.
  const like = o.like?.(), flowers = o.flowers?.();
  if (like) put(LIKE_FILE, JSON.stringify(like));
  if (flowers) put(FLOWER_FILE, JSON.stringify(flowers));
  const postings = postingFilesFor(index.length);
  const posted = buildPostings(index, postings);
  for (const [f, body] of posted) put(`postings/${f}.json`, JSON.stringify(body));
  // The first keystrokes' answers (round fifty-eight): every key of one or two characters that begins a word, with the
  // whole index's best hundred for it as positions in the index. A one-letter query matches most of the index; ranking
  // it per request cost what the whole index costs (the first reviewer's finding 13).
  const whole = prepare(index);
  const place = new Map(index.map((e, i) => [e, i]));
  const short: Record<string, number[]> = {};
  for (const body of posted.values()) for (const k of Object.keys(body)) if (k.length <= 2 && !Object.hasOwn(short, k)) short[k] = search(whole, k, SHORT_HITS).map((e) => place.get(e)!).filter((i) => i !== undefined);
  put('short.json', JSON.stringify(Object.fromEntries(Object.entries(short).sort(([a], [b]) => (a < b ? -1 : 1)))));
  // The search from key files (round seventy-seven): the Worker that reads them holds no index. The postings and
  // `short.json` above stay for a Worker deployed before them, which needs them to accept this manifest.
  const keyed = buildSearchFiles(index, whole, md5, sink);
  for (const [name, body] of keyed.named) put(name, body);
  for (const by of BYS) for (const chip of CHIPS) put(catalogueFile(by, chip), JSON.stringify(rowsOnly(catalogueOf(index, by, chip))));
  // What the Worker read from the index for everything but the search, written as files read by key (round seventy-six;
  // ./lookups.ts): the card files and the files of names (one product, `names/`, until round seventy-seven), each
  // grouping's row files, the genera, the strip and the sitemap.
  for (const [f, body] of buildCardFiles(index, synonymsOf)) put(`cards/${f}.json`, JSON.stringify(body));
  for (const [f, body] of buildOlderFiles(index)) put(`older/${f}.json`, JSON.stringify(body));
  for (const by of BYS) for (const [f, body] of buildRowFiles(index, by)) put(`rows/${by}/${f}.json`, JSON.stringify(body));
  put('genera.json', JSON.stringify(generaOfIndex(index)));
  // The older genera the reference's older names are in (round eighty-five; review-s S6): a misspelt older genus
  // ("sansiveria") is read as the one it is nearest (`nearestGenus`), as a misspelt genus is. A Worker built before reads none.
  put('older-genera.json', JSON.stringify(olderGeneraOf(index)));
  // The front page's strip from the popular genera (round eighty-four, the owner's decision 4), where the build reads their files.
  put('featured.json', JSON.stringify(featuredFile(index, o.grown)));
  // Round 194 (the review hand-off's 72): the front page's doors' starters, each door's seven most grown with a photograph
  // (`startersOf`). Optional: a Worker under a manifest without it shows the strip's six, as before.
  put('starters.json', JSON.stringify(startersOf(index)));
  // Round 360: the fifty the front page's plant of the day is taken from. Optional, as the starters are.
  put(TODAY_FILE, JSON.stringify(todayPool(index)));
  // The browse pages' table (round eighty-seven, C1): written in the same pass as the index, so its places are the index's.
  // A Worker under a manifest that names it reads it; under one that does not, it derives the table from an index it holds.
  const browse = browseTableOf(index);
  put(BROWSE_FILE, JSON.stringify(browse));
  // Its count for the front page's Browse table, so that page reads a few bytes, not the table (the integration).
  // With the regions, families and genera /region, /family and /genus list (round eighty-seven, the review's B1).
  put(BROWSE_COUNTS_FILE, JSON.stringify({ ...browseCountsOf(browse), ...entranceCountsOf(prepared(browse)) }));
  // Round 188 (the review hand-off's round 73: the sitemap split by tier): a file per tier (climate, other, the barest), each at most SITEMAP_CHUNK.
  sitemapParts(index).forEach((p, i) => put(`sitemap/${i + 1}.json`, JSON.stringify({ urls: p.urls, days: p.days })));
  // The id names everything in the directory, not the index alone: a dossier change that leaves its index entry as it was
  // still changes its sheet, and a sheet rewritten under an unchanged id sat in every cache for a day (round fifty-four, 3; both reviewers).
  const id = contentHash([...files.keys()].sort().map((n) => `${n}=${hashes[n]}`).join('\n')).slice(0, 16);
  const manifest: Manifest = { v: DOSSIER_V, id, built, species: index.length, buckets, postings, files: hashes };
  return { manifest, files, stored: keyed.stored, storedHashes: keyed.hashes };
}
