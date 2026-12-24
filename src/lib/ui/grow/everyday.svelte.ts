/**
 * The everyday names of the plants held, as the site's index gives them (round 378; Design's reply 14, 8): kept in the
 * page's memory alone, from the entries My plants and Today ask for by hash group. Never written to the device's storage,
 * where a name would say what a locked collection holds.
 */
import { speciesSlug } from '$core/names';
import { commonName } from '$lib/ui/plant-label';
import { prefs } from '$lib/ui/prefs.svelte';
import type { IndexEntry } from '$lib/server/dossiers';

class Everyday {
  private entries = $state.raw<ReadonlyMap<string, IndexEntry>>(new Map());
  keep(m: ReadonlyMap<string, IndexEntry>) { this.entries = new Map([...this.entries, ...m]); }
  /** The index's everyday name for this plant's species, or null where it gives none, has not been read, or the grower reads by the botanical names (Settings, round 394). */
  of(a: Parameters<typeof commonName>[0]): string | null { return prefs.botanicalFirst ? null : commonName(a, this.entries.get(speciesSlug(a.taxonName))); }
}
export const everyday = new Everyday();
