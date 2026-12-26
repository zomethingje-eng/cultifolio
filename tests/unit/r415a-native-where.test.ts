/**
 * Round 415 (the owner's request of 26 December 2026; Design's reply 25): "Native where you live". Proves:
 * 1. a typed word gives the place it names, "Ohio" in four letters, with its count and its page; "geo" and "Georgia" give the
 *    state and the country, neither taken for the reader; a country of several regions, spelt whole, is followed by each;
 *    a country Kew counts under another name says so; a word that names nothing gives nothing;
 * 2. every row's address is a region of the scheme or a browse view, for every country;
 * 3. what a place's page says: whose word native is, that the list is not all, that it is not advice; none held is said so;
 * 4. Kew's counts are of the version the licences page names, and no region of the scheme with a count is unknown.
 * Round 417 (the reviewer's reply 114): a region larger than the place typed is a row that says what it takes in, never opened
 * for the reader; a country whose well-known part Kew counts elsewhere says so and gives that region a row; Kew's number is of the
 * species still native there. On 82d33c8a "Scotland" opened Great Britain and "Italy" gave two rows alike, neither with Sicily.
 * New in this round: on f013ce07 none of these files is there.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { liveRows, nearRows, countryRow, PARTED, PART_LEFT, type LiveCounts } from '$lib/browse/where-live';
import { regionsTyped } from '$core/region-names';
import { nativeWords, KEW_LEFT_OUT } from '$lib/browse/native-words';
import { COUNTRIES, aliases, regionBySlug, regionOf } from '$lib/browse/tdwg';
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
    for (const w of ['United Kingdom', 'uk']) {
      const r = liveRows(w, counts);
      expect(r.one, w).toBeNull();
      expect(r.rows.map((x) => [x.label, x.said, x.href]), w).toEqual([['United Kingdom', 'Kew counts it in Great Britain, without Northern Ireland', '/region/great-britain'], ['Ireland', 'takes in Northern Ireland', '/region/ireland']]);
    }
  });
  it('r417: a larger region than the place typed is a row, not opened', () => {
    for (const [w, label] of [['England', 'Great Britain'], ['Scotland', 'Great Britain'], ['Hong Kong', 'China Southeast'], ['Northern Ireland', 'Ireland'], ['Czech Republic', 'Czechia-Slovakia'], ['czechia', 'Czechia-Slovakia']] as const) {
      const r = liveRows(w, counts);
      expect(r.one, w).toBeNull();
      expect(r.rows, w).toHaveLength(1);
      expect(r.rows[0]).toMatchObject({ label });
      expect(r.rows[0].said.toLowerCase()).toBe(`the region that takes in ${w}`.toLowerCase());
    }
    expect(liveRows('Monaco', counts)).toMatchObject({ one: null, rows: [{ said: 'Kew counts it in France' }] });
    for (const w of ['Great Britain', 'Ireland', 'Turkey', 'canaries', 'Tasmania']) expect(liveRows(w, counts).one, w).not.toBeNull();
  });
  it('r417: a country without its part says so, and the part\'s region has a row', () => {
    const it = liveRows('Italy', counts).rows.map((x) => [x.label, x.said]);
    expect(it).toEqual([['Italy', 'without Sicily'], ['Sicilia', 'takes in Sicily'], ['Italy', 'without Sardegna']]);
    expect(liveRows('Colombia', counts).rows.map((x) => [x.label, x.said])).toEqual([['Colombia', 'without San Andrés, Providencia and Malpelo'], ['Southwest Caribbean', 'takes in San Andrés and Providencia'], ['Central American Pacific Is.', 'takes in Malpelo']]);
    expect(liveRows('Pakistan', counts)).toMatchObject({ one: null, rows: [{ label: 'Pakistan', said: '' }, { label: 'West Himalaya', said: 'takes in Azad Kashmir and the Northern Areas' }] }); // the places named and no more
    expect(rows('Malaysia')).toEqual(['Malaysia', 'Borneo']);
    // Reply 115: every region that holds a part of a country with regions of its own is said, or named as left out; and none but those.
    for (const c of COUNTRIES.values()) expect([...(PARTED[c.iso] ?? []).map((x) => x.code), ...(PART_LEFT[c.iso] ?? [])].sort(), c.name).toEqual([...c.also].sort());
    for (const [iso, parts] of Object.entries(PARTED)) for (const p of parts) {
      const c = COUNTRIES.get(iso)!;
      const rs = liveRows(c.name, counts).rows;
      if (!p.unsaid) { expect(rs[0].said, c.name).toMatch(/without /); for (const n of p.part.split(' and ')) expect(rs[0].said, c.name).toContain(n); }
      expect(rs.some((x) => x.href === `/region/${regionOf(p.code)!.slug}` && x.said === `takes in ${p.part}`), c.name).toBe(true);
    }
    // Two rows of one name are told apart, for every country.
    for (const c of COUNTRIES.values()) if (c.regions.length) {
      const seen = liveRows(c.name, counts).rows.map((x) => `${x.label}|${x.said}`);
      expect(new Set(seen).size, seen.join()).toBe(seen.length);
      expect(seen.filter((x) => x === `${c.name}|`).length, seen.join()).toBeLessThan(seen.length > 1 && c.iso !== 'PK' ? 1 : 2);
    }
    // Each part by the scheme's own names, but the west of New Guinea, whose name there is a former one.
    for (const [part, code] of [['Northern Ireland', 'IRE'], ['Sicily', 'SIC'], ['Sabah', 'BOR'], ['Sarawak', 'BOR'], ['Sikkim', 'EHM'], ['Arunachal Pradesh', 'EHM'], ['Bougainville', 'SOL'], ['Kaliningrad', 'BLT'], ['Lord Howe Island', 'NFK'], ['Malpelo I.', 'CPI'], ['Cocos I.', 'CPI'], ['Coco Is.', 'AND'], ['Azad Kashmir', 'WHM'], ['Northern Areas', 'WHM'], ['Ceuta', 'MOR'], ['Melilla', 'MOR'], ['Bonaire', 'NLA'], ['Saba', 'LEE'], ['St.Eustatius', 'LEE'], ['Aves I.', 'LEE'], ['Irian Jaya', 'NWG']]) expect(aliases().find((a) => a.name === part)?.regions, part).toEqual([code]);
  });
  it('r417: a region whose country is disputed is in no country\'s total, and keeps its own row (the owner, on Crimea)', () => {
    for (const [code, names] of [['KRY', []], ['SCS', []], ['WSA', ['Western Sahara']]] as const) expect([...COUNTRIES.values()].filter((c) => [...c.regions, ...c.also].includes(code)).map((c) => c.name), code).toEqual(names);
    for (const w of ['Crimea', 'Krym']) expect(liveRows(w, counts), w).toMatchObject({ one: { label: 'Krym', said: "Kew's name for Crimea", href: '/region/krym' }, rows: [{ label: 'Krym' }] });
    expect(liveRows('Western Sahara', counts).one).toMatchObject({ href: '/region/western-sahara', said: '' });
    expect(liveRows('Ukraine', counts).one).toMatchObject({ label: 'Ukraine', said: '', href: '/region/ukraine' });
    expect(rows('Russia')).not.toContain('Krym');
    expect(rows('Morocco')).toEqual(['Morocco']);
  });
  it('round 418 (the reviewer\'s reply 121): China is not "a wider region", a list of parts reads as one, and a part of few words is named', () => {
    const rows = (w: string) => liveRows(w, counts).rows;
    expect(rows('China')[0].said).toBe('every region Kew counts it in');
    expect(rows('Brazil')[0].said).toBe('the whole of it');
    expect(rows('Netherlands')[0].said).toBe('without Bonaire, Saba and St. Eustatius');
    expect(rows('Colombia')[0].said).toBe('without San Andrés, Providencia and Malpelo');
    expect(rows('Equatorial Guinea').map((x) => x.said)).not.toContain('without Gulf of Guinea Is.');
    expect(liveRows('equatorial', counts).rows.map((x) => x.said)).toContain('without Bioko and Annobón');
  });
  it('r417: "the whole country" where Kew\'s regions of it are its own; where they take in a neighbour\'s land, that is not said', () => {
    const said = (w: string) => liveRows(w, counts).rows[0].said;
    for (const w of ['Equatorial Guinea', 'Solomon Islands', 'Cook Islands']) expect(said(w), w).toBe('every region Kew counts it in');
    expect(said('Indonesia')).toBe("all but one of the regions Kew counts it in: without the west of New Guinea");
    expect(said('Papua New Guinea')).toBe("all but one of the regions Kew counts it in: without Bougainville");
    for (const w of ['France', 'Canada', 'United States', 'Kiribati', 'Norway', 'South Africa']) expect(said(w), w).toMatch(/^the whole /);
  });
  it('r417: "as" only where the region is the country alone under another name; every country of a shared region is "in" it (reply 116)', () => {
    const said = (w: string) => liveRows(w, counts).rows[0].said;
    expect(said('India')).toBe('all but one of the regions Kew counts it in: without Sikkim and Arunachal Pradesh');
    for (const [w, r] of [['Jordan', 'Palestine'], ['Israel', 'Palestine'], ['Moldova', 'Ukraine'], ['Malta', 'Sicilia'], ['Bhutan', 'East Himalaya'], ['Liechtenstein', 'Austria'], ['Latvia', 'Baltic States'], ['Estonia', 'Baltic States']]) expect(said(w), w).toBe(`Kew counts it in ${r}`);
    expect(said('Malaysia')).toBe('Kew counts it in Malaya, without Sabah and Sarawak'); // with Singapore
    for (const [w, r] of [['Tajikistan', 'Tadzhikistan'], ['Burkina Faso', 'Burkina'], ['Faroe Islands', 'Føroyar']]) expect(said(w), w).toBe(`Kew counts it as ${r}`);
    // A shared region's own row names none of its countries.
    for (const w of ['Palestine', 'Lebanon-Syria', 'Sudan-South Sudan', 'Austria', 'Ukraine', 'Baltic States']) expect(liveRows(w, counts).rows[0], w).toMatchObject({ label: w, said: '' });
    // A country's name, typed, never opens a region that holds another country too, but where the region has the country's own name.
    for (const c of COUNTRIES.values()) {
      const one = liveRows(c.name, counts).one, slug = one && /^\/region\/(.+)$/.exec(one.href)?.[1], r = slug ? regionBySlug(slug)! : null;
      if (!r || r.label === c.name) continue;
      expect([...COUNTRIES.values()].filter((o) => o.regions.includes(r.code)).map((o) => o.name), `${c.name}: ${one!.said}`).toEqual([c.name]);
    }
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
    expect(w).toEqual(["Native to Ohio, by Kew's World Checklist. Kew lists 2,032 species still native there; this reference has 1,788 so far.", 'Native somewhere in Ohio, not necessarily near you. The site says where each grows wild, not what to plant.']);
  });
  it('none held is said, and Kew\'s number with it', () => {
    expect(nativeWords('Bouvet I.', 0, 0)).toEqual(["Kew's World Checklist lists no species as native to Bouvet I."]);
    expect(nativeWords('Pacific', 90, 9, true)[1]).toContain('Native somewhere in this area, not necessarily near you.');
    expect(KEW_LEFT_OUT).toBe("Species Kew marks extinct or doubtful in a region are not counted there. Kew's number includes the hybrids it names.");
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
