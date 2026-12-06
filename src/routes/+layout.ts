import { openStore } from '$lib/db/open';

/**
 * Round 208 (the review hand-off's 78, step two): the collection's code arrives by a dynamic import, on every page, after
 * the page's own HTML is on screen and before its components start, so none of them reads the collection before it is
 * here ($lib/db/open says why).
 */
export const load = async () => {
  await openStore();
  return {};
};
