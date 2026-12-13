import { dayIso } from '$dossier/changed';
import type { IndexEntry } from '$dossier/index-entry';

/**
 * The sitemap as an index of files: the protocol caps one file at 50,000 addresses, and a corpus a few times the
 * present one crosses that with its genus rows. `/sitemap.xml` lists the files; `/sitemap-<n>.xml` holds a chunk
 * (round forty, own). The first file still names a species page early, which the live check reads.
 */
import { SITEMAP_CHUNK } from '$dossier/lookups';
export { SITEMAP_CHUNK };
const BASE = 'https://cultifolio.com';
const esc = (s: string) => s.replace(/&/g, '&amp;');

/**
 * Every address, in a stable order: the fixed pages, then the species. Once per index (round fifty-eight). The old
 * catalogue's genus rows (`/?by=genus&open=`) left it in round 184 (the review hand-off's 68.7 and 68.13): each was a
 * second self-canonical page for a genus beside /genus/<slug>, which the browse file of the sitemap lists, and the old
 * address now moves there.
 */
export function sitemapUrls(index: IndexEntry[]): string[] {
  return sitemapParts(index).flatMap((p) => p.urls);
}
/** The pages that change with a deploy, not with a corpus build: the front page (its strip changes daily too) and the about pages. */
const FIXED = ['/', '/about', '/about/questions', '/about/how', '/about/privacy', '/about/formats', '/about/data', '/changes', '/glossary', '/views'];

/**
 * The species pages in three tiers, each in files of its own (round 188, the review hand-off's round 73): pages with a habitat
 * climate; pages without one; and the barest, with no photograph, no English name and no cultivated record counted. A
 * search engine reports indexing by file, so each tier's is read apart, and whether the barest tier is worth indexing is
 * decided from that report, not guessed. No tier is marked noindex. The fixed pages lead the first file.
 */
export type SitemapTier = 'climate' | 'other' | 'bare';
export const SITEMAP_TIERS: readonly SitemapTier[] = ['climate', 'other', 'bare'];
export function sitemapTier(e: Pick<IndexEntry, 'climate' | 'photos' | 'common' | 'grown'>): SitemapTier {
  if (e.climate === 'ok') return 'climate';
  return !e.photos && !e.common && !(typeof e.grown === 'number' && e.grown > 0) ? 'bare' : 'other';
}
export type SitemapFile = { tier: SitemapTier; urls: string[]; days: Array<number | null> };
const made = new WeakMap<IndexEntry[], SitemapFile[]>();
/** The sitemap's files, in order: each tier's species in files of at most `SITEMAP_CHUNK`, an empty tier none. Once per index. */
export function sitemapParts(index: IndexEntry[]): SitemapFile[] {
  let out = made.get(index);
  if (out) return out;
  const own = (e: IndexEntry) => (typeof e.changed === 'number' && Number.isFinite(e.changed) && e.changed > 0 ? e.changed : null);
  out = [];
  for (const tier of SITEMAP_TIERS) {
    const es = index.filter((e) => sitemapTier(e) === tier);
    const urls = [...(tier === 'climate' ? FIXED : []), ...es.map((e) => `/species/${e.slug}`)];
    const days = [...(tier === 'climate' ? FIXED.map(() => null) : []), ...es.map(own)];
    for (let i = 0; i < urls.length; i += SITEMAP_CHUNK) out.push({ tier, urls: urls.slice(i, i + SITEMAP_CHUNK), days: days.slice(i, i + SITEMAP_CHUNK) });
  }
  if (!out.length) out.push({ tier: 'climate', urls: [...FIXED], days: FIXED.map(() => null) });
  made.set(index, out);
  return out;
}

/** An address of the old grouped catalogue, which moves to a browse page (round 184). */
const OLD_ROW = /^\/\?by=/;
/**
 * A sitemap file the build wrote before round 184, as served now: its old catalogue rows left out, and the fixed pages
 * the first file lacks put first (round 184; 68.13: /about, /about/data and /changes were in no file).
 */
export function servedPart(n: number, urls: readonly string[], days: ReadonlyArray<number | null>): { urls: string[]; days: Array<number | null> } {
  const keep = urls.map((u, i) => [u, days[i] ?? null] as const).filter(([u]) => !OLD_ROW.test(u));
  const all = n === 1 ? [...FIXED.map((u) => [u, null] as const), ...keep.filter(([u]) => !FIXED.includes(u))] : keep;
  return { urls: all.map(([u]) => u), days: all.map(([, d]) => d) };
}

/**
 * A sitemap's `<lastmod>`: the day the corpus was built, from its manifest, so a crawler re-reads the pages after a
 * refresh and not before (round sixty; the corpus review, 14). Since round sixty-three each species gives its own day
 * (`sitemapDays`), and this is the fallback for an entry without one and the sitemap index's; a corpus with no
 * manifest (the fixture) has none to give, and none is written.
 */
export function lastmodOf(built: string | null | undefined): string | null {
  if (!built) return null;
  const t = Date.parse(built);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
}
const mod = (lastmod: string | null | undefined) => (lastmod ? `<lastmod>${lastmod}</lastmod>` : '');

/**
 * Each address's own day, in `sitemapUrls`' order, as the index's day numbers (`changed`, whole days since 1970): a species
 * page the day its dossier last changed in substance (src/lib/dossier/changed.ts), a genus row the latest of its species'
 * days (the row shows their photographs and figures), and the fixed pages none, as before. An entry without a day, an
 * index built before round sixty-three, is null here and carries no date (round 151; before it, the build day) (round
 * sixty-three; REVIEW-TRIAGE-61's deferred list). Once per index, as the addresses are.
 */
export function sitemapDays(index: IndexEntry[]): Array<number | null> {
  return sitemapParts(index).flatMap((p) => p.days);
}

/**
 * How long the edge and a crawler keep a sitemap answer (round eighty; review C 2). The index, `/sitemap.xml`, is the
 * address robots.txt names and cannot change, so it is kept five minutes: kept a day, one data centre went on serving
 * the previous corpus's one-file index for most of a day after an upload, and the 14,893 addresses of the new
 * `sitemap-2.xml` were listed nowhere there. The files it names carry the corpus's id (`/sitemap-<id>-<n>.xml`), so a new
 * corpus's files are new addresses that no copy holds, and they are kept a day. A file asked by its bare number
 * (`/sitemap-<n>.xml`, the names before round eighty, which crawlers and the live check still have) or under another
 * corpus's id is answered with the current corpus's file and kept five minutes.
 */
export const SITEMAP_INDEX_CACHE = 'public, max-age=300';
export const SITEMAP_FILE_CACHE = 'public, max-age=86400';
export const SITEMAP_OTHER_CACHE = 'public, max-age=300';
/** A corpus id fit for an address: the manifest's (16 hex digits), or any hash of hex digits; else none (the fixture's 'fixture'). */
export const sitemapCorpus = (corpus: string | null | undefined): string | null => (corpus && /^[0-9a-f]{8,64}$/.test(corpus) ? corpus : null);
/** The address of the sitemap's file `n` under this corpus. */
export const sitemapFileName = (n: number, corpus: string | null = null) => (corpus ? `sitemap-${corpus}-${n}.xml` : `sitemap-${n}.xml`);
/** The route's parameter (`<n>` or `<id>-<n>`) read back: null when it is neither. */
export function sitemapParam(param: string): { corpus: string | null; n: number } | null {
  const m = /^(?:([0-9a-f]{8,64})-)?([1-9]\d{0,5})$/.exec(param);
  return m ? { corpus: m[1] ?? null, n: Number(m[2]) } : null;
}

export function sitemapIndex(urls: string[] | number, lastmod: string | null = null, corpus: string | null = null): string {
  const files = typeof urls === 'number' ? urls : sitemapFiles(urls.length);
  const id = sitemapCorpus(corpus);
  const entries = Array.from({ length: files }, (_, i) => `  <sitemap><loc>${BASE}/${sitemapFileName(i + 1, id)}</loc>${mod(lastmod)}</sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</sitemapindex>\n`;
}

/**
 * One file of addresses. A day is given only to the pages the corpus makes (the species and the genus rows): the front
 * page and the about pages change with deploys, and a `lastmod` that does not track a page's changes teaches a crawler to
 * discount every one (round sixty-one; the corpus review, 15). Each page's own day from `sitemapDays` when the index
 * carries one (round sixty-three), else none (round 151; before it, the corpus's build day).
 */
export function sitemapChunk(urls: string[], n: number, lastmod: string | null = null, own: ReadonlyArray<number | null> = []): string {
  const from = (n - 1) * SITEMAP_CHUNK;
  return sitemapPart(urls.slice(from, n * SITEMAP_CHUNK), own.slice(from, n * SITEMAP_CHUNK), lastmod);
}
/** One file of addresses from its own addresses and days: the build's `sitemap/<n>.json` (round seventy-six), or a slice of the whole. */
export function sitemapPart(part: readonly string[], own: ReadonlyArray<number | null>, lastmod: string | null = null): string {
  // Round 151 (the search hand-off's 45; rules 1 and 2): a page's own day or none. The corpus's build day is no page's
  // day: given to every page without one, it moved them all on each run and taught a crawler to discount the dates.
  void lastmod;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${part.map((u, i) => `  <url><loc>${esc(BASE + u)}</loc>${FIXED.includes(u) ? '' : mod(dayIso(own[i]))}</url>`).join('\n')}\n</urlset>\n`;
}
/** How many files a sitemap of this many addresses is. */
export const sitemapFiles = (urls: number) => Math.max(1, Math.ceil(urls / SITEMAP_CHUNK));
