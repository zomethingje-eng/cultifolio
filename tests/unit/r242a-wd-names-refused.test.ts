/**
 * Round 242 (docs/REVIEW-ROUND-242.md): three more names Wikidata's English statements give that the rule refuses, found
 * by the dry run of `--fill wikidata-names --keyed` of 8 December 2026 (927 pages would have taken names):
 *
 * 1. A genus of one of Kew's names for the species, named alone: Philodendron bipinnatifidum's item gives
 *    "thaumatophyllum", and Kew holds Thaumatophyllum bipinnatifidum as its name; the reference holds no species under
 *    Thaumatophyllum, so the genera rule did not reach it.
 * 2. A name mis-encoded: Anchusa crispa's item gives "Buglosse crÈpue" in English, an accented capital inside a word.
 * 3. A name that gives a genus twice: Epidendrum pseudepidendrum's "False Epidendrum Epidendrum".
 *
 * Each is refused and said with why; the names beside them in that run that are written as names are written stay
 * ("McCutcheon's grevillea", "Great Barrier Island kānuka", "Oʻahu soapberry", "Fire on the mountain").
 * On 4d9705d all three were taken: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { wikidataNames, type WdNameStatement } from '../../src/lib/dossier/wikidata-names';

const st = (name: string): WdNameStatement => ({ name, lang: 'en', rank: 'normal', refs: [] });

describe('r242a: the names the keyed dry run found, refused by rule', () => {
  it('a genus of one of Kew\'s names for it, named alone', () => {
    const r = wikidataNames([st('thaumatophyllum')], {
      scientific: 'Philodendron bipinnatifidum',
      synonyms: ['Arum pinnatifidum', 'Philodendron selloum', 'Thaumatophyllum bipinnatifidum'],
      genera: new Set(['philodendron', 'arum'])
    });
    expect(r.rows).toEqual([]);
    expect(r.refused).toEqual([{ name: 'thaumatophyllum', why: 'a genus named alone' }]);
  });

  it('an accented capital inside a word', () => {
    const r = wikidataNames([st('Buglosse crÈpue')], { scientific: 'Anchusa crispa' });
    expect(r.rows).toEqual([]);
    expect(r.refused[0]).toEqual({ name: 'Buglosse crÈpue', why: 'mis-encoded (an accented capital inside a word)' });
  });

  it('a genus given twice', () => {
    const r = wikidataNames([st('False Epidendrum Epidendrum'), st('Umbrella Epidendrum')], { scientific: 'Epidendrum pseudepidendrum', genera: new Set(['epidendrum']) });
    expect(r.rows.map((x) => x.name)).toEqual(['Umbrella Epidendrum']);
    expect(r.refused).toEqual([{ name: 'False Epidendrum Epidendrum', why: 'a genus given twice' }]);
  });

  it('names written as names are written stay, a word of English given twice among them', () => {
    for (const name of ["McCutcheon's grevillea", 'Great Barrier Island kānuka', 'Oʻahu soapberry', 'Fire on the mountain', 'Kiss-me-quick', "Mrs. Sander's Dendrobium", 'Never never plant']) {
      const r = wikidataNames([st(name)], { scientific: 'Planta exempli', genera: new Set(['dendrobium', 'grevillea', 'kunzea']) });
      expect(r.refused, name).toEqual([]);
      expect(r.rows.map((x) => x.name), name).toEqual([name]);
    }
  });
});
