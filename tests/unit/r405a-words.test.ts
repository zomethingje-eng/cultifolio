/**
 * Round 405 (the outside reviews' second round, sections 3 and 5): words that said too little, or the wrong thing.
 *
 * 1. A range of more than three regions is given in Kew's words, whole and quoted; too long or in doubt, the regions are
 *    counted, and no two are picked to stand for the rest. A cultigen is never said to be native.
 * 2. The lowest hundredth is said as the species below it.
 * 3. A line that calls a name suppressed is no quotation of a plant (Idesia polycarpa), and the paragraph after it is read.
 * 4. "Given away or sold": one stored reason, and a sheet's "given away" and "sold" are both read as it.
 *
 * On a0e3518d, read from its code and not run there: 1 ("Myanmar, Florida and 3 more"), 2 ("Wetter than fewer than"), 3
 * (the line quoted) and 4 ("Given away") fail.
 */
import { describe, it, expect } from 'vitest';
import { identityText, areaQuoted, rangeSaid, regionsShort, AREA_MAX } from '$lib/ui/ref/identity-words';
import { noClimateDescription } from '$lib/ui/ref/head';
import { placeWords } from '$lib/ui/ref/position-words';
import { quoteFault } from '$dossier/quote-about';
import { openingParagraph } from '$dossier/sources/wikipedia';
import { mended } from '$dossier/served-mends';
import { DEACC_LABEL, readIdentCells } from '$core/identity';

const FIVE = ['Myanmar', 'Florida', 'Georgia', 'Alabama', 'Cuba'];

describe('r405a 1: a wide range in Kew’s words', () => {
  it('quoted whole, "in Kew’s words" said once', () => {
    expect(identityText({ lifeform: 'shrub', native: FIVE, area: 'SE. U.S.A. to Cuba' })).toBe('A “shrub” · native to “SE. U.S.A. to Cuba”, in Kew’s words');
    expect(identityText({ lifeform: null, native: FIVE, area: 'SE. U.S.A. to Cuba' })).toBe('Native to “SE. U.S.A. to Cuba”, in Kew’s words');
  });
  it('too long, in doubt or not held: counted, never cut', () => {
    for (const area of ['x'.repeat(AREA_MAX + 1), 'Cuba to Martinique ?', '  ', null, undefined]) expect(identityText({ lifeform: 'shrub', native: FIVE, area })).toBe('A “shrub”, in Kew’s words · native to 5 regions');
  });
  it('three or fewer are named, whatever Kew’s words', () => {
    expect(areaQuoted(['A', 'B', 'C'], 'E. Cuba')).toBeNull();
    expect(regionsShort(['A', 'B', 'C'])).toBe('A, B and C');
  });
  it('a cultigen is not said to be native', () => {
    expect(identityText({ lifeform: null, native: FIVE, cultigen: 'as a cultigen from Cuba', area: 'Cultigen from Cuba' })).not.toMatch(/native|“/i);
  });
  it('what the page’s server gives: the line, the count, and Kew’s words whole for the brief', () => {
    const long = `SE. U.S.A. to ${'x'.repeat(60)}`;
    expect(rangeSaid(FIVE, { lifeform: 'shrub', area: long })).toEqual({ identity: '<p class="ident" id="identity-line">A “shrub”, in Kew’s words<span class="isep"> · </span>native to 5 regions</p>', places: '5 regions', brief: [`“${long}”`] });
    expect(rangeSaid(['A', 'B'], undefined)).toMatchObject({ places: 'A and B', brief: ['A', 'B'] });
    expect(rangeSaid(FIVE, { area: 'as a cultigen from Cuba' }).brief).toEqual(['5 regions']);
  });
  it('the description a search engine prints counts them too', () => {
    const d = noClimateDescription({ name: { scientific: 'Abies alba', family: 'Pinaceae' }, common: null, climate: { status: 'none' }, native: 5, photos: 0, summary: false, nativeNames: [rangeSaid(FIVE, null).places], records: 0 } as never);
    expect(d).toContain('native to 5 regions (WCVP)');
  });
});

it('r405a 2: the lowest hundredth, for each of the six', () => {
  expect(placeWords('rain', { at: 0, n: 56012 })).toBe('Fewer than 1 in 100 species with a habitat climate here are drier. 56,012 species counted.');
  expect(placeWords('cold', { at: 0.4, n: 9 })).toBe('Fewer than 1 in 100 species with a habitat zone here have colder coldest nights. 9 species counted.');
  expect(placeWords('light', { at: 0, n: 9 })).toContain('are dimmer under open sky, by their yearly average.');
  expect(placeWords('rain', { at: 1, n: 9 })).toMatch(/^Wetter than 1 in 100 /);
  expect(placeWords('rain', { at: 99, n: 9 })).toMatch(/^Wetter than 99 in 100 /);
});

describe('r405a 3: a suppressed name', () => {
  const LINE = 'Idesia as established by Scopoli is a suppressed name; see Diospyros.';
  it('is not quoted, where it is served or built', () => {
    expect(quoteFault(LINE, ['Idesia polycarpa', 'Idesia'])).toBe('nothing');
    const d = mended({ name: { scientific: 'Idesia polycarpa' }, summary: { text: LINE, title: 'Idesia', source: 'wikipedia' } } as never) as { summary?: unknown };
    expect(JSON.stringify(d.summary ?? null)).not.toContain('Scopoli');
  });
  it('the paragraph after it is read, and an article that mentions one is kept', () => {
    expect(openingParagraph(`${LINE}\n\nIdesia is a genus of trees in the family Salicaceae.`)).toBe('Idesia is a genus of trees in the family Salicaceae.');
    expect(quoteFault('Idesia polycarpa is a tree. An older use of the genus is a suppressed name.', ['Idesia polycarpa'])).toBeNull();
  });
});

it('r405a 4: given away or sold', () => {
  expect(DEACC_LABEL.given).toBe('Given away or sold');
  for (const w of ['given away', 'Sold', 'given away or sold', 'given']) expect(JSON.stringify(readIdentCells({ deacc: w } as never, 'unknown')), w).toContain('"given"');
});
