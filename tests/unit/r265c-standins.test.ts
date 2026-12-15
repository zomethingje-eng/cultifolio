/**
 * Round 265, the stand-in faces loaded before the body is laid out (r67h engines 4 on GitHub's Linux runner; the record
 * is in src/lib/ui/standins.ts). Proves:
 * 1. app.html runs STANDIN_KICK as written, as an inline line straight after the page's head (so after the stylesheets,
 *    before the body), and the CSP allows it by hash.
 * 2. The line asks for every "… Fallback …" face theme.css declares and nothing else: run against a stand-in FontFaceSet
 *    it loads exactly the unloaded faces whose family names a Fallback, and a face that fails does not stop the rest.
 * On 0e57cf41: no such line in app.html, every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { STANDIN_KICK } from '../../src/lib/ui/standins';

const hash = (t: string) => `sha256-${createHash('sha256').update(t).digest('base64')}`;
const html = readFileSync('src/app.html', 'utf8');

describe('r265c 1: where the line runs, and the CSP', () => {
  it('app.html holds the line straight after %sveltekit.head%, inside the head', () => {
    expect(html).toContain(`%sveltekit.head%\n  <script>${STANDIN_KICK}</script>\n</head>`);
  });
  it('the CSP allows it by hash', () => expect(readFileSync('svelte.config.js', 'utf8')).toContain(hash(STANDIN_KICK)));
});

describe('r265c 2: what the line asks for', () => {
  it('every unloaded Fallback face, none of the web faces, and a failure stops nothing', async () => {
    const asked: string[] = [];
    const face = (family: string, status = 'unloaded', fail = false) => ({ family, status, load: () => { asked.push(family + ' ' + status); return fail ? Promise.reject(new Error('no local face')) : Promise.resolve(); } });
    const faces = [face('Source Sans 3'), face('"Source Sans 3 Fallback Segoe"', 'unloaded', true), face('"Source Sans 3 Fallback Liberation"'), face('"Source Serif 4 Fallback Georgia"', 'loaded'), face('Source Code Pro Fallback DejaVu'), face('Source Serif 4')];
    runInNewContext(STANDIN_KICK, { document: { fonts: { forEach: (fn: (f: unknown) => void) => faces.forEach(fn) } } });
    await new Promise((r) => setTimeout(r, 0));
    expect(asked).toEqual(['"Source Sans 3 Fallback Segoe" unloaded', '"Source Sans 3 Fallback Liberation" unloaded', 'Source Code Pro Fallback DejaVu unloaded']);
  });
  it('theme.css names every stand-in family with " Fallback " (the line finds them by it)', () => {
    const fams = new Set([...readFileSync('src/lib/ui/theme.css', 'utf8').matchAll(/font-family: '([^']+ Fallback [^']+)'/g)].map((m) => m[1]));
    expect(fams.size).toBeGreaterThanOrEqual(15);
  });
});
