export { store as _store } from '$lib/db/preload'; // the store's chunks with the page's own first download ($lib/db/preload says why)
// The collection lives in the browser; these routes never render on the server.
export const ssr = false;
export const prerender = false;
