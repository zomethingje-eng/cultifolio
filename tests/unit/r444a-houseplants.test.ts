/**
 * Round 444 (docs/REVIEW-ROUND-444.md; an outside review of 29 December 2026: "houseplants" typed found no list). Proves:
 *
 * 1. The phrases, in either number and as they are begun, are read as the houseplants' list; "house" and "houseleek" are not.
 * 2. The search's first row is the list, with its count and whose word it is, for each phrase; no row where the build holds none.
 * 3. The page gives the listed species alone, the most seen in cultivation first, its source and its days.
 * 4. The file holds page ids, each once, and not the plants whose summary says it of another or says they are not one.
 * 5. The sitemap lists the page where the build holds one, with a day for every address.
 *
 * On 5c912c67: every one FAILED (no such module, row or page).
 */
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import { browseTableOf } from '$lib/browse/table';
import { prepared } from '$lib/browse/engine';
import { suggest } from '$lib/browse/suggest';
import { houseplantRows, houseplantsTyped, HOUSEPLANTS_SOURCE } from '$lib/browse/houseplants';
import { entranceDays, entranceUrls } from '$lib/browse/load.server';
import listed from '$lib/browse/houseplants.json';
import type { IndexEntry } from '$dossier/index-entry';
import Page from '../../src/routes/houseplants/+page.svelte';

const e = (key: string, name: string, more: object = {}) => ({ key, gbif: null, slug: name.toLowerCase().replace(/ /g, '-'), name, common: '', family: 'Araceae', origin: [], climate: 'ok', photos: 0, changed: 20000, ...more }) as unknown as IndexEntry;
const NOT = { 'philodendron-cordatum': 'k151499', 'ceropegia-linearis': 'k502796', 'myrmecodia-beccarii': 'k131970', 'schlumbergera-truncata': 'k2486321' }, IN = { 'epipremnum-aureum': 'k70476', 'dracaena-trifasciata': 'k525228', 'chlorophytum-comosum': 'k302261' };
const [A, B] = listed.keys;
const table = (...x: IndexEntry[]) => browseTableOf([...x, e('k999999991', 'Lithops lesliei', { grown: 900, changed: 20400 })]);
const both = table(e(A, 'Aus bus', { grown: 5 }), e(B, 'Cus dus', { grown: 70, common: 'Dus plant', changed: 20100 }));

describe('r444a: houseplants', () => {
  it('1: the phrases', () => {
    for (const s of ['houseplants', 'Houseplant', 'house plants', 'house  plant', 'house-plants', 'indoor plants', 'indoor plant', 'housep', 'indoor']) expect(houseplantsTyped(s), s).toBe(true);
    for (const s of ['house', 'houseleek', 'hous', 'plants', 'indo', 'house plants for shade', '']) expect(houseplantsTyped(s), s).toBe(false);
  });
  it('2: the search’s first row', () => {
    const p = prepared(both);
    for (const s of ['houseplants', 'house plants', 'indoor plants', 'houseplant']) expect(suggest(p, s)[0], s).toEqual({ kind: 'group', label: 'Houseplants', sub: 'called so by Wikipedia · 2 species', href: '/houseplants', n: 2 });
    expect(suggest(p, 'house').some((r) => r.href === '/houseplants')).toBe(false);
    expect(suggest(prepared(table()), 'houseplants').some((r) => r.href === '/houseplants')).toBe(false);
  });
  it('3: the page', () => {
    expect(houseplantRows(both).map((i) => both.name[i]).sort()).toEqual(['Aus bus', 'Cus dus']);
    const html = (plants: object[]) => render(Page as never, { props: { data: { source: HOUSEPLANTS_SOURCE, grownSource: 'Grown.', plants } } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
    const full = html([{ slug: 'cus-dus', name: 'Cus dus', common: 'Dus plant', family: 'Araceae', grown: 70 }, { slug: 'aus-bus', name: 'Aus bus', common: null, family: null, grown: null }]);
    expect(full).toMatch(/<a href="\/species\/cus-dus"[^>]*><i>Cus dus<\/i><\/a><span class="cn/);
    expect(full).toContain('>Dus plant</span>'); expect(full).toContain('not counted'); expect(full).toContain('2 species'); expect(full).toContain(HOUSEPLANTS_SOURCE);
    expect(HOUSEPLANTS_SOURCE).toMatch(/^Wikipedia's summary of each calls it a houseplant or an indoor plant \(summaries read \d+ \w+ 2026 to \d+ \w+ 2026\)\./);
    expect(html([])).toContain('id="houseplants-none"');
  });
  it('4: the file', () => {
    expect(listed.keys.length).toBeGreaterThan(100); expect(new Set(listed.keys).size).toBe(listed.keys.length);
    for (const k of listed.keys) expect(k).toMatch(/^[kg]\d+$/);
    for (const [s, k] of Object.entries(NOT)) expect(listed.keys, s).not.toContain(k);
    for (const [s, k] of Object.entries(IN)) expect(listed.keys, s).toContain(k);
  });
  it('5: the sitemap', () => {
    const p = prepared(both), urls = entranceUrls(p);
    expect(urls).toContain('/houseplants'); expect(entranceDays(p)).toHaveLength(urls.length); expect(entranceDays(p)[urls.indexOf('/houseplants')]).toBe(20100);
    expect(entranceUrls(prepared(table()))).not.toContain('/houseplants');
  });
});
