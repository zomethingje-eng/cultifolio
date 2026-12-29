import { getDossier, resolveSlug, corpusNow } from '$lib/server/dossiers';
import { signedName } from '$core/hybrids';
import { unitsFor } from '$lib/server/units';
import { readHemi } from '$lib/ui/cookie';
import { pairsFrom } from '$lib/server/compare-pairs';
import { getLists } from '$lib/server/lists';
import { rangeNote } from '$dossier/range-words';
import { foodNote } from '$dossier/food-note';
import type { PageServerLoad } from './$types';

/**
 * /compare?s=slug,slug,slug: up to three dossiers side by side. Unknown slugs are named, not dropped in silence; no slugs
 * is the empty page. One corpus for the page (round sixty; A27: each slug loaded its own). A name the index does not
 * hold is `missing` ("Not in the reference"); one it holds whose page cannot be read is `unreadable` (round sixty; A6:
 * it was called missing), and the page is then not kept.
 */
export const load: PageServerLoad = async ({ url, platform, fetch, setHeaders, cookies, request, locals }) => {
  const asked = [...new Set((url.searchParams.get('s') ?? '').split(',').map((x) => x.trim()).filter(Boolean))];
  const slugs = asked.slice(0, 3);
  // Three at a time; a fourth in a shared link is said, not dropped in silence (round sixty-two; visitor-words 13).
  const leftOut = asked.slice(3);
  const c = locals?.corpus ?? (await corpusNow(platform, fetch));
  const found = await Promise.all(
    slugs.map(async (slug) => {
      const key = await resolveSlug(platform, fetch, slug, c);
      if (!key) return { slug, d: null, listed: false };
      const loaded = await getDossier(platform, fetch, key, c).catch(() => null);
      const signed = loaded ? signedName(key, loaded.name.scientific) : ''; // a hybrid with Kew's sign, as its page shows it (round eighty-one, H)
      const d = loaded && (loaded.slug !== slug || signed !== loaded.name.scientific) ? { ...loaded, slug, name: { ...loaded.name, scientific: signed } } : loaded; // under the slug asked for, which is the index's (round seventeen, 6)
      // Round 442: the species page's own caution on its records (its range note, else its food note), so the two agree. A read of the lists that fails gives none, as there.
      const range = d ? rangeNote(d) : null;
      const planted = !!range || (d?.climate.status === 'ok' && !!foodNote(true, await getLists(platform, fetch, key, c)));
      return { slug, d, listed: true, note: planted ? { planted, outside: !!range?.place } : null };
    })
  );
  const unreadable = found.filter((x) => !x.d && x.listed).map((x) => x.slug);
  // private: the page is rendered in the reader's units, so no shared cache may hand one reader's page to another
  setHeaders({ 'cache-control': unreadable.length ? 'no-store' : 'private, max-age=60', vary: 'accept-language, cookie' });
  // Round 407: the reader's hemisphere, sent here only while their months are the ones they last chose.
  return { units: unitsFor(cookies, request), hemiLat: readHemi(cookies.get('cultifolio.hemi')).lat, items: found.filter((x) => x.d).map((x) => x.d!), notes: Object.fromEntries(found.flatMap((x) => (x.d && x.note ? [[x.d.key, x.note]] : []))) as Record<string, { planted: boolean; outside: boolean }>, missing: found.filter((x) => !x.listed).map((x) => x.slug), unreadable, leftOut, pairs: asked.length ? [] : await pairsFrom(async (slug) => { const key = await resolveSlug(platform, fetch, slug, c); return key ? getDossier(platform, fetch, key, c) : null; }) }; // round 273 (UX-5 5.3): with nothing chosen, the three pairs
};
