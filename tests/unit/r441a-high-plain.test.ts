/**
 * Round 441 (docs/REVIEW-ROUND-441.md; the reviewer's replies 141 to 143): CHELSA's rain beside the gauges of the high plain of
 * Chile, Bolivia and Argentina. Proves:
 *
 * 1. The rule: a cell over the border counts with Chile's strip only at 3,400 m or higher, from 16.5 to 22.1° S, in the puna and in
 *    Bolivia or north-west Argentina; half or more marks the page; over 1,330 mm a year it does not; cells in the strip's
 *    gap do not carry it; a page the strip marks alone keeps its own mark; nothing is said without the ecoregion map.
 * 2. The map's own regions: La Paz, Oruro and La Quiaca in, Puno in Peru and Salta's south out.
 * 3. The words on the card, on its sheet and in Compare are the plain's where the mark rests on it, and Chile's where not.
 * 4. The record keeps `gaugePlain`, and the species page and Compare draw the plain's line.
 *
 * On c6169eb4: 1, 3 and 4 FAILED (no plain: null, and "the north of Chile" on every mark); 2 had nothing to ask.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { gaugesOf, PLAIN, type PlainAsk } from '$climate/rain-gauges';
import { gaugeLandOf } from '$dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '$dossier/tdwg-shapes';
import { gaugeWords, highCard, HIGH_CARD, PLAIN_CARD, PLAIN_SHEET, PLAIN_SOURCES } from '$core/rain-gauge-words';
import { parseDossier } from '$dossier/schema';
import { mount, stopMounting } from './helpers/mount';

const INDEX = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ key: string; slug: string }>;
const dossier = (slug: string, x: object = {}) => { const d = JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${INDEX.find((e) => e.slug === slug)!.key}.json`, 'utf8')); return parseDossier({ ...d, climate: { ...d.climate, ...x } }); };

describe('r441a 1: the rule', () => {
  type Cell = { lat: number; lon: number; id: string; elevationM: number };
  const plain = (x: Partial<Cell> = {}): Cell => ({ lat: -18, lon: -67, id: '587', elevationM: 3800, ...x }), chile = (lat = -18): Cell => plain({ lat, lon: -69.5 }), off = (): Cell => plain({ lat: -30 });
  const strip = (_lat: number, lon: number) => lon < -69;
  const ask = (x: Partial<PlainAsk> = {}): PlainAsk => ({ inRegions: () => true, ecoregion: Number, yearMm: 800, ...x });
  const MARK = { gauges: 'high', gaugePlain: true };
  it('half or more, both sides of the border together', () => {
    expect(gaugesOf([plain(), off()], strip, ask())).toEqual(MARK);
    expect(gaugesOf([plain(), off(), off()], strip, ask())).toBeNull();
    expect(gaugesOf([plain(), chile(), off(), off()], strip, ask())).toEqual(MARK);
    expect(gaugesOf([chile(), off(), off()], strip, ask())).toBeNull();
    expect(gaugesOf([chile(), chile(), plain(), off()], strip, ask())).toEqual({ gauges: 'high' });
  });
  it('the height, the span, the puna, the regions, the year and the map are each asked', () => {
    for (const id of PLAIN.puna) expect(gaugesOf([plain({ id: String(id) })], strip, ask()), String(id)).toEqual(MARK);
    for (const x of [{ elevationM: 3399 }, { elevationM: undefined }, { lat: -16.45 }, { lat: -22.15 }, { id: '523' }] as Array<Partial<Cell>>) expect(gaugesOf([plain(x)], strip, ask()), JSON.stringify(x)).toBeNull();
    expect(gaugesOf([plain()], strip, ask({ inRegions: () => false }))).toBeNull();
    expect([gaugesOf([plain()], strip, ask({ yearMm: 1330 })), gaugesOf([plain()], strip, ask({ yearMm: 1330.1 }))]).toEqual([MARK, null]);
    expect(gaugesOf([plain()], strip)).toBeNull();
  });
  it('a cell in the stretch with no gauge does not carry it', () => expect([gaugesOf([plain(), chile(-24.5), off(), off()], strip, ask()), gaugesOf([plain(), chile(), off(), off()], strip, ask())]).toEqual([null, MARK]));
});

it("r441a 2: the map's own regions", () => {
  const land = gaugeLandOf(regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile)).gaugePlainLand!;
  expect([[-16.5, -68.13], [-17.96, -67.08], [-22.1, -65.6], [-15.84, -70.02], [-18.35, -70.33]].map(([a, b]) => land(a, b))).toEqual([true, true, true, false, false]); // La Paz, Oruro, La Quiaca; Puno, Arica
});

it('r441a 3: the words', () => {
  expect(gaugeWords({ gauges: 'high', gaugePlain: true, cells: 20 })).toEqual({ card: PLAIN_CARD, sheet: PLAIN_SHEET, src: PLAIN_SOURCES });
  expect(gaugeWords({ gauges: 'high', cells: 20 })!.card).toBe(HIGH_CARD);
  expect([highCard({ gaugePlain: true }), highCard({}), highCard(null)]).toEqual([PLAIN_CARD, HIGH_CARD, HIGH_CARD]);
  expect((dossier('copiapoa-humilis', { gauges: 'high', gaugePlain: true }).climate as { gaugePlain?: true }).gaugePlain).toBe(true);
});

describe('r441a 4: drawn in Compare', () => {
  afterAll(() => stopMounting(), 60_000);
  it("the plain's line under the plant it marks, Chile's under the other", async () => {
    const m = await mount('src/routes/compare/+page.svelte', { data: { items: [dossier('copiapoa-humilis', { gauges: 'high', gaugePlain: true }), dossier('copiapoa-cinerea', { gauges: 'high' })], missing: [], units: 'metric' } });
    try {
      await expect.poll(() => m.page.locator('.pairrow.m-rain > .cell.fig .alk').allTextContents()).toEqual([PLAIN_CARD, HIGH_CARD]);
    } finally { await m.close(); }
  }, 240_000);
});
