/**
 * Round 469 (the reviewer's source list of 2 January 2027; Design's reply 47): "More growing guides elsewhere", links to signed
 * guides whose terms do not let the site shorten them. On 1910b8dd there is no such list, and the file fails whole.
 * 1. Every line of the list holds, stands on a page the corpus can have, and is there once.
 * 2. Drawn: under the guides and their "Show all", newest first and undated last, each a title that links with its author, site and year; no row.
 * 3. Said apart in the closed line, and in no count; a page with links and no guide says none is shortened yet.
 * 4. Under the way to the genus's guides the plant's own links come last, and the genus's page has the links to guides to it.
 * 5. "Soil", and not "Mix and pot", on a guide written for plants on land whose row names no pot; a row begun with "pH" keeps it.
 */
import { describe, expect, it, vi } from 'vitest';
import list from '$lib/published/elsewhere.json';
import { elsewhereFaults, elsewhereHtml, linksInOrder, type Elsewhere } from '$lib/published/elsewhere';
import { briefOf, rowsOf, type PublishedGuide } from '$lib/published/guide';
import { publishedHtml } from '$lib/published/html';

const x = (o: Partial<Elsewhere> = {}): Elsewhere => ({ title: 'Growing it', author: 'A. Writer', site: 'A Society', year: 2019, url: 'https://example.org/a', rank: 'species', about: 'Aloe ferox', on: ['aloe-ferox'], ...o });
const g = (o: Partial<PublishedGuide> = {}): PublishedGuide => ({ id: 'a', author: null, source: 'A Garden', at: 'A Garden', year: 2020, url: 'https://example.org/a', licence: null, rank: 'species', about: 'Aloe ferox', on: ['aloe-ferox'], from: 'Leeds, England', hemisphere: 'north', read: '2027-01-02', rows: { light: 'full sun', mix: 'half pumice', water: 'weekly' }, ...o });
const mock = vi.hoisted(() => ({ list: [] as unknown[] }));
const withLinks = async (links: Elsewhere[]) => { mock.list = links; vi.resetModules(); vi.doMock('$lib/published/elsewhere.json', () => ({ default: mock.list })); return import('$lib/server/published'); };

describe('r469a: guides elsewhere', () => {
  it('1. the list', () => {
    expect((list as Elsewhere[]).flatMap(elsewhereFaults)).toEqual([]);
    const urls = (list as Elsewhere[]).map((l) => `${l.url} ${l.about}`);
    expect(new Set(urls).size).toBe(urls.length);
    expect(elsewhereFaults(x({ author: '' }))).toEqual(['Growing it: author is missing']);
    expect(elsewhereFaults({ ...x(), rows: {} } as unknown as Elsewhere)).toEqual(['Growing it: rows is not a field of this list']);
    expect(elsewhereFaults(x({ url: 'javascript:alert(1)' }))).toEqual(['Growing it: url is not an address']);
  });
  it('2. drawn last, newest first', () => {
    const two = [x({ title: 'Undated <b>', year: null }), x({ title: 'Older', year: 1999 }), x()];
    expect(linksInOrder(two).map((l) => l.title)).toEqual(['Growing it', 'Older', 'Undated <b>']);
    const html = publishedHtml(Array.from({ length: 6 }, (_, i) => g({ id: `g${i}` })), { genus: 'Aloe', slug: 'aloe-ferox' }, elsewhereHtml(two));
    expect(html.indexOf('pelse')).toBeGreaterThan(html.indexOf('Show all 6'));
    expect(html).toContain('<h3 class="peh">More growing guides elsewhere</h3><p class="pday">Linked only. This site has not shortened them.</p>');
    expect(html).toContain('<a class="hit" href="https://example.org/a" rel="noopener">Growing it ›</a><span class="pday">A. Writer · A Society · 2019</span>');
    expect(html).toContain('Undated &lt;b&gt; ›</a><span class="pday">A. Writer · A Society · no date given</span>');
    expect(elsewhereHtml(two)).not.toMatch(/<dl|data-row|<dt/);
  });
  it('3. in no count', async () => {
    const { publishedFor } = await withLinks([x({ on: ['welwitschia-mirabilis', 'no-such-plant'] }), x({ title: 'Another', on: ['welwitschia-mirabilis'] })]);
    const both = publishedFor('welwitschia-mirabilis', 'Welwitschia')!, only = publishedFor('no-such-plant', 'Nosuch')!;
    expect(both.line).toMatch(/^\d+ guides, the newest of \d{4} · 2 more linked elsewhere$/);
    expect(both.name).toBe('Published guides');
    expect(both.n).toBe((both.html.match(/data-guide=/g) ?? []).length);
    expect(only).toMatchObject({ n: 0, line: '1 linked elsewhere', name: 'Published guides · elsewhere' });
    expect(only.html).toContain('No published guide here yet.');
    expect(publishedFor('neither-guide-nor-link', 'Nosuch')).toBeNull();
  }, 60_000);
  it('4. under the way to the genus, and on the genus page', async () => {
    const { genusPointer, publishedOfGenus } = await withLinks([x({ rank: 'genus', about: 'Lilium', on: ['lilium-testing'] }), x({ title: 'Of a species', about: 'Lilium testing', on: ['lilium-testing'] })]);
    const p = genusPointer('Lilium', 9, 'lilium-testing')!;
    expect(p.html.indexOf('to its genus')).toBeGreaterThan(-1);
    expect(p.html.indexOf('pelse')).toBeGreaterThan(p.html.indexOf('to its genus'));
    expect(p).toMatchObject({ line: null, n: 0, name: 'Published guides · genus' });
    expect(genusPointer('Lilium', 9, 'lilium-other')!.html).not.toContain('pelse');
    const of = publishedOfGenus('Lilium')!;
    expect(of.line).toMatch(/ · 1 more linked elsewhere$/);
    expect(of.html).not.toContain('Of a species');
  }, 60_000);
  it('5. soil, on land', () => {
    const word = (o: Partial<PublishedGuide>) => [rowsOf(g(o)).find((r) => r.k === 'mix')!.label, briefOf(g(o))[0].label];
    expect(publishedHtml([g({ rows: { mix: 'pH 6.0 to 6.5', water: 'weekly', light: 'sun' } })], { genus: 'Aloe', slug: 'aloe-ferox' })).toMatch(/pH 6\.0[^]*Weekly/);
    expect(word({})).toEqual(['Mix and pot', 'Mix']);
    expect(word({ from: undefined, for: 'growing in tropical Africa, on land and not in pots' })).toEqual(['Soil', 'Soil']);
    expect(word({ from: undefined, for: 'forestry in Britain' })).toEqual(['Soil', 'Soil']);
    expect(word({ from: undefined, for: 'growing in tropical Africa, on land unless a row says in a pot', rows: { mix: 'in a pot, half sand', water: 'weekly', light: 'sun' } })).toEqual(['Mix and pot', 'Mix']);
  });
});
