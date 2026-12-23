/**
 * Where a collection is saved, in one set of words (round 380; the reviewer's reply 91). The pages said the browser "has
 * promised to keep your plants", which reads as a guarantee: a browser that grants persistent storage only leaves the site
 * out of the clearing it does by itself, and a person clearing the site's data, or a private window closing, still erases
 * everything. So the page says where the plants are and what erases them, and what the browser answered is said as the
 * browser's own words, under a line that opens.
 *
 * "Some browsers clear a site left unused", from the browsers' own pages, read 23 December 2026:
 * - WebKit, Tracking Prevention in WebKit (webkit.org/tracking-prevention): script-writable storage, IndexedDB included, is
 *   deleted after seven days of use of the browser with no interaction with the site; a web app on the Home Screen is exempt.
 * - WebKit, Updates to Storage Policy (webkit.org/blog/14403): under pressure the least recently used site goes first; a
 *   site in persistent mode is left out.
 * - MDN, Storage quotas and eviction criteria: Safari alone clears by time; every browser clears the least recently used
 *   site when space runs short, and a private window's storage goes when it closes.
 */
export const KEEP_LOCAL = "Saved in this browser only, unless you turn on sync. A private window, or clearing the site's data, erases it, and some browsers clear a site left unused. Keep a backup.";
export const KEEP_SYNC = 'Saved in this browser and in your sync.';
/** The short form, for a line on a list and a message that goes by itself. */
export const KEEP_SHORT = 'Saved in this browser only.';

export const keepWords = (synced: boolean): string => (synced ? KEEP_SYNC : KEEP_LOCAL);

/** What the browser answered when asked to keep this site's data: null while it is read, 'none' where it does not say. */
export function browserSays(promised: boolean | null | 'none'): string {
  return promised === null ? "Reading this browser's answer…"
    : promised === 'none' ? "This browser does not say whether it will try not to clear this site's data."
    : promised ? "This browser says it will try not to clear this site's data."
    : "This browser has not said it will try not to clear this site's data.";
}
