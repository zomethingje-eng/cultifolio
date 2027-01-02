/**
 * Words typed in the search that are no plant's name, so no similar spelling stands for them (round 443; "houseplants" gave Houstonia,
 * "indoor plants" Artemisia absinthium), and a postal code (round 469; the owner typed a ZIP code first).
 *
 * Round 444 to 468 had a list of houseplants here and its page, the species Wikipedia's summaries call so. The owner took it out on 2 January
 * 2027: a word in a summary is not a list of what is grown indoors. The search says that nothing here has the name.
 */
const WORDS = ['houseplants', 'house plants', 'house-plants', 'indoor plants'];
/** One of the phrases, or its first letters, six or more ("house" begins the houseleek too). */
export const houseplantsTyped = (typed: string): boolean => {
  const s = typed.toLowerCase().trim().replace(/\s+/g, ' ');
  return s.length >= 6 && WORDS.some((w) => w.startsWith(s));
};
/** A postal code of the United States, Canada or Great Britain, or any five figures. */
export const postalCodeTyped = (typed: string): boolean => /^(\d{5}(-\d{4})?|[a-z]\d[a-z] ?\d[a-z]\d|[a-z]{1,2}\d[a-z\d]? ?\d[a-z]{2})$/i.test(typed.trim());
/** Whether the species of fewer letters or a similar spelling are left out; one with the words themselves in a name still stands. */
export const noSimilar = (typed: string, similar: boolean): boolean => similar && (houseplantsTyped(typed) || postalCodeTyped(typed));
/** A postal code's row: the page that looks it up. */
export const WHERE_ROW = '/region?where=';
