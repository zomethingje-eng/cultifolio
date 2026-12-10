/**
 * Round 188 (docs/REVIEW-ROUND-188.md; the review hand-off's 73, the pasted link and search engines). Proves:
 *
 * 1. The sitemap is split by tier (pages with a habitat climate; without; the barest: no photograph, no English name, no
 *    cultivated record), every species page in exactly one file, the fixed pages first, no tier marked noindex.
 * 2. A title takes " · Cultifolio" only where the whole fits in 60 characters.
 * 3. A page with a climate and no cold figures is described by what it holds, each figure with its source: the year's
 *    rain, the dry months, the wettest and driest month (CHELSA), Kew's climate word (WCVP), the range.
 * 4. A page with no climate is described by Kew's quoted words, its range, its older names and its records, with sources,
 *    and titled by Kew's life form with its range where that fits.
 * 5. /about/data's Dataset names each source with the licence the page's table gives it (rule 4), and claims no one
 *    licence for the whole.
 * 6. The collection's shell pages are served with a title; a page with its own title keeps it.
 * 7. /favicon.ico is an icon, cached a day with the icons and the manifest; the prerendered pages' slash moves are 308.
 *
 * On ac7a199: 1 FAILED (one list in files of 5,000, no tiers); 2 FAILED ("· Cultifolio" on every title, 70 characters
 * and more); 3 and 4 FAILED (no such descriptions: "habitat rain and light" pages said one figure, "native range,
 * with its source." the rest); 5 FAILED (no structured data on /about/data); 6 FAILED (/plants and /today served no
 * title); 7 FAILED (/favicon.ico answered 404, the slash moves were 307).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { sitemapParts, sitemapTier } from '$lib/server/sitemap';
import { brandTitle, speciesTitle, climateOnlyDescription, noClimateDescription, TITLE_ROOM, type HeadInput } from '$lib/ui/ref/head';
import { DATASET_SOURCES, PUBLIC_DOMAIN, datasetLd } from '../../src/routes/about/data/dataset';
import { shellTitle, withShellTitle } from '$lib/server/shell-title';
import type { IndexEntry } from '$dossier/index-entry';

const entry = (slug: string, o: Partial<IndexEntry>): IndexEntry => ({ slug, name: slug, climate: 'none', photos: 0, ...o }) as unknown as IndexEntry;

describe('r188a 1: the sitemap by tier', () => {
  const idx = [
    entry('aloe-a', { climate: 'ok', photos: 3 }),
    entry('aloe-b', { climate: 'ok' }),
    entry('aloe-c', { photos: 2 }),
    entry('aloe-d', { common: ['Dee aloe'] } as never),
    entry('aloe-e', { grown: 4 } as never),
    entry('aloe-f', {}),
    entry('aloe-g', { climate: 'refused' })
  ];
  it('each tier by its rule', () => {
    expect(idx.map((e) => sitemapTier(e))).toEqual(['climate', 'climate', 'other', 'other', 'other', 'bare', 'bare']);
  });
  it('every species page in exactly one file, the fixed pages first', () => {
    const parts = sitemapParts(idx);
    expect(parts.map((p) => p.tier)).toEqual(['climate', 'other', 'bare']);
    const species = parts.flatMap((p) => p.urls).filter((u) => u.startsWith('/species/'));
    expect(species.sort()).toEqual(idx.map((e) => `/species/${e.slug}`).sort());
    expect(new Set(species).size).toBe(species.length);
    expect(parts[0].urls[0]).toBe('/');
    expect(parts[1].urls.every((u) => u.startsWith('/species/'))).toBe(true);
    for (const p of parts) expect(p.days.length).toBe(p.urls.length);
  });
});

describe('r188a 2: the brand only where it fits', () => {
  it('60 characters with the brand, else the title alone', () => {
    expect(brandTitle('The data')).toBe('The data · Cultifolio');
    const long = 'Turbinicarpus pseudomacrochele (Krainz cactus): habitat climate';
    expect(brandTitle(long)).toBe(long);
    expect(brandTitle('x'.repeat(TITLE_ROOM - ' · Cultifolio'.length)).length).toBe(TITLE_ROOM);
  });
});

const mo = (rain: number[]) => rain.map((p) => ({ tmax: 25, tmin: 10, precipMm: p }));
const base = (o: Partial<HeadInput>): HeadInput => ({ name: { scientific: 'Tillandsia tectorum', family: 'Bromeliaceae' }, common: null, climate: { status: 'none' }, native: 2, photos: 0, summary: false, ...o });

describe('r188a 3: a climate without cold figures, described by what it holds', () => {
  it('rain, dry months, wettest and driest, Kew, the range, each with its source, within 160', () => {
    const d = climateOnlyDescription(base({ climate: { status: 'ok', months: mo([1, 1, 2, 4, 10, 30, 60, 40, 20, 8, 2, 1]), annualRain: { p50: 179 } }, kew: { climate: 'desert or dry shrubland' }, nativeNames: ['Ecuador', 'Peru'] }))!;
    expect(d).toMatch(/^Tillandsia tectorum in habitat: /);
    expect(d).toMatch(/mm of rain .*, \d months under 5\u00a0mm, wettest July, driest (January|February|December) \(CHELSA\)/);
    expect(d).toContain('Kew: “desert or dry shrubland” (WCVP)');
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d).not.toMatch(/cold|frost|zone/);
  });
  it('none without twelve months', () => {
    expect(climateOnlyDescription(base({ climate: { status: 'refused' } }))).toBeNull();
  });
});

describe('r188a 4: no climate, described by quoted facts', () => {
  it("Kew's words in quotes, the range, older names, records in range, the climate's state", () => {
    const d = noClimateDescription(base({ name: { scientific: 'Tillandsia tectorum' }, climate: { status: 'none' }, kew: { lifeform: 'succulent subshrub', climate: 'desert or dry shrubland', area: 'SW. Namibia' }, synonyms: ['Stapelia ruschiana'], records: 2 }))!;
    expect(d).toBe('Tillandsia tectorum: “succulent subshrub”, “desert or dry shrubland”, native to “SW. Namibia” (WCVP, in Kew\'s words); also called Stapelia ruschiana.');
    expect(d.length).toBeLessThanOrEqual(160);
  });
  it('records are said only where they are given, and a page holding nothing falls back', () => {
    expect(noClimateDescription(base({ nativeNames: ['Peru'], records: 12 }))).toBe('Tillandsia tectorum, Bromeliaceae: native to Peru (WCVP); 12 open records in its range (GBIF).');
    expect(noClimateDescription(base({}))).toBeNull();
    // a check that did not happen is said before the older names and records, so it is not the part cut (rule 2)
    expect(noClimateDescription(base({ climate: { status: 'refused' }, nativeNames: ['Peru'], synonyms: ['Renealmia tectorum'], records: 12 }))).toBe('Tillandsia tectorum, Bromeliaceae: native to Peru (WCVP); habitat climate not checked; also called Renealmia tectorum; 12 open records in its range (GBIF).');
  });
});

describe("r188a 4b: no climate, titled by Kew's life form where it fits", () => {
  it('"succulent subshrub, native range"; the life form alone only without a range', () => {
    const kew = { lifeform: 'succulent subshrub' };
    expect(speciesTitle(base({ name: { scientific: 'Lithops lesliei' }, kew }))).toBe('Lithops lesliei: succulent subshrub, native range');
    expect(speciesTitle(base({ name: { scientific: 'Hesperocyparis lusitanica' }, common: 'Mexican cypress', kew: { lifeform: 'tree' } }))).toBe('Hesperocyparis lusitanica (Mexican cypress): native range');
    expect(speciesTitle(base({ name: { scientific: 'Lithops lesliei' }, kew, native: 0 }))).toBe('Lithops lesliei: succulent subshrub');
  });
});

describe('r188a 5: /about/data as a Dataset, each licence as the page gives it', () => {
  const page = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
  const LIC: Record<string, string> = { CC_BY: 'https://creativecommons.org/licenses/by/4.0/', CC_BY_SA: 'https://creativecommons.org/licenses/by-sa/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  it('every source in the table, with the same licence', () => {
    for (const s of DATASET_SOURCES) {
      const row = page.split('<tr>').find((r) => r.includes(`<td>${s.name.replace(/'/g, "'")}`) || r.includes(s.name));
      expect(row, s.name).toBeTruthy();
      const cell = row!.slice(row!.indexOf(s.name));
      if (s.license === PUBLIC_DOMAIN) expect(cell, s.name).toMatch(/<td>Public domain<\/td>/);
      else expect(LIC[/<a href=\{(CC_BY_SA|CC_BY|CC0)\}/.exec(cell)![1]], s.name).toBe(s.license);
    }
  });
  it('no one licence for the whole; the index and the CSV as its downloads', () => {
    const ld = JSON.parse(datasetLd({ species: 58372, built: '2026-12-02', derivedDoi: '10.15468/dd.pmx97y' }));
    expect(ld['@type']).toBe('Dataset');
    expect(ld.license).toBeUndefined();
    expect(ld.isBasedOn.length).toBe(DATASET_SOURCES.length + 1);
    expect(ld.distribution.map((x: { contentUrl: string }) => x.contentUrl)).toEqual(['https://cultifolio.com/api/index', 'https://cultifolio.com/browse/csv', 'https://cultifolio.com/browse/csv?part=sources']);
    expect(ld.isBasedOn.find((x: { name: string }) => x.name === 'NASA POWER').license).toEqual({ '@type': 'CreativeWork', name: 'Public domain' });
    expect(ld.description).toContain('58,372');
  });
});

describe('r188a 6: the shell pages have a title', () => {
  it('/plants, /today and the rest; a page with its own title keeps it', () => {
    expect(shellTitle('/plants')).toBe('My plants · Cultifolio');
    expect(shellTitle('/plants/new')).toBe('Add plant · Cultifolio');
    expect(shellTitle('/today')).toBe('Today · Cultifolio');
    expect(shellTitle('/species/x')).toBeNull();
    expect(withShellTitle('<html><head><meta charset="utf-8"></head>', '/today')).toBe('<html><head><meta charset="utf-8"><title>Today · Cultifolio</title></head>');
    expect(withShellTitle('<head><title>Mine</title></head>', '/today')).toBe('<head><title>Mine</title></head>');
  });
});

describe('r188a 7: the icon and the moves', () => {
  it('/favicon.ico is one 32 × 32 PNG in an ICO', () => {
    expect(existsSync('static/app/favicon.ico')).toBe(true);
    const b = readFileSync('static/app/favicon.ico');
    expect([b.readUInt16LE(0), b.readUInt16LE(2), b.readUInt16LE(4), b[6], b[7]]).toEqual([0, 1, 1, 32, 32]);
    expect(b.subarray(22, 26).toString('latin1')).toBe('\x89PNG');
  });
  it("a day's cache for the icons; the slash moves are 308", () => {
    const h = readFileSync('_headers', 'utf8');
    for (const f of ['/favicon.ico', '/favicon.svg', '/manifest.webmanifest']) expect(h).toMatch(new RegExp(`^${f.replace('.', '\\.')}\\n  Cache-Control: public, max-age=86400`, 'm'));
    const r = readFileSync('_redirects', 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
    expect(r).toContain('/about/how/ /about/how 308');
    expect(r.every((l) => / 308$/.test(l))).toBe(true);
  });
});
