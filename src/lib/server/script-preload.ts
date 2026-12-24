/**
 * A page's scripts, asked for after what draws it (round 390).
 *
 * SvelteKit names every script a page will run, some eighty of them, in the response's `Link` header, beside the page's sheets.
 * A browser asked for all of them before it had read the page, and they shared the line with the text, the sheets and the faces
 * a first view needs and they do not: on a slow phone's line a species page was first drawn after 2.3 seconds, and with the
 * scripts asked for once the page's own text is in, after 1.1. The same files come, still all at once and before the start
 * script that runs them, so they do not wait for one another.
 *
 * Only on a page the server drew. A page drawn on the device (the collection's) has nothing to draw before its scripts are in:
 * they stay in the header there, as SvelteKit puts them.
 * A page built ahead (the about pages) has no header of ours, and named them in its head, before its text: they move as well.
 */
export class LateScripts {
  private paths: string[] = [];

  /** `resolve`'s own question, which file to name in the header: the sheets, as SvelteKit's default has it; a script is kept here. */
  readonly preload = ({ type, path }: { type: 'font' | 'css' | 'js' | 'asset'; path: string }): boolean => {
    if (type === 'js') this.paths.push(encodeURI(path));
    return type === 'css';
  };

  /** The page with its scripts named just before the one that starts it, where the server drew it; any other chunk as it is. */
  inPage(html: string): string {
    const ids = this.paths.length ? html.indexOf('node_ids:') : -1;
    const at = ids < 0 ? -1 : html.lastIndexOf('<script', ids);
    if (at < 0) return html;
    const links = this.paths.map((p) => `<link rel="modulepreload" href="${p}">`).join('');
    this.paths = [];
    return html.slice(0, at) + links + html.slice(at);
  }

  /** What no page took, named in the header as SvelteKit would have. */
  inHeader(headers: Headers): void {
    if (!this.paths.length) return;
    const links = this.paths.map((p) => `<${p}>; rel="modulepreload"; nopush`);
    this.paths = [];
    headers.set('link', [headers.get('link'), ...links].filter(Boolean).join(', '));
  }
}
