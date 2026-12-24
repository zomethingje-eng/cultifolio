/**
 * r390a (round 390): a drawn page's scripts are named after its text, not in the response's header beside the sheets and faces.
 * On b377e6a1 FAILED ($lib/server/script-preload did not exist). As served: tests/e2e/r390b-late-scripts.spec.ts.
 */
import { describe, it, expect } from 'vitest';
import { LateScripts } from '../../src/lib/server/script-preload';

const drawn = '<html><head></head><body><div><p>x</p><script>{ __sveltekit_1 = {}; kit.start(app, element, { node_ids: [0, 2], data: [] }); }</script></div></body></html>';
const shell = '<html><body><div><script>kit.start(app, element);</script></div></body></html>';
const asked = () => {
  const s = new LateScripts();
  const kept = [{ type: 'css', path: '/a.css' }, { type: 'js', path: '/b.js' }, { type: 'js', path: '/c d.js' }, { type: 'font', path: '/f.woff2' }, { type: 'asset', path: '/g' }].filter((f) => s.preload(f as Parameters<LateScripts['preload']>[0]));
  return { s, kept: kept.map((f) => f.path) };
};

describe('r390a: the scripts of a page the server drew', () => {
  it('only the sheets are left to the header, as SvelteKit has it for all but scripts', () => expect(asked().kept).toEqual(['/a.css']));
  it('are named once, in order, just before the script that starts the page, and not in the header', () => {
    const { s } = asked();
    const links = '<link rel="modulepreload" href="/b.js"><link rel="modulepreload" href="/c%20d.js">';
    expect(s.inPage(drawn)).toBe(drawn.replace('<script>', `${links}<script>`));
    expect(s.inPage(drawn)).toBe(drawn);
    const h = new Headers({ link: '</a.css>; rel="preload"' }); s.inHeader(h);
    expect(h.get('link')).toBe('</a.css>; rel="preload"');
  });
  it('a page drawn on the device keeps them in the header, after its sheets', () => {
    const { s } = asked();
    expect(s.inPage(shell)).toBe(shell);
    const h = new Headers({ link: '</a.css>; rel="preload"' }); s.inHeader(h);
    expect(h.get('link')).toBe('</a.css>; rel="preload", </b.js>; rel="modulepreload"; nopush, </c%20d.js>; rel="modulepreload"; nopush');
  });
  it('a response with no page and no scripts is given no header', () => {
    const h = new Headers(); new LateScripts().inHeader(h);
    expect(h.has('link')).toBe(false);
  });
});
