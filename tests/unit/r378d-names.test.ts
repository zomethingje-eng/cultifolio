/**
 * Round 378 (Design's reply 14, 8): which name a plant leads with. Proves: the grower's own, else the everyday name the
 * index gives its species, else the botanical name; and no everyday name is given to a cross, a genus alone, a name in
 * doubt, a variety, or a plant whose GBIF key is another plant's of the same name (rule 3).
 * On f5dfdb10: FAILED (no `commonName`).
 */
import { describe, it, expect } from 'vitest';
import { commonName, leadName, botanicalUnder } from '../../src/lib/ui/plant-label';

const e = { common: 'Jade plant', gbif: 7 };
const c = (taxonName: string, more: Record<string, unknown> = {}, entry: Parameters<typeof commonName>[1] = e) => commonName({ taxonName, ...more }, entry);

describe('r378d: the name a plant leads with', () => {
  it('the index\'s everyday name for a species, and for a cultivar of it', () => {
    expect(c('Crassula ovata')).toBe('Jade plant');
    expect(c('Crassula ovata', { taxonKey: 7 })).toBe('Jade plant');
    expect(c('Crassula ovata', { nameKind: 'cultivar', cultivar: 'Gollum' })).toBe('Jade plant');
    expect(c('Mentha × piperita', { nameKind: 'hybrid' })).toBe('Jade plant');
  });
  it('none where the name is not the species\' own', () => {
    expect(c('Crassula', { nameKind: 'hybrid', parentage: 'Crassula ovata × Crassula lactea' })).toBeNull();
    expect(c('Crassula', { nameKind: 'cultivar', cultivar: 'Gollum' })).toBeNull();
    expect(c('Crassula cf. ovata')).toBeNull();
    expect(c('Crassula ovata var. obliqua')).toBeNull();
    expect(c('Crassula ovata', { taxonKey: 8 })).toBeNull();
    expect(c('Crassula ovata', {}, { gbif: 7 })).toBeNull();
    expect(c('Crassula ovata', {}, null)).toBeNull();
  });
  it('the grower\'s own first, then the everyday name, then the botanical name', () => {
    expect(leadName({ taxonName: 'Crassula ovata', knownAs: 'Money tree' }, 'Jade plant')).toBe('Money tree');
    expect(leadName({ taxonName: 'Crassula ovata' }, 'Jade plant')).toBe('Jade plant');
    expect(leadName({ taxonName: 'Crassula ovata' })).toBe('Crassula ovata');
    expect(botanicalUnder({ taxonName: 'Crassula ovata' }, 'Jade plant')).toBe(true);
    expect(botanicalUnder({ taxonName: 'Crassula ovata' })).toBe(false);
  });
});
