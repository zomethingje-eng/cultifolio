/**
 * `--fill inat-owner [--dry-run]` (round 399): one iNaturalist taxon is one page's. A page asks iNaturalist by its older names
 * too, and iNaturalist follows a taxon it has merged; so two pages could come to one taxon, and one of them then showed
 * the other plant's photographs (the review of 25 December 2026: Antimima intervallaris showed Mossia intervallaris's,
 * Echinopsis oligotricha showed E. cinnabarina's; four pairs in 73,372 pages).
 *
 * The taxon is the page's whose own name is the taxon's name; else the one page's that holds that name among its older
 * names. Where neither tells, both are left as they are and the line says so. The other page loses the link, the
 * photographs taken from the taxon, and says why in its record. Offline: read from the dossiers alone. Pure.
 */
export interface OwnerPage {
  key: unknown;
  name: { scientific: string; synonyms?: readonly string[] | null; kew?: { synonyms?: readonly string[] } | null };
  ids: { inat?: number };
  links?: Record<string, string | undefined>;
  photos: Array<{ src: string }>;
  upstream: Record<string, { status: string; at: string; detail?: string } | undefined>;
}

const plain = (n: string) => n.replace(/[×]\s*/g, '').trim().toLowerCase();
/** The name alone of an older name: no authors, a rank's epithet kept, so "Lobivia cinnabarina var. grandiflora" is not Lobivia cinnabarina. */
const nameOnly = (n: string) => { const w = plain(n).split(/\s+/); return (/^(?:subsp|ssp|var|subvar|f|forma|nothosubsp|nothovar)\.?$/.test(w[2] ?? '') ? w.slice(0, 4) : w.slice(0, 2)).join(' '); };

/** The taxon's name as either page's record gives it. */
export function taxonNameOf(id: number, pages: readonly OwnerPage[]): string | null {
  for (const p of pages) {
    const t = p.upstream['inat.taxon']?.detail ?? '';
    const m = new RegExp(`\\b${id} \\(([^)]+)\\)`).exec(t) ?? /filed by iNaturalist as ([A-Z][a-z-]+ (?:× )?[a-z-]+)/.exec(t);
    if (m) return m[1];
  }
  return null;
}

/** The page the taxon is, of those holding it, or null where the names do not tell. */
export function ownerOf(name: string, pages: readonly OwnerPage[]): OwnerPage | null {
  const n = plain(name), own = pages.filter((p) => plain(p.name.scientific) === n);
  if (own.length === 1) return own[0];
  const older = pages.filter((p) => [...(p.name.synonyms ?? []), ...(p.name.kew?.synonyms ?? [])].some((s) => nameOnly(s) === n));
  return own.length === 0 && older.length === 1 ? older[0] : null;
}

/** Takes one page's hold on another page's taxon off it, in place; the photographs taken off are counted. */
export function giveUp(p: OwnerPage, id: number, name: string, owner: OwnerPage, now: string): number {
  const why = `iNaturalist's taxon ${id} (${name}) is another page's here, ${owner.name.scientific}: not this plant's`;
  const n = p.photos.filter((x) => x.src === 'inat').length;
  delete p.ids.inat;
  if (p.links) delete p.links.inat;
  p.photos = p.photos.filter((x) => x.src !== 'inat');
  p.upstream['inat.taxon'] = { status: 'none', at: now, detail: why };
  for (const k of ['inat.photos.wild', 'inat.photos.cultivated']) if (p.upstream[k]) p.upstream[k] = { status: 'none', at: now, detail: why };
  return n;
}
