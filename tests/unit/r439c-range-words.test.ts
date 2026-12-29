/**
 * Round 439 (docs/REVIEW-ROUND-439.md; the reviewer's replies 140 and 141): the caution where a page's place, or its records, lie outside
 * Kew's words for the range. Proves:
 *
 * 1. The sentences agreed: for the place, for the records, for both; the clause on the cold only where a cold is read; the share in words.
 * 2. The note is gone where Kew's words changed, the place moved, the records grew by more than a tenth, or there is no climate.
 * 3. Every entry of the site's file is well formed and says something, and the snapdragon's holds of its own words and place.
 * 4. The page draws it in the food caution's place and in its stead, with its own rule linked, and the cold card's link says the place lies
 *    outside; for records alone the link keeps its words.
 * 5. How it is made says the rule, says what the five gauges of the high Andes read, and no longer says that no page is judged.
 *
 * On b2406c91: every one FAILED (no such module, note or line).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { mark, oneIn, rangeNote } from '../../src/lib/dossier/range-words';
import listed from '../../src/lib/dossier/range-words.json';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import Species from '../../src/routes/species/[slug]/+page.svelte';

const AREA = 'N. Spain to SC. & E. France', PLACE = 'Calvados, France';
const d = (climate: object = {}, area = AREA) => ({ key: 'k2642724', distribution: { kew: { area } }, climate: { status: 'ok', place: PLACE, records: 414, extremes: {}, ...climate } });
const pages = (place: boolean, share = 0) => ({ k2642724: [mark(AREA), place ? mark(PLACE) : '', share, 400] });
const OF = 'or of wild ones those words do not cover';

describe('r439c: outside Kew’s words', () => {
  it('1: the sentences', () => {
    const cold = `Kew gives the range as “${AREA}”. The place shown, where the cold is read, lies outside it. It may be of planted or escaped plants, ${OF}.`;
    expect(rangeNote(d(), pages(true))).toEqual({ place: true, text: cold });
    expect(rangeNote(d({ extremes: undefined }), pages(true))!.text).toBe(cold.replace(', where the cold is read,', ''));
    expect(rangeNote(d(), pages(false, 0.17))).toEqual({ place: false, text: `Kew gives the range as “${AREA}”. About 1 in 6 of the records here lie outside it. They may be of planted or escaped plants, ${OF}, and they can widen the figures.` });
    expect(rangeNote(d(), pages(true, 0.17))!.text).toBe(`${cold} So do about 1 in 6 of the records.`);
    expect([0.1, 0.33, 0.39, 0.4, 0.71].map(oneIn)).toEqual(['about 1 in 10', 'about 1 in 3', 'about 1 in 3', 'about 4 in 10', 'about 7 in 10']);
  });
  it('2: a stale note is not shown', () => {
    const both = pages(true, 0.17);
    expect(rangeNote(d({}, 'France'), both)).toBeNull();
    expect(rangeNote(d({ place: 'Aude, France', records: 500 }), both)).toBeNull();
    expect(rangeNote(d({ place: 'Aude, France' }), both)!.text).toMatch(/About 1 in 6/);
    expect(rangeNote(d({ records: 500 }), both)!.text).not.toMatch(/of the records/);
    expect(rangeNote(d({ status: 'none' }), both)).toBeNull();
    expect(rangeNote({ ...d(), key: 'k1' }, both)).toBeNull();
  });
  it('3: the site’s file', () => {
    const all = Object.entries(listed.pages as unknown as Record<string, [string, string, number, number]>);
    expect(all.length).toBeGreaterThan(200);
    for (const [k, [words, place, share, records]] of all) {
      expect(k).toMatch(/^[kg]\d+$/); expect(words).toMatch(/^[0-9a-f]{8}$/); expect(place).toMatch(/^(?:[0-9a-f]{8})?$/); expect(records).toBeGreaterThan(0);
      expect(place !== '' || share >= 0.1, k).toBe(true); expect(share === 0 || (share >= 0.1 && share <= 1), k).toBe(true);
    }
    expect(rangeNote(d())).toMatchObject({ place: true });
  });
  it('4: the page', async () => {
    const fixtures = (async (u: string | URL) => {
      const p = new URL(String(u), 'http://x').pathname, f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
      const body = f && existsSync(f) ? readFileSync(f, 'utf8') : null;
      return body ? new Response(f.endsWith('k2735933.json') ? body.replace('"kew":{"lifeform"', `"kew":{"area":"${AREA}","lifeform"`) : body, { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
    }) as typeof fetch;
    _forgetIndex();
    const slug = 'copiapoa-cinerea', url = new URL(`http://x/species/${slug}`);
    const read = async () => JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '', locals: {} } as never))), data = await read();
    const html = (x: object) => render(Species as never, { props: { data: { ...data, ...x } } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
    expect(data.outside).toBeUndefined();
    const place = html({ food: 'The words.', outside: 'spot' }), records = html({ food: 'The words.', outside: 'records' }), food = html({ food: 'The words.' });
    expect(place).toMatch(/id="food-note">The words\. <a class="help" href="\/about\/how#range-words">The rule<\/a>/);
    expect(place).toContain(`<a href="#food-note">This place lies outside Kew's words for the range</a>`);
    expect(records).toContain('href="/about/how#range-words"'); expect(records).toContain('<a href="#food-note">Some spots may be of planted ones</a>');
    expect(food).toContain('href="/about/how#food"'); expect(food).not.toContain('#range-words');
    // The server's own read, with this page put on the list for the length of the test.
    const { key, climate } = data.d; expect(data.d.distribution.kew.area).toBe(AREA);
    const list = listed.pages as unknown as Record<string, unknown>;
    list[key] = [mark(AREA), mark(climate.place ?? ''), 0, climate.records];
    try { _forgetIndex(); expect(await read()).toMatchObject({ outside: 'spot', food: rangeNote(data.d)!.text }); } finally { delete list[key]; }
  }, 120_000);
  it('5: How it is made', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toMatch(/id="range-words">Where the place shown, or a tenth or more of the records, lies outside Kew's words for the range, the climate says so, by a rule made to miss and, for a few, by hand/);
    expect(how).toMatch(/id="rain-andes">On the high plain of Bolivia and north-west Argentina, above about 3,400&nbsp;m, five gauges read by us caught between half and two thirds of the rain CHELSA gives there\./);
    expect(how).not.toContain("does not judge whether the spot lies in Kew's area");
  });
});
