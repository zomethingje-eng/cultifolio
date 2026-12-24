/**
 * Round 380 (the reviewer's reply 91): the words for where a collection is saved. Proves that they name the browser, what
 * erases the collection and the backup, or, with sync on, the browser and the sync; that the browser's own answer is said
 * as its answer in all four cases, "not said" never as no; and that the short lines are true pieces of the long one.
 *
 * On f5dfdb10: FAILED (no such words: "This browser has promised to keep your plants: yes").
 */
import { describe, it, expect } from 'vitest';
import { KEEP_LOCAL, KEEP_SHORT, KEEP_SYNC, browserSays, keepWords } from '$lib/ui/keep-words';
import { storageWords } from '$lib/ui/grow/keep-sheet.svelte';

describe('where the plants are saved', () => {
  it('without sync and with it', () => {
    expect(keepWords(false)).toBe("Saved in this browser only, unless you turn on sync. A private window, or clearing the site's data, erases it, and some browsers clear a site left unused. Keep a backup.");
    expect(keepWords(true)).toBe('Saved in this browser and in your sync.');
    expect(KEEP_LOCAL.startsWith(KEEP_SHORT.slice(0, -1))).toBe(true);
    expect(storageWords(false).lead.startsWith(KEEP_SHORT.slice(0, -1))).toBe(true);
  });
  it("the browser's answer, as its own", () => {
    expect(browserSays(true)).toBe("This browser says it will try not to clear this site's data.");
    expect(browserSays(false)).toBe("This browser has not said it will try not to clear this site's data.");
    expect(browserSays('none')).toBe("This browser does not say whether it will try not to clear this site's data.");
    expect(browserSays(null)).toBe("Reading this browser's answer…");
    for (const w of [KEEP_LOCAL, KEEP_SYNC, browserSays(true), browserSays(false), browserSays('none')]) expect(w).not.toMatch(/promise|safe|guarantee/i);
  });
});
