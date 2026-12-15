/**
 * Round 265, the stand-in faces asked for by the page's own layout (r67h engines 4 on GitHub's Linux runner; theme.css's
 * #standins comment holds the record). Proves:
 * 1. app.html's #standins, first in the body, holds one empty span for every stand-in face theme.css declares (each
 *    "… Fallback …" @font-face), set in that face first at a weight and style the face covers, and no others.
 * 2. It holds no text (its letter is generated content), is hidden from assistive technology and takes no space: theme.css
 *    clips it, and no script is added to the page for it (the CSP's hashes are app.html's one line and the folds' line).
 * On 02f12011: no #standins in app.html, every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('src/app.html', 'utf8');
const css = readFileSync('src/lib/ui/theme.css', 'utf8');
const block = html.match(/<body[^>]*>\n  <span id="standins" aria-hidden="true">((?:<span style="[^"]*"><\/span>)*)<\/span>\n/)?.[1] ?? '';

/** Each stand-in face as theme.css declares it: family, style, and its weight range. */
const faces = [...css.matchAll(/@font-face \{ font-family: '([^']+ Fallback [^']+)';([^}]*)\}/g)].map((m) => {
  const w = m[2].match(/font-weight: (\d+)(?: (\d+))?/);
  return { family: m[1], style: /font-style: italic/.test(m[2]) ? 'italic' : 'normal', lo: w ? +w[1] : 400, hi: w ? +(w[2] ?? w[1]) : 400 };
});
const spans = [...block.matchAll(/<span style="font:(normal|italic) (\d+) 1px '([^']+)',monospace"><\/span>/g)].map((m) => ({ style: m[1], weight: +m[2], family: m[3] }));

describe('r265c 1: one span for every stand-in face', () => {
  it('the block is the first thing in the body', () => expect(block.length).toBeGreaterThan(0));
  it('as many spans as faces, every span in a face that covers it, every face asked for', () => {
    expect(faces.length).toBeGreaterThanOrEqual(30);
    expect(spans.length).toBe(faces.length);
    expect(block.replace(/<span style="[^"]*"><\/span>/g, '')).toBe('');
    for (const f of faces) expect(spans.some((s) => s.family === f.family && s.style === f.style && s.weight >= f.lo && s.weight <= f.hi), `${f.family} ${f.style} ${f.lo}`).toBe(true);
  });
});

describe('r265c 2: hidden, empty, no script', () => {
  it('no text of its own, and theme.css clips it and gives each span its one letter', () => {
    expect(block.replace(/<[^>]+>/g, '')).toBe('');
    expect(css).toMatch(/#standins \{ display: block; position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\);/);
    expect(css).toContain("#standins span::before { content: 'a'; }");
  });
  it('app.html runs one inline script, as before the round', () => expect([...html.matchAll(/<script>/g)].length).toBe(1));
});
