/**
 * Round 415 (the owner's request of 26 December 2026; Design's reply 25): "Native where you live". Proves:
 * 1. a typed word gives the place it names, "Ohio" in four letters, with its count and its page; "geo" and "Georgia" give the
 *    state and the country, neither taken for the reader; a country of several regions, spelt whole, is followed by each;
 *    a country Kew counts under another name says so; a word that names nothing gives nothing;
 * 2. every row's address is a region of the scheme or a browse view, for every country;
 * 3. what a place's page says: whose word native is, that the list is not all, that it is not advice; none held is said so;
 * 4. Kew's counts are of the version the licences page names, and no region of the scheme with a count is unknown.
 * New in this round: on f013ce07 none of these files is there.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { liveRows, nearRows, countryRow, type LiveCounts } from '$lib/browse/where-live';
import { regionsTyped } from '$core/region-names';
import { nativeWords } from '$lib/browse/native-words';
import { COUNTRIES, regionBySlug, regionOf } from '$lib/browse/tdwg';
import KEW from '$lib/browse/kew-region-counts.json';

const counts: LiveCounts = { region: (c) => ({ OHI: 1788, GEO: 2100, TCS: 900, GRB: 1400 })[c] ?? 5, country: () => 9 };
const near = (q: string) => nearRows(q, counts, regionsTyped).map((r) => r.href);
const rows = (t: string) => liveRows(t, counts).rows.map((r) => r.label);

describe('r415a 1: the box', () => {
  it('Ohio, in four letters and in three', () => {
    expect(liveRows('ohio', counts)).toEqual({ rows: [{ label: 'Ohio', said: 'United States', n: 1788, href: '/region/ohio' }], one: { label: 'Ohio', said: 'United States', n: 1788, href: '/region/ohio' }, more: 0 });
    expect(liveRows('Ohi', counts).rows[0].href).toBe('/region/ohio');
  });
  it('two places spelt the same: both, and neither taken', () => {
    const g = liveRows('Georgia', counts);
    expect(g.one).toBeNull();
    expect(g.rows.map((r) => [r.label, r.said])).toEqual(expect.arrayContaining([['Georgia', 'United States'], ['Georgia', expect.stringMatching(/^Kew counts it in /)]]));
  });
  it('a country, then its states; the whole of it first', () => {
    const us = liveRows('USA', counts);
    expect(us.one).toBeNull();
    expect(us.rows[0]).toMatchObject({ label: 'United States', said: 'the whole of it' });
    expect(us.rows.map((r) => r.label)).toEqual(expect.arrayContaining(['Alabama', 'Ohio', 'Wyoming']));
    expect(rows('Canada')).toEqual(expect.arrayContaining(['Ontario', 'British Columbia']));
  });
  it('a country Kew counts under another name', () => {
    expect(liveRows('United Kingdom', counts).one).toMatchObject({ label: 'United Kingdom', said: 'Kew counts it as Great Britain', href: '/region/great-britain' });
  });
  it('a word inside a name; a typing error is the server\'s', () => {
    expect(rows('carolina')).toEqual(['North Carolina', 'South Carolina']);
    expect(rows('Pensylvania')).toEqual([]);
    expect(near('Pensylvania')).toEqual(['/region/pennsylvania']);
  });
  it('r416: the near spellings of regions and of countries, each a row; none for no place', () => {
    expect(near('Nigera').sort()).toEqual(['/region/niger', '/region/nigeria']);
    expect(near('Untied States')).toEqual([expect.stringMatching(/^\/browse\?r=/)]);
    expect(near('zzzzz')).toEqual([]);
  });
  it('several begun so, the states before a wider region, sixteen at most; none for a word that is no place', () => {
    const n = rows('new');
    expect(n.length).toBeLessThanOrEqual(16);
    expect(n).toEqual(expect.arrayContaining(['New York', 'New Jersey']));
    expect(liveRows('zzzz', counts)).toEqual({ rows: [], one: null, more: 0 });
    expect(liveRows('', counts).rows).toEqual([]);
  });
});

it('r415a 2: every country leads to a page of the site', () => {
  for (const c of COUNTRIES.values()) {
    if (!c.regions.length) continue;
    const { href } = countryRow(c, 1);
    const slug = /^\/region\/(.+)$/.exec(href)?.[1];
    if (slug) expect(regionBySlug(slug), c.name).toBeTruthy();
    else expect(href, c.name).toMatch(/^\/browse\?r=/);
  }
});

describe('r415a 3: the words at a place\'s head', () => {
  it('whose word it is, not all of them, not advice', () => {
    const w = nativeWords('Ohio', 2032, 1788);
    expect(w).toEqual(["Native to Ohio, by Kew's World Checklist. Kew lists 2,032 species there; this reference has 1,788 so far.", 'Native somewhere in Ohio, not everywhere in it. The site says where each grows wild, not what to plant.']);
  });
  it('none held is said, and Kew\'s number with it', () => {
    expect(nativeWords('Bouvet I.', 0, 0).join(' ')).toContain('lists no species as native to Bouvet I. This reference has a page for none');
    expect(nativeWords('X', 12, 0)[0]).toContain('lists 12 species');
  });
});

it('r415a 4: Kew\'s counts', () => {
  expect(KEW.n.OHI).toBe(2032);
  expect(KEW.n['7']).toBeGreaterThan(KEW.n['75']);
  for (const c of Object.keys(KEW.n)) expect(regionOf(c), c).toBeTruthy();
  const lic = readFileSync('src/routes/about/data/licences.ts', 'utf8'), how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
  expect(lic).toContain(`version ${KEW.version}, extracted 4 June 2026`);
  expect(KEW.extracted).toBe('2026-06-04');
  expect(how).toContain(`in version ${KEW.version} of its file`);
});

/**
 * 5. The box's code brings neither the browse engine nor the species search into the browser: with `suggest.ts` behind it a
 *    species page's first download went to 291 kB, over its 290, since the bundler cut chunks every page loads into more.
 */
it('r415a 5: what the box brings to the browser', () => {
  const seen = new Set<string>();
  const walk = (f: string) => {
    if (seen.has(f)) return;
    seen.add(f);
    for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export) [^;]*from '([^']+)'/gm)) if (m[1].startsWith('./') && !m[1].endsWith('.json')) walk(`src/lib/browse/${m[1].slice(2)}.ts`);
      else if (m[1] === '$core/search') seen.add(m[1]);
  };
  walk('src/lib/browse/where-live.ts');
  expect([...seen].sort()).toEqual(['src/lib/browse/order.ts', 'src/lib/browse/place-names.ts', 'src/lib/browse/tdwg.ts', 'src/lib/browse/where-live.ts']);
});

/** 6. The table of 369 regions' boxes (`$core/regions`) is read where species are grouped by broad region, and by no other page. */
it('r415a 6: who loads the regions\' boxes', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => /\.(ts|svelte)$/.test(f));
  expect(files.filter((f) => /from '\$core\/regions'/.test(readFileSync(f, 'utf8'))).sort()).toEqual(['src/lib/dossier/catalogue.ts', 'src/routes/+page.svelte', 'src/routes/api/search/+server.ts']);
});
