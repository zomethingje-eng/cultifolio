/**
 * SIZE-2's round 106: the pattern the label count reads a length with (scripts/dev/size106-label-count.ts). A number or
 * a range with a metric unit, in English, Spanish or Portuguese, counts; an elevation, a distance in km, a bare number
 * and a date do not. The count shows nothing and stores nothing in the repo but its report (rule 3: no size asserted).
 *
 * On 899260bd: FAILED (no such script).
 */
import { describe, it, expect } from 'vitest';
import { lengthsIn, basisOf } from '../../scripts/dev/size106-label-count';

describe('size106a: a length with a unit, and not an elevation', () => {
  it('reads lengths in English, Spanish and Portuguese, single figures and ranges', () => {
    expect(lengthsIn('Epiphyte, leaves 30 cm long')).toEqual(['30 cm']);
    expect(lengthsIn('herb 40cm, flowers white')).toEqual(['40cm']);
    expect(lengthsIn('Hierba de 1,5 m de alto')).toEqual(['1,5 m']);
    expect(lengthsIn('planta com 30 a 50 centímetros')).toEqual(['30 a 50 centímetros']);
    expect(lengthsIn('scape 2-3 dm; leaves 5 x 2 cm')).toEqual(['2-3 dm', '5 x 2 cm']);
    expect(lengthsIn('rosette 1.2 metres across')).toEqual(['1.2 metres']);
    expect(lengthsIn('{"height":"25 mm"}')).toEqual(['25 mm']);
  });
  it('leaves out elevations, distances in km, bare numbers and words that only begin with a unit', () => {
    expect(lengthsIn('alt. 1200 m')).toEqual([]);
    expect(lengthsIn('Elev. 300 m, on rocks')).toEqual([]);
    expect(lengthsIn('1500 m s.n.m., bosque nublado')).toEqual([]);
    expect(lengthsIn('at 2300 m a.s.l.')).toEqual([]);
    expect(lengthsIn('a 1500 m de altitud')).toEqual([]);
    // A plot's header and a cover code are not the plant's size (the first full pass, 13 December: 14 of Araceae's 20 sampled notes)
    expect(lengthsIn("{'coverScaleCode':'2m'}")).toEqual([]);
    expect(lengthsIn("{'coverScaleCode':'2m', 'height':'40 cm'}")).toEqual(['40 cm']);
    expect(lengthsIn('Relevé no.[635793]; Relevé area(m2)[-1]; Remark from CDF[Picetum ( pod Veľkou Rakytovou - 1567,0 m )]')).toEqual([]);
    expect(lengthsIn('5 km N of town')).toEqual([]);
    expect(lengthsIn('collected 12 March 1998, sheet 3')).toEqual([]);
    expect(lengthsIn('12 months of rain')).toEqual([]);
  });
  it('an elevation beside a length leaves the length counted', () => {
    expect(lengthsIn('alt. 900 m; epiphyte, pseudobulbs 4 cm')).toEqual(['4 cm']);
  });
  it('splits by basisOfRecord: preserved specimens apart from observations, every other basis together', () => {
    expect(basisOf('PRESERVED_SPECIMEN')).toBe('preserved specimens');
    for (const b of ['HUMAN_OBSERVATION', 'OBSERVATION', 'MACHINE_OBSERVATION']) expect(basisOf(b)).toBe('observations');
    for (const b of ['MATERIAL_SAMPLE', 'OCCURRENCE', 'LIVING_SPECIMEN', '', undefined]) expect(basisOf(b)).toBe('other bases');
  });
});
