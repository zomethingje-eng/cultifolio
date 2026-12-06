/**
 * The collection's code, loaded on demand (round 208; the review hand-off's 78, step two, and 78.4, 78.10).
 *
 * The collection store, the vault, its seal and the sync engine are about 58 kB of script on the wire. Imported by the
 * layout, they were in every page's first download, announced in the response's preload list beside the stylesheets
 * and the lead photograph, for a reader who has no collection as much as for a grower. Now every module outside
 * src/lib/db/ and src/lib/sync/ reads them through these bindings, and the root layout's load (src/routes/+layout.ts)
 * fills them with one dynamic import before the page's components start: on every page, for every reader, never
 * skipped on a stored flag (a flag out of step with the database would show a grower no plants). The page's own HTML is
 * on screen first; the components, which read the collection as they start, wait for it, so nothing reads it before it
 * is there and nothing says "no plants" while it is coming (rule 2). scripts/check-bundle.mjs fails a build whose
 * layout imports any of them, and holds each page's first download to its budget.
 *
 * Each binding is the module's own export, the same object a static import gives, so a store's state is one state
 * whichever way a module reached it.
 */
import type { collection as Collection } from './collection.svelte';
import type { sync as Sync } from '$lib/sync/engine.svelte';

export let collection: typeof Collection = undefined as unknown as typeof Collection;
export let sync: typeof Sync = undefined as unknown as typeof Sync;
export let vault: typeof import('./vault') = undefined as unknown as typeof import('./vault');
export let seal: typeof import('./seal') = undefined as unknown as typeof import('./seal');

let opening: Promise<void> | null = null;

/** Loads the collection's code once; later calls return the same promise. A load that failed is tried again on the next call. */
export function openStore(): Promise<void> {
  opening ??= Promise.all([import('./collection.svelte'), import('$lib/sync/engine.svelte'), import('./vault'), import('./seal')]).then(
    ([c, s, v, k]) => {
      collection = c.collection;
      sync = s.sync;
      vault = v;
      seal = k;
    },
    (e: unknown) => {
      opening = null;
      throw e;
    }
  );
  return opening;
}

/** Whether the collection's code is here (it is, once the root layout's load has run). */
export const storeOpen = (): boolean => collection !== undefined;
