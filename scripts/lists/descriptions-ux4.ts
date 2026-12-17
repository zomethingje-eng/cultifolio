/**
 * The readers of the UX-4 hand-off's list sources (round 301), each under its card's id
 * (src/lib/dossier/list-cards-ux4.ts): `descriptions.ts` imports these by one line.
 *
 * Round 301: the four maps are read by place, not by name, by `--fill ground`; their readers refuse to be read by name,
 * and list-build takes their entries from the fill's tally (`--ground <file>`; scripts/ground/shards.ts).
 */
import type { ListReader } from './loader';
import { GROUND_LIST_READERS } from '../ground/shards';

export const LIST_READERS_UX4: readonly ListReader[] = [...GROUND_LIST_READERS];
