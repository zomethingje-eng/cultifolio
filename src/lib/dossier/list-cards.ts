/**
 * Round 291 (DATA-1's step 1): the list sources' cards, one a source (`lists.ts` says what a card is). A source is
 * drawn on a species page, listed on /about/data and named on /about only from its card here, so the pages cannot say
 * different things of one source (rule 5). Its reader, which turns its file into rows, is the build's
 * (`scripts/lists/descriptions.ts`), under the same id.
 *
 * No card is shown in this round: the round builds the loader and proves it with one open source in the worktree. A
 * wave's round sets a card's `shown` once the owner has read its count and its examples, and adds its `name` to
 * `SOURCES` (src/routes/about/sources.ts), which tests/unit/r291a holds it to.
 */
import type { ListCard } from './lists';
import { LIST_CARDS_UX4 } from './list-cards-ux4';

export const LIST_CARDS: readonly ListCard[] = [
  {
    // The hand-off's source 8, the one the loader is proved with. Not shown: the four classes' words are the reader's
    // reading of the file's four codes and are still to be held against the paper's own definitions (round 290's
    // count, row O7 of the decisions), and the owner has not said yes to the source.
    id: 'seed-dormancy',
    shown: false,
    set: 'open',
    section: 'what',
    label: 'Seed dormancy',
    name: 'Rosbakh et al. 2023',
    part: 'The seed dormancy class',
    source: 'Rosbakh et al. 2023, New Phytologist: the seed dormancy data on Zenodo',
    credit: 'Rosbakh et al. 2023',
    url: 'https://doi.org/10.5281/zenodo.10207191',
    version: 'Zenodo record 10207191',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    licenceRead: '2026-12-16',
    files: [{ file: 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata', bytes: 41074768, sha256: 'bcf988ee185ea75307b572448ed937f9a86f30fa68bba3cb6cb6933063ccdf91' }]
  },
  ...LIST_CARDS_UX4
];
