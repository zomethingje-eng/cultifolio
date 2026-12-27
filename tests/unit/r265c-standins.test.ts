/**
 * Round 265, the stand-in faces loaded in Firefox before the body is laid out (r67h engines 4 on GitHub's Linux runner).
 *
 * Why: theme.css declares a stand-in for each web font on each platform, a local face scaled to it, so text drawn before
 * the web fonts arrive wraps where it will after. Chromium and WebKit load the stand-in a text needs as they lay it out.
 * Firefox does not: while a web font loads it sets the text in its default face and starts no load for the stand-ins,
 * and a face loaded later is not laid out again. On Linux the front page at 390 px took a third line and moved 99 px when
 * the web font came. Eight diagnostic runs on GitHub (branch round-265-diag, never merged, 15 December 2026) found what
 * holds: asking for the stand-ins the moment the stylesheet has loaded, before the body is laid out (the first frame in
 * them, nothing moving). A script after the head's links held WebKit before the app started (r214b 10); a hidden block
 * of text loaded them only after the first paint. So app.html's second line stands before the head's links, runs in
 * Firefox's engine only (CSS.supports('-moz-appearance', 'none'), true in Gecko alone; no browser name is read), and
 * loads every unloaded "… Fallback …" face each time the document grows and when each stylesheet has loaded, until the
 * body begins.
 *
 * Proves:
 * 1. app.html holds the line as written, before %sveltekit.head%, and the CSP allows it by hash.
 * 2. Outside Gecko it does nothing; in Gecko, once faces exist (a stylesheet loaded), it loads exactly the unloaded
 *    Fallback faces, a face that fails stops nothing, and it stops watching once the body has begun.
 * On 02f12011's parent's parent (0e57cf41): no such line, every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const hash = (t: string) => `sha256-${createHash('sha256').update(t).digest('base64')}`;
const html = readFileSync('src/app.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const line = scripts.find((s) => s.includes("' Fallback '")) ?? '';

describe('r265c 1: where the line stands, and the CSP', () => {
  it('an inline line of its own (round 426 added a third, for scripts that do not arrive), before %sveltekit.head%', () => {
    expect(scripts.length).toBe(3);
    expect(html.indexOf(`<script>${line}</script>`)).toBeGreaterThan(0);
    expect(html.indexOf(`<script>${line}</script>`)).toBeLessThan(html.indexOf('%sveltekit.head%'));
  });
  it('the CSP allows it by hash', () => expect(readFileSync('svelte.config.js', 'utf8')).toContain(hash(line)));
});

describe('r265c 2: what it does', () => {
  type Face = { family: string; status: string; load: () => Promise<void> };
  function world(gecko: boolean) {
    const asked: string[] = [];
    const faces: Face[] = [];
    const face = (family: string, status = 'unloaded', fail = false): Face => ({ family, status, load: () => { asked.push(family); return fail ? Promise.reject(new Error('no local face')) : Promise.resolve(); } });
    let watcher: ((ms: unknown[], o: { disconnect: () => void }) => void) | null = null;
    let disconnected = false;
    let tick: (() => void) | null = null;
    let relaid = 0;
    const links: { cfK?: number; addEventListener: (t: string, f: () => void) => void; fire?: () => void }[] = [];
    const doc = {
      body: null as unknown,
      documentElement: {},
      fonts: { forEach: (fn: (f: Face) => void) => faces.forEach(fn), add: () => { relaid++; } },
      querySelectorAll: () => links
    };
    runInNewContext(line, {
      window: { CSS: {} },
      CSS: { supports: (p: string) => gecko && p === '-moz-appearance' },
      document: doc,
      FontFace: class {},
      setInterval: (f: () => void, ms: number) => { expect(ms).toBe(100); tick = f; return 1; },
      clearInterval: () => { tick = null; },
      MutationObserver: class { constructor(cb: typeof watcher) { watcher = cb; } observe() {} }
    });
    return {
      asked, faces, face, links, doc,
      grow: () => watcher?.([], { disconnect: () => (disconnected = true) }),
      watching: () => !!watcher && !disconnected,
      relaid: () => relaid,
      looks: (n: number) => { for (let i = 0; i < n; i++) tick?.(); return tick !== null; }
    };
  }
  it('outside Gecko: nothing watched, nothing asked for', () => {
    const w = world(false);
    expect(w.watching()).toBe(false);
    expect(w.asked).toEqual([]);
  });
  it('in Gecko: the stylesheet loads, its unloaded Fallback faces are asked for, a failure stops nothing', async () => {
    const w = world(true);
    const link = { addEventListener: (t: string, f: () => void) => { if (t === 'load') link.fire = f; } } as (typeof w.links)[number];
    w.links.push(link);
    w.grow(); // the link is in the document; its faces are not yet
    expect(w.asked).toEqual([]);
    w.faces.push(w.face('Source Sans 3'), w.face('"Source Sans 3 Fallback Segoe"', 'unloaded', true), w.face('"Source Sans 3 Fallback Liberation"'), w.face('"Source Serif 4 Fallback Georgia"', 'loaded'), w.face('Source Code Pro Fallback DejaVu'));
    link.fire!(); // the stylesheet has loaded
    await new Promise((r) => setTimeout(r, 0));
    expect(w.asked).toEqual(['"Source Sans 3 Fallback Segoe"', '"Source Sans 3 Fallback Liberation"', 'Source Code Pro Fallback DejaVu']);
  });
  // Round 387. As a further sheet arrives Firefox may drop every face it had opened and list them anew, unopened; nothing asked again, and the
  // stand-ins came only when the web faces landed or gave up: the front page grew 2 to 20 px shorter then (r387a FAILED in Firefox).
  // Opened again, Firefox left a block or two in lines it had measured before (888.8 px where the page ends at 887.3; a line and more on
  // GitHub's Linux); a face added has the whole page laid out anew. Only when something was opened: never on an idle look.
  it('in Gecko: once the reopened faces are in, one face is added, and none when nothing was asked for', async () => {
    const w = world(true);
    w.faces.push(w.face('Source Serif 4 Fallback Georgia'), w.face('Source Sans 3 Fallback Roboto', 'unloaded', true));
    w.looks(1); expect(w.relaid()).toBe(0);
    await new Promise((r) => setTimeout(r, 0));
    expect(w.relaid()).toBe(1);
    w.faces.forEach((f) => { f.status = 'loaded'; }); w.looks(3);
    await new Promise((r) => setTimeout(r, 0));
    expect(w.relaid()).toBe(1);
  });
  it('in Gecko: faces dropped after the last sheet has loaded are asked for again, for ten seconds', () => {
    const w = world(true);
    w.faces.push(w.face('Source Serif 4 Fallback Georgia'), w.face('Source Serif 4'));
    expect(w.looks(1)).toBe(true);
    expect(w.asked).toEqual(['Source Serif 4 Fallback Georgia']);
    w.faces.splice(0, 2, w.face('Source Sans 3 Fallback Segoe'), w.face('Source Sans 3 Fallback Arial', 'loaded'));
    expect(w.looks(1)).toBe(true);
    expect(w.asked).toEqual(['Source Serif 4 Fallback Georgia', 'Source Sans 3 Fallback Segoe']);
    expect(w.looks(97)).toBe(true);
    expect(w.looks(1)).toBe(false);
  });
  it('in Gecko: it stops watching the document once the body has begun', () => {
    const w = world(true);
    w.grow();
    expect(w.watching()).toBe(true);
    w.doc.body = {};
    w.grow();
    expect(w.watching()).toBe(false);
  });
});
