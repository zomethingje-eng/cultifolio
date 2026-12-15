/**
 * Round 280 (the layout-shift audit, 4 and 9): app.html's line, run before the first paint, sets html[data-sync-link]
 * and html[data-mine] from the device's own hints, so the header's Sync link and the front page's "Your species" line
 * hold their room from the first paint; and the CSP's hash is that line's.
 *
 * On cc5af178 (round 268): FAILED (no data-sync-link, no data-mine; the hash then was the line without them).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const script = [...readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
const run = (local: Record<string, string>) => {
  const dataset: Record<string, string> = {};
  const store = (m: Record<string, string>) => ({ getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; }, removeItem: (k: string) => { delete m[k]; } });
  runInNewContext(script, {
    location: { pathname: '/genus/copiapoa', search: '', replace() {} }, document: { referrer: '', documentElement: { dataset } },
    history: { length: 2 }, localStorage: store(local), sessionStorage: store({}), navigator: {}, matchMedia: () => ({ matches: false }), window: {}
  });
  return dataset;
};

describe('r280b: the hints before the first paint', () => {
  it('sets data-sync-link where the device says the header draws Sync', () => expect(run({ 'cultifolio.syncLink': '1' }).syncLink).toBe('1'));
  it('sets data-mine where the device says a collection is kept', () => expect(run({ 'cultifolio.hasMine': '1' }).mine).toBe('1'));
  it('sets data-grows-this on a species this device grows, and only there', () => {
    const at = (path: string, grows: string) => {
      const dataset: Record<string, string> = {};
      const m: Record<string, string> = { 'cultifolio.grows': grows };
      runInNewContext(script, {
        location: { pathname: path, search: '', replace() {} }, document: { referrer: '', documentElement: { dataset } },
        history: { length: 2 }, localStorage: { getItem: (k: string) => m[k] ?? null }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: {}, matchMedia: () => ({ matches: false }), window: {}
      });
      return dataset.growsThis;
    };
    expect(at('/species/copiapoa-cinerea', 'aloe-vera copiapoa-cinerea')).toBe('1');
    expect(at('/species/copiapoa', 'aloe-vera copiapoa-cinerea')).toBeUndefined(); // a whole word, not a prefix
    expect(at('/genus/copiapoa-cinerea', 'copiapoa-cinerea')).toBeUndefined();
  });
  it('neither without its hint', () => {
    const d = run({ 'cultifolio.growing': '1' });
    expect(d.syncLink).toBeUndefined();
    expect(d.mine).toBeUndefined();
  });
  it("the CSP allows the line by its hash", () => {
    const hash = `sha256-${createHash('sha256').update(script).digest('base64')}`;
    expect(readFileSync('svelte.config.js', 'utf8')).toContain(`'${hash}'`);
  });
});
