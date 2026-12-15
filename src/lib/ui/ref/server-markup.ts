/**
 * Rounds 276 and 277 (UX-4's 111 and 112): markup a species page's server draws, for parts the page shows as they arrive and never
 * redraws, so the page's script carries neither their words nor their markup (its first download is held to a ceiling;
 * docs/REVIEW-ROUND-276.md, -277.md). The page puts the string in place with one `{@html}`. Every word in it is escaped here.
 *
 * A word of art is drawn as `Term` draws it before the page has started (round 214): a link to its glossary entry, with
 * Term's class, so it reads and is styled as the others do (src/lib/ui/ref/Term.svelte); it opens no tip, so its words
 * are the glossary's alone and not carried in `terms.ts`, which every page's script holds.
 */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** A text or attribute value, escaped. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c]);
/** A word of art, linked to its glossary entry. */
export const termLink = (anchor: string, words: string): string => `<a class="tw" href="/glossary#${esc(anchor)}">${esc(words)}</a>`;
