/**
 * Round 381 (the reviewer's reply 91, 5): a species' own subspecies, by Kew's hierarchy, is a part of it and never one of
 * its other names. Euphorbia obesa was "Also called Euphorbia obesa subsp. obesa", beside no word of subsp. symmetrica.
 *
 * 1. The names a page holds, split: a name Kew accepts under the page's own entry leaves the other names; a synonym stays;
 *    a name that differs from a part by its rank stays a synonym; GBIF's autonym Kew does not accept is set apart.
 * 2. "Includes": two parts, one, and many; what the parts are called.
 * 3. The line of a page reached by a part's name says it is a part, by Kew, and never an older name.
 * 4. A search's row for a name below the species found says that, and "older name" only of another name.
 *
 * On f5dfdb10 (reasoned from the code there, not run): every test FAILED (`namesAndParts` and the rest were not there; 3 said "is an older name of this species
 * in GBIF's backbone", 4 said "older name: Euphorbia obesa subsp. obesa").
 */
import { describe, it, expect } from 'vitest';
import { namesAndParts, partsShown, partShort, partKind, partOf } from '$core/shown-names';
import { wasLine } from '$lib/ui/ref/was-words';
import { foundBy } from '$lib/ui/ref/searched';

const OBESA = { file: '2026-06-04', of: [{ row: '1', name: 'Euphorbia obesa subsp. obesa' }, { row: '2', name: 'Euphorbia obesa subsp. symmetrica' }] };
const said = (parts: Array<{ t: string }>) => parts.map((p) => p.t).join('');

describe('r381a 1: the other names and the parts', () => {
  it('a part Kew accepts is no other name; a synonym stays one', () => {
    expect(namesAndParts(['Euphorbia cucumerina', 'Euphorbia obesa subsp. obesa'], 'Euphorbia obesa', OBESA)).toEqual({ names: ['Euphorbia cucumerina'], typical: [] });
  });
  it('a name of another rank, or that Kew does not accept there, stays a synonym', () => {
    expect(namesAndParts(['Euphorbia obesa var. symmetrica', 'Euphorbia obesa subsp. alba'], 'Euphorbia obesa', OBESA).names).toEqual(['Euphorbia obesa var. symmetrica', 'Euphorbia obesa subsp. alba']);
  });
  it('an autonym Kew does not accept is the typical part, set apart; with no parts read nothing else moves', () => {
    expect(namesAndParts(['Aeonium arboreum var. arboreum', 'Sempervivum arboreum'], 'Aeonium arboreum', undefined)).toEqual({ names: ['Sempervivum arboreum'], typical: ['Aeonium arboreum var. arboreum'] });
    expect(namesAndParts(['Sempervivum arboreum var. arboreum'], 'Aeonium arboreum', null).names).toEqual(['Sempervivum arboreum var. arboreum']);
  });
  it('a hybrid sign, spaced or not, is one name', () => {
    expect(namesAndParts(['Mentha piperita subsp. citrata'], 'Mentha × piperita', { of: [{ name: 'Mentha × piperita subsp. citrata' }] }).names).toEqual([]);
  });
});

describe('r381a 2: "Includes"', () => {
  it('each named without its species; all of up to three, else two and the number left', () => {
    expect(partsShown(OBESA, 'Euphorbia obesa')).toEqual({ shown: ['subsp. obesa', 'subsp. symmetrica'], more: 0 });
    const of = ['a', 'b', 'c', 'd', 'e'].map((x) => ({ name: `Aloe x var. ${x}` }));
    expect(partsShown({ of }, 'Aloe x')).toEqual({ shown: ['var. a', 'var. b'], more: 3 });
    expect(partsShown(undefined, 'Aloe x')).toEqual({ shown: [], more: 0 });
    expect(partShort('Aloe × b nothosubsp. × c', 'Aloe × b')).toBe('nothosubsp. ×c');
  });
  it('what a part is called', () => {
    expect([partKind('Aloe b subsp. c'), partKind('Aloe × b var. c'), partKind('Aloe b f. c'), partKind('Aloe b subvar. c')]).toEqual(['subspecies', 'variety', 'form', 'part']);
  });
  it("GBIF's form of a part's name, without its rank word, is the part", () => {
    expect(partOf('Euphorbia obesa symmetrica', OBESA)?.name).toBe('Euphorbia obesa subsp. symmetrica');
    expect(partOf('Euphorbia obesa var. symmetrica', OBESA)).toBeNull();
  });
});

describe('r381a 3: the line of a page reached by the name', () => {
  const at = (was: string, o: object = {}) => said(wasLine({ was, heading: 'Euphorbia obesa', gbifSynonyms: ['Euphorbia obesa subsp. obesa', 'Euphorbia cucumerina', was], kewSynonyms: ['Euphorbia cucumerina'], parts: OBESA, ...o }));
  it('a part Kew accepts', () => {
    expect(at('Euphorbia obesa subsp. symmetrica')).toBe("is a subspecies of this species: Kew's World Checklist accepts it within Euphorbia obesa. This reference has one page for each species, so the name is shown here.");
    expect(at('Euphorbia obesa subsp. symmetrica', { below: true })).toContain('is a subspecies of this species');
  });
  it('the typical part, where Kew accepts none; an older name is still said as one', () => {
    expect(at('Euphorbia obesa var. obesa', { parts: null })).toBe("is this species' own name repeated at a lower rank. This reference has one page for each species, so the name is shown here.");
    expect(at('Euphorbia cucumerina')).toContain('older name');
  });
});

describe('r381a 4: a search row', () => {
  const h = { slug: 'euphorbia-obesa', name: 'Euphorbia obesa', older: [], syn: ['Euphorbia cucumerina', 'Euphorbia obesa subsp. obesa'] } as never;
  it('a name below the species found is said as that, another as an older name', () => {
    expect(foundBy('Euphorbia obesa subsp. obesa', h)).toBe('Euphorbia obesa subsp. obesa, a subspecies or variety name filed under this species');
    expect(foundBy('Euphorbia cucumerina', h)).toBe('older name: Euphorbia cucumerina');
  });
});
