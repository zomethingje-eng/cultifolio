import { site, hemiLat as hemiLatOf } from '$lib/ui/site.svelte';
import { collection } from '$lib/db/open';

/**
 * The reader's latitude for the months a page shows: the site once loaded; else the hemisphere chosen with no location; else the first of the grower's places with
 * coordinates once the collection is open; before the site is read (and on the server), the hemisphere cookie, so a
 * southern grower never sees northern months first. Null when nobody has said: the page then draws the habitat's own
 * months and asks (round 380). The species page's; compare, which read it too until round 380, prints the habitats' months.
 */
export function readerLat(hemiLat: number | null | undefined): number | null {
  if (site.current?.lat != null) return site.current.lat;
  if (!site.loaded) return hemiLat ?? null;
  if (site.hemi) return hemiLatOf(site.hemi); // chosen with no location (round 225; 84.13)
  if (!collection.ready) return null;
  return collection.locations.map((l) => l.lat).find((x): x is number => x != null) ?? null;
}
