/**
 * Round 360 (the reviewer's reply 73, C): the footer says a page's fonts, photographs and scripts all come from this
 * site's own addresses, except on a filtered list, where Cloudflare may put its check in front of the page
 * (`EDGE_CHECK`, src/lib/server/crawl-limit.ts; /about/privacy#edge-check). The same addresses, held to that rule by
 * tests/unit/r360a: the server's file cannot be read by the page's script. The query is asked only of a path the check
 * covers, since a prerendered page has none to read.
 */
const LISTS = /^\/(?:browse$|(?:genus|family|region|group)\/)/;
export const ownAddresses = (url: { pathname: string; search: string }): boolean => !(LISTS.test(url.pathname) && url.search.length > 1);
