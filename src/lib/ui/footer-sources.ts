/**
 * Round 333 (the reviewer's reply 39, part 2): the footer's line on its sources. The number is /about/data's count of
 * its rows (source-count.json, held to the table by r333a); the words after it are one constant, so the wording the
 * owner and the reviewer choose drops in here alone.
 */
import count from './source-count.json';

export const SOURCE_COUNT: number = count.n;
/** What /about/data gives of each source (the owner's and the reviewer's sentence of 18 December). */
export const SOURCES_NAMED = 'each named with its version or the day read, and its licence,';
