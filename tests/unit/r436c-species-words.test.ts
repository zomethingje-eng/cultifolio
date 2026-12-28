/**
 * Round 436, part C (an outside review), words of the species page that were not true of it. Proves:
 *
 * 1. Where the climate is read from records placed to within 30 km, the marker's line says 30 km, not 10.
 * 2. A plant IUCN gives as Extinct in the Wild, and a cultigen with regions in Kew, are "Where it is recorded" and have "Spots"; Kew's
 *    native regions are listed as ever. A plant that grows wild keeps "Where it grows wild" and "Wild spots".
 * 3. On a page that says some of its records may be of planted ones, no count of its own records says "wild spots": with twelve or more,
 *    with fewer, and with records placed to within 30 km. The caution and the count stand as before.
 * 4. Two temperatures apart that round to one number are one number ("4 °C cooler", not "4–4 °C"); so in Fahrenheit.
 * 5. The arid sentence writes its thousands with a comma.
 * 6. "The flora's words on its habitat" is a link to them, and the sentence is not otherwise changed.
 * 7. "More" of a quotation that stands whole is settled where it is drawn (tests/e2e/r436c-quote.spec.ts).
 * 8. The How page says why Aloe vera's page leads with "Aloe".
 *
 * On b40a0736: 1 to 6 and 8 FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import Species from '../../src/routes/species/[slug]/+page.svelte';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';
import GrowingPanels from '$lib/ui/ref/GrowingPanels.svelte';
import { lightBeside, besideHabitat } from '$core/beside';
import { besideParts } from '$lib/ui/ref/beside-marks';
import { koppenOf, koppenReasons } from '$dossier/koppen';
import { saidPlaces } from '$lib/ui/ref/position-words';
import { englishNames } from '$dossier/index-entry';

type Data = { d: Record<string, any> } & Record<string, any>;
const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname, f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
async function page(change: (x: Data) => void = () => {}): Promise<{ html: string; text: string }> {
  _forgetIndex();
  const slug = 'copiapoa-cinerea', url = new URL(`http://x/species/${slug}`);
  const data = JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
  change(data);
  const html = render(Species as never, { props: { data } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
  return { html, text: html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/[\s\u00a0]+|&nbsp;/g, ' ') };
}
const SLOW = 120_000, NOTE = 'A note on food, some records here may be of planted ones.';

describe('r436c: the species page', () => {
  it('1: the distance the records were placed to', async () => {
    const part = (x: Data) => { x.d.climate.records = 100; }; // read from some of them
    expect((await page(part)).text).toMatch(/The map marker rests on all [^;]+; the climate across the range on [^.]+ placed to within 10 km/);
    const far = (await page((x) => { part(x); x.d.climate.coarse = { km: 30, areas: x.d.climate.cells, region: 'southern-africa' }; })).text;
    expect(far).toMatch(/The map marker rests on all [^;]+; the climate across the range on [^.]+ placed only to within 30 km/);
    expect(far).not.toMatch(/The map marker rests on [^.]+ to within 10 km/);
  }, SLOW);
  it('2: extinct in the wild, and a cultigen with regions', async () => {
    const regions = (t: string) => t.match(/id="s-habitat"[\s\S]*/)![0].includes('Chile North');
    const wild = await page();
    expect(wild.text).toContain('Where it grows wild'); expect(wild.text).toContain('Wild spots');
    // Neither has a habitat climate.
    const none = (x: Data) => { x.d.climate = { status: 'none', detail: 'none is derived' }; delete x.d.hardiness; delete x.d.koppen; x.places = null; };
    for (const change of [(x: Data) => { x.wildGone = true; }, (x: Data) => { x.d.distribution.kew = { ...x.d.distribution.kew, area: 'Cultigen from Chile' }; }]) {
      const p = await page((x) => { none(x); change(x); });
      expect(p.text).toMatch(/[^d] ?Spots/);
      expect(p.text).toContain('Where it is recorded'); expect(p.text).not.toContain('Where it grows wild'); expect(p.text).not.toContain('Wild spots');
      expect(regions(p.html)).toBe(regions(wild.html));
    }
    expect(regions(wild.html)).toBe(true);
  }, SLOW);
  it('3: a page with the note on planted records', async () => {
    const others = /with a habitat climate from \d+ or more wild spots/g; // of other species
    expect((await page()).text.replace(others, '')).toMatch(/wild spot/i);
    const few = (x: Data) => { x.d.climate.records = 4; x.d.climate.cells = 3; delete x.d.hardiness; };
    for (const more of [() => {}, few, (x: Data) => { x.d.climate.coarse = { km: 30, areas: x.d.climate.cells, region: 'southern-africa' }; }]) {
      const { text, html } = await page((x) => { x.food = NOTE; more(x); });
      expect(text.replace(others, '')).not.toMatch(/.{60}wild (?:spot|record).{40}/i);
      expect(text).toContain(NOTE);
      expect(html).toContain('<a href="#food-note">Some spots may be of planted ones</a>');
    }
    const c = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')).climate, props = { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, units: 'metric', dossierKey: 'k2735933', name: 'Copiapoa cinerea', src: '', extremes: c.extremes, records: 4, yearLowC: 5, floorC: 4 };
    for (const C of [YearPanel, GrowingPanels]) expect(render(C as never, { props: { ...props, planted: true } } as never).body).not.toMatch(/wild spot/);
    expect(besideHabitat({ ...c, records: 4, planted: true }).from).toBe('from 4 spots');
    expect(besideHabitat({ ...c, records: 4 }).from).toBe('from 4 wild spots');
    expect(saidPlaces(null, 4, true)!.line).toBe('No bar under these figures: 4 spots are too few to rank them among other species.');
  }, SLOW);
});

describe('r436c: the small ones', () => {
  it('4: one number where the two round to it', () => {
    const c = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')).climate;
    const said = (gap: (i: number) => number, units: string) => (render(HabitatLine as never, { props: { months: c.months.map((m: { tmax: number }, i: number) => ({ ...m, tmin: m.tmax - gap(i) })), units, records: 20, cells: 9, trust: '' } } as never).body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ').match(/Nights ([\d–]+ °[CF]) cooler/) ?? [])[1];
    expect(said((i) => 3.8 + i * 0.05, 'metric')).toBe('4 °C');
    expect(said((i) => 3.8 + i * 0.05, 'us')).toBe('7–8 °F');
    expect(said((i) => 4 + i * 0.01, 'us')).toBe('7 °F');
    expect(said((i) => 3.8 + i, 'metric')).toBe('4–15 °C');
  });
  it('5: thousands in the arid sentence', () => {
    const hot = Array.from({ length: 12 }, (_, i) => ({ tmean: 27, precipMm: i > 4 && i < 9 ? 250 : 16 }));
    const k = koppenOf(hot as never)!, words = koppenReasons(k).map((x) => x.join(' ')).join(' ');
    expect(k.map).toBeGreaterThan(1000);
    expect(words).toContain(`${k.map.toLocaleString('en-GB', { maximumFractionDigits: 0 })}\u00a0mm`);
    expect(words).not.toMatch(/\d{4}\u00a0mm/);
  });
  it('6: the flora\'s words are a link', () => {
    const b = lightBeside({ flora: true, name: 'Windowsill', yours: { floorC: null, ppfd: 296, lightHours: 8 } as never, habitat: { darkest: 32.3 } as never })!;
    const parts = besideParts(b.text, b.at);
    expect(parts.find((x) => x.k === 'flora')).toEqual({ t: "the flora's words on its habitat", k: 'flora' });
    expect(parts.map((x) => x.t).join('')).toBe(b.text);
    expect(readFileSync('src/lib/ui/ref/SetBeside.svelte', 'utf8')).toContain('<a href="#flora-brief">');
    expect(readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8')).toContain('<div id="flora-brief">');
  });
  it('8: Aloe vera on the How page', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8').replace(/<[^>]+>/g, '');
    expect(how).toContain('For Aloe vera it gives "Barbados aloe"; the rule for the heading then puts "Aloe" first.');
    const names = [{ name: 'Aloe', lang: 'eng', source: 'A', preferred: true, sources: 2 }, { name: 'Barbados aloe', lang: 'eng', source: 'A', sources: 5 }] as never;
    expect(englishNames(names, { genus: 'Aloe vera' }).common).toBe('Barbados aloe');
  });
});
