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
 *
 * Round 387 (Design's reply 16): the faces are drawn on a first page only where they arrive in about a tenth of a second
 * (`font-display: optional`), so every face the first screen sets is asked for here: the text's and the headings' on every page
 * the server draws, and the names' italic on the front page and the species pages, whose first screens hold a plant's name.
 */
import sourceSansLatin from '../../../static/fonts/source-sans-3/source-sans-3-latin-wght-normal.woff2?url';
import serifLatin from '../../../static/fonts/source-serif-4/source-serif-4-latin-400-normal.woff2?url';
import serifItalicLatin from '../../../static/fonts/source-serif-4/source-serif-4-latin-400-italic.woff2?url';

const link = (href: string) => `<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin="anonymous" />`;

const faces = (path: string) => [sourceSansLatin, serifLatin, ...(path === '/' || path.startsWith('/species/') ? [serifItalicLatin] : [])];

/** The preloads of the page at `path`. */
export const fontPreloads = (path: string): string => faces(path).map(link).join('\n  ');

/**
 * The same faces at the head of the response's `Link` header, where SvelteKit names the page's sheets and some sixty scripts: a
 * browser asks for what the header names before it reads the page, so the faces, named in the page alone, waited behind every
 * script and came after the first paint even on a fast line. Only on a header that is there: a page the server drew.
 */
export function withFontLink(headers: Headers, path: string): void {
  const had = headers.get('link');
  if (had && !had.includes('as="font"')) headers.set('link', [...faces(path).map((h) => `<${h}>; rel="preload"; as="font"; type="font/woff2"; crossorigin="anonymous"; nopush`), had].join(', '));
}

/** The chunk with the preloads after its charset, where the chunk is a page the server drew; any other chunk as it is. */
export function withFontPreload(html: string, links: string): string {
  if (!html.includes('node_ids:') || html.includes('rel="preload" as="font"')) return html;
  const charset = html.indexOf('<meta charset="utf-8" />');
  if (charset < 0) return html;
  const at = charset + '<meta charset="utf-8" />'.length;
  return `${html.slice(0, at)}\n  ${links}${html.slice(at)}`;
}
