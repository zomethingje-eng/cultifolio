/**
 * Round 190 (docs/REVIEW-ROUND-190.md; the review hand-off's round 76, the theme). Proves, on the theme's own rules:
 *
 * 1. A section's title (.secrule h2) is 18 px, 600, sentence case, in the ink; a folded one 17 px; the 12 px capitals
 *    stay with the labels above a figure (76.1).
 * 2. The dark card is #232725, and the dark theme's muted ink, the measures' colours and the warnings stay 4.5 to 1 or
 *    more on it (76.13).
 * 3. The lint 76.4 asks for: .linkish is the theme's, and no component draws it again (a component keeps only what
 *    differs: a tap's height, a muted colour); a field outside .field has one rule, of no weight of its own.
 * 4. The joined control (.seg) takes the 8 px corner (76.7); buttons, chips and the joined control ease over 120 ms, and
 *    the reduced-motion rule takes it away (76.5).
 *
 * On 941092c: 1 FAILED (12 px capitals in the muted ink); 2 FAILED (#1d201e, the sunk band's own colour); 3 FAILED (33
 * components drew .linkish; no global rule; no field rule); 4 FAILED (.seg at 1.25rem; no transition).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync('src/lib/ui/theme.css', 'utf8');
/**
 * The declarations of every top-level rule whose selector list is exactly `sel`, later ones over earlier, as the cascade
 * reads them (round 268: its layer at the end of the theme restates some properties of a rule and leaves the rest; the
 * last rule alone was read before).
 */
const rule = (sel: string): Record<string, string> => {
  const out: Record<string, string> = {};
  let at = css.indexOf(`\n${sel} {`);
  expect(at, sel).toBeGreaterThan(0);
  for (; at >= 0; at = css.indexOf(`\n${sel} {`, at + 1)) {
    const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
    for (const d of body.split(';').map((x) => x.trim()).filter(Boolean)) out[d.slice(0, d.indexOf(':')).trim()] = d.slice(d.indexOf(':') + 1).trim();
  }
  return out;
};

describe('r190a 1: a section title on a tool page', () => {
  it('18 px, 600, sentence case, the ink; folded 17 px; capitals only for the labels', () => {
    expect(rule('.secrule h2, .secrule h4')).toMatchObject({ 'font-size': 'var(--fs-lg)', 'font-weight': '600', 'text-transform': 'none', color: 'var(--ink)', 'letter-spacing': '0' });
    // Round 268 (UX-5 2.2): a section's h2 is the serif at 400; its h4 keeps the rule above.
    expect(rule('h1, h2, h1.q, h2.q, h3.q, h2.sec, .secrule h2, .grouphead h2')).toMatchObject({ 'font-family': 'var(--serif)', 'font-style': 'normal', 'font-weight': '400', 'letter-spacing': '0' });
    expect(css).toMatch(/--fs-lg: 1\.125rem/);
    expect(rule('summary.secrule h2, summary.secrule h4')).toMatchObject({ 'font-size': '1.0625rem', color: 'var(--ink)' });
    expect(rule('.eyebrow, .kick, .toollab, .sechead')).toMatchObject({ 'font-size': '0.75rem', 'font-weight': '600' }); // round 268 (UX-5 2.2)
    expect(rule('.kick, .toollab')).toMatchObject({ 'text-transform': 'uppercase', 'letter-spacing': '0.1em' }); // round 417: capitals for a kicker of a word or two alone
  });
});

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const lum = (h: string) => { const [r, g, b] = hex(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('r190a 2: the dark card', () => {
  const dark = css.slice(css.indexOf(":root[data-theme='dark'] {"), css.indexOf('}', css.indexOf(":root[data-theme='dark'] {")));
  const v = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(dark)![1];
  // Round 268 (UX-5 2.1, board 30): the dark card #1b1f1c over the sunk band #181b19 (#232725 and #1d201e before).
  it('#1b1f1c, lighter than the sunk band, in both ways the dark theme is chosen', () => {
    expect(v('card-bg')).toBe('#1b1f1c');
    expect(v('sunk')).toBe('#181b19');
    expect(lum(v('card-bg'))).toBeGreaterThan(lum(v('sunk')));
    expect(css.match(/--card-bg: #1b1f1c;/g)).toHaveLength(2);
  });
  it('the muted ink, the links, the six measures and the warnings 4.5 to 1 or more on it', () => {
    for (const n of ['mut', 'ink2', 'link', 'm-cold', 'm-heat', 'm-rain', 'm-light', 'm-air', 'm-ground', 'bad', 'warm-ink']) expect(ratio(v(n), v('card-bg')), n).toBeGreaterThanOrEqual(4.5);
  });
});

const svelteFiles = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? svelteFiles(p) : p.endsWith('.svelte') ? [p] : []; });

describe('r190a 3: one quiet button and one field', () => {
  it('.linkish is the theme\'s: no component draws its look again', () => {
    expect(rule('.linkish')).toMatchObject({ border: '0', background: 'none', padding: '0', 'text-decoration': 'underline', color: 'var(--link, var(--accent))' });
    const again = svelteFiles('src').flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => /^\s*\.linkish \{[^}]*\b(background: ?none|border: ?0)/.test(l)).map((l) => `${f}: ${l.trim()}`));
    expect(again).toEqual([]);
  });
  it('a text, number or date field outside .field: 1 px edge, 8 px corner, 36 px, the field fill, at no weight', () => {
    const at = css.indexOf("\n:where(input:is(:not([type]), [type='text']");
    expect(at).toBeGreaterThan(0);
    const line = css.slice(at, css.indexOf('}', at));
    for (const d of ['border: 1px solid var(--edge)', 'border-radius: var(--r-ctl)', 'min-height: 36px', 'background: var(--field)', "[type='number']", "[type='date']", ':where(:not(.field *))']) expect(line, d).toContain(d);
  });
});

describe('r190a 4: the joined control and the eases', () => {
  it('.seg at 8 px; 120 ms on buttons, chips and the joined control; none under reduced motion', () => {
    expect(rule('.seg')['border-radius']).toBe('var(--r-ctl)');
    expect(css).toMatch(/--r-ctl: 8px/);
    expect(rule('.btn, .chipbtn, .seg > a, .seg > button').transition).toBe('background-color 120ms ease, border-color 120ms ease, color 120ms ease');
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }');
  });
});
