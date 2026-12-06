// Round 208: under vitest, `$lib/db/open` is this module (vite.config.ts, test.alias). On a page the bindings are filled by
// a dynamic import in the root layout's load; here they are the modules' own exports, imported statically, so a unit test
// sees the store, the engine and the vault exactly as a static import gave them before round 208: a file's vi.mock of a
// vault, and a vi.resetModules() followed by fresh imports, reach the modules it tests as they did. The real module,
// src/lib/db/open.ts, is tested by its own path (tests/unit/r208a-first-download.test.ts) and on every page of the
// browser suite.
export { collection } from '$lib/db/collection.svelte';
export { sync } from '$lib/sync/engine.svelte';
export * as vault from '$lib/db/vault';
export * as seal from '$lib/db/seal';
export const openStore = (): Promise<void> => Promise.resolve();
export const storeOpen = (): boolean => true;
