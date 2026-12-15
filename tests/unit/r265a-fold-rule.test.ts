/**
 * Round 265 (UX-3's round 109): a species page's sections fold on a phone with no flash. Proves:
 * 1. app.html's inline line holds the fold rule's text exactly (FOLD_INLINE), and the CSP holds the hashes of that
 *    line and of the one line every folding section carries (FOLD_SCRIPT).
 * 2. The inline rule run against a section agrees with `startsOpen` in every case: wide, phone, remembered, anchored.
 * 3. The device's record of opened sections: kept per section, a bad record reads as none, a full store keeps nothing.
 * On 5cdbef7f: no fold rule, no FOLD_INLINE in app.html, one script hash in the CSP: every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { FOLD_INLINE, FOLD_SCRIPT, OPEN_KEY, startsOpen, openedSections, keepChoice } from '../../src/lib/ui/ref/fold-rule';

const hash = (t: string) => `sha256-${createHash('sha256').update(t).digest('base64')}`;
const appScript = [...readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];

describe('r265a 1: the line before the first paint and the CSP', () => {
  it('app.html holds the fold rule as written', () => expect(appScript).toContain(FOLD_INLINE));
  it('the CSP allows app.html\'s line and the sections\' line, by hash', () => {
    const conf = readFileSync('svelte.config.js', 'utf8');
    expect(conf).toContain(hash(appScript));
    expect(conf).toContain(hash(FOLD_SCRIPT));
  });
});

describe('r265a 2: the inline rule agrees with startsOpen', () => {
  const run = (o: { phone: boolean; opened: string[]; hash: string; id: string; anchors: string }) => {
    const win: Record<string, unknown> = {};
    const details = { open: true, dataset: { fold: o.id, anchors: o.anchors } };
    const store = { [OPEN_KEY]: JSON.stringify(o.opened) } as Record<string, string>;
    runInNewContext(FOLD_INLINE, {
      window: win, location: { hash: o.hash }, localStorage: { getItem: (k: string) => store[k] ?? null },
      matchMedia: () => ({ matches: o.phone }), addEventListener() {}
    });
    (win.cfFold as (s: unknown) => void)({ parentNode: details });
    return details.open;
  };
  const cases = [
    { phone: false, opened: [], hash: '', id: 's-climate', anchors: 's-climate' },
    { phone: true, opened: [], hash: '', id: 's-climate', anchors: 's-climate' },
    { phone: true, opened: ['s-climate'], hash: '', id: 's-climate', anchors: 's-climate' },
    { phone: true, opened: ['s-photos'], hash: '', id: 's-climate', anchors: 's-climate' },
    { phone: true, opened: [], hash: '#s-climate', id: 's-climate', anchors: 's-climate one-chart-fold' },
    { phone: true, opened: [], hash: '#one-chart-fold', id: 's-climate', anchors: 's-climate one-chart-fold' },
    { phone: true, opened: [], hash: '#s-photos', id: 's-climate', anchors: 's-climate one-chart-fold' }
  ];
  for (const c of cases)
    it(`${c.phone ? 'phone' : 'wide'}, opened [${c.opened}], anchor "${c.hash}"`, () =>
      expect(run(c)).toBe(startsOpen(c.phone, c.id, c.opened, c.anchors.split(' ').includes(c.hash.slice(1)))));
  it('a phone with nothing remembered closes; wide stays open', () => {
    expect(run(cases[1])).toBe(false);
    expect(run(cases[0])).toBe(true);
  });
});

describe('r265a 3: what the device keeps', () => {
  const store = () => {
    const m: Record<string, string> = {};
    return { m, getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => void (m[k] = v) };
  };
  it('per section: opening one keeps it, closing takes only it out', () => {
    const s = store();
    keepChoice(s, 's-climate', true);
    keepChoice(s, 's-photos', true);
    keepChoice(s, 's-climate', false);
    expect(openedSections(s)).toEqual(['s-photos']);
  });
  it('a record that is not a list reads as none', () => {
    expect(openedSections({ getItem: () => '{"a":1}' })).toEqual([]);
    expect(openedSections({ getItem: () => 'not json' })).toEqual([]);
    expect(openedSections(null)).toEqual([]);
  });
  it('a store that refuses keeps nothing and does not throw', () =>
    expect(() => keepChoice({ getItem: () => null, setItem: () => { throw new Error('full'); } }, 'x', true)).not.toThrow());
});

describe('r265a 4: the line rules before the section is drawn (round 265 gate fix; r265b counts only after it)', () => {
  const src = readFileSync('src/lib/ui/ref/Fold.svelte', 'utf8');
  it('in each of the two forms, the fold line sits straight after </summary>, before the section content', () => {
    const at = [...src.matchAll(/<\/summary>\s*\n\s*\{@html `<script>\$\{FOLD_SCRIPT\}<\/script>`\}\s*\n\s*\{@render children\(\)\}/g)];
    expect(at.length).toBe(2);
    expect(src.match(/FOLD_SCRIPT\}<\/script>/g)?.length).toBe(2);
  });
  it('the line marks the section before it closes it, in one script', () => {
    expect(FOLD_INLINE.indexOf('d.dataset.folded=1')).toBeGreaterThan(0);
    expect(FOLD_INLINE.indexOf('d.dataset.folded=1')).toBeLessThan(FOLD_INLINE.indexOf('d.open=false'));
  });
});
