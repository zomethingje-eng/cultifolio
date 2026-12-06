/**
 * What "Growing it"'s four panels and the year panel's "Compare with" share (round 210; the review hand-off's 80). The two
 * write the same comparisons from the same figures, so they read the reader's site's months once and name the same space.
 *
 * - `readSite`: the reader's site's months (CHELSA V2.1 through `siteClimate`), read once a page and site, by whichever
 *   asks first; the year panel kept this cache to itself before (round 127).
 * - `lensBus`: a panel's "Month by month on the year's charts" sets the view and the space here; the year panel turns
 *   that comparison on and the page moves to it.
 * - `spaceFor`: the space a panel and the year panel show where the reader has several of one kind: the one holding a
 *   plant of this species, else the first, as the hand-off asks.
 */
import { siteClimate, type SiteMonth } from '$climate/site-climate';
import { viewOfPath, lampAtOf, type LensView } from '$climate/lens-spaces';
import { collection } from '$lib/db/open';
import type { Accession, Location } from '$lib/db/types';

type SiteRead = SiteMonth[] | 'sea' | 'unreached';
const reads = new Map<string, Promise<SiteRead>>();
const done = new Map<string, SiteRead>();
const keyOf = (c: { lat: number; lon: number }) => `${c.lat},${c.lon}`;

/** The site's months, asked once (a try that was not answered is asked again on the next call). */
export function readSite(c: { lat: number; lon: number }): Promise<SiteRead> {
  const k = keyOf(c);
  const had = done.get(k);
  if (had) return Promise.resolve(had);
  let p = reads.get(k);
  if (!p) {
    // An answer not given is not kept: the next call asks again.
    p = siteClimate(c.lat, c.lon).then((r) => { if (r === 'unreached') reads.delete(k); else done.set(k, r); return r; });
    reads.set(k, p);
  }
  return p;
}
/** The site's months if they have been read on this page, else null: asks nothing. */
export function siteReadNow(c: { lat: number; lon: number }): SiteMonth[] | null {
  const r = done.get(keyOf(c));
  return Array.isArray(r) ? r : null;
}

export const lensBus = $state<{ view: LensView | null; spaceId: string | null; n: number }>({ view: null, spaceId: null, n: 0 });
/** A panel's link: the year panel shows this comparison, on this space. */
export function showOnCharts(view: LensView, spaceId: string | null = null): void {
  lensBus.view = view;
  lensBus.spaceId = spaceId;
  lensBus.n++;
}

/** Of the spaces that fit a view, the one holding a plant of this species, else the first. */
export function spaceFor<T extends { l: { id: string } }>(fits: readonly T[], holding: ReadonlySet<string>): T | null {
  return fits.find((x) => holding.has(x.l.id)) ?? fits[0] ?? null;
}

/**
 * The reader's spaces as the comparisons read them (moved from the year panel, round 210): each with the kinds on its path
 * (the space first) and its conditions as inherited (collection.conditions). A space's view is its kind's, or the nearest
 * above it that decides; light set on a space above is not this space's lamp (round 175).
 */
export type SpaceIn = { l: Location; kinds: Array<string | null>; c: ReturnType<typeof collection.conditions> };
export function readSpaces(): SpaceIn[] {
  if (!collection.ready) return [];
  return collection.locations.map((l) => ({ l, kinds: collection.locationPath(l.id).reverse().map((x) => x.type ?? null), c: collection.conditions(l.id) }));
}
export const lampOf = (x: SpaceIn): number | null => (x.c.lightHours != null && x.c.ppfd != null ? x.c.lightHours : null);
export const viewOf = (x: SpaceIn): LensView | null => viewOfPath(x.kinds, lampOf(x), lampAtOf(collection.locationPath(x.l.id).reverse()));
/** The spaces holding the reader's growing plants of this species. */
export function holdingOf(growing: ReadonlyArray<Accession>): Set<string> {
  return new Set(growing.map((a) => (a.locationId ? collection.placeOf(a.locationId) : null)).filter((v): v is string => !!v));
}
