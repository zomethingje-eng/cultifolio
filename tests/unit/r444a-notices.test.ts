/**
 * Round 444 (docs/REVIEW-ROUND-444.md; the outside reviews of 29 December 2026). Proves:
 *
 * 1. The cultivated note: 1,000 or more observations in cultivation and over five times the wild records, estimated from GBIF's total and not
 *    from the capped read, so the saguaro has none; nothing where no estimate can be made, no climate is drawn, or the count is not held.
 * 2. The height sentence: over 300 m outside the 10th to 90th percentile, five cells or more, both figures, in the reader's units; it stands in the hardiness section
 *    outside its folds.
 * 3. The water sentence: every life form of Kew's of water, over a rock line and over nothing else; not where Kew gives a life on land too, not
 *    for Smilax or a plant that lives in another's water; Ruppia and Sarracenia as the reviewers asked.
 * 4. The range file: the pages the 250 km buffer let through that were read by hand hold the note, and the four controls do not.
 *
 * On 5c912c67: every one FAILED (no such modules, prop or entries).
 */
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import { grownNote, wildRecords } from '$dossier/grown-note';
import { isWaterPlant, waterGround, WATER_GROUND } from '$dossier/water-ground';
import { spotHeight } from '$lib/ui/ref/spot-height';
import listed from '$dossier/range-words.json';
import Hardiness from '$lib/ui/ref/Hardiness.svelte';

const NB = '\u00a0';

describe('r444a 1: far more often seen planted than wild', () => {
  const read = (total: number | null, r: number, inRange: number, more: object = {}) => ({ funnel: { read: r, inRange }, ...(total ? { sample: { keys: [{ n: total }] } } : {}), ...more });
  it('the wild records are estimated from the total, not the capped read', () => {
    expect(Math.round(wildRecords(read(51967, 2000, 1983))!)).toBe(51525); // the saguaro
    expect(wildRecords(read(null, 1173, 1140, { part: 'native' }))).toBe(1140); // the lilac: every record read
    expect(wildRecords(read(9000, 2000, 1500, { cut: { inside: 7000 } }))).toBe(7000);
    expect(wildRecords(read(null, 2000, 1500))).toBeNull(); // the read may have been cut short and the total is not held
    expect(wildRecords(read(9000, 2000, 1500, { part: 'sample' }))).toBeNull();
    expect(wildRecords({ funnel: null })).toBeNull();
  });
  it('the note, and where there is none', () => {
    const lilac = read(null, 1173, 1140), day = '17 October 2026';
    expect(grownNote(true, 31762, lilac, day)).toBe('iNaturalist holds 31,762 observations of this plant marked as cultivated (counted 17 October 2026). Planted ones not marked so may be among the spots here.');
    expect(grownNote(true, 30093, read(51967, 2000, 1983), day)).toBeNull();
    expect(grownNote(false, 31762, lilac, day)).toBeNull();
    for (const n of [null, undefined, 0]) expect(grownNote(true, n, lilac, day), String(n)).toBeNull();
    expect(grownNote(true, 999, read(null, 10, 10), day)).toBeNull(); expect(grownNote(true, 1000, read(null, 10, 10), day)).toBeTruthy();
    expect(grownNote(true, 5700, lilac, day)).toBeNull(); expect(grownNote(true, 5701, lilac, day)).toBeTruthy();
  });
});

describe('r444a 2: the spot’s height is not the plant’s usual one', () => {
  const r = { p10: 500, p90: 1500, cells: 5 }, say = (m: number) => `${m} m`;
  it('over 300 m outside, five cells or more', () => {
    expect(spotHeight(1801, r, say)).toBe("The spot was chosen because its coldest month is close to the middle of the range's. Its height is not this plant's usual one: it stands at 1801 m, and eight in ten of the grid cells read here lie between 500 m and 1500 m.");
    expect(spotHeight(199, r, say)).toContain('it stands at 199 m');
    for (const m of [200, 1000, 1800, null, undefined]) expect(spotHeight(m, r, say), String(m)).toBeNull();
    expect(spotHeight(1801, { ...r, cells: 4 }, say)).toBeNull(); expect(spotHeight(1801, null, say)).toBeNull();
  });
  it('in the hardiness section, in the reader’s units, outside its folds', () => {
    const extremes = { years: 44, minAbs: -5, minP01: -2, maxP99: 35, frostDaysPerYear: 2, lows: { from: 2000, t: Array.from({ length: 25 }, () => -2) } };
    const hardiness = { usda: { meanC: -2, meanF: 28.4, zone: '9b', years: 25, from: 2000, to: 2024 }, rhs: { lowC: -5, band: 'H3', years: 44 }, src: 'NASA POWER' };
    const html = (units: string, cellM: number) => render(Hardiness as never, { props: { hardiness, extremesShown: true, extremes, records: 40, units, cellM, heights: { ...r, cells: 40 } } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
    const metric = html('metric', 1900);
    expect(metric).toContain(`it stands at 1,900${NB}m, and eight in ten of the grid cells read here lie between 500${NB}m and 1,500${NB}m.`);
    expect(metric.indexOf('id="spot-height"')).toBeLessThan(metric.indexOf('<details'));
    expect(html('us', 1900)).toContain(`it stands at 6,234${NB}ft, and eight in ten of the grid cells read here lie between 1,640${NB}ft and 4,921${NB}ft.`);
    expect(html('metric', 1700)).not.toContain('spot-height');
  });
});

describe('r444a 3: a plant of water', () => {
  it('every form of water, and none of land', () => {
    for (const f of ['hydroannual', 'hydroperennial', 'hydrosubshrub', 'Rhizomatous hydrogeophyte', 'tuberous hydrogeophyte', 'hydroannual or hydrosubshrub']) expect(isWaterPlant(f, 'Araceae'), f).toBe(true);
    for (const f of ['helophyte or rhizomatous hydrogeophyte', 'hydrosubshrub or subshrub', 'hydroannual or tuberous geophyte', 'helophyte', 'perennial', 'epiphytic hydrophyte', '', null, undefined]) expect(isWaterPlant(f, 'Araceae'), String(f)).toBe(false);
    expect(isWaterPlant('tuberous hydrogeophyte', 'Smilacaceae')).toBe(false);
    expect(isWaterPlant('hydrosubshrub', 'Ruppiaceae')).toBe(true); expect(isWaterPlant('perennial', 'Sarraceniaceae')).toBe(false);
  });
  it('over a rock line, which stays, and over nothing else', () => {
    const rock = '<p id="ls-rock-usgs" data-ls="ok"><b>Mapped rock</b> limestone</p>', other = '<p id="ls-gypsum" data-ls="ok">x</p>';
    expect(waterGround(rock, 'hydroperennial', 'Araceae')).toBe(`<p id="ground-water">${WATER_GROUND}</p>${rock}`);
    expect(waterGround(other, 'hydroperennial', 'Araceae')).toBe(other); expect(waterGround('', 'hydroperennial', 'Araceae')).toBe('');
    expect(waterGround(rock, 'perennial', 'Sarraceniaceae')).toBe(rock);
  });
});

describe('r444a 4: the range file', () => {
  /** Garden plants whose place lies within Kew's words. */
  const CONTROLS = { 'galanthus-woronowii': 'k307617', 'hypericum-calycinum': 'k515136', 'brunnera-macrophylla': 'k2684249', 'picea-orientalis': 'k385958' };
  const pages = listed.pages as unknown as Record<string, [string, string, number, number]>;
  it('holds the pages read by hand, and not the controls', () => {
    const inIt = { 'hedera-colchica': 'k96606', 'aspidistra-elatior': 'k275646', 'antirrhinum-majus': 'k2642724', 'roystonea-princeps': 'k180148', 'chionanthus-pubescens': 'k367509', 'juglans-regia': 'k2331747', 'moringa-oleifera': 'k2501705', 'mandragora-officinarum': 'k2506563' };
    for (const [s, k] of Object.entries(inIt)) expect(pages[k]?.[1], s).toMatch(/^[0-9a-f]{8}$/);
    for (const [s, k] of Object.entries(CONTROLS)) expect(pages[k], s).toBeUndefined();
  });
});
