/**
 * A species' habitat climate in words, from the browse table's letter (round eighty-seven): the catalogue's words on a
 * page, and the CSV's single words. A species with no GBIF key whose climate is pending is "not asked": GBIF's records
 * were never asked for it (rule 2; the glossary's words, as the front page's rows say them).
 */
export function climateWord(letter: string, gbif: number): string {
  return letter === 'o' ? 'climate known' : letter === 'p' && !gbif ? 'climate not asked' : letter === 'p' ? 'climate pending' : letter === 'r' ? 'climate not checked' : letter === 'n' ? 'no habitat climate' : 'climate not stated';
}
export function climateWordOf(letter: string, gbif: number): string {
  return letter === 'o' ? 'known' : letter === 'p' && !gbif ? 'not asked' : letter === 'p' ? 'pending' : letter === 'r' ? 'not checked' : letter === 'n' ? 'none' : 'not stated';
}
/**
 * The tile's words said in full on hover (round 186; rule 2), as the old catalogue's tiles said them: a refusal and a
 * page never asked are told apart from "none", and why. Undefined where the short words are already the whole of it.
 */
export function climateTitle(word: string): string | undefined {
  return word === 'climate not checked' ? 'habitat climate not checked: a source refused or did not answer'
    : word === 'climate not asked' ? "habitat climate not asked: GBIF's records were not asked, the page having no GBIF key"
    : undefined;
}
