/**
 * Round 260 (the UX hand-off's 97, board 18): Privacy is a page of its own, /about/privacy, the section moved whole from
 * /about/how; and its 94.5, one search placeholder from one constant.
 *
 * 1. The section's first sentence is on /about/privacy and not on /about/how (rule 5: said in one place); its heading,
 *    its six rows in full and every id it held are on the new page.
 * 2. /about/how keeps a heading with id "privacy" and, beside a link to the page, an anchor for every id that moved, so a
 *    link made before lands by the link.
 * 3. ABOUT_PAGES' Privacy is /about/privacy; /privacy redirects there; no source file links /about/how#privacy; the
 *    sitemap and the live check name the page.
 * 4. Every search box but /compare's takes its placeholder from SEARCH_PLACEHOLDER, and no other wording is left.
 *
 * On 899260bd: 1 FAILED (no src/routes/about/privacy); 2 FAILED (the section was whole on /about/how); 3 FAILED (Privacy
 * was /about/how#privacy, and /privacy redirected there); 4 FAILED (three wordings, no constant).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ABOUT_PAGES } from '../../src/lib/ui/about-pages';
import { SEARCH_PLACEHOLDER } from '../../src/lib/ui/site-words';
import { aboutText } from '../about-pages';

const raw = (f: string) => readFileSync(f, 'utf8');
const PRIVACY = 'src/routes/about/privacy/+page.svelte';
const HOW = 'src/routes/about/how/+page.svelte';
const FIRST = 'There is no sign-up';
const MOVED = ['withdrawn-text', 'bcss', 'on-device', 'offline-fallback', 'site-square', 'problem-sent', 'lead-q80', 'nel', 'cloud-limit', 'keys-kept', 'http-cache'];
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p.replace(/\\/g, '/')]; });

describe('r260a 1: the section, moved whole', () => {
  it('its first sentence is on /about/privacy and not on /about/how', () => {
    expect(existsSync(PRIVACY)).toBe(true);
    expect(aboutText('privacy')).toContain(FIRST);
    expect(aboutText('how')).not.toContain(FIRST);
  });
  it('the heading, the six rows in full and every id it held are on the new page', () => {
    const p = raw(PRIVACY);
    expect(p).toMatch(/<h2 id="privacy">What the site knows about you<\/h2>/);
    expect([...p.matchAll(/<details class="full"/g)]).toHaveLength(6);
    for (const id of MOVED) expect(p, id).toContain(`id="${id}"`);
    expect(raw('src/routes/about/privacy/+page.ts')).toMatch(/prerender = true/);
    expect(p).toContain('<SiteHead title="Privacy" path="/about/privacy"');
    expect(p).toContain('<AboutNav at="privacy" />');
  });
});

describe('r260a 2: /about/how keeps the address of what moved', () => {
  it('a heading with id privacy, a link to the page, and an anchor for every id that moved beside it', () => {
    const h = raw(HOW);
    const at = h.indexOf('<h2 id="privacy">');
    expect(at).toBeGreaterThan(0);
    const pointer = h.slice(at, h.indexOf('</section>', at));
    expect(pointer).toContain('<a href="/about/privacy">');
    for (const id of MOVED) expect(pointer, id).toContain(`<span id="${id}"></span>`);
    expect(pointer).not.toContain('<details');
  });
});

describe('r260a 3: every link and list follows', () => {
  it('the row, /privacy, the sitemap and the live check', () => {
    expect(ABOUT_PAGES.find((p) => p.id === 'privacy')?.href).toBe('/about/privacy');
    expect(raw('src/routes/privacy/+page.ts')).toContain("redirect(301, '/about/privacy')");
    expect(raw('src/lib/server/sitemap.ts')).toContain("'/about/privacy'");
    expect(raw('scripts/live-check.mjs')).toMatch(/for \(const path of \['\/about\/how', '\/about\/privacy',/);
  });
  it('no source file links /about/how#privacy or a moved id on /about/how', () => {
    const bad = new RegExp(`/about/how#(?:privacy|${MOVED.join('|')})\\b`);
    const hits = files('src').filter((f) => /\.(svelte|ts|js)$/.test(f) && bad.test(raw(f)));
    expect(hits).toEqual([]);
  });
});

describe('r260a 4: one search placeholder', () => {
  it('is the front page\'s wording, from one constant, and no other wording is left', () => {
    expect(SEARCH_PLACEHOLDER).toBe('Search plants'); // round 340: drawn whole in the narrowest box (r340a)
    expect(raw('src/lib/browse/SiteSearch.svelte')).toContain('placeholder = SEARCH_PLACEHOLDER');
    expect([...raw('src/routes/+error.svelte').matchAll(/placeholder=\{SEARCH_PLACEHOLDER\}/g)]).toHaveLength(2);
    expect(raw('src/routes/+layout.svelte')).toContain('{SEARCH_PLACEHOLDER}');
    expect(raw('src/routes/+page.svelte')).toContain("placeholder={front ? SEARCH_PLACEHOLDER :");
    const old = files('src').filter((f) => /\.(svelte|ts)$/.test(f) && /Search a plant, a genus|A name, a genus, a family or a region/.test(raw(f)));
    expect(old).toEqual([]);
  });
});
