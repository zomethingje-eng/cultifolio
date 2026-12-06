/**
 * The collection's code, asked for with a collection page's own first download (round 208, after merge6's gate).
 *
 * The pages drawn on the device (plants, propagation, places, today, labels, backup, sync: each layout sets ssr false)
 * show nothing until the root layout's load has filled $lib/db/open, and that load's dynamic import starts only once
 * Kit's entry, the layouts and the page have arrived and run: one more fetch in a chain before a grower sees their
 * plants. Imported statically by those layouts, the four modules are their static imports, so the page's response
 * announces them as modulepreload links beside the page's own chunks and they arrive in parallel; the root layout's
 * dynamic import of the same modules then finds them already loaded (one module, one state). Reader pages never import
 * this file, so their first download stays without the store (scripts/check-bundle.mjs).
 */
// The vault and the seal first: SvelteKit's walk of a node's imports (find_deps) marks a chunk seen when it first meets it
// through a dynamic import and then never announces it, and the store's chunk imports the vault on demand; met first
// through these static imports, the two are announced with the rest.
import * as vault from './vault';
import * as seal from './seal';
import * as collection from './collection.svelte';
import * as sync from '$lib/sync/engine.svelte';

/**
 * Exported, and re-exported by each layout as `_store`: a bare `import './vault'` of a module with no side effects is
 * dropped by the bundler, and the vault and the seal were then left out of the page's announced chunks (seen on the first
 * build). A layout's exports are kept, since Kit reads its universal module as a whole.
 */
export const store = { collection, sync, vault, seal };
