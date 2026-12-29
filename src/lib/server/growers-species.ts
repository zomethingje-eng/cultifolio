/**
 * The growers' code finds a species without the whole index (round 172, the review hand-off's 63.1 and 63.2).
 *
 * Since round seventy-seven the live corpus is read through its lookup files, and a request that asks for the whole
 * index is refused (503) by design. The growers' code still asked for it: the write page caught the refusal as an empty
 * list and answered 404 for every species, and the post handler answered "The reference could not be read just now" to
 * every post. Each caller now asks the lookups the species page and the search ask (`$lib/server/lookup`): one small
 * file a key, a slug or a name, the same answers whether the corpus is read through its files or through an index.
 *
 * A lookup that cannot be read throws the site's own 503 (`UNREADABLE`): a caller lets it through, or says the same in
 * its own words, and never turns it into "no such species" (rule 2).
 */
import { corpusNow, kewHolders, resolveSlug, type Platform, type Fetch } from './dossiers';
import { lookupOf, type Lookup } from './lookup';
import { isPageId, type PageId } from '$core/page-id';
import { synonymKey } from '$dossier/lookups';
import type { Match } from '$lib/growers/match';
import { plantCounts, plantRows, type PlantRow } from '$lib/growers/plant-rows';

export type SpeciesPage = { key: PageId; slug: string; name: string };

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const page = (x: { key: PageId; slug: string; name: string }): SpeciesPage => ({ key: x.key, slug: x.slug, name: x.name });

/**
 * A report's species matched to a page by rule (rule 3), as `matcher` matches it over an index (round 139):
 *   1. by the species key, where it still leads to a page;
 *   2. else by the exact accepted name of one page;
 *   3. else by an older name one page alone holds: the page's own older names (`syn`, `older`, and `hom` as the species
 *      route reads them) and the names Kew files under it (`kew`), counted together, so a name two pages hold, by
 *      either, is on no page;
 *   4. else on no page.
 * `look` and `kew` are the corpus's lookups; the same function runs over an index in the tests.
 */
export async function matchThrough(look: Pick<Lookup, 'species' | 'accepted' | 'older'>, kew: (name: string) => Promise<ReadonlyArray<SpeciesPage>>, species: { key: string; name: string }): Promise<Match> {
  const written = String(species.name ?? '');
  if (isPageId(species.key)) {
    const card = await look.species(species.key);
    if (card) return { page: page(card), by: 'key', writtenAs: norm(card.name) === norm(written) ? null : written };
  }
  const n = norm(written);
  if (!n) return { page: null, by: 'none', writtenAs: null };
  const acc = await look.accepted(n);
  if (acc) return { page: { key: acc[0], slug: acc[1], name: acc[2] }, by: 'name', writtenAs: null };
  const holders = new Map<PageId, SpeciesPage>();
  const o = await look.older(synonymKey(n));
  if (o) for (const r of 'one' in o ? [o.one] : o.many) holders.set(r[0], { key: r[0], slug: r[1], name: r[2] });
  for (const e of await kew(written.normalize('NFC').replace(/\s+/g, ' ').trim())) if (!holders.has(e.key)) holders.set(e.key, page(e));
  if (holders.size === 1) return { page: [...holders.values()][0], by: 'synonym', writtenAs: written };
  return { page: null, by: 'none', writtenAs: null };
}

/** The match of a report's species, in the corpus as it is now. Throws the site's 503 when a lookup cannot be read. */
export async function speciesMatch(platform: Platform, fetch: Fetch, species: { key: string; name: string }): Promise<Match> {
  const c = await corpusNow(platform, fetch);
  return matchThrough(lookupOf(c, platform, fetch), (name) => kewHolders(platform, fetch, name, c), species);
}

/** The page under a species key, or null when the reference has none. Throws the site's 503 when it cannot be read. */
export async function pageOfKey(platform: Platform, fetch: Fetch, key: string): Promise<SpeciesPage | null> {
  if (!isPageId(key)) return null;
  const c = await corpusNow(platform, fetch);
  const card = await lookupOf(c, platform, fetch).species(key);
  return card ? page(card) : null;
}

/** Round 442: the plant a list of reports is of, named by the reference with its everyday name. Null when it holds none or did not answer: the list is drawn all the same. */
export async function plantOfKey(platform: Platform, fetch: Fetch, key: string): Promise<{ slug: string; name: string; common: string | null } | null> {
  if (!isPageId(key)) return null;
  try {
    const card = await lookupOf(await corpusNow(platform, fetch), platform, fetch).species(key);
    return card ? { slug: card.slug, name: card.name, common: card.common ?? null } : null;
  } catch {
    return null; // not read: the list is titled by the reports' own name, and has no link
  }
}

/** The pages under these keys, each once (for the species pages a change of reports redraws). */
export async function pagesOfKeys(platform: Platform, fetch: Fetch, keys: readonly string[]): Promise<SpeciesPage[]> {
  const out: SpeciesPage[] = [];
  for (const k of new Set(keys)) { const p = await pageOfKey(platform, fetch, k); if (p) out.push(p); }
  return out;
}

/**
 * Round 436: the plants of these reports with how many each has, named by the reference: the `most` whose reports are the latest,
 * and how many plants there are in all. Null when the names could not be read, which the page says (rule 2).
 */
export async function plantsOf(platform: Platform, fetch: Fetch, reports: ReadonlyArray<{ key: string }>, most: number): Promise<{ rows: PlantRow[]; all: number } | null> {
  const counts = plantCounts(reports), first = counts.slice(0, most);
  if (!first.length) return { rows: [], all: 0 };
  try {
    const look = lookupOf(await corpusNow(platform, fetch), platform, fetch);
    const cards = await Promise.all(first.map(async ({ key }) => [key, isPageId(key) ? await look.species(key) : null] as const));
    return { rows: plantRows(first, new Map(cards.flatMap(([k, c]) => (c ? [[k, c] as const] : [])))), all: counts.length };
  } catch {
    return null;
  }
}

/** The page at a species address (its own slug), or null. Throws the site's 503 when it cannot be read. */
export async function pageOfSlug(platform: Platform, fetch: Fetch, slug: string): Promise<(SpeciesPage & { hasClimate: boolean; family: string | null }) | null> {
  if (!slug) return null;
  const c = await corpusNow(platform, fetch);
  const key = await resolveSlug(platform, fetch, slug, c);
  if (!key) return null;
  const card = await lookupOf(c, platform, fetch).species(key);
  // Round 411: whether its page draws a habitat climate, so the form asks about the habitat's figures only where there are any.
  return card && card.slug === slug ? { ...page(card), hasClimate: card.climate === 'ok', family: card.family ?? null } : null;
}

/** The page whose accepted name this is (any case), or null. Throws the site's 503 when it cannot be read. */
export async function pageOfName(platform: Platform, fetch: Fetch, name: string): Promise<SpeciesPage | null> {
  const n = norm(name);
  if (!n) return null;
  const c = await corpusNow(platform, fetch);
  const r = await lookupOf(c, platform, fetch).accepted(n);
  return r ? { key: r[0], slug: r[1], name: r[2] } : null;
}
