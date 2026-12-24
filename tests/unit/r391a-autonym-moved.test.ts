/**
 * r391a (round 391): GBIF files "Sanguisorba minor subsp. minor" under Poterium sanguisorba, the name it accepts for the species,
 * so the autonym's own species was "not given" and its records were counted as under a name Kew lacks. An autonym cites no author
 * and is its species: it is read by the species' words, where Kew's every species of those words is one plant.
 * Kew's rows and GBIF's usages are the real ones, cut to what the rule reads. On b98431b2: 1 and 3 FAILED; 2 is a guard.
 */
import { describe, it, expect } from 'vitest';
import { KewNamesIndex, type KewRow } from '$dossier/kew-names';
import { kewReading, type Usage } from '$dossier/extra-keys';

const K = (id: string, name: string, authors: string, status: string, accepted: string, rank = 'Species'): KewRow => ({ id, name, authors, status, rank, accepted, parent: '', powo: '' });
const U = (key: number, canonical: string, author: string, status: string, parent?: number, rank = 'SPECIES'): Usage => ({ key, parent, status, rank, canonical, author, label: canonical });
const index = (rows: KewRow[]) => { const i = new KewNamesIndex(); for (const r of rows) i.add(r); return i; };
const poterium = K('1', 'Poterium sanguisorba', 'L.', 'Accepted', '1'), minor = K('2', 'Sanguisorba minor', 'Scop.', 'Synonym', '1'), other = K('9', 'Sanguisorba officinalis', 'L.', 'Accepted', '9');
const gbif = new Map([U(5364245, 'Poterium sanguisorba', 'L.', 'ACCEPTED'), U(7258963, 'Sanguisorba minor minor', '', 'SYNONYM', 5364245, 'SUBSPECIES')].map((u) => [u.key, u]));
const read = (rows: KewRow[], key = 7258963) => kewReading(gbif.get(key)!, index(rows), (k) => gbif.get(k));

describe('r391a: an autonym GBIF files under its species\' newer name', () => {
  it('1: is read as its species, where Kew gives those words to one plant', () => {
    expect(read([poterium, minor, other])).toEqual({ rows: [minor], how: 'autonym' });
    const twice = K('3', 'Sanguisorba minor', 'Bertol.', 'Synonym', '1');
    expect(read([poterium, minor, twice])).toEqual({ rows: [minor, twice], how: 'autonym' });
  });
  it('2: a misapplied name, and one below a species, are no reading of its words (guard)', () => {
    expect(read([poterium, K('4', 'Sanguisorba minor', 'auct.', 'Misapplied', '1')]).rows).toEqual([]);
    expect(read([poterium, K('5', 'Sanguisorba minor subsp. minor', '', 'Synonym', '1', 'Subspecies')]).rows).toEqual([]);
  });
  it('3: is no one\'s where Kew gives the words to two plants, or places them in none, and says so', () => {
    const why = 'an autonym of Sanguisorba minor, which Kew holds as more than one plant\'s name, or places in none';
    expect(read([poterium, minor, other, K('6', 'Sanguisorba minor', 'Mill.', 'Illegitimate', '9')])).toEqual({ rows: [], why });
    expect(read([poterium, K('7', 'Sanguisorba minor', 'Hook.', 'Unplaced', '')])).toEqual({ rows: [], why });
  });
});
