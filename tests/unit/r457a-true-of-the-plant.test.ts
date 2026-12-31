/**
 * Round 457: what four outside reviews of round 455 found the species pages say that is not true of the plant.
 *
 * On 8e20cde1: "a listing of some populations" FAILED (the persimmon was "ok", Appendix II, by Diospyros spp.); "the flowering strip"
 * FAILED (a plant of Madagascar opened on the north, by 6 to 4); "Norfolk Is." FAILED (the line named the region, not Lord Howe);
 * "the error of a layer" and "sea air" had no words at all.
 */
import { describe, it, expect } from 'vitest';
import { CitesIndex, citesOf, loadCitesTable, outsideScope } from '../../src/lib/dossier/cites';
import { roundedFor, withRoundedPoints } from '../../src/lib/core/cites-points';
import { roundedWords } from '../../src/lib/core/rounded-words';
import { Dossier } from '../../src/lib/dossier/schema';
import { nativeShort } from '../../src/lib/ui/ref/closed-lines';
import { lifeWordsOf, ticksOf } from '../../src/lib/browse/habitat-filters';
import { TAKES_IN } from '../../src/lib/browse/place-names';
import { cultivationSheet } from '../../src/lib/core/sheet';
import cleared from '../../corrections/cites-scope-cleared.json';
import { floweringSides, oneSideWords, rangeSide, sideWhy } from '../../src/lib/ui/ref/links-words';
import { identityParts, rangeSaid } from '../../src/lib/ui/ref/identity-words';
import { citesWords } from '../../src/lib/ui/ref/source-words';
import { AIR_ERROR, SNOW_ERROR, readsAsSea, seaAirWords } from '../../src/lib/climate/chelsa-error';
import { alsoCalledOrder } from '../../src/lib/ui/ref/notes';
import { grownNote } from '../../src/lib/dossier/grown-note';
import { chelsaCold } from '../../src/lib/ui/ref/chelsa-cold';

const idx = new CitesIndex(loadCitesTable());
const read = (name: string, native?: string[], family?: string) => citesOf(idx, { name, ...(family ? { family } : {}), ...(native ? { native } : {}) }, '2026-12-31');

describe('a listing of some populations is a page’s only where Kew has the plant there', () => {
  it('the persimmon is not listed, and the line says why', () => {
    const c = read('Diospyros kaki', ['CHC', 'KOR', 'ASS'], 'Ebenaceae');
    expect(c.status).toBe('none');
    expect(c.detail).toBe('Diospyros spp. is in Appendix II for the populations of Madagascar only, and Kew gives this plant no native region there');
    expect(citesWords(c).body).toMatch(/^Not in the CITES Appendices .*no native region there\.$/);
  });
  it('one of Madagascar, one of both, and one Kew gives no region keep the listing', () => {
    for (const native of [['MDG'], ['MDG', 'MOZ'], undefined]) { const c = read('Diospyros inventa', native); expect([c.status, c.appendix]).toEqual(['ok', 'II']); }
  });
  it('a tree fern of Tasmania is out, one of Brazil and one of the Juan Fernández Islands are in', () => {
    expect(read('Dicksonia antarctica', ['NSW', 'QLD', 'TAS', 'VIC']).status).toBe('none');
    expect(read('Dicksonia sellowiana', ['BZL', 'BZS', 'URU']).status).toBe('ok');
    expect(read('Dicksonia berteroana', ['JNF']).status).toBe('ok');
  });
  it('Africa holds Madagascar; Asia is out', () => {
    expect(read('Khaya madagascariensis', ['MDG']).status).toBe('ok');
    const c = read('Afzelia xylocarpa', ['CBD', 'LAO', 'MYA', 'THA', 'VIE']);
    expect(c.status).toBe('none');
    expect(c.detail).toContain('for the African populations only');
    expect(read('Pterocarpus indicus', ['PHI', 'NWG']).detail).toMatch(/^Pterocarpus spp\. is in Appendix II for the African populations only,/);
  });
  it('every listing by genus with a scope of populations is one of those the rule knows', () => {
    const scoped = idx.table.rows.filter((r) => / spp\.$/.test(r.taxon) && /no other population/.test(r.scope ?? ''));
    expect(scoped.length).toBeGreaterThan(5);
    for (const r of scoped) expect(outsideScope(r, ['NOWHERE']), r.taxon).toBe(true);
  });
  it('its points stay rounded until it is named in the cleared list, and the page says why', () => {
    const key = Object.keys(cleared.plants).find((k) => cleared.plants[k as keyof typeof cleared.plants].startsWith('Diospyros'))!;
    const of = (kew?: string) => citesOf(idx, { name: 'Diospyros inventa', family: 'Ebenaceae', native: ['CHC'], ...(kew ? { kew } : {}) }, '2026-12-31');
    expect(roundedFor(of(key.slice(1)))).toBeNull();
    for (const c of [of(), of('999999999')]) {
      expect(roundedFor(c)).toBe('scoped');
      const d = withRoundedPoints({ key: 'k999999999', cites: c, occurrences: { open: [[12.3456, 34.5678, 1]] } });
      expect(d.occurrences).toMatchObject({ open: [[12.3, 34.6, 1]], pointsRounded: { deg: 0.1, scoped: true } });
      expect(roundedWords({ deg: 0.1, scoped: true }, c)).toContain('CITES lists Diospyros spp. for the populations of Madagascar only, and it is not settled that no record of this plant stands there.');
    }
    // One with a subspecies listed apart is rounded for that, cleared or not.
    expect(roundedFor({ ...of(key.slice(1)), infra: [{ appendix: 'I' }] })).toBe('I');
  });
  it('a listing with no such scope is not touched', () => {
    expect(read('Dionaea muscipula', ['NCA', 'SCA']).status).toBe('ok');
    expect(read('Mammillaria inventa', ['MXE'], 'Cactaceae').status).toBe('ok');
  });
});

describe('the flowering strip opens on the side the plant is native to', () => {
  const box = (s: number, n: number) => ({ box: { s, n } });
  const north = [1, 0, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0], south = [0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1, 0], none = Array(12).fill(0);
  it('a plant of Madagascar, with more seen in the north', () => {
    const s = floweringSides(north, south, 10, null, null, rangeSide([box(-25.6, -11.9)]));
    expect([s.first, s.why]).toEqual(['south', 'range']);
    expect(sideWhy(s)).toBe('Shown first: south of the equator, the side of its native range.');
  });
  it('with none seen on its own side, the other is said to hold no native region', () => {
    const s = floweringSides(north, none, 6, null, null, 'south');
    expect(oneSideWords(s)).toBe('All 6 with a latitude were seen north of the equator. Kew gives it no native region there.');
    expect(oneSideWords(floweringSides(none, south, 4, null, null, 'south'))).toBe('All 4 with a latitude were seen south of the equator.');
    expect(floweringSides(none, none, 0, null, null, 'south').outside).toBeUndefined();
  });
  it('a range on both sides, or a region with no box, changes nothing; the reader and the typical spot still come first', () => {
    expect(rangeSide([box(-5, 4)])).toBeNull();
    expect(rangeSide([box(-25, -11), { box: null }])).toBeNull();
    expect(floweringSides(north, south, 10, null, null, null).why).toBe('more');
    expect(floweringSides(north, south, 10, 51, 'south', 'south').why).toBe('yours');
    expect(floweringSides(north, south, 10, null, 'north', 'south').why).toBe('habitat');
  });
});

describe('Norfolk Is. holds Lord Howe Island too', () => {
  it('Kew’s words stand in its place', () => {
    const r = rangeSaid(['Norfolk Is.'], { lifeform: 'tree', area: 'Lord Howe I.' });
    expect(r.places).toBe('“Lord Howe I.”');
    expect(r.identity).toContain('native to “Lord Howe I.”, in Kew’s words');
    expect(r.brief).toEqual(['“Lord Howe I.”']);
  });
  it('no words of Kew’s, or any other single region: the region, as before', () => {
    expect(identityParts({ lifeform: 'tree', native: ['Norfolk Is.'] })!.where).toBe('native to Norfolk Is.');
    expect(identityParts({ lifeform: 'tree', native: ['Madagascar'], area: 'N. Madagascar' })!.where).toBe('native to Madagascar');
  });
});

describe('the error of a layer is said beside it', () => {
  it('humidity and snow, in the makers’ figures', () => {
    expect(AIR_ERROR).toContain('4,412 weather stations, its humidity averaged 10 points too low. Its dryness (VPD) averaged 0.14\u00a0kPa too high at 4,143 stations.');
    expect(chelsaCold({ cells: 9, snow: { p10: 1, p50: 40, p90: 90, cells: 9 }, freeze: null, frost: true, units: 'metric' as never })).toContain(SNOW_ERROR);
    expect(chelsaCold({ cells: 9, snow: null, freeze: { p10: 1, p50: 4, p90: 9, cells: 9 }, frost: true, units: 'metric' as never })).not.toContain(SNOW_ERROR);
  });
});

describe('"Also called" opens with the name the plant was moved from', () => {
  it('the same epithet under another genus, its ending aside; the rest as before', () => {
    expect(alsoCalledOrder(['Heteranthera formosa', 'Piaropus mesomelas', 'Eichhornia crassipes'], 'Pontederia crassipes', ['Heteranthera formosa', 'Piaropus mesomelas'])[0]).toBe('Eichhornia crassipes');
    expect(alsoCalledOrder(['Beaucarnea inermis', 'Notocactus magnificus'], 'Parodia magnifica', [])[0]).toBe('Notocactus magnificus');
    expect(alsoCalledOrder(['Cereus pachanoi', 'Echinopsis pachanoii'], 'Echinopsis pachanoi', [])).toEqual(['Cereus pachanoi', 'Echinopsis pachanoii']);
  });
});

describe('a climate read from a small part of the wild spots of a plant much grown', () => {
  const o = { nOpenInRange: 270, nRestrictedInRange: 1300, funnel: { read: 1900, inRange: 1570 } };
  it('says that planted ones may be among them', () => {
    expect(grownNote(true, 3792, o, '1 December 2026', 28)).toContain('3,792 observations of this plant marked as cultivated');
    expect(grownNote(true, 3792, o, '1 December 2026', 79)).toBeNull(); // more than 1 in 20
    expect(grownNote(true, 999, o, '1 December 2026', 28)).toBeNull();
    expect(grownNote(true, 3792, { ...o, nOpenInRange: 9, nRestrictedInRange: 90 }, '1 December 2026', 4)).toBeNull();
  });
});

describe('sea air', () => {
  const m = (gap: number) => Array.from({ length: 12 }, () => ({ tmax: 20 + gap, tmin: 20 }));
  it('every month’s days less than 3 °C above its nights, whatever land the weather cell holds', () => {
    expect(readsAsSea(m(1.6))).toBe(true);
    expect(readsAsSea([...m(1.6).slice(1), { tmax: 23.2, tmin: 20 }])).toBe(false);
    expect(readsAsSea([])).toBe(false);
    expect(seaAirWords(false)).toBe('CHELSA gives days here less than 3\u00a0°C warmer than nights in every month, as over open sea. On the land itself days may be warmer and nights colder.');
    expect(seaAirWords(true)).toContain('5.4\u00a0°F');
  });
});

describe('smaller words', () => {
  it('more than two regions are counted, not the first two of them by code', () => {
    expect([nativeShort(['A', 'B']), nativeShort(['A', 'B', 'C'])]).toEqual(['A and B', '3 regions']);
  });
  it('Kew’s two spellings of one life form are one tick', () => {
    expect(lifeWordsOf('epiphytic or lithophytic subshrub')).toEqual(['epiphyte', 'lithophyte', 'subshrub']);
    expect(ticksOf('epiphytic,epiphyte', 'life')).toEqual(['epiphyte']);
  });
  it('Norfolk Is. says what else it holds', () => { expect(TAKES_IN).toEqual({ NFK: 'Lord Howe Island' }); });
  it('wet winters with frost are called so in the record too', () => {
    const months = Array.from({ length: 12 }, (_, i) => { const cold = Math.cos((i / 12) * 2 * Math.PI); return { tmax: 15 - 12 * cold, tmin: 3 - 12 * cold, tmean: 9 - 12 * cold, precipMm: cold > 0.3 ? 100 : 5 }; });
    const rows = JSON.stringify(cultivationSheet({ months, lat: 40 } as never));
    expect(rows).toContain('reads wet winters'); expect(rows).not.toContain('reads a rainy season');
  });
});
