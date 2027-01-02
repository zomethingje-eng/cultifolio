/**
 * Round 462 (the reviewer's reply 156, 1 January 2027): published guides under Cultivation. On c0a5672c there is no such
 * section and no src/lib/published, so the file fails whole; 6 fails there by itself, as three reports stood open and the
 * first was the longest held.
 * 1. Every file of published/ holds: its fields, its rows short, no product that kills named, no page without an open licence in full.
 * 2. What a card may not hold is refused, by name.
 * 3. The order: those that warn of poison (round 468), then the species' guides, then the genus's, the newest first in each, one with no year last.
 * 4. The mark of a guide to a genus, and of one whose genus the plant has left; the section's closed line.
 * 5. Drawn: the source and the year at every guide's head, the first open, the others closed with the mix and the water whole on a line
 *    each, four until "Show all"; a page that is not open links only. A southern one says so closed too.
 * 6. The growers' section: the newest first, one open, never the one of a plant that died while another can be.
 * 7. An open-licence page: its own words behind "Read the original", the note on old products over them, the licence named and linked.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { aboutWords, briefOf, faults, inOrder, listedAs, rowsOf, sectionLine, ROWS, SOURCE_TERMS, type PublishedGuide } from '$lib/published/guide';
import { pointerHtml, publishedHtml } from '$lib/published/html';
import { genusPointer, publishedFor, publishedOfGenus, rowFor } from '$lib/server/published';
import { mount, stopMounting, type Mounted } from './helpers/mount';

const SLOW = 60_000;
const COLL = '/src/lib/db/collection.svelte.ts';
afterAll(stopMounting, SLOW);
/** Three rows, the least a guide may have (round 468). */
const ROWS3 = { light: 'full sun', mix: 'half pumice', water: 'weekly in growth' };
const g = (o: Partial<PublishedGuide> = {}): PublishedGuide => ({ id: 'a', author: 'A. Writer', source: 'A Garden', at: 'A Garden', year: 2020, url: 'https://example.org/a', licence: null, rank: 'species', about: 'Aloe ferox', on: ['aloe-ferox'], from: 'Leeds, England', hemisphere: 'north', read: '2027-01-01', rows: { ...ROWS3 }, ...o });
const files = readdirSync('published').filter((f) => f.endsWith('.json'));

describe('the cards', () => {
  it('1c. no card comes from a site whose own words bar it (round 468: a page of the Scottish Rock Garden Club\'s says nothing on the site may be used without permission)', () => {
    for (const f of files) expect(new URL((JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide).url).hostname, f).not.toMatch(/(?:^|\.)srgc\.(?:org\.uk|net)$/);
  });
  it('1b. a card may come from a site the page also searches, so the page says it takes nothing from the searches, not from the sites (round 468)', () => {
    const page = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    expect(page).toContain('this page takes nothing from the searches');
    expect(page).not.toContain('takes nothing from them');
  });
  it('1. every file holds', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const x = JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide;
      expect(faults(f.replace(/\.json$/, ''), x)).toEqual([]);
    }
  });
  it('2. what it may not hold is refused', () => {
    expect(faults('a', g())).toEqual([]);
    expect(faults('a', g({ author: null }))).toEqual([]);
    expect(faults('a', g({ author: ' ' }))[0]).toContain('author');
    expect(faults('a', g({ on: [] }))).toEqual(['a: on names no page']);
    expect(faults('a', g({ on: [], rank: 'genus', about: 'Aloe' }))).toEqual([]);
    expect(faults('b', g())[0]).toContain('its id');
    expect(faults('a', g({ original: 'All of it.' }))).toEqual(['a: a page with no open licence is never shown in full']);
    expect(faults('a', g({ rows: { ...ROWS3, wrong: 'spray with malathion' } }))).toEqual(['a: wrong names a product that kills']);
    expect(faults('a', g({ rows: { ...ROWS3, water: Array(30).fill('wet').join(' ') } }))[0]).toContain('30 words');
    expect(faults('a', { ...g(), photo: 'x.jpg' })).toEqual(['a: photo is not a field a card holds']);
    expect(faults('a', g({ url: 'http://example.org' }))).toEqual(['a: url is not an https address']);
    expect(faults('a', g({ licence: 'CC BY-NC 4.0' }))[0]).toContain('licence');
  });
  it('2b. a card\'s words are text, never markup', () => {
    expect(publishedHtml([g({ author: '<b>x</b>', rows: { mix: '"<script>' } })], { genus: 'Aloe', slug: 'aloe-ferox' })).not.toMatch(/<script|<b>x/);
  });
  it('2c. a guide that names none of its plants stands on its genus\'s page alone, and a guide to a species on none of a genus\'s', () => {
    expect(publishedFor('crassothonna-clavifolia', 'Crassothonna')).toBeNull();
    expect(publishedOfGenus('Othonna')?.n).toBe(1);
    expect(publishedOfGenus('Welwitschia')).toBeNull();
    expect(publishedFor('welwitschia-mirabilis', 'Welwitschia')?.n).toBe(3);
  });
  it('2d. where its advice was written for, or where its source is, never neither nor both; and the name its page gives, where that is not ours (round 463)', () => {
    const on = { genus: 'Aloe', slug: 'aloe-ferox' }, { from: _from, ...none } = g();
    expect(faults('a', none).join()).toMatch(/where it was written for/);
    expect(faults('a', g({ for: 'Florida' })).join()).toMatch(/one of the two/);
    expect(publishedHtml([g()], on)).toContain('A source in Leeds, England. Northern hemisphere.');
    const fl = publishedHtml([{ ...none, for: 'Florida', about: 'Aloe horrida' }], on);
    expect(fl).toContain('Written for Florida. Northern hemisphere.');
    expect(fl).toContain('Listed there as <i>Aloe horrida</i>.');
    expect(publishedHtml([g()], on)).not.toContain('Listed there as');
  });
  it('2l. a page of the bulb wiki that many growers wrote names no hemisphere; one placed grower\'s does (round 468)', () => {
    const { hemisphere: _h, from: _f, ...many } = g({ source: 'Pacific Bulb Society', for: 'bulb growers around the world' });
    expect(faults('a', many)).toEqual([]);
    expect(faults('a', { ...many, hemisphere: 'north' }).join()).toMatch(/both sides of the equator/);
    const { for: _w, ...one } = { ...many, from: 'South Africa' };
    expect(faults('a', { ...one, hemisphere: 'south' })).toEqual([]);
    expect(faults('a', one).join()).toMatch(/hemisphere is north or south/);
  });
  it('2k. a card from a handbook of lands on both sides of the equator names no hemisphere, and a month in it names its place; every other card names one (round 467)', () => {
    // On f5ca72ed every one of their cards ended "Northern hemisphere.", with months for southern Africa above it.
    const { hemisphere: _h, ...none } = g({ source: 'PROTA Handbook' });
    expect(faults('a', none)).toEqual([]);
    expect(faults('a', { ...none, hemisphere: 'north' }).join()).toMatch(/both sides of the equator/);
    expect(faults('a', { ...none, source: 'A Garden' }).join()).toMatch(/hemisphere is north or south/);
    expect(publishedHtml([none], { genus: 'Aloe', slug: 'aloe-ferox' })).toContain('A source in Leeds, England. Cut short from its own words.');
    const two = files.map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide).filter((c) => /^PRO(?:SEA|TA) Handbook$/.test(c.source));
    expect(two.length).toBeGreaterThan(100);
    for (const c of two) for (const v of Object.values(c.rows)) if (/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(v)) expect(v, c.id).toMatch(/\bin (?:the (?:northern|southern) hemisphere|(?:[a-z]+ )?[A-Z])/);
  });
  it('2e. a page with no open licence gives seven rows at most, about eighty words, two phrases to a row; its warning stands first and outside all three (round 463)', () => {
    const rows = { light: 'a', water: 'b', winter: 'c', temperature: 'd', mix: 'e', feeding: 'f', wrong: 'g' }, eight = { ...rows, tips: 'h' };
    expect(faults('a', g({ rows }))).toEqual([]);
    expect(faults('a', g({ rows: { ...rows, poison: 'the sap; the seeds; the leaves' } }))).toEqual([]);
    expect(rowsOf(g({ rows: { ...rows, poison: 'the sap' } }))[0]).toMatchObject({ label: 'Poisonous', text: 'the sap' });
    expect(faults('a', g({ rows: eight }))).toEqual(['a: 8 rows, 7 at most from a page with no open licence']);
    expect(faults('a', g({ rows: eight, licence: 'CC BY 4.0' }))).toEqual([]);
    expect(faults('a', g({ rows: { ...ROWS3, water: 'a; b; c' } }))).toEqual(['a: water is more than 2 phrases']);
    const long = Array(22).fill('wet').join(' ');
    expect(faults('a', g({ rows: { light: long, water: long, mix: long, tips: long } }))).toEqual(['a: its rows are 88 words, 85 at most from a page with no open licence']);
  });
  it('2f. a row for the front page\'s example: the first guide\'s first, never its warning, and none for a plant with no guide (round 463)', () => {
    expect(rowFor('welwitschia-mirabilis')).toMatchObject({ label: 'Light', source: 'UC Davis Botanical Conservatory', year: '2025' });
    expect(rowFor('adenium-obesum')?.label).toBe('Light');
    expect(rowFor('no-such-plant')).toBeNull();
  });
  it('2g. a species with no guide of its own points to its genus\'s, the genus Kew files it in now; no guide, and none counted (round 464)', () => {
    const one = genusPointer('Othonna', 81)!;
    expect(one).toMatchObject({ n: 0, line: null, name: 'Published guides · genus' });
    expect(one.html.replace(/<[^>]+>/g, '')).toBe('Published guidesNo published guide to this species yet. There is one to its genus, Othonna ›Written for the whole genus, so not all of it may suit this plant.');
    expect(one.html).toContain('href="/genus/othonna#s-published"');
    expect(pointerHtml('Othonna', 3)).toContain('There are 3 to its genus');
    expect(genusPointer('Crassothonna', 9)).toBeNull(); // moved there from Othonna
    expect(genusPointer('Othonna', 1)).toBeNull(); // a genus of one opens its species, not a page of its own
    for (const s of ['othonna-euphorbioides', 'othonna-herrei']) expect(publishedFor(s, s.split('-')[0]), s).not.toBeNull();
  });
  it('2h. a source\'s own warning against the plant stands straight after "Poisonous", and is no example for the front page (round 464)', () => {
    const w = g({ rows: { poison: 'the sap', light: 'l', water: 'w', wrong: 'invasive' }, first: 'wrong' });
    expect(faults('a', w)).toEqual([]);
    expect(rowsOf(w).map((r) => r.k)).toEqual(['poison', 'wrong', 'light', 'water']);
    expect(faults('a', g({ first: 'tips' }))).toEqual(['a: first is a row it has not']);
    expect(rowFor('mammillaria-bertholdii')?.label).toBe('Water');
  });
  it('2j. a card of a crop is headed by the plant\'s name, an RHS card has four growing rows at most, and "invasive" in a named place stands second (round 465)', () => {
    const cards = files.map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide);
    const crops = cards.filter((c) => c.crop), rhs = cards.filter((c) => c.source === 'Royal Horticultural Society');
    expect(crops.length).toBeGreaterThan(20); expect(rhs.length).toBeGreaterThan(20); expect(rhs.length).toBeLessThanOrEqual(500); // the reviewer's limit
    for (const c of crops) expect(c.about.toLowerCase().replace(/[^a-z]+/g, '-'), c.id).toBe(c.on[0]);
    for (const c of rhs) expect(rowsOf(c).filter((r) => r.k !== 'poison').length, c.id).toBeLessThanOrEqual(4);
    for (const c of cards) if (/(?<!not )(?:[Dd]eclared|[Cc]onsidered) (?:an )?invasive|^[Ii]nvasive; |considered a (?:noxious )?weed in (?:the )?[A-Z]|become (?:invasive|a weed in (?!some |many |other ))/.test(c.rows.wrong ?? '')) expect(c.first, c.id).toBe('wrong');
  });
  it('2i. one crop of a species says which, between its source and its year (round 464)', () => {
    const b = g({ crop: 'broccoli' });
    expect(faults('a', b)).toEqual([]);
    expect(faults('a', g({ crop: '<b>' })).join()).toMatch(/crop is/);
    expect(listedAs(g({ crop: 'carrots', about: 'Carrots' }))).toBeNull();
    expect(listedAs(g({ about: 'Carrots' }))).toBe('Carrots');
    expect(publishedHtml([b], { genus: 'Aloe', slug: 'aloe-ferox' }).match(/<h3.*?<\/h3>/)![0].replace(/<[^>]+>/g, '')).toMatch(/ · broccoli · 2020$/);
  });
  it('2m. three rows at the least, "Poisonous" counted, whoever wrote it (round 468; on 909d3f9a only an RHS card was held to it)', () => {
    expect(faults('a', g({ rows: { light: 'l', water: 'w' } }))).toEqual(['a: 2 rows, 3 at least']);
    expect(faults('a', g({ rows: { poison: 'the sap', light: 'l', water: 'w' } }))).toEqual([]);
  });
  it('2n. a guide to part of a genus says which part and is not one of those a species without a guide is sent to (round 468; on 909d3f9a each was counted)', () => {
    const part = { rank: 'genus', about: 'Rhododendron', covers: 'azaleas, not other rhododendrons', part: true } as const;
    expect(faults('a', g(part))).toEqual([]);
    expect(faults('a', g({ ...part, covers: undefined })).join()).toMatch(/part is of a guide/);
    expect(faults('a', g({ covers: 'x', part: true })).join()).toMatch(/part is of a guide/);
    const all = files.map((f) => JSON.parse(readFileSync(`published/${f}`, 'utf8')) as PublishedGuide).filter((c) => c.rank === 'genus');
    for (const name of new Set(all.filter((c) => c.part).map((c) => c.about))) {
      const whole = all.filter((c) => c.about === name && !c.part).length, said = genusPointer(name, 9)?.html ?? '';
      expect(/There is one to its genus/.test(said) ? 1 : Number(/There are (\d+) to its genus/.exec(said)?.[1] ?? 0), name).toBe(whole);
    }
  });
  it('2o. a source that asks for its words, or whose licence is not an open one, is credited on each of its cards (round 468; on 909d3f9a none was)', () => {
    const on = { genus: 'Aloe', slug: 'aloe-ferox' }, pbs = publishedHtml([g({ source: 'Pacific Bulb Society' })], on);
    expect(pbs).toContain('Copyright Pacific Bulb Society, www.pacificbulbsociety.org · <a class="hit" href="https://creativecommons.org/licenses/by-nc-sa/3.0/us/" rel="license noopener">CC BY-NC-SA 3.0 US</a>');
    for (const source of ['PROSEA Handbook', 'PROTA Handbook']) expect(publishedHtml([g({ source })], on), source).toContain('>CC BY-NC-SA 3.0 NL</a>');
    expect(publishedHtml([g()], on)).not.toContain('rel="license');
    for (const s of Object.keys(SOURCE_TERMS)) expect(faults('a', g({ source: s, licence: 'CC BY 4.0', original: 'All of it.' })).join(), s).toMatch(/licence is not an open one/);
  });
  it('3. in order', () => {
    const list = [g({ id: 'g1', rank: 'genus', year: 2024 }), g({ id: 'none', year: null }), g({ id: 'old', year: 2004 }), g({ id: 'new', year: 2019 }), g({ id: 'g2', rank: 'genus', year: 2025 })];
    expect(inOrder(list).map((x) => x.id)).toEqual(['new', 'old', 'none', 'g2', 'g1']);
    // Round 468: one that warns of poison comes before all of them, however old (on 909d3f9a it kept its year's place).
    const warns = { rows: { ...ROWS3, poison: 'the sap' } };
    expect(inOrder([...list, g({ id: 'p1', year: 1999, ...warns }), g({ id: 'p2', rank: 'genus', year: 2026, ...warns }), g({ id: 'p3', year: null, ...warns })]).map((x) => x.id)).toEqual(['p1', 'p3', 'p2', 'new', 'old', 'none', 'g2', 'g1']);
    expect(rowsOf(g({ rows: { sowing: 's', light: 'l', mix: 'm' } })).map((r) => r.label)).toEqual(['Light', 'Mix and pot', 'Propagation']);
    expect(ROWS.map((r) => r.k)).toEqual(['poison', 'light', 'water', 'winter', 'temperature', 'mix', 'feeding', 'flowering', 'sowing', 'wrong', 'tips']);
  });
  it('4. its marks and its line', () => {
    const on = { genus: 'Aloe', slug: 'aloe-ferox' }, genus = g({ rank: 'genus', about: 'Aloe' });
    const said = (x: PublishedGuide, at = on) => aboutWords(x, at)?.join(x.about);
    expect(aboutWords(g(), on)).toBeNull();
    expect(aboutWords(genus, { genus: 'Aloe', slug: null })).toBeNull();
    expect(said(genus)).toBe('Written about the genus Aloe, not this species alone.');
    expect(said({ ...genus, unnamed: ['aloe-ferox'] })).toBe('Written about the genus Aloe. It does not name this species.');
    expect(said({ ...genus, about: 'Othonna', unnamed: ['aloe-ferox'] })).toBe('Written about the genus Othonna, where this plant was filed before. It does not name this species.');
    expect(faults('a', g({ unnamed: ['aloe-ferox'] }))).toEqual(['a: unnamed is of pages a guide to a genus stands on']);
    expect(briefOf(g())).toEqual([{ label: 'Mix', text: 'half pumice' }, { label: 'Water', text: 'weekly in growth' }]);
    // Round 469 (reply 167): with neither, its first two rows, "Poisonous" being said already.
    expect(briefOf(g({ rows: { poison: 'sap irritates', sowing: 'by seed', tips: 'stake it', light: 'full sun' } }))).toEqual([{ label: 'Light', text: 'full sun' }, { label: 'Propagation', text: 'by seed' }]);
    expect(sectionLine([g(), g({ year: 2017 })])).toBe('2 guides, the newest of 2020');
    expect(sectionLine([g()])).toBe('1 guide, of 2020');
    expect(sectionLine([g({ year: null })])).toBe('1 guide');
  });
});

describe('drawn', () => {
  const seen = (m: Mounted, sel: string) => m.page.locator(`${sel}:visible`).count();
  it('5. one open, the others a line, four until all are asked for', async () => {
    const guides = [1, 2, 3, 4, 5].map((n) => g({ id: `n${n}`, source: `Garden ${n}`, year: 2020 - n, hemisphere: n === 2 ? 'south' : 'north', rows: { mix: 'half pumice, half a loam with a good deal of coarse sand and a little old leaf mould in it', water: 'weekly in growth' } }));
    const m = await mount('src/lib/published/PublishedGuides.svelte', { html: publishedHtml(guides, { genus: 'Aloe', slug: 'aloe-ferox' }) }, { viewport: { width: 390, height: 844 } });
    try {
      expect(await seen(m, '.pcard')).toBe(1);
      expect(await m.page.locator('.gmore > summary:visible').count()).toBe(4);
      expect((await m.page.locator('summary').first().innerText()).trim()).toBe('Garden 1 · 2019');
      const shut = m.page.locator('summary').nth(1);
      expect((await shut.innerText()).split('\n').map((x) => x.trim())).toEqual(['Garden 2 · 2018', 'Mix Half pumice, half a loam with a good deal of coarse sand and a little old leaf mould in it', 'Water Weekly in growth', 'Southern hemisphere']);
      expect(await shut.evaluate((e) => [...e.querySelectorAll('*')].some((x) => getComputedStyle(x).textOverflow === 'ellipsis' || (x.scrollWidth > x.clientWidth && x.clientWidth > 0)))).toBe(false);
      for (const b of await m.page.locator('summary:visible').evaluateAll((es) => es.map((e) => e.getBoundingClientRect().height))) expect(b).toBeGreaterThanOrEqual(44);
      await shut.click();
      expect(await seen(m, '.pcard')).toBe(2);
      await m.page.getByText('Show all 5').click();
      expect(await m.page.locator('.gmore > summary:visible').count()).toBe(5);
      const card = m.page.locator('.pcard').first();
      expect(await card.locator('.pfoot').textContent()).toBe('Read it at A Garden ›');
      expect(await card.locator('.pday').textContent()).toBe('A source in Leeds, England. Northern hemisphere. Cut short from its own words. Read on 1 January 2027.');
      expect(await m.page.locator('details.porig').count()).toBe(0);
    } finally { await m.close(); }
  }, SLOW);
  it('5b. a closed guide that warns of poison says so whole, first and in ink, before its mix and its water (round 468; on 909d3f9a it said nothing of it)', async () => {
    const poison = 'every part, the seeds above all, can kill people and animals if eaten; the sap burns the skin and the eyes, and can blind for a time';
    const guides = [g({ rows: { ...ROWS3, poison: 'the sap' } }), g({ id: 'b', source: 'Garden 2', year: 2004, rows: { ...ROWS3, poison } })];
    const m = await mount('src/lib/published/PublishedGuides.svelte', { html: publishedHtml(guides, { genus: 'Aloe', slug: 'aloe-ferox' }) }, { viewport: { width: 390, height: 844 } });
    try {
      const shut = m.page.locator('summary').nth(1);
      expect((await shut.innerText()).split('\n').map((x) => x.trim())).toEqual(['Garden 2 · 2004', `Poisonous E${poison.slice(1)}`, 'Mix Half pumice', 'Water Weekly in growth']);
      expect(await shut.locator('.glp').evaluate((e) => e.scrollWidth <= e.clientWidth && getComputedStyle(e).webkitLineClamp === 'none')).toBe(true);
    } finally { await m.close(); }
  }, SLOW);
  it('6. the growers\' own: the newest open, a plant that died a closed line', async () => {
    const r = (o: object) => ({ format: 3, kind: 'growing', basis: 'memory', subject: 'plant', species: { name: 'Aloe ferox' }, setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, words: 'Well.', ...o });
    const c = (rid: string, posted: string, o: object = {}) => ({ rid, posted, updated: null, photo: null, helpful: 0, grower: { id: `g${rid}`, name: `Grower ${rid}`, reports: 1, recognised: null }, report: r(o) });
    const cards = [c('old', '2026-12-01T10:00:00Z', { stoodMonths: 300 }), c('lost', '2026-12-20T10:00:00Z', { kind: 'loss', status: { state: 'lost' } }), c('new', '2026-12-10T10:00:00Z')];
    const m = await mount('src/lib/growers/FromGrowers.svelte', { cards, guide: null, speciesKey: 'k1', speciesName: 'Aloe ferox', slug: 'aloe-ferox' }, { viewport: { width: 390, height: 844 }, setup: `void (await import('${COLL}')).collection.load();` });
    try {
      expect(await m.page.locator('.rc .rcard').filter({ visible: true }).evaluateAll((es) => es.map((e) => e.id))).toEqual(['report-new']);
      expect(await m.page.locator('details.gmore summary .glw b').allTextContents()).toEqual(['Grower lost', 'Grower old']);
      expect(await m.page.locator('details.gmore summary').first().textContent()).toContain('The plant died');
      expect(await m.page.locator('.ghead').textContent()).toBe('Written by people who grow this plant.');
    } finally { await m.close(); }
  }, SLOW);
  it('7. an open-licence page in its own words', async () => {
    const guides = [g({ licence: 'CC BY 4.0', year: 2004, original: 'The whole of it.', oldProducts: true })];
    const m = await mount('src/lib/published/PublishedGuides.svelte', { html: publishedHtml(guides, { genus: 'Aloe', slug: 'aloe-ferox' }) }, { viewport: { width: 390, height: 844 } });
    try {
      await m.page.locator('details.porig summary').click();
      expect(await m.page.locator('.pold').textContent()).toContain('Written in 2004. Products named here may no longer be allowed where you live.');
      expect(await m.page.locator('.ptext').isVisible()).toBe(true);
      expect(await m.page.locator('.pday a[rel~="license"]').getAttribute('href')).toBe('https://creativecommons.org/licenses/by/4.0/');
      expect(await m.page.locator('.pfoot').textContent()).toBe('Read it at A Garden ›');
    } finally { await m.close(); }
  }, SLOW);
});
