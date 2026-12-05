/**
 * The body face's preload, in the server's HTML only (round 204's correction, the coordinator's decision of 5 December 2026).
 *
 * Source Sans 3's roman, Latin subset, is preloaded so the body does not reflow when it arrives (round eighty-seven). Round
 * eighty drew the link in the layout's head on the server only (`{#if !browser}`), so a page drawn on the device (the
 * collection's, `ssr = false`) never got it: Chrome warns of a preloaded font not used within a few seconds (r80u layout
 * 13). That block's branch differed when a server page hydrated, and every page warned of a hydration mismatch; round 204
 * drew it on both, and the collection's pages warned of the unused preload. Here the hook puts it into the HTML outside
 * Svelte's tree: nothing for hydration to compare, and only where the server drew the page.
 *
 * A page the server drew is one whose start script hydrates it (`node_ids`, SvelteKit's own sign); a shell for a page
 * drawn on the device starts it without. The link goes right after the charset, before the sheets the page holds.
 *
 * The chunk check holds: SvelteKit (2.70) calls transformPageChunk once, with the whole page (head, body and start script
 * together); a streamed load's later chunks go out without it. And no route's load streams (5 December 2026).
 */
import sourceSansLatin from '../../../static/fonts/source-sans-3/source-sans-3-latin-wght-normal.woff2?url';

export const FONT_PRELOAD = `<link rel="preload" as="font" type="font/woff2" href="${sourceSansLatin}" crossorigin="anonymous" />`;

/** The chunk with the preload after its charset, where the chunk is a page the server drew; any other chunk as it is. */
export function withFontPreload(html: string, href = FONT_PRELOAD): string {
  if (!html.includes('node_ids:') || html.includes('rel="preload" as="font"')) return html;
  const charset = html.indexOf('<meta charset="utf-8" />');
  if (charset < 0) return html;
  const at = charset + '<meta charset="utf-8" />'.length;
  return `${html.slice(0, at)}\n  ${href}${html.slice(at)}`;
}
