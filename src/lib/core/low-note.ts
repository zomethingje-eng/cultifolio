/**
 * What a cold figure carries where the reason to doubt it is out of sight: a browse tile, a search row, a related species,
 * the front page's tiles, a comparison, Today's list. "from 3 records" where the climate rests on too few for a zone (round
 * 395), "reads warm" where the weather cell is part sea (round 398; the reviewer's reply 103): the species page says both in
 * full, and a figure printed away from it stood bare.
 */
import { fromRecords } from './few-records';
import { isPartSea } from './extremes';

export const READS_WARM = 'reads warm';
/** "from 3 records", "reads warm", or both; empty where neither holds. */
export const lowNote = (records: number | null | undefined, sea: boolean): string => [fromRecords(records), sea ? READS_WARM : ''].filter(Boolean).join(', ');
/** The same, of a dossier's climate. */
export const lowNoteOf = (c: { records?: number | null; landFraction?: number | null }): string => lowNote(c.records, isPartSea(c.landFraction));
/** After a low in a row or a tile: " from 3 records, reads warm" or ", reads warm"; nothing where neither holds. */
export const lowTail = (records: number | null | undefined, sea?: boolean | 1): string => `${fromRecords(records) ? ` ${fromRecords(records)}` : ''}${sea ? `, ${READS_WARM}` : ''}`;
