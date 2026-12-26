/**
 * Round 273 (UX-5 5.3): Compare's three pairs as an empty /compare draws them, each figure read from the species' page as
 * the index reads it (`habitatYearOf`'s rain a year, `recordLowOf`'s record low with the extremes set aside as the page
 * sets them aside). A pair whose page or figure is not there now is left out, not drawn with a gap. `read` gives a page by
 * its slug (the route's resolveSlug and getDossier), so the rule is tested apart from the corpus.
 */
import { setAsideExtremes, type Dossier } from '$dossier/schema';
import { recordLowOf, habitatYearOf } from '$dossier/index-entry';
import { isHigh } from '$core/rain-note';
import { signedName } from '$core/hybrids';
import { COMPARE_PAIRS, type PairShown, type PairBy } from '$lib/browse/compare-pairs';

type Page = Pick<Dossier, 'key' | 'name' | 'climate'>;

export async function pairsFrom(read: (slug: string) => Promise<Page | null>, pairs = COMPARE_PAIRS): Promise<PairShown[]> {
  const side = async (slug: string, by: PairBy) => {
    const d = await read(slug).catch(() => null);
    if (!d) return null;
    const v = by === 'rain' ? habitatYearOf(d.climate).rain : recordLowOf(setAsideExtremes(d.climate));
    return typeof v === 'number' ? { slug, name: signedName(d.key, d.name.scientific), v, ...(by === 'rain' && isHigh(d.climate as { gauges?: string }) ? { high: true as const } : {}) } : null;
  };
  const all = await Promise.all(pairs.map(async (p) => { const [a, b] = await Promise.all([side(p.a, p.by), side(p.b, p.by)]); return a && b ? { group: p.group, by: p.by, a, b } : null; }));
  return all.filter((x): x is PairShown => !!x);
}
