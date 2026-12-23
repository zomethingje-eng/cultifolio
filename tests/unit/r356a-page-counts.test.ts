/**
 * Round 356 (the data the first-visit rework needs): where every record a page read went (`occurrences.funnel`), the
 * subspecies and varieties Kew accepts under a page's entry (`infra`), and where a species' six figures sit among the
 * species that have them (`positions.json`). On f5a70d6c none of the three was held: a record marked living in a
 * collection, introduced or managed was left out with no count, and this file did not import.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { readRecords, funnelOf } from '$dossier/build';
import { PlaceIndex } from '$dossier/clean';
import { parseNotesFile, notesRuleFor, NOTES_FORMAT } from '$dossier/notes-left-out';
import { fillKewPublished, kewPublishedLine } from '$dossier/kew-published';
import { carryLinks } from '$dossier/links-carry';
import { cutsOf, placeOf, PositionsTally, figuresOf, FIGURES, type Positions } from '$dossier/positions';
import { buildProducts } from '$dossier/products';

const box = { s: 0, w: 0, n: 10, e: 10 };
const rec = (key: number, lat: number, lon: number, o: Record<string, unknown> = {}) => ({ key, decimalLatitude: lat, decimalLongitude: lon, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', datasetKey: 'd', downloadDoi: '10.15468/dl.hbdw64', taxonKey: 1, coordinateUncertaintyInMeters: 10, ...o }) as never;

describe('1. where every record went', () => {
  const rows = [
    rec(1, 1.1, 1.1), rec(2, 1.1, 1.1), rec(3, 2.2, 2.2), // two at one spot, both counted
    rec(4, 3.3, 3.3, { basisOfRecord: 'LIVING_SPECIMEN' }), rec(5, 3.3, 3.3, { establishmentMeans: 'INTRODUCED' }), rec(6, 3.4, 3.4, { degreeOfEstablishment: 'cultivated' }),
    rec(7, 5.5, 5.5), // at a garden
    rec(8, 6.6, 6.6, { coordinateUncertaintyInMeters: undefined }), // a default point
    rec(9, 40, 40), rec(10, 41, 41), rec(11, 41, 41), // outside
    rec(12, 7.7, 7.7), // planted, by its notes
    { ...(rec(13, 1, 1) as object), decimalLatitude: null } as never // no position: never read
  ];
  const places = new PlaceIndex([{ id: 'Q1', kind: 'botanic garden', lat: 5.5, lon: 5.5 }]);
  const notes = notesRuleFor(parseNotesFile([NOTES_FORMAT, '# list\t1.7', '# source\ttest', '# download\t10.15468/dl.hbdw64', '# search-download\t10.15468/dl.kxksma\t5,6', 'gbifID\tword', '12\tplanted', ''].join('\n'), 'sha'), [1]);
  it('each record in one line, and the lines add to what was read', () => {
    const f = funnelOf(readRecords(rows, [box], true, places, undefined, new Set(['6.6,6.6']) as never, undefined, notes));
    expect(f).toEqual({ read: 12, living: 1, introduced: 2, notes: 1, gardens: 1, defaults: 1, outside: 3, inRange: 3 });
    const { read, ...lines } = f;
    expect(Object.values(lines).reduce((a, x) => a + x!, 0)).toBe(read);
  });
  it('with no notes file read there is no line for notes, not a nought (rule 2), and with no range none outside', () => {
    const f = funnelOf(readRecords(rows, [], false, places));
    expect('notes' in f).toBe(false);
    expect(f).toMatchObject({ read: 12, outside: 0, inRange: 8 });
  });
});

const H = 'plant_name_id|taxon_rank|taxon_status|genus|species|infraspecific_rank|infraspecies|place_of_publication|volume_and_page|first_published|geographic_area|taxon_name|taxon_authors|accepted_plant_name_id|parent_plant_name_id|hybrid_formula';
const row = (o: Record<string, string>) => H.split('|').map((k) => o[k] ?? '').join('|');
const FILE = [H,
  row({ plant_name_id: '10', taxon_status: 'Accepted', taxon_name: 'Aloe b', place_of_publication: 'Sp. Pl.' }),
  row({ plant_name_id: '13', taxon_status: 'Accepted', infraspecific_rank: 'var.', taxon_name: 'Aloe b var. z', taxon_authors: 'L.', geographic_area: 'Cape Prov.', parent_plant_name_id: '10' }),
  row({ plant_name_id: '11', taxon_status: 'Accepted', infraspecific_rank: 'subsp.', taxon_name: 'Aloe b subsp. b', parent_plant_name_id: '10' }),
  row({ plant_name_id: '12', taxon_status: 'Synonym', infraspecific_rank: 'var.', taxon_name: 'Aloe b var. old', parent_plant_name_id: '10' }),
  row({ plant_name_id: '14', taxon_status: 'Accepted', infraspecific_rank: 'f.', taxon_name: 'Aloe b f. alba', parent_plant_name_id: '10' }),
  row({ plant_name_id: '15', taxon_status: 'Accepted', infraspecific_rank: 'subsp.', taxon_name: 'Aloe c subsp. d', parent_plant_name_id: '99' })];

describe('2. the subspecies and varieties Kew accepts', () => {
  const lines = async function* () { yield* FILE; };
  const store = (pages: Record<string, object>) => { const m = new Map(Object.entries(pages)); return { m, files: () => [...m.keys()], read: (f: string) => structuredClone(m.get(f)), write: (f: string, d: unknown) => { m.set(f, d as object); } }; };
  // Round 381 (the reviewer's reply 91, 5): forms too. A part left out here was shown among the species' other names.
  it('Kew\'s own rows under the entry, accepted, of every rank below species; a second run changes nothing; a dropped list goes', async () => {
    const s = store({ 'k10.json': { key: 'k10', name: { scientific: 'Aloe b' } }, 'k20.json': { key: 'k20', name: { scientific: 'Aloe e' } } });
    const c = await fillKewPublished(s as never, lines, () => undefined, '2026-06-04');
    expect((s.m.get('k10.json') as { infra: unknown }).infra).toEqual({ file: '2026-06-04', of: [{ row: '14', name: 'Aloe b f. alba' }, { row: '11', name: 'Aloe b subsp. b' }, { row: '13', name: 'Aloe b var. z', authors: 'L.', area: 'Cape Prov.' }] });
    expect((s.m.get('k20.json') as { infra?: unknown }).infra).toBeUndefined();
    expect(kewPublishedLine(c, '2026-06-04')).toContain('1 pages list 3 names below species Kew accepts');
    expect((await fillKewPublished(s as never, lines, () => undefined, '2026-06-04')).changed).toBe(0);
    await fillKewPublished(s as never, async function* () { yield* FILE.slice(0, 2); }, () => undefined, '2026-06-04');
    expect('infra' in s.m.get('k10.json')!).toBe(false);
  });
  it('a build carries it', () => {
    const d = { ids: {} } as never;
    carryLinks({ ids: {}, infra: { of: [{ row: '11', name: 'Aloe b subsp. b' }] } } as never, d);
    expect(d).toMatchObject({ infra: { of: [{ row: '11' }] } });
  });
});

describe('3. where a figure sits among the species that have it', () => {
  const table = (xs: number[]): Positions => ({ v: 1, climates: xs.length, of: Object.fromEntries(FIGURES.map((f) => [f, cutsOf(xs)])) as Positions['of'] });
  it('is exact: the whole part of 100 × those strictly below ÷ all, for every value, ties and small sets too', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [n, step] of [[1, 1], [3, 1], [99, 5], [100, 100], [101, 7], [2500, 40], [4000, 3000]] as const) {
      const xs = Array.from({ length: n }, () => Math.round(rnd() * step) - step / 2), t = table(xs);
      for (const x of new Set(xs)) expect(placeOf(t, 'rain', x), `${n} species, ${x}`).toBe(Math.floor((100 * xs.filter((y) => y < x).length) / n));
    }
  });
  it('none is said as none: no figure, no table', () => {
    expect(placeOf(table([1, 2]), 'cold', null)).toBeNull();
    expect(placeOf(null, 'cold', 3)).toBeNull();
    expect(new PositionsTally().table()).toBeNull();
  });
  it('the fixture\'s pages: the figures are the cards\' own, a page with no yearly lows has no cold place, and the products carry the table', () => {
    const dir = 'fixtures/dossiers/s/v3';
    const pages = readdirSync(dir).filter((f) => /^[gk]\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    const tally = new PositionsTally();
    for (const d of pages) { tally.add(d); const f = figuresOf(d); if (f && !d.climate.extremes?.lows) expect(f.cold).toBeNull(); }
    const t = tally.table()!;
    expect(t.climates).toBe(pages.filter((d) => figuresOf(d)).length);
    expect(t.of.cold.n).toBeLessThanOrEqual(t.climates);
    const with_ = buildProducts([], '[]', () => new Map(), 'x', [], undefined, undefined, { positions: () => t });
    expect(JSON.parse(with_.files.get('positions.json')!)).toEqual(t);
    expect(with_.files.get('positions.json')!.length).toBeLessThan(8000);
    expect(buildProducts([], '[]', () => new Map(), 'x').files.has('positions.json')).toBe(false);
  });
});
